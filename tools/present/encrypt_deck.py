#!/usr/bin/env python3
"""Encrypt a built deck (deck.json + images) into 2 files for the public site.

Usage: encrypt_deck.py builtdir outdir passphrase
outdir/meta.json : salt, iterations, check value, where the deck index sits in the pack
outdir/pack-<id>-N.bin: the pack split in ~4 MB parts; pack = concatenated blocks; each block = 12-byte IV + AES-256-GCM ciphertext
Only 2 files per lesson so the teacher can upload through GitHub's web page (100 files max per upload).
Key = PBKDF2-SHA256(passphrase upper-cased, salt, ITER). assets/js/present.js does the same in the browser.
"""
import json, os, sys, hashlib, shutil
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

src, out, pw = sys.argv[1], sys.argv[2], sys.argv[3]
ITER = 250000
salt = os.urandom(16)
aes = AESGCM(hashlib.pbkdf2_hmac('sha256', pw.strip().upper().encode(), salt, ITER, 32))


def enc(data):
    iv = os.urandom(12)
    return iv + aes.encrypt(iv, data, None)


if os.path.isdir(out):
    shutil.rmtree(out)
os.makedirs(out)
deck = json.load(open(os.path.join(src, 'deck.json')))
mime = {'.jpg': 'image/jpeg', '.webp': 'image/webp', '.png': 'image/png'}
PART = 4 * 1000 * 1000  # mỗi file pack-N.bin tối đa ~4 MB
blocks, pos = [], 0


def put(name):
    global pos
    b = enc(open(os.path.join(src, name), 'rb').read())
    blocks.append(b)
    ref = {'o': pos, 'l': len(b), 't': mime[os.path.splitext(name)[1]]}
    pos += len(b)
    return ref


for s in deck['slides']:
    s['img'] = put(s['img'])
    for st in s['steps']:
        st['img'] = put(st['img'])
idx = enc(json.dumps(deck, ensure_ascii=False).encode())
data = b''.join(blocks) + idx
parts = []
for i in range(0, len(data), PART):
    fn = 'pack-%s-%d.bin' % (salt.hex()[:8], len(parts) + 1)  # new name each build -> browsers never reuse an old cached pack
    open(os.path.join(out, fn), 'wb').write(data[i:i + PART])
    parts.append(fn)
json.dump({'v': 3, 'salt': salt.hex(), 'iter': ITER, 'check': enc(b'HUONG-ACADEMY-OK').hex(),
           'slides': len(deck['slides']), 'size': len(data), 'parts': parts, 'deck': {'o': pos, 'l': len(idx)}},
          open(os.path.join(out, 'meta.json'), 'w'))
print('packed', len(blocks), 'images', round((pos + len(idx)) / 1e6, 1), 'MB ->', out)
