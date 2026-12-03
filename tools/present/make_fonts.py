#!/usr/bin/env python3
"""Make static font files (named the way the lecture PPTX files name them) from
Google Fonts variable fonts (all SIL OFL). Run once; output is committed in fonts/.
Usage: make_fonts.py <dir with variable ttf> <outdir>"""
import os, sys
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
JOBS = [  # (variable file, family name, style, axes)
    ('Raleway[wght].ttf', 'Raleway', 'Regular', {'wght': 400}),
    ('Raleway[wght].ttf', 'Raleway', 'Bold', {'wght': 700}),
    ('Raleway-Italic[wght].ttf', 'Raleway', 'Italic', {'wght': 400}),
    ('Raleway-Italic[wght].ttf', 'Raleway', 'Bold Italic', {'wght': 700}),
    ('Raleway[wght].ttf', 'Raleway Medium', 'Regular', {'wght': 500}),
    ('Raleway[wght].ttf', 'Raleway Medium', 'Bold', {'wght': 700}),
    ('Raleway-Italic[wght].ttf', 'Raleway Medium', 'Italic', {'wght': 500}),
    ('Comfortaa[wght].ttf', 'Comfortaa', 'Regular', {'wght': 400}),
    ('Comfortaa[wght].ttf', 'Comfortaa', 'Bold', {'wght': 700}),
    ('Comfortaa[wght].ttf', 'Comfortaa Bold', 'Regular', {'wght': 700}),
    ('Comfortaa[wght].ttf', 'Comfortaa Light', 'Regular', {'wght': 300}),
    ('Cabin[wdth,wght].ttf', 'Cabin', 'Regular', {'wght': 400, 'wdth': 100}),
    ('Cabin[wdth,wght].ttf', 'Cabin', 'Bold', {'wght': 700, 'wdth': 100}),
    ('Cabin-Italic[wdth,wght].ttf', 'Cabin', 'Italic', {'wght': 400, 'wdth': 100}),
    ('Unbounded[wght].ttf', 'Unbounded', 'Regular', {'wght': 400}),
    ('Unbounded[wght].ttf', 'Unbounded', 'Bold', {'wght': 700}),
    ('BalooBhaina2[wght].ttf', 'Baloo Bhaina 2', 'Regular', {'wght': 400}),
    ('BalooBhaina2[wght].ttf', 'Baloo Bhaina 2', 'Bold', {'wght': 700}),
]
for f, fam, style, axes in JOBS:
    font = instantiateVariableFont(TTFont(os.path.join(src, f)), axes)
    name = font['name']
    for rid in (16, 17, 21, 22, 25):
        name.removeNames(nameID=rid)
    ps = (fam + '-' + style).replace(' ', '')
    for nid, val in ((1, fam), (2, style), (3, ps + ';HA'), (4, fam + ' ' + style if style != 'Regular' else fam), (6, ps)):
        name.setName(val, nid, 3, 1, 0x409)
        name.setName(val, nid, 1, 0, 0)
    bold, ital = 'Bold' in style, 'Italic' in style
    os2 = font['OS/2']
    os2.usWeightClass = 700 if bold else 400
    os2.fsSelection = (os2.fsSelection & ~0b1100001) | (0x20 if bold else 0) | (0x01 if ital else 0) | (0x40 if not (bold or ital) else 0)
    font['head'].macStyle = (1 if bold else 0) | (2 if ital else 0)
    if 'STAT' in font:
        del font['STAT']
    font.save(os.path.join(out, ps + '.ttf'))
    print(ps)
