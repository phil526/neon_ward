#!/usr/bin/env python3
"""segs.py FILE...: list the voiced segments (start-end s) split by gaps of 150 ms below -42 dB."""
import sys, subprocess, numpy as np
def load(f, sr=22050):
    raw = subprocess.run(['ffmpeg', '-v', 'quiet', '-i', f, '-ac', '1', '-ar', str(sr), '-f', 's16le', '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.int16).astype(np.float32) / 32768
def segs(x, sr=22050, thr=-42, gap=0.15):
    w = int(sr * 0.01); n = len(x) // w; db = 20 * np.log10(np.sqrt((x[:n * w].reshape(n, w) ** 2).mean(1)) + 1e-6)
    on = db > thr; out = []; i = 0
    while i < n:
        if on[i]:
            j = i; last = i
            while j < n and (on[j] or j - last < gap * 100):
                if on[j]: last = j
                j += 1
            out.append((i / 100, (last + 1) / 100)); i = j
        else: i += 1
    return out
if __name__ == '__main__':
    for f in sys.argv[1:]: print(f.split('/')[-1], [f'{a:.2f}-{b:.2f}' for a, b in segs(load(f))])
