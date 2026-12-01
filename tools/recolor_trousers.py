# brown trousers -> charcoal, to match the brute's first sheet
import sys, colorsys
from PIL import Image
p = f'assets/sprites/{sys.argv[1]}.png'; im = Image.open(p).convert('RGBA'); px = im.load()
for y in range(im.height):
    for x in range(im.width):
        r, g, b, a = px[x, y]
        if a == 0: continue
        h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255); hd = h * 360
        if (hd < 40 or hd > 335) and 0.12 < s < 0.6 and v < 0.5:
            r2, g2, b2 = colorsys.hsv_to_rgb(0.62, s * 0.3, v * 0.7); px[x, y] = (int(r2 * 255), int(g2 * 255), int(b2 * 255), a)
im.save(p)
