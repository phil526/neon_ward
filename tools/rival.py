#!/usr/bin/env python3
"""Build the finale's rival sheets (the other hero as an enemy / partner) from the heroes' own frames.
usage: rival.py  -> assets/ext/sprites/rival_ren.{png,json}, rival_kyo.{png,json}
Layout (enemy order): 0 idle, 1 walk, 2 wind, 3 atk, 4 hurt, 5 air, 6 down, 7 getup, then 8 jump, 9 kick, 10 land. Faces right."""
import json, os
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PICK = [('idle', 0), ('walk', 2), ('heavy', 0), ('heavy', 1), ('hg', 0), ('hg', 1), ('hg', 2), ('hg', 3), ('idle', 5), ('heavy', 4), ('idle', 6)]
for who in ('ren', 'kyo'):
    crops, frames, x = [], [], 0
    for sheet, i in PICK:
        d = json.load(open(f'{ROOT}/assets/sprites/{who}_{sheet}.json')); im = Image.open(f'{ROOT}/assets/sprites/{who}_{sheet}.png').convert('RGBA')
        f = d['frames'][i]; crops.append((im.crop((f[0], f[1], f[0] + f[2], f[1] + f[3])), f))
    W = sum(c.width + 2 for c, _ in crops); H = max(c.height for c, _ in crops)
    out = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    for c, f in crops:
        out.paste(c, (x, 0)); frames.append([x, 0, f[2], f[3], f[4], f[5]]); x += c.width + 2
    out.save(f'{ROOT}/assets/ext/sprites/rival_{who}.png', optimize=True)
    json.dump({'frames': frames, 'scale': 1}, open(f'{ROOT}/assets/ext/sprites/rival_{who}.json', 'w'))
    print(who, out.size)
