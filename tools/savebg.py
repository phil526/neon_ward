#!/usr/bin/env python3
"""savebg.py SCREENSHOT NAME [HEIGHT]: crop a ChatGPT image screenshot (letterboxed 1368x743) to assets/bg/NAME.jpg."""
import sys
from PIL import Image
src, name = sys.argv[1], sys.argv[2]; h = int(sys.argv[3]) if len(sys.argv) > 3 else 540
im = Image.open(src).convert('RGB'); c = im.crop((4, 32, 1364, 710))
c = c.resize((round(c.width * h / c.height), h), Image.LANCZOS); c.save(f'assets/bg/{name}.jpg', quality=88); print(name, c.size)
