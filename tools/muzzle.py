# Finds the barrel tip of each gun frame: the right-most opaque pixel in the shoulder band.
import json, sys
from PIL import Image
n = sys.argv[1]
d = json.load(open(f'assets/sprites/{n}.json')); im = Image.open(f'assets/sprites/{n}.png').convert('RGBA')
for k, (x, y, w, h, ax, ay) in enumerate(d['frames']):
    fr = im.crop((x, y, x + w, y + h)); px = fr.load(); best = None
    for yy in range(int(h * 0.15), int(h * 0.45)):
        for xx in range(w - 1, -1, -1):
            if px[xx, yy][3] > 128:
                if best is None or xx > best[0]: best = (xx, yy)
                break
    print(k, 'tip dx', best[0] - ax, 'dy', best[1] - ay)
