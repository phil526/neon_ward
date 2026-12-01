#!/usr/bin/env python3
"""env.py FILE...: print a 20 ms RMS envelope of each sound (one char per 20 ms) to pick cut points."""
import sys, subprocess, numpy as np
for f in sys.argv[1:]:
    raw = subprocess.run(['ffmpeg', '-v', 'quiet', '-i', f, '-ac', '1', '-ar', '22050', '-f', 's16le', '-'], capture_output=True).stdout
    x = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
    w = 441; n = len(x) // w; r = np.sqrt((x[:n * w].reshape(n, w) ** 2).mean(1)); db = 20 * np.log10(r + 1e-6)
    s = ''.join(' .:-=+*#%@'[min(9, max(0, int((d + 54) / 6)))] for d in db)
    print(f'{f.split("/")[-1]:14s}|{s}|')
