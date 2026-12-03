#!/usr/bin/env python3
"""Recompress a built deck: resize to width W and save every image as WebP (quality Q).
Usage: shrink_deck.py builtdir outdir [W=1280] [Q=62]"""
import json, os, sys
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
W = int(sys.argv[3]) if len(sys.argv) > 3 else 1280
Q = int(sys.argv[4]) if len(sys.argv) > 4 else 62
os.makedirs(out, exist_ok=True)
d = json.load(open(os.path.join(src, 'deck.json')))
scale = W / d['width']
def conv(name, alpha):
    im = Image.open(os.path.join(src, name))
    im = im.convert('RGBA' if alpha else 'RGB')
    im = im.resize((max(1, round(im.width * scale)), max(1, round(im.height * scale))), Image.LANCZOS)
    nn = os.path.splitext(name)[0] + '.webp'
    im.save(os.path.join(out, nn), 'WEBP', quality=Q if not alpha else Q + 8, method=6)
    return nn
for s in d['slides']:
    s['img'] = conv(s['img'], False)
    for st in s['steps']:
        st['img'] = conv(st['img'], True)
d['width'] = W
json.dump(d, open(os.path.join(out, 'deck.json'), 'w'), ensure_ascii=False)
