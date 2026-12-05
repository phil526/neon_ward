#!/usr/bin/env python3
"""still.py RAW NAME W H NATW NATH [FY] [FX]: a stitched ChatGPT capture (shown stretched at 1536x1024) put back to its real
shape NATW x NATH, centre-cropped to W:H (FY = where the crop sits vertically, 0 top .. 1 bottom) and saved as
assets/ext/bg/NAME.jpg at W x H (FX likewise horizontally; cutscene stills, boss portraits)."""
import sys
from PIL import Image
src, name, W, H, nw, nh = sys.argv[1], sys.argv[2], *map(int, sys.argv[3:7]); fy = float(sys.argv[7]) if len(sys.argv) > 7 else 0.5
fx = float(sys.argv[8]) if len(sys.argv) > 8 else 0.5
im = Image.open(src).convert('RGB').resize((nw, nh), Image.LANCZOS)
if nw / nh > W / H: cw, ch = round(nh * W / H), nh
else: cw, ch = nw, round(nw * H / W)
x0, y0 = round((nw - cw) * fx), round((nh - ch) * fy)
im.crop((x0, y0, x0 + cw, y0 + ch)).resize((W, H), Image.LANCZOS).save(f'assets/ext/bg/{name}.jpg', quality=88); print(name, (cw, ch), '->', (W, H))
