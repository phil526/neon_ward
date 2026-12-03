#!/usr/bin/env python3
"""Move the anchor of flying frames to the middle of the body: center_anchor.py NAME 0,1,2,3,4,5,7"""
import json, sys
p = f'assets/sprites/{sys.argv[1]}.json'; j = json.load(open(p))
for i in [int(v) for v in sys.argv[2].split(',')]: f = j['frames'][i]; f[5] = round(f[3] / 2)
json.dump(j, open(p, 'w')); print(sys.argv[1], [f[5] for f in j['frames']])
