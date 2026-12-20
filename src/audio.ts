// All sound is synthesised with Web Audio: heavy hits, guns, a dark synth score. Menu sounds are PALAX's tick + three bells.
import { CHIMES, SR as CHIME_SR } from './chimes';
import { RECS } from './recs';
let ac: AudioContext | null = null; let master: GainNode; let recMus: GainNode | null = null; let sfxBus: GainNode; let musBus: GainNode; let noiseBuf: AudioBuffer; let verb: ConvolverNode; let dly: DelayNode; let dlyIn: GainNode; let crunch: WaveShaperNode;
const chime: Record<string, AudioBuffer> = {};
// recorded hits and voices (base64 MP3 in recs.ts), decoded once the audio is unlocked
const rec: Record<string, AudioBuffer> = {};
function decodeRecs() {
  for (const [k, b64] of Object.entries(RECS)) {
    const bin = atob(b64); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    try { const pr = ac!.decodeAudioData(u.buffer, (b) => { rec[k] = b; }, () => { /* keep the synth */ }); if (pr && (pr as Promise<AudioBuffer>).catch) (pr as Promise<AudioBuffer>).catch(() => { /* */ }); } catch { /* */ }
  }
}
export const recCount = () => Object.keys(rec).length;
function play(name: string, v = 1, rate = 1, bus: AudioNode = sfxBus, delay = 0): boolean {
  const b = rec[name]; if (!b || !ac) return false;
  const s = ac.createBufferSource(); s.buffer = b; s.playbackRate.value = rate; const g = ac.createGain(); g.gain.value = v; s.connect(g); g.connect(bus); s.start(ac.currentTime + delay); return true;
}
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
export const vol = { sfx: 0.85, music: 0.5 };

export const audioOn = () => !!ac && ac.state === 'running';
export function unlock() {
  if (!ac) {
    const C = (window.AudioContext || (window as any).webkitAudioContext); if (!C) return;
    ac = new C(); master = ac.createGain(); master.gain.value = 0.9;
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; master.connect(comp); comp.connect(ac.destination);
    sfxBus = ac.createGain(); sfxBus.gain.value = vol.sfx; sfxBus.connect(master);
    musBus = ac.createGain(); musBus.gain.value = vol.music;
    recMus = ac.createGain(); recMus.gain.value = vol.music * REC_MUS; recMus.connect(master);
    // the 16-bit console sound: a gentle bit-step crusher and the sampler's soft top end
    const crush = ac.createWaveShaper(); const cc = new Float32Array(2048); for (let i = 0; i < 2048; i++) { const x = i / 1023.5 - 1; cc[i] = Math.round(x * 80) / 80; } crush.curve = cc;
    const mlp = ac.createBiquadFilter(); mlp.type = 'lowpass'; mlp.frequency.value = 9000; mlp.Q.value = 0.5; musBus.connect(crush); crush.connect(mlp); mlp.connect(master);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // small dark room reverb for the score
    verb = ac.createConvolver(); const len = ac.sampleRate * 1.6; const ir = ac.createBuffer(2, len, ac.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const x = ir.getChannelData(ch); for (let i = 0; i < len; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
    verb.buffer = ir; const vg = ac.createGain(); vg.gain.value = 0.25; verb.connect(vg); vg.connect(musBus);
    // dotted-eighth echo for the sax lead (an 80s OVA staple)
    dlyIn = ac.createGain(); dlyIn.gain.value = 1; dly = ac.createDelay(1.5); dly.delayTime.value = 0.45; const fb = ac.createGain(); fb.gain.value = 0.34; const dlp = ac.createBiquadFilter(); dlp.type = 'lowpass'; dlp.frequency.value = 2600;
    dlyIn.connect(dly); dly.connect(dlp); dlp.connect(fb); fb.connect(dly); const dOut = ac.createGain(); dOut.gain.value = 0.32; dlp.connect(dOut); dOut.connect(musBus);
    // a touch of drive on the hits: the crunchy 90s arcade punch
    crunch = ac.createWaveShaper(); const cv = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; cv[i] = Math.tanh(x * 2.6) / Math.tanh(2.6); } crunch.curve = cv; crunch.oversample = '2x';
    const cg = ac.createGain(); cg.gain.value = 0.8; crunch.connect(cg); cg.connect(sfxBus);
    decodeRecs();
    for (const [k, f] of Object.entries(CHIMES)) { const b = f(); const ab = ac.createBuffer(1, b.length, CHIME_SR); ab.getChannelData(0).set(b); chime[k] = ab; }
  }
  if (ac.state === 'suspended') ac.resume();
  if (song && MFILE[song] && !musFail) startFile(song);
}
['pointerdown', 'keydown', 'touchend'].forEach((ev) => addEventListener(ev, unlock, { passive: true }));
setInterval(() => { try { if (!ac && navigator.getGamepads && [...((globalThis as typeof globalThis & { TrocaderoPad?: { read(): ReturnType<Navigator['getGamepads']> } }).TrocaderoPad?.read() ?? navigator.getGamepads())].some((g) => g && g.buttons.some((b) => b.pressed))) unlock(); } catch { /* */ } }, 300);
export function setVolumes(s: number, m: number) { vol.sfx = s; vol.music = m; if (ac) { sfxBus.gain.value = s; musBus.gain.value = m; if (recMus) recMus.gain.value = m * REC_MUS; } }

function env(g: GainNode, t: number, a: number, peak: number, dcy: number) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dcy); }
function noise(t: number, dur: number, f: number, q: number, peak: number, type: BiquadFilterType = 'bandpass', fEnd?: number, bus: AudioNode = sfxBus) {
  const s = ac!.createBufferSource(); s.buffer = noiseBuf; const fl = ac!.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t); if (fEnd) fl.frequency.exponentialRampToValueAtTime(fEnd, t + dur); fl.Q.value = q;
  const g = ac!.createGain(); env(g, t, 0.002, peak, dur); s.connect(fl); fl.connect(g); g.connect(bus); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
}
function tone(t: number, dur: number, f0: number, f1: number, peak: number, type: OscillatorType = 'sine', bus: AudioNode = sfxBus, a = 0.003) {
  const o = ac!.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  const g = ac!.createGain(); env(g, t, a, peak, dur); o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.05);
}
const last: Record<string, number> = {};
// BLACK SUN's collapse: every sound cuts out for a beat, then comes back hard on the burst
export function hush(on: boolean) { if (!ac) return; const g = master.gain, now = ac.currentTime; g.cancelScheduledValues(now); if (on) { g.setValueAtTime(g.value, now); g.linearRampToValueAtTime(0.0001, now + 0.04); } else g.setValueAtTime(0.9, now); }
export function sfx(name: string) {
  if (!ac || ac.state !== 'running') return;
  const t = ac.currentTime; if (last[name] && t - last[name] < 0.03) return; last[name] = t;
  const r = 0.9 + Math.random() * 0.2;
  // recorded impacts first (16-bit crunch baked in), with a thin synth click on top for the arcade snap
  switch (name) {
    case 'hit': if (play(pick(['r_hit', 'r_hit2', 'r_kick']), 0.95, r)) { tone(t, 0.03, 620 * r, 240, 0.12, 'square'); return; } break;
    case 'hitH': if (play(pick(['r_hitH', 'r_hitH2']), 1.1, r * 0.95)) { tone(t, 0.18, 120 * r, 36, 0.6, 'sine', crunch); tone(t, 0.05, 980, 260, 0.14, 'square'); return; } break;
    case 'wall': if (play('r_slam', 1.1, 0.9)) { tone(t, 0.25, 90, 35, 0.6); return; } break;
    case 'slam': if (play('r_slam', 1.2, 0.85)) { tone(t, 0.4, 70, 28, 0.7); return; } break;
    case 'thud': if (play('r_slam', 0.55, 1.25 * r)) return; break;
    case 'blade': if (play('r_blade', 0.9, r)) { tone(t, 0.4, 2600 * r, 3100, 0.06, 'triangle'); return; } break;
    case 'magnum': if (play('r_magnum', 1.15, 0.95 + Math.random() * 0.1)) { tone(t, 0.3, 90, 30, 0.6); return; } break;
    case 'rifle': if (play('r_rifle', 0.75, 0.9 + Math.random() * 0.25)) return; break;
    case 'boom': if (play('r_ko', 1.1, 1)) { tone(t, 0.6, 60, 25, 0.6); return; } break;
    case 'bossDie': play('r_ko', 1.2, 0.8); break;
    case 'block': if (play('r_block', 0.9, r)) return; break;
    case 'upper': if (play('r_boom', 1, r)) return; break;
    // the possessed: growls and snarls when they turn on you, claw whooshes, and wet, vicious hits when they land
    case 'growl': if (t - (last.zg ?? 0) < 0.5) return; last.zg = t; if (play(pick(['z_growl', 'z_snarl', 'z_roar', 'z_growl']), 0.7, r * 0.92)) return; break;
    case 'eswing': if (play(pick(['z_swipe1', 'z_swipe2', 'z_swipe3', 'z_rake']), 0.85, r)) return; noise(t, 0.14, 1800 * r, 1.3, 0.3, 'bandpass', 500); return;
    case 'hurt': if (play(pick(['r_zhit1', 'r_zhit2', 'r_zhit3']), 1.15, r * 0.9)) { tone(t, 0.16, 110 * r, 40, 0.55, 'sine', crunch); return; } break;
    case 'bite': if (play('r_zbite', 1.1, r)) return; tone(t, 0.1, 300, 120, 0.4, 'sawtooth'); return;
  }
  switch (name) {
    case 'blade': noise(t, 0.12, 5200 * r, 3, 0.35, 'bandpass', 2500); tone(t, 0.5, 2600 * r, 3100, 0.12, 'triangle'); tone(t + 0.01, 0.45, 3900 * r, 4300, 0.07, 'triangle'); break;
    case 'sheathe': noise(t, 0.18, 3000, 4, 0.25, 'bandpass', 1500); tone(t + 0.2, 0.05, 1500, 1300, 0.35, 'square'); tone(t + 0.22, 0.12, 900, 700, 0.25, 'triangle'); break;
    case 'seal': tone(t, 0.9, 330, 660, 0.25, 'triangle'); tone(t, 0.9, 495, 990, 0.18, 'triangle'); noise(t, 0.9, 2200, 3, 0.2, 'bandpass', 5000); break;
    case 'swing': noise(t, 0.08, 2600 * r, 1.6, 0.2, 'bandpass', 900); break;
    case 'swingH': noise(t, 0.18, 1600 * r, 1.3, 0.32, 'bandpass', 380); tone(t, 0.16, 220, 120, 0.06, 'sawtooth'); break;
    case 'hit': tone(t, 0.09, 170 * r, 55, 0.9, 'sine', crunch); noise(t, 0.05, 2400, 0.8, 0.6, 'bandpass', 900, crunch); noise(t, 0.012, 7000, 1, 0.45, 'highpass'); tone(t, 0.03, 620 * r, 240, 0.22, 'square'); break;
    case 'hitH': tone(t, 0.2, 130 * r, 36, 1, 'sine', crunch); noise(t, 0.14, 1500, 0.7, 0.85, 'bandpass', 380, crunch); noise(t, 0.015, 8000, 1, 0.5, 'highpass'); tone(t, 0.06, 980, 260, 0.28, 'square'); noise(t + 0.01, 0.35, 900, 0.6, 0.18, 'bandpass', 300, verb); break;
    case 'wall': tone(t, 0.25, 90, 35, 1); noise(t, 0.3, 900, 0.6, 0.7, 'lowpass', 200); noise(t + 0.02, 0.2, 3000, 2, 0.25, 'bandpass'); break;
    case 'thud': tone(t, 0.18, 80 * r, 35, 0.8); noise(t, 0.12, 400, 0.8, 0.4, 'lowpass'); break;
    case 'slam': tone(t, 0.5, 70, 28, 1); noise(t, 0.5, 600, 0.5, 0.8, 'lowpass', 80); tone(t, 0.3, 880, 1760, 0.12, 'triangle'); break;
    case 'rifle': noise(t, 0.09, 2400 * r, 0.7, 0.7, 'bandpass', 600); tone(t, 0.07, 150, 50, 0.7); noise(t, 0.02, 7000, 1, 0.3, 'highpass'); break;
    case 'pistol': noise(t, 0.14, 2000 * r, 0.6, 0.85, 'bandpass', 400); tone(t, 0.1, 180, 45, 0.85); break;
    case 'pistolE': noise(t, 0.12, 1700 * r, 0.6, 0.6, 'bandpass', 400); tone(t, 0.09, 160, 45, 0.6); break;
    case 'bullet': noise(t, 0.04, 3000 * r, 2, 0.25, 'bandpass'); tone(t, 0.04, 260, 120, 0.3); break;
    case 'empty': tone(t, 0.03, 1800, 1500, 0.3, 'square'); tone(t + 0.06, 0.03, 1500, 1200, 0.25, 'square'); break;
    case 'clank': tone(t, 0.12, 1300 * r, 1100, 0.25, 'triangle'); tone(t, 0.1, 2300 * r, 2000, 0.12, 'triangle'); break;
    case 'gunOut': tone(t, 0.35, 400, 1600, 0.2, 'sawtooth'); noise(t, 0.3, 3000, 2, 0.2, 'bandpass', 6000); break;
    case 'pickup': tone(t, 0.05, 900, 900, 0.35, 'square'); tone(t + 0.05, 0.08, 1350, 1350, 0.3, 'square'); noise(t, 0.08, 2500, 3, 0.3); break;
    case 'eat': tone(t, 0.08, 660, 660, 0.3, 'triangle'); tone(t + 0.08, 0.08, 880, 880, 0.3, 'triangle'); tone(t + 0.16, 0.14, 1320, 1320, 0.3, 'triangle'); break;
    case 'wood': noise(t, 0.08, 900 * r, 2, 0.5, 'bandpass'); tone(t, 0.06, 220, 140, 0.4, 'triangle'); break;
    case 'crate': noise(t, 0.25, 1200, 1, 0.8, 'bandpass', 300); for (let i = 0; i < 5; i++) noise(t + i * 0.03, 0.04, 2000 + i * 300, 3, 0.3); break;
    case 'boom': tone(t, 0.8, 60, 25, 1); noise(t, 0.9, 900, 0.4, 1, 'lowpass', 60); noise(t, 0.2, 4000, 0.5, 0.4, 'highpass'); break;
    case 'burn': noise(t, 0.6, 500, 0.7, 0.55, 'bandpass', 2500); tone(t, 0.5, 120, 50, 0.3, 'sawtooth'); break;
    case 'hurt': tone(t, 0.14, 220, 90, 0.6, 'sawtooth'); noise(t, 0.08, 1500, 1, 0.5); break;
    case 'jump': noise(t, 0.1, 900, 1, 0.18, 'bandpass', 2400); break;
    case 'land': noise(t, 0.07, 500, 1, 0.25, 'lowpass'); break;
    case 'growl': tone(t, 0.3, 90 * r, 70, 0.18, 'sawtooth'); noise(t, 0.3, 300, 3, 0.15); break;
    case 'go': tone(t, 0.08, 880, 880, 0.25, 'square'); tone(t + 0.12, 0.08, 880, 880, 0.25, 'square'); break;
    case 'door': noise(t, 0.4, 700, 1, 0.5, 'bandpass', 200); tone(t, 0.3, 140, 60, 0.6); break;
    case 'step': noise(t, 0.06, 600, 1, 0.3); break;
    case 'warn': for (let i = 0; i < 3; i++) tone(t + i * 0.16, 0.1, 1200, 1200, 0.25, 'square'); break;
    case 'bell': tone(t, 0.22, 880, 880, 0.22, 'square'); tone(t, 0.22, 1320, 1320, 0.1, 'square'); tone(t + 0.25, 0.22, 784, 784, 0.2, 'square'); break;
    case 'horn': tone(t, 1.0, 220, 205, 0.4, 'sawtooth'); tone(t, 1.0, 277, 262, 0.3, 'sawtooth'); tone(t, 1.0, 330, 315, 0.22, 'square'); break;
    case 'ding': tone(t, 0.7, 1318, 1318, 0.2, 'sine'); tone(t + 0.32, 1.0, 1046, 1046, 0.2, 'sine'); break;
    case 'glint': tone(t, 0.12, 2400, 3600, 0.18, 'square'); tone(t + 0.05, 0.2, 3600, 3000, 0.1, 'triangle'); break;
    case 'chime': tone(t, 0.3, 988, 988, 0.22, 'triangle'); tone(t + 0.3, 0.45, 784, 784, 0.22, 'triangle'); break;
    case 'summon': tone(t, 0.8, 50, 200, 0.5, 'sawtooth'); noise(t, 0.8, 300, 2, 0.4, 'bandpass', 3000); break;
    case 'bossDie': tone(t, 2, 200, 30, 0.8, 'sawtooth'); noise(t, 2, 1500, 0.5, 0.8, 'bandpass', 100); break;
    case 'over': tone(t, 1.2, 220, 55, 0.5, 'triangle'); break;
    case 'engine': tone(t, 1.6, 45, 70, 0.35, 'sawtooth', sfxBus, 0.4); noise(t, 1.6, 180, 2, 0.3, 'lowpass'); break;
    case 'magnum': tone(t, 0.5, 90, 30, 1); noise(t, 0.35, 2600, 0.5, 1, 'bandpass', 300); noise(t, 0.9, 1200, 0.5, 0.35, 'bandpass', 200, verb); tone(t, 0.08, 1600, 400, 0.4, 'square'); break;
    case 'whoosh': noise(t, 1.3, 300, 0.7, 0.9, 'lowpass', 2400); noise(t + 0.2, 0.9, 1800, 1.5, 0.35, 'bandpass', 600); tone(t, 1.2, 330, 300, 0.12, 'sawtooth'); tone(t, 1.2, 415, 380, 0.1, 'sawtooth'); break;
    case 'burst': noise(t, 0.7, 2600, 0.6, 0.6, 'bandpass', 500); tone(t, 0.5, 90, 50, 0.4); break;
    case 'can': tone(t, 0.05, 2400 * r, 2200, 0.18, 'triangle'); tone(t + 0.07, 0.04, 2700 * r, 2600, 0.1, 'triangle'); break;
    case 'bossRoar': tone(t, 1.1, 90, 55, 0.7, 'sawtooth', crunch); tone(t, 1.1, 93, 50, 0.5, 'square', crunch); noise(t, 1.1, 500, 1.5, 0.6, 'bandpass', 200); noise(t, 1.4, 700, 0.8, 0.3, 'bandpass', 200, verb); break;
    case 'whistle': tone(t, 0.9, 2200, 2600, 0.22, 'square'); tone(t, 0.9, 2900, 3300, 0.12, 'square'); tone(t + 0.05, 0.9, 1400, 900, 0.3, 'sawtooth', crunch); noise(t, 0.8, 4000, 4, 0.3, 'bandpass', 2000); break;
    case 'brake': noise(t, 1.4, 3500, 8, 0.5, 'bandpass', 2200); tone(t, 1.4, 1850, 1500, 0.15, 'sawtooth'); tone(t, 1.4, 2470, 2100, 0.1, 'square'); noise(t, 1.2, 300, 0.8, 0.5, 'lowpass', 100); break;
    case 'glass': for (let i = 0; i < 10; i++) tone(t + i * 0.025, 0.12, 2800 + Math.random() * 3000, 2000, 0.12, 'triangle'); noise(t, 0.5, 6000, 1, 0.5, 'highpass'); break;
    case 'jackpot': [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(t + i * 0.07, 0.16, f, f, 0.16, 'square')); tone(t + 0.45, 0.5, 2093, 2093, 0.12, 'triangle'); break;
    case 'balls': for (let i = 0; i < 14; i++) tone(t + i * 0.035 + Math.random() * 0.02, 0.05, 3000 + Math.random() * 2500, 2600, 0.07, 'triangle'); noise(t, 0.6, 5000, 0.8, 0.3, 'highpass'); break;
    case 'rumble': tone(t, 1.4, 38, 30, 0.6, 'sawtooth'); noise(t, 1.4, 160, 0.8, 0.7, 'lowpass'); break;
    case 'crumble': noise(t, 0.9, 700, 0.5, 0.9, 'lowpass', 80); for (let i = 0; i < 6; i++) noise(t + i * 0.09, 0.08, 1400 + i * 200, 1.5, 0.35); tone(t, 0.7, 70, 28, 0.7); break;
    case 'alarm': tone(t, 0.32, 620, 920, 0.18, 'sawtooth'); tone(t + 0.32, 0.32, 920, 620, 0.18, 'sawtooth'); break;
    case 'mg': noise(t, 0.05, 1800 * r, 0.8, 0.55, 'bandpass', 500); tone(t, 0.04, 120, 50, 0.5); break;
    case 'popup': tone(t, 0.12, 300, 500, 0.15, 'square'); break;
    // v54 story map: the route's pen nib, the case-file typewriter, the results stamp
    case 'pen': noise(t, 0.05 + Math.random() * 0.04, 3200 + Math.random() * 2400, 5, 0.07, 'bandpass', 2600); break;
    case 'type': tone(t, 0.012, 1900 * r, 1700, 0.05, 'square'); noise(t, 0.015, 5000, 2, 0.05, 'highpass'); break;
    case 'stamp': tone(t, 0.22, 95, 40, 0.8); noise(t, 0.16, 700, 0.7, 0.7, 'lowpass', 120); noise(t, 0.05, 2600, 1.2, 0.3, 'bandpass'); break;
    // the three-bell confirm chime plays a little quieter than the tick (5 Dec)
    case 'menuMove': case 'menuOk': { const b = chime[name]; if (b) { const s = ac.createBufferSource(); s.buffer = b; const g = ac.createGain(); g.gain.value = name === 'menuOk' ? 0.8 : 1; s.connect(g); g.connect(sfxBus); s.start(); } break; }
  }
}

// ---------------- voices: kiai, grunts and death cries (recorded) ----------------
const vLast: Record<string, number> = {}; let anyV = 0; const vPrev: Record<string, string> = {};
// who: 'ren' | 'kyo' | 'th' (thugs; pitched down for the possessed) | boss key. kind picks the line set.
const VOX: Record<string, Record<string, string[]>> = {
  ren: { atk: ['ren_a1', 'ren_a2', 'ren_a3'], big: ['ren_a4', 'ren_take', 'ren_kiai'], rise: ['ren_rise'], sup: ['ren_end', 'ren_hell'], hurt: ['ren_h1', 'ren_h2', 'ren_h3'], die: ['ren_die'] },
  kyo: { atk: ['kyo_a1', 'kyo_a2', 'kyo_a3', 'kyo_a4'], big: ['kyo_osoi', 'kyo_slow', 'kyo_ikuzo', 'kyo_take', 'kyo_kiai'], rise: ['kyo_rise', 'kyo_rise2'], sup: ['kyo_exo', 'kyo_gone'], hurt: ['kyo_h1', 'kyo_h2', 'kyo_h3'], die: ['kyo_die'] },
  // the possessed (v26, Philip 5 Dec: no words, just monstrous grunts, snarls, shrieks and death rattles)
  th: { hurt: ['z_hurt1', 'z_hurt2', 'z_hurt3', 'z_hurt4', 'z_hurt5', 'z_hurt6'], die: ['z_die1', 'z_die2'], call: ['z_call', 'z_call2'] },
};
for (const b of ['baron', 'abbot', 'kagami', 'fox']) VOX[b] = { laugh: [b + '_laugh'], taunt: [b + '_taunt'], atk: [b + '_atk'], die: [b + '_die'] };
export function voice(who: string, kind: string, chance = 1, rate = 1) {
  if (!ac || ac.state !== 'running' || Math.random() > chance) return;
  const set = VOX[who]?.[kind]; if (!set) return; const t = ac.currentTime;
  const key = who + kind, gap = kind === 'atk' ? 0.45 : kind === 'hurt' ? 0.5 : 0.25;
  if (vLast[key] && t - vLast[key] < gap) return; if (kind !== 'die' && kind !== 'sup' && t - anyV < 0.12) return;
  const n = set.filter((k) => rec[k]); if (!n.length) return; vLast[key] = t; anyV = t;
  // v68 the Ultimate's two lines take turns (random start, never the same one twice running)
  let ln = pick(n); if (kind === 'sup' && n.length > 1) { const last = vPrev[key]; ln = last === undefined ? ln : n[(n.indexOf(last) + 1) % n.length]; vPrev[key] = ln; }
  play(ln, who === 'th' ? 0.85 : 1, rate * (0.97 + Math.random() * 0.06));
}

// ---------------- music: an 80s OVA score ----------------
// FM bass and electric piano (DX-style), a detuned string pad, a lonely synth-sax lead through an echo,
// and big gated-reverb snares. Every melody here is original.
let musTimer = 0; let nextT = 0; let step = 0; let song = '';
const mtof = (n: number) => 440 * Math.pow(2, (n - 69) / 12);
function fm(t: number, f: number, dur: number, ratio: number, index: number, decay: number, peak: number, bus: AudioNode, a = 0.004) {
  const c = ac!.createOscillator(), m = ac!.createOscillator(), mg = ac!.createGain(), g = ac!.createGain();
  c.frequency.value = f; m.frequency.value = f * ratio; mg.gain.setValueAtTime(index * f, t); mg.gain.exponentialRampToValueAtTime(Math.max(1, index * f * 0.06), t + decay);
  m.connect(mg); mg.connect(c.frequency); env(g, t, a, peak, dur); c.connect(g); g.connect(bus); c.start(t); m.start(t); c.stop(t + dur + 0.1); m.stop(t + dur + 0.1);
}
function pad(t: number, ns: number[], dur: number, peak: number) {
  const lp = ac!.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(500, t); lp.frequency.linearRampToValueAtTime(1500, t + dur * 0.5); lp.frequency.linearRampToValueAtTime(800, t + dur); lp.Q.value = 0.6;
  const g = ac!.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + 0.5); g.gain.setValueAtTime(peak, t + dur - 0.25); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.2);
  lp.connect(g); g.connect(musBus); g.connect(verb);
  for (const n of ns) for (const d of [-7, 7]) { const o = ac!.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(n); o.detune.value = d; o.connect(lp); o.start(t); o.stop(t + dur + 0.3); }
}
function sax(t: number, f: number, dur: number, peak: number) {
  const o = ac!.createOscillator(), o2 = ac!.createOscillator(); o.type = 'sawtooth'; o2.type = 'square'; o.frequency.value = f; o2.frequency.value = f * 1.003;
  const lfo = ac!.createOscillator(), lg = ac!.createGain(); lfo.frequency.value = 5.4; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.007, t + Math.min(0.5, dur * 0.6)); lfo.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency);
  o.frequency.setValueAtTime(f * 0.985, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.05);   // a little scoop into each note
  const lp = ac!.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 2; lp.frequency.setValueAtTime(900, t); lp.frequency.exponentialRampToValueAtTime(2600, t + 0.06); lp.frequency.exponentialRampToValueAtTime(1500, t + dur);
  const g = ac!.createGain(), m2 = ac!.createGain(); m2.gain.value = 0.45; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + 0.035); g.gain.setValueAtTime(peak * 0.85, t + Math.max(0.05, dur - 0.06)); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.08);
  o.connect(lp); o2.connect(m2); m2.connect(lp); lp.connect(g); g.connect(musBus); g.connect(dlyIn); g.connect(verb);
  for (const x of [o, o2, lfo]) { x.start(t); x.stop(t + dur + 0.15); }
}
// 16-bit fighting game lead: an FM brass voice with a square edge and delayed vibrato
function fmLead(t: number, f: number, dur: number, peak: number) {
  fm(t, f, dur, 1, 2.6, Math.min(0.25, dur), peak, musBus, 0.012); fm(t, f, dur, 1, 2.6, Math.min(0.25, dur), peak * 0.35, dlyIn, 0.012);
  const o = ac!.createOscillator(); o.type = 'square'; o.frequency.value = f * 1.004; const lfo = ac!.createOscillator(), lg = ac!.createGain(); lfo.frequency.value = 6; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.01, t + Math.min(0.3, dur * 0.7)); lfo.connect(lg); lg.connect(o.frequency);
  const g = ac!.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak * 0.28, t + 0.01); g.gain.setValueAtTime(peak * 0.22, t + Math.max(0.03, dur - 0.04)); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.05);
  o.connect(g); g.connect(musBus); for (const x of [o, lfo]) { x.start(t); x.stop(t + dur + 0.1); }
}
function stab(t: number, ns: number[], peak: number) {   // brassy synth stab
  const lp = ac!.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(3200, t); lp.frequency.exponentialRampToValueAtTime(500, t + 0.18); lp.Q.value = 3;
  const g = ac!.createGain(); env(g, t, 0.004, peak, 0.2); lp.connect(g); g.connect(musBus); g.connect(verb);
  for (const n of ns) for (const d of [-9, 9]) { const o = ac!.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(n); o.detune.value = d; o.connect(lp); o.start(t); o.stop(t + 0.3); }
}
function gatedSnare(t: number, peak: number) {
  noise(t, 0.09, 2000, 0.7, peak, 'bandpass', 1100, musBus); tone(t, 0.08, 210, 160, peak * 0.5, 'triangle', musBus);
  // the gated "room": a flat wash of noise that stops dead
  const s = ac!.createBufferSource(); s.buffer = noiseBuf; const f = ac!.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 0.5; const g = ac!.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak * 0.55, t + 0.01); g.gain.linearRampToValueAtTime(peak * 0.42, t + 0.2); g.gain.linearRampToValueAtTime(0.0001, t + 0.23);
  s.connect(f); f.connect(g); g.connect(musBus); g.connect(verb); s.start(t, Math.random() * 0.5); s.stop(t + 0.3);
}
function kick(t: number, peak: number) { tone(t, 0.22, 130, 42, peak, 'sine', musBus); noise(t, 0.01, 3000, 1, peak * 0.25, 'highpass', undefined, musBus); }
function tom(t: number, f: number, peak: number) { tone(t, 0.3, f, f * 0.55, peak, 'sine', musBus); noise(t, 0.05, f * 4, 1, peak * 0.2, 'bandpass', undefined, verb); }

// a song: chords per bar, a bass rhythm (R root, O octave, 5 fifth, . rest), drum bars, and the lead as [bar, step, note, length in 16ths]
interface Song { bpm: number; bars: number; chords: number[][]; bass: string; bassOct: number; drums: string[]; fill: string; lead: [number, number, number, number][]; arp?: boolean; stabs?: string; chip?: boolean; pad: number; leadVol: number; drumVol: number }
const N = (ns: string) => ns.split(' ').map(Number);
const SONGS: Record<string, Song> = {
  // title: Kurozaki at night, a slow D minor ballad on electric piano with the sax answering
  menu: { bpm: 84, bars: 8, chords: [N('62 65 69 72'), N('58 62 65 69'), N('55 58 62 65'), N('57 62 64 67'), N('62 65 69 72'), N('58 62 65 69'), N('55 58 62 65'), N('57 61 64 67')],
    bass: 'R......5R.......', bassOct: -24, drums: ['k.......s.......', 'k.......s...k...'], fill: 'k.......s...s.s.', arp: true, pad: 0.03, leadVol: 0.07, drumVol: 0.6,
    lead: [[4, 0, 69, 6], [4, 6, 72, 2], [4, 8, 74, 8], [5, 0, 72, 4], [5, 4, 69, 4], [5, 8, 65, 8], [6, 0, 67, 4], [6, 4, 70, 4], [6, 8, 74, 4], [6, 12, 72, 4], [7, 0, 73, 12]] },
  // the opening titles: the sad D minor theme on sax, over FM bass octaves and gated drums
  ova: { bpm: 100, bars: 4, chords: [N('62 65 69'), N('58 62 65'), N('60 64 67'), N('57 61 64')],
    bass: 'R.OR.RO.R.OR.RO.', bassOct: -24, drums: ['k...s...k.k.s..h'], fill: 'k...s...k.s.s.ss', pad: 0.035, leadVol: 0.085, drumVol: 0.8,
    lead: [[0, 0, 74, 6], [0, 6, 72, 2], [0, 8, 74, 4], [0, 12, 77, 2], [0, 14, 76, 2], [1, 0, 74, 8], [1, 8, 70, 2], [1, 10, 72, 2], [1, 12, 74, 4], [2, 0, 72, 6], [2, 6, 74, 2], [2, 8, 76, 4], [2, 12, 79, 2], [2, 14, 77, 2], [3, 0, 76, 8], [3, 8, 73, 8]] },
  // the fight: driving E minor, eighth-note FM bass, brass stabs; the sax takes the second half
  fight: { chip: true, bpm: 128, bars: 16, chords: [N('64 67 71'), N('60 64 67'), N('62 66 69'), N('59 62 66'), N('64 67 71'), N('60 64 67'), N('57 60 64'), N('59 63 66')],
    bass: 'RROR RROR RROR R5O5'.replace(/ /g, '').slice(0, 16), bassOct: -24, drums: ['k.h.s.h.k.hks.h.', 'k.h.s.hkk.h.s.hh'], fill: 'k.h.s.h.s.ssssss', stabs: '......x.....x...', pad: 0.022, leadVol: 0.075, drumVol: 0.85,
    lead: [[8, 0, 76, 4], [8, 6, 79, 2], [8, 8, 78, 4], [8, 12, 76, 2], [8, 14, 74, 2], [9, 0, 76, 6], [9, 8, 71, 4], [9, 12, 72, 4], [10, 0, 74, 4], [10, 4, 78, 4], [10, 8, 81, 6], [10, 14, 79, 2], [11, 0, 78, 8], [11, 8, 74, 4], [11, 12, 71, 4],
      [12, 0, 76, 2], [12, 2, 79, 2], [12, 4, 83, 6], [12, 10, 81, 2], [12, 12, 79, 4], [13, 0, 76, 8], [13, 8, 79, 4], [13, 12, 81, 4], [14, 0, 84, 6], [14, 6, 83, 2], [14, 8, 81, 4], [14, 12, 79, 4], [15, 0, 78, 8], [15, 8, 75, 8]] },
  // the Conductor: A phrygian, a sixteenth-note ostinato, toms and a wailing lead
  boss: { chip: true, bpm: 140, bars: 8, chords: [N('57 60 64'), N('58 62 65'), N('57 60 64'), N('56 59 62 65'), N('57 60 64'), N('58 62 65'), N('53 57 60'), N('52 56 59')],
    bass: 'RRORRROR5RORRRO5', bassOct: -24, drums: ['k.hks.hkk.hks.hs', 'k.hks.hkk.hks.hs'], fill: 'k.s.s.s.ssssssss', stabs: 'x.....x.....x...', pad: 0.03, leadVol: 0.075, drumVol: 0.9,
    lead: [[4, 0, 81, 4], [4, 4, 82, 4], [4, 8, 81, 2], [4, 10, 79, 2], [4, 12, 77, 4], [5, 0, 76, 8], [5, 8, 77, 4], [5, 12, 79, 4], [6, 0, 81, 4], [6, 4, 84, 4], [6, 8, 82, 4], [6, 12, 81, 4], [7, 0, 80, 12], [7, 12, 76, 4]] },
};
SONGS.drive = SONGS.ova;
SONGS.op = SONGS.ova; // v76: darker recorded opening theme (ElevenLabs), synth ballad as the fallback
// v26 (Philip 5 Dec: no 8-bit soundtrack, a modern anime OVA score): four recorded tracks in music/ next to the page,
// streamed through an <audio> element into the mix. If a file can't load, the synth score below plays instead.
const REC_MUS = 0.85;
const MFILE: Record<string, string> = { menu: 'menu', fight: 'fight', boss: 'boss', ova: 'ova', drive: 'ova', op: 'op_dark' };
// v35: one recorded theme per boss (falls back to the synth boss song if a file can't load)
for (const b of ['matron', 'baron', 'abbot', 'kagami', 'fox', 'madam', 'hag', 'anchor', 'director', 'lastpass']) { MFILE['boss_' + b] = 'boss_' + b; SONGS['boss_' + b] = SONGS.boss; }
// v75: the Seedance cutscenes' own sound (fire, sirens...) rides the music bus, once through
export const CS_SOUND = ['ren2', 'ren3', 'ren4', 'ren5', 'ren6', 'kyo2', 'kyo3', 'kyo4', 'kyo5', 'kyo6']; for (const k of CS_SOUND) MFILE['cs_' + k] = 'cs_' + k;
export const hasCsSound = (k: string) => CS_SOUND.includes(k);
let musFail = false; const musEls: Record<string, HTMLAudioElement> = {}; let curEl: HTMLAudioElement | null = null;
const musBase = () => ((window as any).__MUSIC_BASE as string | undefined) ?? 'music/';
function startFile(name: string) {
  if (!ac || !recMus) return;
  const f = MFILE[name]; let el = musEls[f];
  if (!el) {
    el = new Audio(); el.preload = 'auto'; el.loop = !f.startsWith('cs_'); el.src = musBase() + f + '.mp3'; musEls[f] = el;
    el.addEventListener('error', () => { musFail = true; if (curEl === el) { curEl = null; step = 0; nextT = ac ? ac.currentTime + 0.05 : 0; } });
    try { ac.createMediaElementSource(el).connect(recMus); } catch { /* */ }
  }
  if (curEl === el) { if (el.paused) el.play().catch(() => { /* */ }); return; }
  if (curEl) { curEl.pause(); }
  curEl = el; try { el.currentTime = 0; } catch { /* */ } el.play().catch(() => { /* waits for the next tap */ });
}
const fileSong = () => !!curEl && !musFail;
export function music(name: string) {
  if (song === name) return; song = name; step = 0; if (ac) nextT = ac.currentTime + 0.05;
  if (MFILE[name] && !musFail) startFile(name); else if (curEl) { curEl.pause(); curEl = null; }
  if (!musTimer) musTimer = window.setInterval(tickMusic, 25);
}
function tickMusic() {
  if (!ac || ac.state !== 'running' || !song) return;
  if (fileSong()) return;
  const p = SONGS[song]; if (!p) return; const sp = 60 / p.bpm / 4;
  if (nextT < ac.currentTime) nextT = ac.currentTime + 0.02;
  while (nextT < ac.currentTime + 0.12) {
    const s = step % 16, bar = Math.floor(step / 16) % p.bars, t = nextT, ch = p.chords[bar % p.chords.length], root = ch[0];
    // bass: FM "slap" with a sub underneath
    const bc = p.bass[s]; if (bc && bc !== '.') { const n = root + p.bassOct + (bc === 'O' ? 12 : bc === '5' ? 7 : 0); fm(t, mtof(n), sp * 0.9, 1, 2.2, 0.12, 0.26, musBus); tone(t, sp * 0.8, mtof(n), mtof(n), 0.16, 'sine', musBus); }
    // pad on each bar, electric piano arpeggio on the ballad
    if (s === 0) pad(t, ch, sp * 16, p.pad);
    if (p.arp && s % 2 === 0) { const n = ch[(s / 2) % ch.length] + (s >= 8 ? 12 : 0); fm(t, mtof(n), sp * 3, 1, 1.3, 0.5, 0.06, verb); fm(t, mtof(n), sp * 2, 14, 0.25, 0.06, 0.03, musBus); }
    if (p.stabs && p.stabs[s] === 'x') stab(t, ch.map((n) => n + 12), 0.05);
    for (const [lb, ls, ln, ll] of p.lead) if (lb === bar && ls === s) (p.chip ? fmLead : sax)(t, mtof(ln), sp * ll * 0.95, p.leadVol * (p.chip ? 1.5 : 1));
    // 16-bit arpeggio running under the fight themes
    if (p.chip && s % 2 === 1) { const n = ch[((s - 1) / 2) % ch.length] + 12; fm(t, mtof(n), sp * 0.9, 2, 1.2, sp, 0.035, musBus); }
    // drums, with a fill on the last bar of the loop
    const dpat = bar === p.bars - 1 ? p.fill : p.drums[bar % p.drums.length]; const dch = dpat[s], dv = p.drumVol;
    if (dch === 'k') kick(t, 0.75 * dv);
    if (dch === 's') { if (bar === p.bars - 1 && s >= 8 && dpat === p.fill && p.bpm >= 120) tom(t, 220 - (s - 8) * 14, 0.5 * dv); else gatedSnare(t, 0.42 * dv); }
    if (dch === 'h' || (s % 2 === 0 && dch !== 's')) noise(t, 0.03, 8000, 1, (dch === 'h' ? 0.07 : 0.04) * dv, 'highpass', undefined, musBus);
    nextT += sp; step++;
  }
}
export function stopMusic() { song = ''; if (curEl) { curEl.pause(); curEl = null; } }
export const musState = () => ({ song, file: curEl ? curEl.src.split('/').pop() : '', paused: curEl ? curEl.paused : true, t: curEl ? Math.round(curEl.currentTime * 10) / 10 : 0, fail: musFail, recs: Object.keys(rec).length });

// v54 story map ambience: rain on the glass and sirens far off across the city. Idempotent: call it every frame.
let amb: { g: GainNode; nodes: AudioScheduledSourceNode[] } | null = null;
export function mapAmb(on: boolean) {
  if (!ac || ac.state !== 'running') return;
  const t = ac.currentTime;
  if (on && !amb) {
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(1, t + 1.2); g.connect(sfxBus);
    // rain: looping noise, a soft hiss plus a low patter
    const rn = ac.createBufferSource(); rn.buffer = noiseBuf; rn.loop = true;
    const hp = ac.createBiquadFilter(); hp.type = 'bandpass'; hp.frequency.value = 2600; hp.Q.value = 0.35; const hg = ac.createGain(); hg.gain.value = 0.085;
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420; const lg = ac.createGain(); lg.gain.value = 0.12;
    rn.connect(hp); hp.connect(hg); hg.connect(g); rn.connect(lp); lp.connect(lg); lg.connect(g); rn.start(t);
    // sirens: a wailing tone that swells in and out of earshot, muffled by distance
    const o = ac.createOscillator(); o.type = 'triangle'; o.frequency.value = 700;
    const wl = ac.createOscillator(); wl.frequency.value = 0.22; const wd = ac.createGain(); wd.gain.value = 170; wl.connect(wd); wd.connect(o.frequency);
    const sw = ac.createOscillator(); sw.frequency.value = 0.06; const sd = ac.createGain(); sd.gain.value = 0.016; const sg = ac.createGain(); sg.gain.value = 0.012; sw.connect(sd); sd.connect(sg.gain);
    const mf = ac.createBiquadFilter(); mf.type = 'lowpass'; mf.frequency.value = 1100;
    o.connect(mf); mf.connect(sg); sg.connect(g); o.start(t); wl.start(t); sw.start(t);
    amb = { g, nodes: [rn, o, wl, sw] };
  } else if (!on && amb) {
    const a = amb; amb = null; a.g.gain.cancelScheduledValues(t); a.g.gain.setValueAtTime(Math.max(0.0001, a.g.gain.value), t); a.g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
    a.nodes.forEach((n) => n.stop(t + 0.7)); setTimeout(() => a.g.disconnect(), 900);
  }
}
