#!/usr/bin/env python3
"""fxcut.py: cut the Higgsfield takes in assets/audio/raw into short 16-bit-style samples and write src/recs.ts.
Each cut: name: (raw file, start s, end s, gain). Band-limited to 16 kHz (SNES-like), soft-clipped for punch,
peak-normalised, faded out, encoded as 22 kHz mono MP3 and embedded as base64 (artifact CSP forbids data: fetches)."""
import sys, subprocess, base64, os, numpy as np
sys.path.insert(0, os.path.dirname(__file__)); from segs import load
SR = 16000
CUTS = {
  # impacts
  'r_hit': ('punchH', 0.575, 0.86, 1.0), 'r_hit2': ('kick', 1.645, 1.95, 1.0), 'r_kick': ('kick', 0.015, 0.36, 1.0),
  'r_hitH': ('punchL', 0.06, 0.46, 1.0), 'r_hitH2': ('kick', 1.095, 1.45, 1.0), 'r_boom': ('upper', 0.0, 0.8, 1.0),
  'r_slam': ('slam', 0.0, 0.65, 1.0), 'r_blade': ('blade', 0.95, 1.6, 0.9), 'r_magnum': ('magnum', 0.54, 1.3, 1.0),
  'r_block': ('block', 0.0, 0.35, 0.9), 'r_ko': ('ko', 0.0, 1.6, 1.0), 'r_rifle': ('rifle', 0.0, 0.16, 0.8),
  # Ren
  'ren_a1': ('v_ren1', 0.12, 0.49, 1), 'ren_a2': ('v_ren1', 0.88, 1.27, 1), 'ren_a3': ('v_ren1', 1.63, 2.13, 1), 'ren_a4': ('v_ren1', 2.54, 3.08, 1), 'ren_take': ('v_ren1', 3.34, 4.16, 1),
  'ren_kiai': ('v_ren2', 0.10, 1.19, 1), 'ren_rise': ('v_ren2', 1.28, 2.75, 1), 'ren_end': ('v_ren2', 3.08, 4.44, 1), 'ren_hell': ('v_ren2', 4.72, 5.64, 1),
  'ren_h1': ('v_ren3', 0.12, 1.11, 1), 'ren_h2': ('v_ren3', 1.33, 2.06, 1), 'ren_h3': ('v_ren3', 2.38, 3.08, 1), 'ren_die': ('v_ren3', 3.33, 4.84, 1),
  # Kyoko (v69, Philip 6 Dec: classic OVA heroine, urgent, Japanese words mixed in; voice Roxie)
  'kyo_a1': ('v_kyoR1', 0.02, 0.52, 1), 'kyo_a2': ('v_kyoR1', 1.39, 2.0, 1), 'kyo_a3': ('v_kyoR1', 2.97, 3.49, 1), 'kyo_a4': ('v_kyoR1', 4.27, 5.06, 1), 'kyo_osoi': ('v_kyoR1', 5.76, 6.48, 1), 'kyo_slow': ('v_kyoR1', 7.06, 7.87, 1), 'kyo_ikuzo': ('v_kyoR1', 8.82, 9.52, 1), 'kyo_take': ('v_kyoR1', 9.99, 10.86, 1), 'kyo_kiai': ('v_kyoR2', 0.02, 1.03, 1), 'kyo_rise': ('v_kyoR2', 1.48, 2.31, 1), 'kyo_rise2': ('v_kyoR2', 2.94, 3.74, 1), 'kyo_exo': ('v_kyoR2', 4.56, 6.69, 1), 'kyo_gone': ('v_kyoR2', 7.44, 9.9, 1), 'kyo_h1': ('v_kyoR3', 0.04, 0.51, 1), 'kyo_h2': ('v_kyoR3', 1.0, 1.71, 1), 'kyo_h3': ('v_kyoR3', 2.28, 3.36, 1), 'kyo_die': ('v_kyoR3', 3.93, 6.14, 1),
  # thugs
  # the possessed (v26): no words, monstrous grunts, snarls, shrieks, death rattles, claw swipes and wet hits
  'z_hurt1': ('z_pain1', 0.45, 0.78, 1), 'z_hurt2': ('z_pain1', 1.20, 1.68, 1), 'z_hurt3': ('z_pain1', 2.03, 2.38, 1),
  'z_hurt4': ('z_pain2', 0.00, 0.55, 1), 'z_hurt5': ('z_pain2', 0.62, 1.20, 1), 'z_hurt6': ('z_snarl', 0.00, 0.55, 1),
  'z_die1': ('z_die1', 0.33, 2.62, 1), 'z_die2': ('z_die2', 0.00, 2.12, 1),
  'z_call': ('z_horde', 0.00, 1.70, 1), 'z_call2': ('z_roar', 0.05, 1.60, 1), 'z_growl': ('z_growl', 1.62, 3.10, 1), 'z_snarl': ('z_snarl', 0.00, 1.33, 1), 'z_roar': ('z_roar', 1.60, 2.80, 1),
  'z_swipe1': ('z_swipe', 0.02, 0.56, 1), 'z_swipe2': ('z_swipe', 1.15, 1.45, 1), 'z_swipe3': ('z_swipe', 2.43, 2.70, 1), 'z_rake': ('z_rake', 0.35, 1.00, 1),
  'r_zhit1': ('z_flesh', 0.00, 0.32, 1), 'r_zhit2': ('z_flesh', 0.46, 1.00, 1), 'r_zhit3': ('z_flesh', 1.25, 1.90, 1), 'r_zbite': ('z_bite', 0.15, 0.62, 1),
  # bosses: laugh, taunt, attack shout, death
  'baron_laugh': ('v_baron', 0.08, 2.36, 1), 'baron_taunt': ('v_baron', 3.10, 5.90, 1), 'baron_atk': ('v_baron', 6.67, 8.28, 1), 'baron_die': ('v_baron', 9.09, 10.76, 1),
  'abbot_taunt': ('v_abbot', 0.19, 1.32, 1), 'abbot_atk': ('v_abbot', 2.48, 3.79, 1), 'abbot_laugh': ('v_abbot', 4.32, 6.12, 1), 'abbot_die': ('v_abbot', 7.20, 8.65, 1),
  'kagami_laugh': ('v_kagami', 0.10, 1.28, 1), 'kagami_taunt': ('v_kagami', 1.92, 3.55, 1), 'kagami_atk': ('v_kagami', 4.30, 5.00, 1), 'kagami_die': ('v_kagami', 5.82, 6.73, 1),
  'fox_laugh': ('v_fox', 0.07, 1.21, 1), 'fox_taunt': ('v_fox', 2.35, 4.43, 1), 'fox_atk': ('v_fox', 5.23, 6.88, 1), 'fox_die': ('v_fox', 7.96, 9.58, 1),
}
RAW = 'assets/audio/raw'; OUT = 'assets/audio/fx'; os.makedirs(OUT, exist_ok=True)
cache = {}
lines = ['// Recorded hits and voices (Higgsfield takes, cut and crushed by tools/fxcut.py). Base64 MP3, decoded at start-up.', 'export const RECS: Record<string, string> = {']
total = 0
for name, (src, a, b, g) in CUTS.items():
    p = f'{RAW}/{src}.mp3'
    if not os.path.exists(p): continue
    if src not in cache: cache[src] = load(p, SR)
    x = cache[src][int(max(0, a - 0.005) * SR):int(b * SR)].copy()
    if len(x) < 100: continue
    voice = '_' in name and not name.startswith('r_')
    x = x - x.mean()
    x = x / (np.abs(x).max() + 1e-9)
    drive = 1.6 if voice else 2.4                       # soft clip: the crunchy arcade punch
    x = np.tanh(x * drive) / np.tanh(drive)
    x = np.round(x * 2047) / 2047                       # 12-bit steps, a touch of sampler grit
    n = len(x); f = min(int(0.04 * SR), n // 3); x[-f:] *= np.linspace(1, 0, f) ** 2; x[:40] *= np.linspace(0, 1, 40)
    x *= 0.89 * g
    pcm = (x * 32767).astype(np.int16).tobytes()
    o = f'{OUT}/{name}.mp3'
    subprocess.run(['ffmpeg', '-v', 'quiet', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-ar', '22050', '-b:a', '48k', o], input=pcm, check=True)
    d = open(o, 'rb').read(); total += len(d)
    lines.append(f"  {name}: '{base64.b64encode(d).decode()}',")
lines.append('};')
open('src/recs.ts', 'w').write('\n'.join(lines) + '\n')
print(len(lines) - 3, 'sounds', total // 1024, 'KB')
