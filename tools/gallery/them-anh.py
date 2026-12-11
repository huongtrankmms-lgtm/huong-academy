#!/usr/bin/env python3
"""Thêm ảnh vào THƯ VIỆN ẢNH.
Cách dùng:  python3 tools/gallery/them-anh.py <album-id> <ảnh1> [ảnh2 ...]
  album-id (id nhóm): in-7 | trien-lam | fujifilm | bao-bi | posm-sv (lớp 1) | posm-sv-2 (lớp 2)
  (id mới: thêm --ten "TÊN ALBUM" → tạo album riêng ở cuối)
Mỗi ảnh: xoay đúng chiều, BỎ thông tin ẩn (vị trí GPS, máy chụp), thu nhỏ:
  ảnh lớn  assets/img/gallery-<album>-NN.webp   (cạnh dài 1600px)
  ảnh nhỏ  assets/img/gallery-<album>-NN-t.webp (cạnh dài 560px)
rồi ghi thêm vào content/gallery.json.  Cần: pip install pillow
"""
import json, os, sys
from PIL import Image, ImageOps

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
GJ = os.path.join(ROOT, "content", "gallery.json")

def save(im, path, side, q):
    im = im.copy(); im.thumbnail((side, side), Image.LANCZOS)
    im.save(path, "WEBP", quality=q, method=6)  # không chép exif → mất GPS

def main(argv):
    name = None
    if "--ten" in argv:
        i = argv.index("--ten"); name = argv[i + 1]; del argv[i:i + 2]
    if len(argv) < 2: sys.exit(__doc__)
    aid, files = argv[0], argv[1:]
    data = json.load(open(GJ, encoding="utf-8"))
    every = [g for a in data["albums"] for g in ([a] + a.get("groups", []))]
    alb = next((a for a in every if a["id"] == aid and "groups" not in a), None)
    if not alb:
        if not name: sys.exit("Album mới: thêm --ten \"TÊN ALBUM\"")
        alb = {"id": aid, "title": name.upper(), "note": "", "photos": []}; data["albums"].append(alb)
    n = len(alb["photos"])
    for f in files:
        n += 1
        im = ImageOps.exif_transpose(Image.open(f)).convert("RGB")
        base = "assets/img/gallery-%s-%02d" % (aid, n)
        save(im, os.path.join(ROOT, base + ".webp"), 1600, 80)
        save(im, os.path.join(ROOT, base + "-t.webp"), 560, 72)
        alb["photos"].append({"src": base + ".webp", "caption": ""})
        print("OK", f, "->", base + ".webp", os.path.getsize(os.path.join(ROOT, base + ".webp")) // 1024, "KB")
    json.dump(data, open(GJ, "w", encoding="utf-8"), ensure_ascii=False, indent=2); open(GJ, "a").write("\n")

if __name__ == "__main__":
    main(sys.argv[1:])
