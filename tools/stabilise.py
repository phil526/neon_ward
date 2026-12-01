#!/usr/bin/env python3
"""Steady a walk/run atlas: line every frame up on the torso (head to hips) instead of the feet bounding box,
so the body glides and only the legs move. usage: stabilise.py NAME [top_frac=0.12] [bot_frac=0.5]"""
import sys, json, os
import numpy as np
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
name = sys.argv[1]; t0 = float(sys.argv[2]) if len(sys.argv) > 2 else 0.12; t1 = float(sys.argv[3]) if len(sys.argv) > 3 else 0.5
jp = f'{ROOT}/assets/sprites/{name}.json'; d = json.load(open(jp)); fr = d['frames']
im = np.asarray(Image.open(f'{ROOT}/assets/sprites/{name}.png').convert('RGBA'))[..., 3] > 128
cxs = []
for x, y, w, h, ax, ay in fr:
    m = im[y:y + h, x:x + w]; ys = np.nonzero(m.any(1))[0]; top = ys.min(); bot = ys.max()
    band = m[int(top + (bot - top) * t0):int(top + (bot - top) * t1)]
    xs = np.nonzero(band)[1]; cxs.append(float(np.median(xs)))
off = float(np.median([f[4] - c for f, c in zip(fr, cxs)]))
for f, c in zip(fr, cxs): print(name, 'anchor', f[4], '->', round(c + off)); f[4] = int(round(c + off)); f[5] = f[3]
json.dump(d, open(jp, 'w'))
