#!/usr/bin/env python3
"""plate.py RAW NAME TOP [DEST]: cut a 2:1 band (full width, starting TOP px down) out of a 1536x1024 ChatGPT
painting and save it as a 1083x540 stage plate in assets/ext/bg/NAME.jpg (stage packs) or DEST/NAME.jpg."""
import sys
from PIL import Image
src, name, top = sys.argv[1], sys.argv[2], int(sys.argv[3]); dest = sys.argv[4] if len(sys.argv) > 4 else 'assets/ext/bg'
im = Image.open(src).convert('RGB'); w = im.width; h = w // 2
c = im.crop((0, top, w, top + h)).resize((1083, 540), Image.LANCZOS)
c.save(f'{dest}/{name}.jpg', quality=88); print(name, 'floor line at plate y =', '(raw y - top) * 540 /', h)
