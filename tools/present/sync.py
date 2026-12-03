#!/usr/bin/env python3
"""Tự cập nhật trình chiếu khi cô Hương sửa PPT trên Google Drive.

Chạy trong GitHub Actions (.github/workflows/present-sync.yml), không cần Claude.
  sync.py check : hỏi Drive (qua Apps Script trong tài khoản Google của cô) danh sách PPT
                  và mã md5 của từng file; so với state.json -> có bài nào đổi không.
  sync.py build : tải PPT đã đổi, dựng ảnh từng bước click, nén, mã hóa, ghi vào assets/present/.
Apps Script chỉ trả lời khi GitHub chứng minh được đây đúng là repo huong-academy (OIDC token),
nên không cần mật khẩu/secret nào trên GitHub. Mã giảng viên do Apps Script giữ.
"""
import base64, hashlib, json, os, re, shutil, subprocess, sys, tempfile, unicodedata
import urllib.parse, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
CFG = json.load(open(os.path.join(HERE, 'config.json'), encoding='utf8'))
STATE_F = os.path.join(HERE, 'state.json')
INDEX_F = os.path.join(ROOT, 'assets', 'present', 'index.json')
PLAN_F = os.path.join(tempfile.gettempdir(), 'present-plan.json')
CHUNK = 8 * 1000 * 1000


def out(k, v):
    if os.environ.get('GITHUB_OUTPUT'):
        open(os.environ['GITHUB_OUTPUT'], 'a').write('%s=%s\n' % (k, v))


def summary(line):
    print(line)
    if os.environ.get('GITHUB_STEP_SUMMARY'):
        open(os.environ['GITHUB_STEP_SUMMARY'], 'a', encoding='utf8').write(line + '\n')


def oidc():
    url = os.environ['ACTIONS_ID_TOKEN_REQUEST_URL'] + '&audience=' + urllib.parse.quote(CFG['audience'])
    req = urllib.request.Request(url, headers={'Authorization': 'bearer ' + os.environ['ACTIONS_ID_TOKEN_REQUEST_TOKEN']})
    return json.load(urllib.request.urlopen(req, timeout=30))['value']


def gas(payload):
    payload = dict(payload, jwt=oidc())
    req = urllib.request.Request(CFG['gas_url'], data=json.dumps(payload).encode(),
                                 headers={'Content-Type': 'text/plain'})
    body = urllib.request.urlopen(req, timeout=300).read()  # GAS trả 302 -> urllib tự đi tiếp bằng GET
    try:
        res = json.loads(body)
    except ValueError:
        raise SystemExit('Apps Script trả về không phải JSON: %r' % body[:300])
    if res.get('error'):
        raise SystemExit('Apps Script báo lỗi: ' + res['error'])
    return res


def norm(s):
    s = unicodedata.normalize('NFD', s.replace('đ', 'd').replace('Đ', 'D'))
    return ''.join(c for c in s if unicodedata.category(c) != 'Mn').lower()


def deck_key(folder, name):
    """('Kỹ thuật in', 'Bai 4 CÁC PHƯƠNG PHÁP....pptx') -> 'printing/in-04' (None nếu không nhận ra)."""
    if not norm(name).endswith('.pptx'):
        return None
    m = re.search(r'(?<![a-z])bai\s*[-_.]?\s*0*(\d{1,2})(?!\d)', norm(name))
    if not m:
        return None
    for c in CFG['courses']:
        if c['match'] in norm(folder):
            return '%s/%s%02d' % (c['course'], c['prefix'], int(m.group(1)))
    return None


def load(f, default):
    return json.load(open(f, encoding='utf8')) if os.path.exists(f) else default


def save(f, data):
    with open(f, 'w', encoding='utf8') as fh:
        json.dump(data, fh, ensure_ascii=False, indent=1)
        fh.write('\n')


def pick(files):
    """Mỗi bài lấy file PPT sửa gần nhất (nếu cô tải lên bản mới mà chưa xóa bản cũ)."""
    best = {}
    for f in files:
        k = deck_key(f['folder'], f['name'])
        if k and (k not in best or f['modified'] > best[k]['modified']):
            best[k] = f
    return best


REKEY_PER_RUN = 5  # mỗi lần chạy khoá lại tối đa 5 bài (lần sau làm tiếp), để không quá giờ


def key_ok(k, pw):
    """Bài k hiện có mở được bằng mã giảng viên Apps Script đang giữ không?
    Cô đổi mã (để trùng mã Góc giảng viên) -> các bài cũ trả về False -> tự khoá lại bằng mã mới."""
    m = os.path.join(ROOT, 'assets', 'present', *k.split('/'), 'meta.json')
    if not os.path.exists(m):
        return True
    try:
        from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    except ImportError:
        subprocess.run([sys.executable, '-m', 'pip', 'install', '--quiet', '--break-system-packages', 'cryptography'], check=True)
        from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    meta = json.load(open(m))
    key = hashlib.pbkdf2_hmac('sha256', pw.strip().upper().encode(), bytes.fromhex(meta['salt']), int(meta.get('iter', 250000)), 32)
    b = bytes.fromhex(meta['check'])
    try:
        AESGCM(key).decrypt(b[:12], b[12:], None)
        return True
    except Exception:
        return False


def check():
    if not CFG.get('gas_url'):
        print('Chưa cài Apps Script (config.json: gas_url trống). Bỏ qua.')
        out('changed', 0)
        out('commit', 0)
        return
    res = gas({'op': 'list'})
    print('::add-mask::' + res['pass'])
    best = pick(res['files'])
    state = load(STATE_F, None)
    force = os.environ.get('FORCE', '').strip()
    if state is None:
        # Lần chạy đầu: các bản trình chiếu hiện có đã dựng từ đúng các file này -> chỉ ghi nhớ.
        save(STATE_F, {k: {'id': f['id'], 'name': f['name'], 'md5': f['md5'], 'modified': f['modified']}
                       for k, f in sorted(best.items())})
        summary('Lần đầu: đã ghi nhớ %d file PPT trên Drive (chưa dựng lại bài nào).' % len(best))
        out('changed', 0)
        out('commit', 1)
        return
    want = set(x.strip() for x in force.split(',') if x.strip())
    changed = sorted(k for k, f in best.items()
                     if 'all' in want or k in want or state.get(k, {}).get('md5') != f['md5'])
    rekey = [k for k in sorted(best) if k not in changed and not key_ok(k, res['pass'])]
    if rekey:
        summary('Mã giảng viên đã đổi: khoá lại %d bài bằng mã mới (%s)%s' % (
            min(len(rekey), REKEY_PER_RUN), ', '.join(rekey[:REKEY_PER_RUN]),
            '; còn %d bài lần chạy sau' % (len(rekey) - REKEY_PER_RUN) if len(rekey) > REKEY_PER_RUN else ''))
        changed = sorted(changed + rekey[:REKEY_PER_RUN])
    out('more', 1 if len(rekey) > REKEY_PER_RUN else 0)
    if not changed:
        print('Không có PPT nào thay đổi (%d bài). Không làm gì.' % len(best))
        out('changed', 0)
        out('commit', 0)
        return
    summary('PPT đã thay đổi: ' + ', '.join('%s (%s)' % (k, best[k]['name']) for k in changed))
    json.dump({k: best[k] for k in changed}, open(PLAN_F, 'w'))
    out('changed', 1)
    out('commit', 1)


def download(f, dest):
    with open(dest, 'wb') as fh:
        for start in range(0, int(f['size']), CHUNK):
            end = min(start + CHUNK, int(f['size'])) - 1
            fh.write(base64.b64decode(gas({'op': 'chunk', 'id': f['id'], 'start': start, 'end': end})['data']))
    md5 = hashlib.md5(open(dest, 'rb').read()).hexdigest()
    if md5 != f['md5']:
        raise RuntimeError('tải về bị lỗi (md5 %s khác %s)' % (md5, f['md5']))


def build():
    plan = json.load(open(PLAN_F))
    pw = gas({'op': 'list'})['pass']
    print('::add-mask::' + pw)
    state, index = load(STATE_F, {}), load(INDEX_F, {})
    py, failed = sys.executable, []
    for k, f in sorted(plan.items()):
        work = tempfile.mkdtemp()
        try:
            print('::group::' + k + ' – ' + f['name'])
            src = os.path.join(work, 'deck.pptx')
            download(f, src)
            r = subprocess.run([py, os.path.join(HERE, 'build_present.py'), src, os.path.join(work, 'full'), '1600']
                               + (['auto'] if any(c.get('auto') and k.startswith(c['course'] + '/') for c in CFG['courses']) else []),
                               capture_output=True, text=True)
            print(r.stdout + r.stderr)
            if r.returncode:
                raise RuntimeError('dựng ảnh lỗi: ' + ((r.stderr or r.stdout).strip().splitlines() or ['?'])[-1][:300])
            subprocess.run([py, os.path.join(HERE, 'shrink_deck.py'), os.path.join(work, 'full'), os.path.join(work, 'small'),
                            str(CFG.get('width', 1280)), str(CFG.get('quality', 55))], check=True)
            dest = os.path.join(ROOT, 'assets', 'present', *k.split('/'))
            subprocess.run([py, os.path.join(HERE, 'encrypt_deck.py'), os.path.join(work, 'small'), dest, pw], check=True)
            n = json.load(open(os.path.join(dest, 'meta.json')))['slides']
            index[k] = dict(index.get(k, {}), slides=n)
            state[k] = {'id': f['id'], 'name': f['name'], 'md5': f['md5'], 'modified': f['modified']}
            summary('✅ %s: đã cập nhật (%d slide) từ "%s"' % (k, n, f['name']))
        except Exception as e:  # một bài lỗi thì vẫn làm các bài khác
            failed.append(k)
            summary('❌ %s: lỗi – %s' % (k, e))
            print('::error title=%s::%s' % (k, str(e).replace('\n', ' ')[:500]))
        finally:
            print('::endgroup::')
            shutil.rmtree(work, ignore_errors=True)
    save(INDEX_F, index)
    save(STATE_F, state)
    if failed:
        sys.exit(1)


if __name__ == '__main__':
    {'check': check, 'build': build}[sys.argv[1]]()
