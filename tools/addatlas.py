#!/usr/bin/env python3
"""add an atlas: addatlas.py file_stem key faceRight(true|false) -> placeholder sprite + import + A entry"""
import sys, json, os, re
from PIL import Image
stem, key, fr = sys.argv[1], sys.argv[2], sys.argv[3]
png = f'assets/sprites/{stem}.png'; js = f'assets/sprites/{stem}.json'
if not os.path.exists(png): Image.new('RGBA', (1, 1)).save(png); json.dump({'frames': []}, open(js, 'w'))
p = 'src/assets.ts'; s = open(p).read()
if f"'../assets/sprites/{stem}.png'" not in s:
    imp = f"import {key}P from '../assets/sprites/{stem}.png'; import {key}J from '../assets/sprites/{stem}.json';\n"
    s = s.replace("export interface Atlas", imp + "export interface Atlas", 1)
    s = s.replace("export const A = {\n", f"export const A = {{\n  {key}: atlas({key}P, {key}J, {fr}),\n", 1)
    open(p, 'w').write(s)
print('ok', key)
