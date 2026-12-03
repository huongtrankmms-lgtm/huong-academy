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


# Slide không có hiệu ứng: tự tạo bước hiện dần (khi chạy với AUTO_STEPS=1 hoặc tham số thứ 4 = auto).
# File PPT của giảng viên không bị sửa; slide nào cô đã tự đặt hiệu ứng thì dùng hiệu ứng của cô.
AUTO = os.environ.get('AUTO_STEPS') == '1' or (len(sys.argv) > 4 and sys.argv[4] == 'auto')
_sz = re.search(r'<p:sldSz[^>]*cx="(\d+)"[^>]*cy="(\d+)"', pres)
SW, SH = (int(_sz.group(1)), int(_sz.group(2))) if _sz else (12192000, 6858000)
SKIP_TXT = re.compile(r'@Trần Thị Thanh Hương|^\s*Nguồn\s*:', re.I)


def auto_steps(xml, max_steps=8):
    root = ET.fromstring(xml)
    tree = root.find('.//p:cSld/p:spTree', NS)
    if tree is None:
        return []
    items = []
    for el in list(tree):
        tag = el.tag.split('}')[1]
        if tag not in ('sp', 'pic', 'grpSp', 'graphicFrame', 'cxnSp'):
            continue
        nv = el.find('.//p:cNvPr', NS)
        if nv is None:
            continue
        ph = el.find('.//p:nvPr/p:ph', NS)
        if ph is not None and ph.get('type') in ('title', 'ctrTitle', 'sldNum', 'ftr', 'dt'):
            continue
        xf = None
        for path in ('p:spPr/a:xfrm', 'p:grpSpPr/a:xfrm', 'p:xfrm'):
            xf = el.find(path, NS)
            if xf is not None:
                break
        off = xf.find('a:off', NS) if xf is not None else None
        ext = xf.find('a:ext', NS) if xf is not None else None
        if off is None or ext is None:
            continue
        x, y, w, h = int(off.get('x')), int(off.get('y')), int(ext.get('cx')), int(ext.get('cy'))
        txt = ''.join(t.text or '' for t in el.iter('{%s}t' % NS['a']))
        if SKIP_TXT.search(txt):
            continue
        if w * h > 0.45 * SW * SH:          # nền, ảnh phủ cả slide
            continue
        if y + h < 0.24 * SH:                # vùng tiêu đề phía trên
            continue
        items.append([x, y, x + w, y + h, nv.get('id')])
    if len(items) < 2:
        return []
    # gom các hình chồng lên nhau (thẻ = khung + chữ) thành một khối
    tol = 0.002 * SW
    units = []
    for it in items:
        def ov(a, b):  # phần chồng lấn so với hình nhỏ hơn
            iw = min(a[2], b[2]) - max(a[0], b[0]); ih = min(a[3], b[3]) - max(a[1], b[1])
            if iw <= 0 or ih <= 0:
                return 0
            sm = min((a[2] - a[0]) * (a[3] - a[1]), (b[2] - b[0]) * (b[3] - b[1])) or 1
            return iw * ih / sm
        hit = [u for u in units if ov(it, u) > 0.3]
        nu = [it[0], it[1], it[2], it[3], {it[4]}]
        for u in hit:
            nu = [min(nu[0], u[0]), min(nu[1], u[1]), max(nu[2], u[2]), max(nu[3], u[3]), nu[4] | u[4]]
            units.remove(u)
        units.append(nu)
    if len(units) < 2:
        return []
    # thứ tự: theo hàng (đỉnh gần nhau trong 8% chiều cao), trong hàng từ trái sang phải
    units.sort(key=lambda u: u[1])
    rowed, cur = [], []
    for u in units:
        if cur and u[1] - cur[0][1] > 0.08 * SH:
            rowed += sorted(cur, key=lambda v: v[0]); cur = []
        cur.append(u)
    units = rowed + sorted(cur, key=lambda v: v[0])
    if len(units) > max_steps:              # nhiều quá thì hiện theo từng hàng
        rows = []
        for u in units:
            if rows and abs(u[1] - rows[-1][0]) < 0.06 * SH:
                rows[-1][1] |= u[4]
            else:
                rows.append([u[1], set(u[4])])
        if len(rows) < 2 or len(rows) > max_steps:
            return []
        return [r[1] for r in rows]
    return [u[4] for u in units]


steps = {}
for s in order:
    steps[s] = click_groups(z.read(s))
    if AUTO and not steps[s]:
        steps[s] = auto_steps(z.read(s))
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
