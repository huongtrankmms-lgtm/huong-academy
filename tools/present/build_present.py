#!/usr/bin/env python3
"""Turn a .pptx with click animations into a web presenter deck.

For each slide: base image (state 0) + one overlay per click (pixels that
appear on that click, transparent elsewhere, cropped to their box).
Usage: build_present.py deck.pptx outdir [width]
"""
import json, os, re, shutil, subprocess, sys, tempfile, zipfile
import xml.etree.ElementTree as ET
from PIL import Image, ImageChops

NS = {
    'p': 'http://schemas.openxmlformats.org/presentationml/2006/main',
    'a': 'http://schemas.openxmlformats.org/drawingml/2006/main',
    'r': 'http://schemas.openxmlformats.org/officeDocument/2006/relationships',
}
P = '{%s}' % NS['p']

src, out = sys.argv[1], sys.argv[2]
W = int(sys.argv[3]) if len(sys.argv) > 3 else 1600
os.makedirs(out, exist_ok=True)
work = tempfile.mkdtemp()
z = zipfile.ZipFile(src)
names = z.namelist()

# slide order
pres = z.read('ppt/presentation.xml').decode('utf8')
rels = z.read('ppt/_rels/presentation.xml.rels').decode('utf8')
rid2t = dict(re.findall(r'Id="(rId\d+)"[^>]*?Target="(slides/slide\d+\.xml)"', rels))
rid2t.update({a: b for b, a in re.findall(r'Target="(slides/slide\d+\.xml)"[^>]*?Id="(rId\d+)"', rels)})
order = ['ppt/' + rid2t[r] for r in re.findall(r'<p:sldId [^>]*r:id="(rId\d+)"', pres)]
# slide ẩn (show="0") không được LibreOffice xuất ra PDF -> bỏ qua để khỏi lệch số trang
order = [sl for sl in order if not re.search(r'<p:sld\b[^>]*\bshow="(0|false)"', z.read(sl).decode('utf8', 'ignore')[:2000])]


def click_groups(xml):
    """List of click steps; each step = set of shape ids that appear."""
    root = ET.fromstring(xml)
    seq = root.find('.//p:cTn[@nodeType="mainSeq"]', NS)
    if seq is None:
        return []
    groups = []
    for ctn in seq.iter(P + 'cTn'):
        nt = ctn.get('nodeType')
        if nt in ('clickEffect', 'withEffect', 'afterEffect'):
            if ctn.get('presetClass') not in (None, 'entr'):
                continue
            ids = {t.get('spid') for t in ctn.iter(P + 'spTgt')}
            if nt == 'clickEffect' or not groups:
                groups.append(set())
            groups[-1] |= ids
    return [g for g in groups if g]


steps = {}
for s in order:
    steps[s] = click_groups(z.read(s))
maxk = max([len(g) for g in steps.values()] + [0])


def hide(xml, ids):
    xml = re.sub(r'<p:timing>.*?</p:timing>', '', xml, flags=re.S)
    for sid in ids:
        # find element start by cNvPr id, then remove its enclosing shape element
        m = re.search(r'<p:cNvPr id="%s"' % re.escape(sid), xml)
        if not m:
            continue
        best = None
        for tag in ('sp', 'pic', 'grpSp', 'graphicFrame', 'cxnSp'):
            st = xml.rfind('<p:%s>' % tag, 0, m.start())
            st2 = xml.rfind('<p:%s ' % tag, 0, m.start())
            st = max(st, st2)
            if st > (best[0] if best else -1):
                best = (st, tag)
        st, tag = best
        # match nested same tags to find the end
        depth, i = 0, st
        pat = re.compile(r'<(/?)p:%s(?=[ >/])[^>]*?(/?)>' % tag)
        for mm in pat.finditer(xml, st):
            if mm.group(1):
                depth -= 1
            elif not mm.group(2):
                depth += 1
            if depth == 0:
                xml = xml[:st] + xml[mm.end():]
                break
    return xml


def render(k, only=None):
    """Variant where each slide shows only its first k clicks (k=None: original).
    only = list of slide paths to include. Returns {slide path: png}."""
    tag = 'full' if k is None else 'v%d' % k
    vp = os.path.join(work, tag + '.pptx')
    keep = set(only) if only is not None else set(order)
    pr = pres
    if only is not None:
        def filt(m):
            return m.group(0) if ('ppt/' + rid2t[m.group(1)]) in keep else ''
        pr = re.sub(r'<p:sldId [^>]*r:id="(rId\d+)"[^>]*/>', filt, pres)
    with zipfile.ZipFile(vp, 'w', zipfile.ZIP_DEFLATED) as o:
        for n in names:
            data = z.read(n)
            if n == 'ppt/presentation.xml':
                data = pr.encode('utf8')
            elif k is not None and n in steps and steps[n] and n in keep:
                hidden = set().union(*steps[n][k:]) if k < len(steps[n]) else set()
                data = hide(data.decode('utf8'), hidden).encode('utf8')
            o.writestr(n, data)
    prof = 'file://' + os.path.join(work, 'lo-profile')
    subprocess.run(['soffice', '-env:UserInstallation=' + prof, '--headless', '--convert-to', 'pdf', '--outdir', work, vp],
                   check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    pdf = vp[:-5] + '.pdf'
    pre = os.path.join(work, 'r' + tag)
    subprocess.run(['pdftoppm', '-png', '-scale-to-x', str(W), '-scale-to-y', '-1', pdf, pre], check=True,
                   stderr=subprocess.DEVNULL)
    pages = sorted([f for f in os.listdir(work) if f.startswith('r' + tag + '-')],
                   key=lambda f: int(re.findall(r'-(\d+)\.png', f)[0]))
    inc = [sl for sl in order if sl in keep]
    if len(pages) != len(inc):
        raise SystemExit('page count mismatch %s: %d vs %d' % (tag, len(pages), len(inc)))
    return {sl: os.path.join(work, pg) for sl, pg in zip(inc, pages)}


full = render(None)
renders = {}
for k in range(maxk):
    need = [sl for sl in order if len(steps[sl]) > k]
    renders[k] = render(k, need)


def state(sl, k):
    return full[sl] if k >= len(steps[sl]) else renders[k][sl]


deck = {'width': W, 'slides': []}
for i, s in enumerate(order):
    n = len(steps[s])
    base = Image.open(state(s, 0)).convert('RGB')
    bname = 's%02d.jpg' % (i + 1)
    base.save(os.path.join(out, bname), quality=82, optimize=True, progressive=True)
    entry = {'img': bname, 'steps': []}
    prev = base
    for k in range(1, n + 1):
        cur = Image.open(state(s, k)).convert('RGB')
        diff = ImageChops.difference(cur, prev).convert('L').point(lambda v: 255 if v > 12 else 0)
        box = diff.getbbox()
        if box:
            # soften: grow mask a little so anti-aliased edges are kept
            from PIL import ImageFilter
            mask = diff.filter(ImageFilter.MaxFilter(5)).crop(box)
            ov = cur.crop(box).convert('RGBA')
            ov.putalpha(mask)
            oname = 's%02d-%d.webp' % (i + 1, k)
            ov.save(os.path.join(out, oname), quality=88, method=6)
            bw, bh = base.size
            entry['steps'].append({'img': oname, 'x': box[0] / bw, 'y': box[1] / bh,
                                   'w': (box[2] - box[0]) / bw, 'h': (box[3] - box[1]) / bh,
                                   'fx': 'fly-up'})
        prev = cur
    deck['slides'].append(entry)
    deck['ratio'] = base.size[0] / base.size[1]

json.dump(deck, open(os.path.join(out, 'deck.json'), 'w'), ensure_ascii=False, indent=1)
print('slides', len(order), 'clicks', sum(len(s['steps']) for s in deck['slides']))
shutil.rmtree(work)
