// The fight: Ren, the possessed, props, guns, juggles, wall slams, combo counter, lighting.
import { A, Atlas, IMG, drawFrame, tipOf } from './assets';
import { ROOMS, Room, EType, Spawn, PropDef, stageOf, heroOf, CAB_ROOF, BACK_Y } from './level';
type BossSkin = 'conductor' | 'matron' | 'baron' | 'abbot' | 'kagami' | 'fox' | 'madam' | 'hag' | 'anchor' | 'director' | 'lastpass';
let bossSkin: BossSkin = 'conductor';
// v39 (Philip 6 Dec: "a longer wait for the finishing move"): how long the FINISH! window stays open, in seconds (was 2.2 elite / 2.6 boss)
const FIN_ELITE = 4.2, FIN_BOSS = 4.8;
// Philip 6 Dec: jabs and heavies another 10% slower (on top of the 90% game pace).
const ATK_PACE = 0.72; // Philip 7 Dec 23:06: every attack a further 20% slower (was 0.9)
// Philip 6 Dec 18:23: the light string (jab, jab, cross, hook, knee, roundhouse) a further 20% slower, on top of ATK_PACE
const JAB_PACE = 0.8;
const movePace = (n: string, seq = '') => ATK_PACE * (n === 'stomp' ? STOMP_PACE : 1) * (CHAIN.includes(n) || (strStyle() && allL(seq)) ? JAB_PACE : 1);
// Philip 6 Dec 12:12: spirit fills 25% slower (every gain x0.8, so the ultimate takes 25% longer)
export const SPIRIT_GAIN = 0.8;
// Philip 6 Dec 11:35: the ground stomp another 10% slower for more impact
const STOMP_PACE = 0.9;
// the first bosses (Ren's Conductor, Kyoko's Matron) hunt you: lunges, longer telegraphed wind-ups
const FIERCE = new Set<string>(['conductor', 'matron']);
const STOMP_BASE: Record<string, number> = { punk: 0, salary: 2, knife: 4, cop: 6 };
const VIC_DELAY = 1.0, VIC_LEN = 3.4, VIC_AT = [0, 0.35, 0.75, 1.2, 1.6, 1.95, 2.45, 3.3];
const STRING_HOLD = new Set(['jab', 'jab2', 'cross', 'hook', 'knee', 'palm']);
const DIE_FALL = 0.3, DIE_WHITE = 1.0, DIE_ASH = 1.3, DIE_FADE = 0.7;
// v35 (Philip 5 Dec: "spend the credits" on boss music): every boss has its own recorded theme, music/boss_<skin>.mp3; the Conductor keeps boss.mp3
export const bossTheme = () => (bossSkin === 'conductor' ? 'boss' : 'boss_' + bossSkin);
type Rgb = [number, number, number];
interface BossInfo { fy?: number; name: string; sub: string; face: string; down: string; wave: Rgb; fire: [Rgb, Rgb, Rgb]; minions: [EType, string][]; phase: [string, string] }
const HELL: [Rgb, Rgb, Rgb] = [[255, 220, 120], [255, 110, 20], [255, 40, 0]];
// v22 painted effects (Philip 3 Dec: real art for flames and explosions): 4 x 2 frame sheets painted on black, laid on additively.
// Coloured fires (the Baron's green, Kagami's blue...) are recoloured once from the orange sheet and cached.
const fxCache = new Map<string, HTMLCanvasElement>();
// when a finished enemy catches fire (seconds before it crumbles) and the moment it crumbles, per finisher kind
const FIN_FIRE_LEAD = 0.35;
// v63 timings: impact frames, the soul orb's flight to the spirit bar, the scorched floor, the delayed burst after an Ultimate
const NEG_T = 0.1, ORB_T = 0.75, SCORCH_T = 4.5, DOOM_T = 0.6;
// finisher deaths by enemy type: bloaters pop, stone golems shatter, blade fighters are cut in two, drowned ones burst into spray
const FIN_POP = new Set(['spitter']), FIN_STONE = new Set(['brute', 'gatekeeper']), FIN_CUT = new Set(['inspector', 'major', 'collector']), FIN_SPRAY = new Set(['diver']);
const finHits = (f: { kind: number; kyo?: boolean }) => f.kyo ? (f.kind === 0 ? [0.95, 1.75] : f.kind === 1 ? [0.45, 1.2] : [0.62, 1.3]) : f.kind === 0 ? [0.95, 1.35] : f.kind === 1 ? [0.45, 1.2] : [0.62, 1.3];
const ease = (k: number) => 1 - Math.pow(1 - k, 3);
const heroCol = (kyo: boolean): [number, number, number] => kyo ? [255, 50, 80] : [190, 60, 255];
const finCrumble = (f: { kind: number; kyo?: boolean }) => f.kyo ? [1.85, 1.4, 1.45][f.kind] : f.kind === 1 ? 1.75 : f.kind === 0 ? 1.55 : 1.7;
const REN_FIRE: [Rgb, Rgb, Rgb] = [[255, 225, 255], [190, 70, 255], [90, 0, 170]], KYO_FIRE: [Rgb, Rgb, Rgb] = [[255, 235, 235], [255, 50, 90], [150, 0, 30]];
const SUPFX = 0.9, POSE_LEN = 1.3;
// where each painted cut-in's eyes/action sit (fraction of the height), so the band crop frames them
const CUT_FY: Record<string, number> = { ult_r0: 0.45, ult_r1: 0.42, ult_r2: 0.49, ult_k0: 0.47, ult_k1: 0.45, ult_k2: 0.56 };
const SCRATCH: { lc: HTMLCanvasElement; lx: CanvasRenderingContext2D; tc: HTMLCanvasElement; tx: CanvasRenderingContext2D; split: HTMLCanvasElement | null } = (() => {
  const lc = document.createElement('canvas'); lc.width = 960; lc.height = 540; const tc = document.createElement('canvas'); tc.width = 512; tc.height = 512;
  return { lc, lx: lc.getContext('2d')!, tc, tx: tc.getContext('2d')!, split: null };
})();
function fxSheet(name: string, pal?: [Rgb, Rgb, Rgb]): CanvasImageSource | null {
  const im = IMG[name]; if (!im || !im.naturalWidth) return null; if (!pal || pal === HELL) return im;
  const key = name + ':' + pal.join('|'); const got = fxCache.get(key); if (got) return got;
  const cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight; const x = cv.getContext('2d')!; x.drawImage(im, 0, 0);
  try {
    const id = x.getImageData(0, 0, cv.width, cv.height), d = id.data; const stops: [number, Rgb][] = [[0, [0, 0, 0]], [0.35, pal[2]], [0.7, pal[1]], [1, pal[0]]];
    for (let i = 0; i < d.length; i += 4) { const l = Math.max(d[i], d[i + 1], d[i + 2]) / 255; let k = 1; while (k < 3 && l > stops[k][0]) k++; const [a0, c0] = stops[k - 1], [a1, c1] = stops[k], u = Math.min(1, Math.max(0, (l - a0) / (a1 - a0)));
      d[i] = c0[0] + (c1[0] - c0[0]) * u; d[i + 1] = c0[1] + (c1[1] - c0[1]) * u; d[i + 2] = c0[2] + (c1[2] - c0[2]) * u; }
    x.putImageData(id, 0, 0);
  } catch { /* tainted: keep orange */ }
  fxCache.set(key, cv); return cv;
}
// a painting on black turned into a cut-out: alpha from brightness, so dark smoke and paper keep their own colour (drawn normally, not added)
export function keyed(name: string, gain = 5): CanvasImageSource | null {
  const im = IMG[name]; if (!im || !im.naturalWidth) return null;
  const key = name + ':key'; const got = fxCache.get(key); if (got) return got;
  const cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight; const x = cv.getContext('2d')!; x.drawImage(im, 0, 0);
  try {
    const id = x.getImageData(0, 0, cv.width, cv.height), d = id.data;
    for (let i = 0; i < d.length; i += 4) { const m = Math.max(d[i], d[i + 1], d[i + 2]), a = Math.min(1, (m / 255) * gain); if (a <= 0.02) { d[i + 3] = 0; continue; }
      const u = Math.min(1 / a, 3); d[i] = Math.min(255, d[i] * u); d[i + 1] = Math.min(255, d[i + 1] * u); d[i + 2] = Math.min(255, d[i + 2] * u); d[i + 3] = a * 255; }
    x.putImageData(id, 0, 0);
  } catch { return im; }
  fxCache.set(key, cv); return cv;
}
// one cell of a 4x2 sheet drawn centred at (x, y), turned by rot
function drawCell(c: CanvasRenderingContext2D, name: string, f: number, x: number, y: number, h: number, rot = 0, alpha = 1, key = true): boolean {
  const sh = key ? keyed(name) : IMG[name]; const im = IMG[name]; if (!sh || !im?.naturalWidth) return false; const cw = im.naturalWidth / 4, ch = im.naturalHeight / 2, i = ((f % 8) + 8) % 8, w = h * cw / ch;
  c.save(); c.globalCompositeOperation = key ? 'source-over' : 'lighter'; c.globalAlpha = alpha; c.translate(x, y); c.rotate(rot); c.drawImage(sh, (i % 4) * cw, Math.floor(i / 4) * ch, cw, ch, -w / 2, -h / 2, w, h); c.restore(); return true;
}
// a painted band: the middle strip of a picture, pushed in slowly, filling (0, by, W, bh)
function drawBand(c: CanvasRenderingContext2D, im: HTMLImageElement, by: number, bh: number, z: number, fy = 0.5) {
  const sw = im.naturalWidth / z, sh = sw * bh / W, sx = (im.naturalWidth - sw) / 2, sy = clamp(im.naturalHeight * fy - sh / 2, 0, im.naturalHeight - sh);
  c.drawImage(im, sx, sy, sw, sh, 0, by, W, bh);
}
// v65 one cell of ult_kanji brushed on: a soft diagonal sweep (top-right to bottom-left, the way the strokes run) reveals it, a hero-coloured bleed under it
function brushKanji(c: CanvasRenderingContext2D, cell: number, x: number, y: number, size: number, p: number, kyo: boolean) {
  const im = IMG.ult_kanji, sh = keyed('ult_kanji', 3); if (!im?.naturalWidth || !sh || p <= 0) return;
  const cw = im.naturalWidth / 4, ch = im.naturalHeight / 2, sx = (cell % 4) * cw, sy = Math.floor(cell / 4) * ch, tx = SCRATCH.tx, n = 256;
  tx.save(); tx.setTransform(1, 0, 0, 1, 0, 0); tx.globalCompositeOperation = 'source-over'; tx.globalAlpha = 1; tx.clearRect(0, 0, n, n); tx.drawImage(sh, sx, sy, cw, ch, 0, 0, n, n);
  if (p < 1) { // strokes in reading order: top to bottom, right to left, swept as a soft band
    const g = tx.createLinearGradient(n * 0.9, 0, n * 0.1, n), e = p * 1.15; g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(clamp(e - 0.12, 0, 1), 'rgba(0,0,0,1)'); g.addColorStop(clamp(e, 0, 1), 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    tx.globalCompositeOperation = 'destination-in'; tx.fillStyle = g; tx.fillRect(0, 0, n, n); }
  tx.restore();
  c.save(); c.shadowColor = kyo ? 'rgba(255,40,90,0.95)' : 'rgba(170,60,255,0.95)'; c.shadowBlur = 18; c.drawImage(SCRATCH.tc, 0, 0, n, n, x - size / 2, y - size / 2, size, size);
  c.shadowColor = 'rgba(0,0,0,0.9)'; c.shadowBlur = 4; c.shadowOffsetX = 3; c.shadowOffsetY = 3; c.drawImage(SCRATCH.tc, 0, 0, n, n, x - size / 2, y - size / 2, size, size);
  c.restore();
}
// v67 the spirit aura around any pose: the frame is stamped several times, swollen and lifted (flame tongues rise off the head and limbs),
// filled with the painted flame loop tinted per hero, the body itself cut out, then laid on additively behind the hero
const AURA_REN: [Rgb, Rgb, Rgb] = [[245, 225, 255], [176, 80, 255], [70, 10, 150]], AURA_KYO: [Rgb, Rgb, Rgb] = [[255, 228, 236], [255, 60, 110], [140, 0, 40]];
type CV2 = HTMLCanvasElement | null; type CX2 = CanvasRenderingContext2D | null;
const AURA_CV: { c: CV2; x: CX2; m: CV2; mx: CX2; s: CV2; sx: CX2 } = { c: null, x: null, m: null, mx: null, s: null, sx: null };
const AURA_COPIES = [[0, 2, 1.1, 1.06], [-8, -6, 1.06, 1.1], [8, -6, 1.06, 1.1], [0, -14, 1.02, 1.13], [-6, 3, 1.14, 1.03], [6, 3, 1.14, 1.03]];
function drawAura(c: CanvasRenderingContext2D, a: Atlas, i: number, x: number, y: number, face: boolean, sc: number, kyo: boolean, k: number, time: number) {
  const fr = a.frames[i], im = IMG.fx_aura; if (!fr || !im?.naturalWidth) return;
  const mk = (w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; return [cv, cv.getContext('2d')!]; };
  if (!AURA_CV.c) { [AURA_CV.c, AURA_CV.x] = mk(520, 460); [AURA_CV.m, AURA_CV.mx] = mk(520, 460); [AURA_CV.s, AURA_CV.sx] = mk(104, 92); }
  const ac = AURA_CV.c, ax = AURA_CV.x!, mc = AURA_CV.m!, mx = AURA_CV.mx!, ox = 260, oy = 420;
  const fl = Math.sin(time * 9) * 3, fl2 = Math.cos(time * 7) * 3;
  // the mask: swollen copies of the current frame, the higher ones stretched up so the outline breaks into tongues of flame
  mx.globalCompositeOperation = 'source-over'; mx.clearRect(0, 0, mc.width, mc.height);
  for (const [dx, dy, s, sy] of AURA_COPIES) { mx.save(); mx.translate(ox + dx + (dy < 0 ? (dx < 0 ? fl : dx > 0 ? fl2 : fl) : 0), oy + dy); mx.scale(s, sy); drawFrame(mx, a, i, 0, 0, face, sc, 0); mx.restore(); }
  // the fire: three tinted cells of the flame loop side by side, rising, over a hero-coloured floor so the gaps still glow
  ax.setTransform(1, 0, 0, 1, 0, 0); ax.globalAlpha = 1; ax.globalCompositeOperation = 'source-over'; ax.fillStyle = '#000'; ax.fillRect(0, 0, ac.width, ac.height);
  const sh = fxSheet('fx_aura', kyo ? AURA_KYO : AURA_REN) || im, cw = im.naturalWidth / 4, ch = im.naturalHeight / 2, n = Math.floor(time * 14) % 8, rise = (time * 160) % 140;
  for (let j = -1; j <= 1; j++) for (let r = 0; r < 2; r++) ax.drawImage(sh, (n % 4) * cw, Math.floor(n / 4) * ch, cw, ch, ox - 100 + j * 150, oy - 400 - rise + r * 280 + 140, 200, 300);
  ax.globalCompositeOperation = 'lighter'; ax.fillStyle = kyo ? 'rgba(90,10,35,1)' : 'rgba(50,18,95,1)'; ax.fillRect(0, 0, ac.width, ac.height);
  // keep it inside the mask, then cut the body out: only the rim glows, the hero stays clean on top
  ax.globalCompositeOperation = 'destination-in'; ax.drawImage(mc, 0, 0);
  ax.globalCompositeOperation = 'destination-out'; ax.save(); ax.translate(ox, oy); drawFrame(ax, a, i, 0, 0, face, sc, 0); ax.restore();
  // a soft wide halo: the same picture shrunk to a fifth and stretched back (a cheap blur that works on every browser)
  const sc2 = AURA_CV.s!, sx = AURA_CV.sx!; sx.globalCompositeOperation = 'copy'; sx.drawImage(ac, 0, 0, sc2.width, sc2.height);
  c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = k * 0.7; c.drawImage(sc2, x - ox, y - oy, ac.width, ac.height); c.globalAlpha = k; c.drawImage(ac, x - ox, y - oy); c.restore();
}
// v68 Ren's victory cigarette: the painted sheet keys out the thin white cigarette and grey smoke, so they are drawn here.
// Tip of the cigarette per frame (facing right, from the feet anchor): 3 lighter flame, 4 in his mouth, 5 at his lips, 6-7 hanging in his right hand
const VIC_TIP: Record<number, [number, number]> = { 3: [16, -191], 4: [17, -196], 5: [23, -191], 6: [33, -99], 7: [31, -100] };
function drawVicSmoke(c: CanvasRenderingContext2D, i: number, x: number, y: number, face: boolean, time: number, vt: number) {
  const tp = VIC_TIP[i]; if (!tp) return; const s = face ? 1 : -1, tx = x + s * tp[0], ty = y + tp[1];
  c.save();
  if (i === 3) { const fl = 0.8 + 0.2 * Math.sin(time * 40); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(tx, ty, 0, tx, ty, 26 * fl); g.addColorStop(0, 'rgba(255,230,150,0.9)'); g.addColorStop(0.3, 'rgba(255,140,40,0.45)'); g.addColorStop(1, 'rgba(255,90,20,0)'); c.fillStyle = g; c.fillRect(tx - 30, ty - 30, 60, 60);
    c.fillStyle = 'rgba(255,240,190,0.95)'; c.beginPath(); c.ellipse(tx, ty - 4 * fl, 2.2, 5 * fl, 0, 0, 7); c.fill(); c.restore(); return; }
  // the cigarette itself and its ember
  const hang = i >= 6, ex = tx + s * (hang ? 2 : 4), ey = ty + (hang ? 7 : 1);
  c.strokeStyle = '#f2ede2'; c.lineWidth = 2.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(tx - s * (hang ? 1 : 3), ty - (hang ? 6 : 1)); c.lineTo(ex, ey); c.stroke();
  const pulse = 0.6 + 0.4 * Math.sin(time * 3.1); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(ex, ey, 0, ex, ey, 9); g.addColorStop(0, `rgba(255,170,70,${0.9 * pulse})`); g.addColorStop(1, 'rgba(255,80,20,0)'); c.fillStyle = g; c.fillRect(ex - 10, ey - 10, 20, 20);
  c.globalCompositeOperation = 'source-over';
  // a thin curl of smoke rising off the ember, stateless: each wisp loops up from the tip
  for (let n = 0; n < 9; n++) { const p = (time * 0.45 + n / 9) % 1, sw = Math.sin(p * 7 + n * 1.7 + time) * (3 + 14 * p);
    c.fillStyle = `rgba(215,215,225,${0.4 * (1 - p) * Math.min(1, p * 6)})`; c.beginPath(); c.arc(ex + sw + s * p * 10, ey - p * 110, 2 + p * 9, 0, 7); c.fill(); }
  // frame 7: he breathes out a long drift of smoke over his shoulder
  if (i === 7) { const mx = x + s * 14, my = y - 196, k = (vt % 1.8) / 1.8;
    for (let n = 0; n < 7; n++) { const p = clamp(k * 1.4 - n * 0.06, 0, 1); if (p <= 0) continue; c.fillStyle = `rgba(220,220,230,${0.36 * (1 - p)})`; c.beginPath(); c.arc(mx + s * (8 + p * 70 + n * 6), my - p * 26 + Math.sin(p * 5 + n) * 4, 3 + p * 12, 0, 7); c.fill(); } }
  c.restore();
}
// v68 Kyoko's talisman (frames 6-7 of kyoWin): the painted crimson flame keys out with the magenta, so it burns here
function drawVicCharm(c: CanvasRenderingContext2D, i: number, x: number, y: number, face: boolean, time: number, bt: number) {
  if (i < 6) return; const s = face ? 1 : -1, hx = x + s * 26, hy = y - 194; c.save(); c.globalCompositeOperation = 'lighter';
  if (i === 6) { const k = clamp(bt / 0.85, 0, 1), fl = 0.85 + 0.15 * Math.sin(time * 37);
    const g = c.createRadialGradient(hx, hy - 8, 0, hx, hy - 8, 40 * fl); g.addColorStop(0, `rgba(255,220,220,${0.9 * (1 - k * 0.6)})`); g.addColorStop(0.35, 'rgba(255,40,80,0.55)'); g.addColorStop(1, 'rgba(160,0,30,0)'); c.fillStyle = g; c.fillRect(hx - 45, hy - 55, 90, 90);
    for (let n = 0; n < 4; n++) { const ph = time * 9 + n * 1.7; c.fillStyle = 'rgba(255,60,90,0.7)'; c.beginPath(); c.ellipse(hx + Math.sin(ph) * 4, hy - 10 - n * 7 - k * 6, 5 - n, 10 - n * 2, Math.sin(ph) * 0.3, 0, 7); c.fill(); } }
  // embers drifting up and away on the wind, stateless loops
  const n0 = i === 6 ? 6 : 10; for (let n = 0; n < n0; n++) { const p = (time * 0.35 + n / n0) % 1, ex = hx + s * (p * 70 + Math.sin(n * 3.1) * 16) + Math.sin(p * 9 + n) * 6, ey = hy - 6 - p * 120 + (i === 7 ? 40 : 0);
    c.fillStyle = `rgba(255,${60 + (n % 3) * 40},80,${0.85 * (1 - p)})`; c.fillRect(ex, ey, 2.5, 2.5); }
  c.restore();
}
// v65 a red hanko seal (ult_kanji cell 6 or 7) slammed down: big and faint, then small and solid
function stampSeal(c: CanvasRenderingContext2D, cell: number, x: number, y: number, size: number, k: number, rot: number) {
  const im = IMG.ult_kanji, sh = keyed('ult_kanji', 3); if (!im?.naturalWidth || !sh) return; const cw = im.naturalWidth / 4, ch = im.naturalHeight / 2;
  c.save(); c.globalAlpha = 0.35 + 0.65 * k; c.translate(x, y); c.rotate(rot); c.drawImage(sh, (cell % 4) * cw, Math.floor(cell / 4) * ch, cw, ch, -size / 2, -size / 2, size, size); c.restore();
}
// one frame of a sheet, bottom-centre at (x, y), h pixels tall
function drawFx(c: CanvasRenderingContext2D, name: string, f: number, x: number, y: number, h: number, alpha = 1, pal?: [Rgb, Rgb, Rgb], flip = false, key = false): boolean {
  const sh = key ? keyed(name) : fxSheet(name, pal); if (!sh) return false; const im = IMG[name]; const cw = im.naturalWidth / 4, ch = im.naturalHeight / 2, i = ((f % 8) + 8) % 8, w = h * cw / ch;
  c.save(); c.globalCompositeOperation = key ? 'source-over' : 'lighter'; c.globalAlpha = alpha; c.translate(x, y); if (flip) c.scale(-1, 1);
  c.drawImage(sh, (i % 4) * cw, Math.floor(i / 4) * ch, cw, ch, -w / 2, -h, w, h); c.restore(); return true;
}
const BOSS_INFO: Record<BossSkin, BossInfo> = {
  conductor: { name: 'THE CONDUCTOR', sub: 'MASTER OF THE LAST TRAIN', face: 'boss_face', down: 'CONDUCTOR DOWN', wave: [255, 60, 90], fire: HELL, minions: [['spitter', 'BLOATER'], ['brute', 'BODYGUARD'], ['punk', 'THRALL']], phase: ['PHASE 2: THE COAT SPLITS', 'PHASE 3: THE LAST STOP'] },
  matron: { name: 'THE MATRON', sub: 'HEAD NURSE OF SHINSEN GENERAL', face: 'matron_face', down: 'MATRON DOWN', wave: [255, 60, 90], fire: HELL, minions: [['nurse', 'NURSE'], ['brute', 'ORDERLY'], ['salary', 'PATIENT'], ['nurse', 'NURSE']], phase: ['PHASE 2: THE MASK SLIPS', 'PHASE 3: LIGHTS OUT IN THEATRE'] },
  baron: { name: 'BARON SHIROGANE', sub: 'BOSS OF THE NEON SPRAWL', face: 'face_baron', down: 'BARON DOWN', wave: [120, 255, 120], fire: [[200, 255, 200], [60, 220, 90], [0, 140, 40]], minions: [['punk', 'KOBUN'], ['brute', 'BODYGUARD'], ['knife', 'SWORN BROTHER']], phase: ['PHASE 2: THE SERPENT WAKES', 'PHASE 3: SKIN OF THE DRAGON'] },
  abbot: { name: 'THE ABBOT', sub: 'KEEPER OF THE RIFT', face: 'face_abbot', fy: 0.3, down: 'THE ABBOT FALLS', wave: [255, 200, 80], fire: [[255, 240, 190], [255, 180, 40], [200, 60, 0]], minions: [['knife', 'ACOLYTE'], ['brute', 'TEMPLE GUARD'], ['spitter', 'BLOATER']], phase: ['PHASE 2: THE RIFT OPENS', 'PHASE 3: THE THOUSAND EYES'] },
  kagami: { name: 'DR. KAGAMI', sub: 'HEAD OF THE GATE PROJECT', face: 'face_kagami', fy: 0.3, down: 'KAGAMI DOWN', wave: [120, 230, 255], fire: [[220, 250, 255], [90, 200, 255], [20, 80, 200]], minions: [['soldier', 'SOLDIER'], ['brute', 'SPECIMEN'], ['knife', 'REFLECTION']], phase: ['PHASE 2: THROUGH THE LOOKING GLASS', 'PHASE 3: SHATTERED'] },
  madam: { name: 'THE MADAM', sub: 'OF A HUNDRED MASKS', face: 'face_madam', fy: 0.3, down: 'THE MASK BREAKS', wave: [255, 50, 70], fire: [[255, 220, 220], [255, 60, 80], [120, 0, 30]], minions: [['dancer', 'MASKED DANCER'], ['taiko', 'TAIKO DRUMMER'], ['hostess', 'LONG-NECK HOSTESS']], phase: ['PHASE 2: A HUNDRED FACES', 'PHASE 3: NO FACE AT ALL'] },
  hag: { name: 'THE RIVER HAG', sub: 'MOTHER OF THE DROWNED', face: 'face_hag', fy: 0.3, down: 'THE RIVER RUNS DRY', wave: [80, 200, 255], fire: [[220, 250, 255], [80, 200, 255], [0, 60, 160]], minions: [['drowned', 'DROWNED DIVER'], ['worker', 'FLOOD WORKER'], ['salary', 'DROWNED']], phase: ['PHASE 2: THE WATER RISES', 'PHASE 3: UNDERTOW'] },
  lastpass: { name: 'THE LAST PASSENGER', sub: 'END OF THE LINE', face: 'face_lastpass', fy: 0.3, down: 'LAST STOP', wave: [140, 255, 200], fire: [[230, 255, 240], [120, 240, 190], [20, 90, 70]], minions: [['passenger', 'PALE PASSENGER'], ['porter', 'BAGGAGE PORTER'], ['passenger', 'PALE PASSENGER']], phase: ['PHASE 2: ALL ABOARD', 'PHASE 3: END OF THE LINE'] },
  director: { name: 'THE DIRECTOR', sub: 'HEAD OF THE MINISTRY', face: 'face_director', fy: 0.3, down: 'CASE CLOSED', wave: [255, 70, 60], fire: [[255, 240, 220], [255, 80, 60], [120, 0, 20]], minions: [['agent', 'MINISTRY AGENT'], ['hazmat', 'CLEANER'], ['salary', 'CLERK']], phase: ['PHASE 2: EMERGENCY SESSION', 'PHASE 3: THE FINAL STAMP'] },
  anchor: { name: 'THE ANCHORMAN', sub: 'THE LAST BROADCAST', face: 'face_anchor', fy: 0.3, down: 'OFF THE AIR', wave: [140, 190, 255], fire: [[240, 245, 255], [140, 180, 255], [40, 60, 160]], minions: [['camera', 'CAMERAMAN'], ['boom', 'BOOM OPERATOR'], ['salary', 'STUDIO AUDIENCE']], phase: ['PHASE 2: WE INTERRUPT THIS BROADCAST', 'PHASE 3: DEAD AIR'] },
  fox: { name: 'THE FOX PRIESTESS', sub: 'GUARDIAN OF THE THOUSAND GATES', face: 'face_fox', fy: 0.33, down: 'PRIESTESS DOWN', wave: [90, 160, 255], fire: [[220, 240, 255], [80, 150, 255], [30, 40, 200]], minions: [['knife', 'FOX MAIDEN'], ['punk', 'SHRINE KEEPER'], ['spitter', 'BLOATER']], phase: ['PHASE 2: THREE TAILS', 'PHASE 3: NINE TAILS'] },
};
const hexOf = (c: number[]) => '#' + c.map((v) => Math.max(0, Math.min(255, v | 0)).toString(16).padStart(2, '0')).join('');
const rgba = (c: Rgb, a: number) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const hex = (c: Rgb) => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
// each boss's sheet (same 8-frame layout as the Conductor's), falling back to his when it is missing
const bossX = (): Atlas | null => { const a = (A as unknown as Record<string, Atlas>)[bossSkin + 'X']; return a && a.frames.length >= 8 && a.img.complete && a.img.naturalWidth > 0 ? a : null; };
// v53 (Philip 6 Dec): every boss goes out on its own painted finisher sheet: 4 frames of mounting damage while the button
// is mashed, then the boss's own signature thing torn away, the stagger, the collapse and the crumble
const bossW = (): Atlas | null => { const a = (A as unknown as Record<string, Atlas>)[bossSkin + 'W']; return a && a.frames.length >= 8 && a.img.complete && a.img.naturalWidth > 0 ? a : null; };
const bossF = (): Atlas | null => { const a = (A as unknown as Record<string, Atlas>)[(bossSkin === 'conductor' ? 'cond' : bossSkin) + 'F']; return a && a.frames.length >= 8 && a.img.complete && a.img.naturalWidth > 0 ? a : null; };
const FIN_NAME: Record<string, [string, string]> = { conductor: ['CLAW RIP', 'HIS OWN CLAW'], matron: ['CLAW RIP', 'VISITING HOURS ARE OVER'], baron: ['SERPENT RIP', 'THE SERPENT IS DEAD'], abbot: ['STAFF BREAKER', 'PRAYERS UNANSWERED'], kagami: ['MIRROR BREAK', 'SHATTERED'], madam: ['MASK BREAKER', 'UNMASKED'], hag: ['POLE SNAP', 'BACK TO THE RIVER'], anchor: ['CUT THE FEED', 'SIGNAL LOST'], director: ['GAVEL DROP', 'OVERRULED'], lastpass: ['LANTERN OUT', 'END OF THE LINE'], fox: ['TAIL CUTTER', 'THE TAILS FALL'] };
const bossSheet = (): Atlas => { const k = ({ matron: 'matron', baron: 'baron', abbot: 'abbot', kagami: 'kagami', fox: 'fox', madam: 'madam', hag: 'hag', anchor: 'anchor', director: 'director', lastpass: 'lastpass' } as Record<string, string>)[bossSkin]; const a = k ? (A as unknown as Record<string, Atlas>)[k] : null; return a && a.frames.length >= 8 ? a : A.boss.frames.length ? A.boss : A.brute; };
import { Pad, blankPad } from './input';
import { sfx, voice, hush } from './audio';
import { FLY, HOVER, flyAI, flyFall, updateShots, drawShots, neckAtk, wantsNeck, throwMasks, throwWater, throwStatic, throwSeals, throwTrains, type Shot } from './foes';
const hv = () => (HERO.id === 'kyoko' ? 'kyo' : 'ren');
const NEWBOSS = new Set(['baron', 'abbot', 'kagami', 'fox']);
const SHE = new Set(['matron', 'fox', 'madam', 'hag']);
const thRate = (e: { type: string }) => (e.type === 'spitter' || e.type === 'salary' ? 0.74 : e.type === 'brute' ? 0.82 : 0.95);
import { S } from './settings';
import { HERO, setHero } from './hero';
import { impactFrame, inkWash, ovaLines, reflectCanvas, mirrorAbout, blitReflections, filmLook, shadowCanvas, castAbout, blitShadows } from './vfx';
const KO_LEN = 0.9, GHOST_LIFE = 0.26, GHOST_MOVES = new Set(['hv3', 'hv4', 'dragon', 'upper', 'scoop', 'hspin', 'whirl', 'round', 'fknee', 'shoulder', 'slide', 'fly']);
import { MIDS, manGun, quake } from './sets2';
import { updateLift, drawLiftBg } from './lift';
import { drawTvs } from './tvs';
import { SetState, newSets, updateSets, edgeAir, doorSpawn, drawSetsBack, drawSetsFront, drawBeamWarning } from './sets';
import { TrainFx, drawWindows, windowLight, updateTrain, newCans, drawCans, drawStraps, sway } from './train';

export const W = 960, H = 540;
// the rival train on the roof stage: its roof line on screen, and how high above the floor that is
const RIVAL_Y = 197, RIVAL_H = 250;
const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const GRAV = 1900;
const GROUNDED = new Set(['idle', 'walk', 'run', 'skid', 'shoot', 'hurt', 'pick', 'duck', 'hold', 'grabbed', 'getup', 'down', 'dead']);
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

// ---------------- moves ----------------
// Each move plays a short strip of frames: [atlas, frame, until-time]. The last entry holds to the end.
// fb = the older single frame, used if a new sheet is missing.
type Key = [() => Atlas, number, number];
interface Move { anim: Key[]; fb: [() => Atlas, number]; start: number; act: number; rec: number; dmg: number; kb: number; lift: number; reach: number; lunge: number; heavy?: boolean; aoe?: number; spirit?: number; name: string; up?: number; bounce?: boolean; arc?: 'mid' | 'up' | 'down' | 'low' | 'thrust' | 'ring'; leg?: boolean; crumple?: boolean; stag?: boolean }
export const MUZ_GUN: { rifle: [number, number]; pistol: [number, number] } = { rifle: [88, -173], pistol: [77, -178] };
const KF = () => (A.kyoFx.frames.length >= 8 ? A.kyoFx : A.renHeavy);
const K6A = () => A.renK6a, K6B = () => A.renK6b;
const RL = () => A.renLight, RH = () => A.renHeavy, P4 = () => A.renH4a, K4 = () => A.renH4b, P5 = () => A.renH5a, Q5 = () => A.renH5b, RA = () => A.renAtk, RX = () => A.renMix, RF = () => A.renFin;
const M: Record<string, Move> = {
  // light string: jab, jab, cross, hook, knee, roundhouse (6 hits)
  jab: { anim: [[RL, 0, 0.035], [RL, 1, 0.13], [RL, 0, 9]], fb: [RA, 0], start: 0.035, act: 0.05, rec: 0.08, dmg: 5, kb: 25, lift: 0, reach: 92, lunge: 50, arc: 'thrust', name: 'jab' },
  // second jab: same snap, a half-step further in so it lands where the first one did
  jab2: { anim: [[RL, 0, 0.03], [RL, 1, 0.12], [RL, 0, 9]], fb: [RA, 0], start: 0.03, act: 0.05, rec: 0.08, dmg: 5, kb: 20, lift: 0, reach: 98, lunge: 260, arc: 'thrust', name: 'jab2' },
  // the cross leans right in (step + forward tilt) so it always reaches the body
  cross: { anim: [[RL, 0, 0.03], [RL, 2, 0.16], [RL, 0, 9]], fb: [RA, 1], start: 0.045, act: 0.07, rec: 0.09, dmg: 7, kb: 35, lift: 0, reach: 116, lunge: 420, arc: 'thrust', name: 'cross' },
  hook: { anim: [[RL, 3, 0.06], [RL, 4, 0.17], [RL, 3, 9]], fb: [RA, 2], start: 0.06, act: 0.06, rec: 0.1, dmg: 7, kb: 35, lift: 0, reach: 92, lunge: 70, arc: 'mid', name: 'hook' },
  elbow: { anim: [[RL, 4, 0.04], [RL, 5, 0.16], [RL, 4, 9]], fb: [RA, 2], start: 0.045, act: 0.06, rec: 0.1, dmg: 7, kb: 35, lift: 0, reach: 82, lunge: 80, arc: 'mid', name: 'elbow' },
  knee: { anim: [[RL, 5, 0.04], [RL, 6, 0.18], [RL, 5, 9]], fb: [RA, 6], start: 0.05, act: 0.07, rec: 0.1, dmg: 8, kb: 30, lift: 200, reach: 80, lunge: 80, arc: 'up', name: 'knee', leg: true },
  round: { anim: [[RL, 6, 0.06], [RL, 7, 0.24], [RL, 6, 9]], fb: [RA, 4], start: 0.07, act: 0.08, rec: 0.2, dmg: 13, kb: 640, lift: 320, reach: 124, lunge: 110, heavy: true, arc: 'mid', name: 'round', leg: true },
  // heavy enders: which one comes out depends on how far into the string you are
  hstraight: { anim: [[P4, 0, 0.08], [P4, 1, 0.14], [P4, 2, 0.32], [P4, 3, 9]], fb: [RA, 1], start: 0.14, act: 0.08, rec: 0.2, dmg: 15, kb: 720, lift: 140, reach: 112, lunge: 150, heavy: true, arc: 'thrust', name: 'hstraight' },
  // v26 heavy string (Philip 5 Dec): pressing heavy again and again is its own four-hit string that keeps them close.
  // Ren HELLFIRE BARRAGE = demon hook, knee to the gut, spinning flame backfist, hammer-fist floor slam.
  // Kyoko CRIMSON DANCE (her own sheets swap in) = charm palm, spinning hook kick, rising knee, crescent axe kick.
  hv1: { anim: [[P5, 0, 0.07], [P5, 1, 0.13], [P5, 2, 0.3], [P5, 3, 9]], fb: [RA, 1], start: 0.13, act: 0.08, rec: 0.17, dmg: 12, kb: 140, lift: 0, reach: 114, lunge: 170, heavy: true, arc: 'mid', name: 'hv1', stag: true },
  // v74 Philip 8 Dec: Ren's painted kick sheets (ChatGPT): a front snap kick for STORM KICKER
  kfront: { anim: [[K6A, 0, 0.05], [K6A, 1, 0.1], [K6A, 2, 0.28], [K6A, 3, 9]], fb: [RA, 6], start: 0.1, act: 0.08, rec: 0.16, dmg: 11, kb: 120, lift: 0, reach: 128, lunge: 130, heavy: true, arc: 'mid', name: 'kfront', leg: true },
  hv2: { anim: [[P5, 4, 0.06], [P5, 5, 0.11], [P5, 6, 0.3], [P5, 7, 9]], fb: [RA, 6], start: 0.11, act: 0.08, rec: 0.17, dmg: 12, kb: 70, lift: 0, reach: 96, lunge: 150, heavy: true, arc: 'up', name: 'hv2', leg: true, stag: true, crumple: true },
  hv3: { anim: [[Q5, 0, 0.05], [Q5, 1, 0.1], [Q5, 2, 0.3], [Q5, 3, 9]], fb: [RA, 2], start: 0.1, act: 0.09, rec: 0.17, dmg: 13, kb: 170, lift: 0, reach: 124, lunge: 150, heavy: true, arc: 'mid', name: 'hv3', stag: true },
  hv4: { anim: [[Q5, 4, 0.1], [Q5, 5, 0.2], [Q5, 6, 0.27], [Q5, 7, 9]], fb: [RA, 7], start: 0.25, act: 0.08, rec: 0.3, dmg: 20, kb: 60, lift: 0, reach: 128, lunge: 110, heavy: true, arc: 'down', name: 'hv4', up: 260, bounce: true },
  // the long light string finished with forward + heavy: a rising, burning uppercut that carries the fighter up with it
  dragon: { anim: [[P4, 4, 0.03], [P4, 5, 0.06], [P4, 6, 0.4], [P4, 7, 9]], fb: [RA, 3], start: 0.06, act: 0.2, rec: 0.34, dmg: 17, kb: 70, lift: 1150, reach: 104, lunge: 180, heavy: true, arc: 'up', name: 'dragon', up: 330 },
  upper: { anim: [[P4, 4, 0.035], [P4, 5, 0.07], [P4, 6, 0.26], [P4, 7, 9]], fb: [RA, 3], start: 0.07, act: 0.09, rec: 0.2, dmg: 12, kb: 40, lift: 820, reach: 90, lunge: 70, heavy: true, arc: 'up', name: 'upper', up: 230 },
  hspin: { anim: [[K4, 0, 0.04], [K4, 1, 0.08], [K4, 2, 0.3], [K4, 3, 9]], fb: [RA, 4], start: 0.08, act: 0.09, rec: 0.2, dmg: 15, kb: 780, lift: 260, reach: 128, lunge: 120, heavy: true, arc: 'mid', name: 'hspin', leg: true },
  haxe: { anim: [[K4, 4, 0.065], [K4, 5, 0.13], [K4, 6, 0.17], [K4, 7, 9]], fb: [RA, 4], start: 0.13, act: 0.08, rec: 0.22, dmg: 15, kb: 60, lift: 0, reach: 110, lunge: 70, heavy: true, arc: 'down', name: 'haxe', leg: true, up: 260, bounce: true },
  // in the air
  fly: { anim: [[RA, 5, 9]], fb: [RA, 5], start: 0.02, act: 0.3, rec: 0.05, dmg: 12, kb: 460, lift: 260, reach: 110, lunge: 0, heavy: true, arc: 'thrust', name: 'fly', leg: true },
  dive: { anim: [[RH, 7, 9]], fb: [RA, 5], start: 0.04, act: 0.4, rec: 0.05, dmg: 15, kb: 120, lift: 0, reach: 104, lunge: 0, heavy: true, arc: 'down', name: 'dive', leg: true, bounce: true },
  // running attack: a slide kick along the floor that trips them up into a juggle
  slide: { anim: [[RF, 0, 9]], fb: [RA, 5], start: 0.03, act: 0.3, rec: 0.14, dmg: 9, kb: 60, lift: 300, reach: 120, lunge: 560, name: 'slide', leg: true, arc: 'low' },
  // route moves (light / heavy mixes)
  body: { anim: [[RL, 0, 0.05], [RX, 1, 0.22], [RL, 0, 9]], fb: [RA, 2], start: 0.06, act: 0.06, rec: 0.12, dmg: 8, kb: 20, lift: 0, reach: 88, lunge: 90, name: 'body', arc: 'mid', crumple: true },
  palm: { anim: [[RL, 0, 0.05], [RX, 2, 0.2], [RL, 0, 9]], fb: [RA, 1], start: 0.06, act: 0.06, rec: 0.12, dmg: 9, kb: 300, lift: 0, reach: 100, lunge: 80, name: 'palm', arc: 'thrust' },
  backfist: { anim: [[RL, 3, 0.05], [RX, 3, 0.2], [RL, 0, 9]], fb: [RA, 2], start: 0.06, act: 0.06, rec: 0.11, dmg: 8, kb: 40, lift: 0, reach: 104, lunge: 60, name: 'backfist', arc: 'mid' },
  fknee: { anim: [[RX, 4, 9]], fb: [RA, 6], start: 0.05, act: 0.1, rec: 0.14, dmg: 10, kb: 60, lift: 560, reach: 90, lunge: 140, heavy: true, name: 'fknee', leg: true, up: 280, arc: 'up' },
  shoulder: { anim: [[RX, 5, 9]], fb: [RA, 5], start: 0.08, act: 0.12, rec: 0.22, dmg: 14, kb: 860, lift: 180, reach: 96, lunge: 300, heavy: true, name: 'shoulder', arc: 'thrust' },
  hammer: { anim: [[RX, 6, 0.14], [RH, 6, 0.4], [RH, 6, 9]], fb: [RA, 7], start: 0.14, act: 0.08, rec: 0.22, dmg: 16, kb: 40, lift: 0, reach: 104, lunge: 60, heavy: true, name: 'hammer', up: 260, bounce: true, arc: 'down' },
  sweep: { anim: [[RX, 0, 9]], fb: [RA, 4], start: 0.06, act: 0.08, rec: 0.14, dmg: 9, kb: 80, lift: 300, reach: 124, lunge: 60, heavy: true, name: 'sweep', leg: true, arc: 'low' },
  crash: { anim: [[RH, 2, 9]], fb: [RA, 3], start: 0.08, act: 0.02, rec: 0.02, dmg: 0, kb: 0, lift: 0, reach: 0, lunge: 0, heavy: true, name: 'crash' },
  crashdive: { anim: [[RH, 7, 9]], fb: [RA, 5], start: 0.02, act: 0.6, rec: 0.05, dmg: 10, kb: 60, lift: 0, reach: 100, lunge: 0, heavy: true, name: 'crashdive', leg: true, up: 300, arc: 'down' },
  whirl: { anim: [[RH, 4, 0.12], [RL, 7, 0.26], [RH, 4, 0.4], [RL, 6, 9]], fb: [RA, 4], start: 0.08, act: 0.26, rec: 0.22, dmg: 14, kb: 720, lift: 360, reach: 150, lunge: 40, heavy: true, name: 'whirl', leg: true, aoe: 150, arc: 'ring' },
  // ground hits on a downed enemy (stomp keeps them down, scoop re-launches them once)
  stomp: { anim: [[RL, 6, 0.08], [RF, 5, 9]], fb: [RA, 7], start: 0.08, act: 0.06, rec: 0.12, dmg: 8, kb: 0, lift: 0, reach: 96, lunge: 60, name: 'stomp', leg: true, arc: 'down' },
  scoop: { anim: [[P4, 4, 0.035], [P4, 5, 0.07], [P4, 6, 0.26], [P4, 7, 9]], fb: [RA, 3], start: 0.07, act: 0.08, rec: 0.2, dmg: 6, kb: 40, lift: 760, reach: 104, lunge: 40, heavy: true, name: 'scoop', arc: 'up', up: 230 },
  // parry counter: a palm to the chest that comes out the instant the parry lands
  counter: { anim: [[RH, 0, 0.04], [RH, 1, 9]], fb: [RA, 1], start: 0.05, act: 0.08, rec: 0.16, dmg: 18, kb: 560, lift: 220, reach: 136, lunge: 260, heavy: true, name: 'counter', arc: 'thrust' },
  // grabs: knee to the gut while holding, then the throw
  toss: { anim: [[RX, 5, 9]], fb: [RA, 5], start: 0.02, act: 0.01, rec: 0.22, dmg: 0, kb: 0, lift: 0, reach: -100, lunge: 0, name: 'toss' },
  // v37 (Philip 6 Dec): heavy while holding = a roundhouse that sends them flying (knee chambered, then the high side kick)
  // v47 hold heavy: a charged guard-break kick (chamber held while charging, then a roundhouse through the guard)
  gbreak: { anim: [[RL, 6, 0.12], [RH, 4, 9]], fb: [RA, 4], start: 0.12, act: 0.1, rec: 0.3, dmg: 14, kb: 420, lift: 0, reach: 134, lunge: 260, heavy: true, leg: true, arc: 'mid', name: 'gbreak' },
  rhouse: { anim: [[RL, 6, 0.1], [RH, 4, 9]], fb: [RA, 4], start: 0.1, act: 0.01, rec: 0.3, dmg: 0, kb: 0, lift: 0, reach: -100, lunge: 0, heavy: true, leg: true, name: 'rhouse' },
  pile: { anim: [[RX, 7, 0.12], [RH, 7, 9]], fb: [RA, 5], start: 9, act: 0, rec: 0, dmg: 0, kb: 0, lift: 0, reach: -100, lunge: 0, name: 'pile' },
  // forward + spirit: a bolt of demon energy thrown from the palm
  blast: { anim: [[RH, 0, 0.1], [RH, 1, 9]], fb: [RA, 1], start: 0.1, act: 0.02, rec: 0.24, dmg: 0, kb: 0, lift: 0, reach: 0, lunge: 30, heavy: true, spirit: 17, name: 'blast' },
  // v21 combo moves: directional enders (down = leg sweep, back = reversal throw), the air string after a launcher, Kyoko's charm toss and tanto draw
  dsweep: { anim: [[RX, 0, 9]], fb: [RA, 4], start: 0.06, act: 0.09, rec: 0.2, dmg: 12, kb: 140, lift: 380, reach: 134, lunge: 90, heavy: true, name: 'dsweep', leg: true, arc: 'low' },
  backthrow: { anim: [[RX, 2, 0.08], [RX, 5, 9]], fb: [RA, 5], start: 0.08, act: 0.08, rec: 0.26, dmg: 14, kb: -780, lift: 560, reach: 104, lunge: 40, heavy: true, name: 'backthrow' },
  air1: { anim: [[RL, 1, 9]], fb: [RA, 0], start: 0.03, act: 0.08, rec: 0.07, dmg: 6, kb: 40, lift: 320, reach: 108, lunge: 0, name: 'air1', arc: 'thrust', up: 210 },
  air2: { anim: [[RL, 2, 9]], fb: [RA, 1], start: 0.03, act: 0.08, rec: 0.07, dmg: 7, kb: 40, lift: 340, reach: 112, lunge: 0, name: 'air2', arc: 'thrust', up: 210 },
  charm: { anim: [[KF, 0, 0.06], [KF, 3, 9]], fb: [RA, 1], start: 0.08, act: 0.1, rec: 0.24, dmg: 14, kb: 700, lift: 300, reach: 210, lunge: 30, heavy: true, name: 'charm' },
  tanto: { anim: [[KF, 0, 0.09], [KF, 1, 0.34], [KF, 7, 9]], fb: [RA, 2], start: 0.09, act: 0.12, rec: 0.26, dmg: 19, kb: 760, lift: 320, reach: 140, lunge: 620, heavy: true, name: 'tanto' },
  slam: { anim: [[RA, 7, 9]], fb: [RA, 7], start: 0.12, act: 0.08, rec: 0.3, dmg: 22, kb: 280, lift: 620, reach: 0, lunge: 0, heavy: true, aoe: 190, spirit: 34, name: 'slam' },
};
// Kyoko has no separate flying-kick / slam sheet: her dive kick and landing crouch stand in
// v74: Ren's painted flying knee, sweep and whirlwind kick (ren_k6a 4-7, ren_k6b); Kyoko keeps her own frames
const K6_REN: Record<string, Key[]> = {
  fknee: [[K6A, 4, 0.03], [K6A, 5, 0.05], [K6A, 6, 0.2], [K6A, 7, 9]],
  sweep: [[K6B, 0, 0.03], [K6B, 1, 0.06], [K6B, 2, 0.17], [K6B, 3, 9]],
  whirl: [[K6B, 4, 0.06], [K6B, 5, 0.14], [K6B, 6, 0.36], [K6B, 7, 9]],
};
const K6_OLD: Record<string, Key[]> = { fknee: M.fknee.anim, sweep: M.sweep.anim, whirl: M.whirl.anim, kfront: M.hv2.anim };
const REN_FLY = M.fly.anim, REN_SLAM = M.slam.anim, REN_BLAST = M.blast.anim;
export const MUZ_REN = { rifle: [88, -173] as [number, number], pistol: [77, -178] as [number, number] };
export const MUZ_KYO = { rifle: [87, -156] as [number, number], pistol: [86, -168] as [number, number] };
// The heavy enders play the 4-frame sheets P4/K4; picking Kyoko swaps in her own kyoH4a/kyoH4b (hero.ts).
// KYO_H4 is only a fallback built from her other sheets, used if one of her 4-frame sheets is missing.
const H4 = ['hstraight', 'dragon', 'upper', 'hspin', 'haxe', 'scoop'];
const HV_REN = { hv1: { arc: 'mid', leg: false, crumple: false }, hv2: { arc: 'up', leg: true, crumple: true }, hv3: { arc: 'mid', leg: false, crumple: false }, hv4: { arc: 'down', leg: false, crumple: false } } as const;
const HV_KYO = { hv1: { arc: 'thrust', leg: false, crumple: false }, hv2: { arc: 'mid', leg: true, crumple: false }, hv3: { arc: 'up', leg: true, crumple: true }, hv4: { arc: 'down', leg: true, crumple: false } } as const;
const REN_H4: Record<string, Key[]> = Object.fromEntries(H4.map((k) => [k, M[k].anim]));
const KYO_H4: Record<string, Key[]> = {
  hstraight: [[RX, 1, 0.1], [RX, 2, 0.32], [RX, 1, 9]],
  upper: [[RH, 2, 0.07], [RH, 3, 0.26], [RH, 3, 9]],
  scoop: [[RH, 2, 0.07], [RH, 3, 0.26], [RH, 3, 9]],
  dragon: [[RH, 2, 0.06], [RH, 3, 0.4], [RH, 3, 9]],
  hspin: [[RH, 7, 0.08], [RH, 4, 0.3], [RH, 6, 9]],
  haxe: [[RH, 5, 0.13], [RH, 6, 9]],
};
export function applyHeroMoves(id: 'ren' | 'kyoko') {
  const own = (k: string) => { const a = (A as unknown as Record<string, { frames: unknown[] } | undefined>)[['hspin', 'haxe'].includes(k) ? 'kyoH4b' : 'kyoH4a']; return !!a && a.frames.length >= 8; };
  for (const k of H4) M[k].anim = id === 'kyoko' && !own(k) ? KYO_H4[k] : REN_H4[k];
  M.fly.anim = id === 'kyoko' ? [[RH, 7, 9]] : REN_FLY;
  const k6 = (k: string) => { const a = (A as unknown as Record<string, { frames: unknown[] } | undefined>)[k]; return !!a && a.frames.length >= 8; };
  for (const k of Object.keys(K6_REN)) M[k].anim = id === 'ren' && k6(k === 'fknee' ? 'renK6a' : 'renK6b') ? K6_REN[k] : K6_OLD[k];
  M.kfront.anim = id === 'ren' && k6('renK6a') ? [[K6A, 0, 0.05], [K6A, 1, 0.1], [K6A, 2, 0.28], [K6A, 3, 9]] : K6_OLD.kfront;
  // Kyoko's own spirit moves: CHARM STORM (hand seal, charms burst out round her) and SPIRIT ROUND (a sealed magnum round)
  M.slam.anim = id === 'kyoko' ? [[KF, 4, 9]] : REN_SLAM;
  M.blast.anim = id === 'kyoko' ? [[KF, 4, 0.1], [KF, 5, 9]] : REN_BLAST;
  for (const [k, v] of Object.entries(id === 'kyoko' ? HV_KYO : HV_REN)) Object.assign(M[k], v);
  const m = id === 'kyoko' ? MUZ_KYO : MUZ_REN; MUZ_GUN.rifle = m.rifle; MUZ_GUN.pistol = m.pistol;
}
const CHAIN = ['jab', 'jab2', 'cross', 'hook', 'knee', 'round'];
// combo routes: every mix of light (L) and heavy (H) presses has its own string of moves
const ROUTES: Record<string, string> = {
  L: 'jab', LL: 'jab2', LLL: 'cross', LLLL: 'hook', LLLLL: 'knee', LLLLLL: 'round',
  H: 'hv1', HH: 'hv2', HHH: 'hv3', HHHH: 'hv4',
  LH: 'body', LHL: 'palm', LHLH: 'upper', LHLHL: 'fknee', LHLHLH: 'hammer',
  LLH: 'sweep', LLHH: 'upper', LLHHH: 'crash', LLHHHH: 'whirl',
  LLHL: 'backfist', LLHLH: 'whirl', LHH: 'shoulder',
  LLLH: 'hspin', LLLHL: 'backfist', LLLHLH: 'shoulder', LLLLH: 'haxe', LLLLLH: 'hammer',
  HL: 'backfist', HLL: 'palm', HLH: 'shoulder', HLLH: 'hspin', HLLL: 'knee', HLLLH: 'hammer', HHL: 'fknee', HHLH: 'hammer',
};
const ENDERS = new Set(['hv4', 'round', 'slam', 'hammer', 'shoulder', 'whirl', 'haxe', 'counter', 'dragon', 'dsweep', 'backthrow', 'charm', 'tanto']);
// Kyoko's own strings (v21): palm and kick chains, a paper-charm toss ender and a tanto-draw finisher
const KROUTES: Record<string, string> = { ...ROUTES,
  LLL: 'palm', LLLL: 'knee', LLLLL: 'round', LLLLLL: 'tanto',
  LH: 'body', LHL: 'palm', LHLH: 'hspin', LHLHL: 'fknee', LHLHLH: 'tanto',
  LLH: 'charm', LLHL: 'backfist', LLHLH: 'whirl',
  LLLH: 'hspin', LLLLH: 'haxe', LLLLLH: 'charm',
  HL: 'palm', HLL: 'knee', HLLH: 'charm', HHL: 'fknee', HHLH: 'tanto',
};
// v72 Philip 8 Dec (v73: Ren's redone to end in flashy kicks): two more light strings per hero to try out, picked in OPTIONS (REN COMBO / KYOKO COMBO).
// Style 0 is the string the game always had; 1 and 2 swap only the all-light presses (L, LL, LLL...), every mixed route stays.
export const STR_NAMES: Record<'ren' | 'kyoko', string[]> = { ren: ['CLASSIC', 'STORM KICKER', 'HURRICANE'], kyoko: ['CLASSIC', 'CRANE', 'EXORCIST'] };
export const STR_DESC: Record<'ren' | 'kyoko', string[]> = {
  ren: ['jab, jab, cross, hook, knee, roundhouse', 'jab, jab, knee, front kick, spinning hook kick, axe kick', 'jab, backfist, knee, flying knee, sweep kick, whirlwind kick'],
  kyoko: ['jab, jab, palm, knee, roundhouse', 'jab, jab, backfist, palm, spinning kick', 'jab, body blow, palm, knee, ofuda toss'],
};
const STRINGS: Record<'ren' | 'kyoko', string[][]> = {
  ren: [CHAIN, ['jab', 'jab2', 'knee', 'kfront', 'hspin', 'haxe'], ['jab', 'backfist', 'knee', 'fknee', 'sweep', 'whirl']],
  kyoko: [['jab', 'jab2', 'palm', 'knee', 'round'], ['jab', 'jab2', 'backfist', 'palm', 'hspin'], ['jab', 'body', 'palm', 'knee', 'charm']],
};
const STR_END: Record<'ren' | 'kyoko', string[]> = { ren: ['', 'THUNDER AXE', 'EYE OF THE STORM'], kyoko: ['', 'CRANE WING', 'EXORCISM SEAL'] };
const strStyle = () => { const v = HERO.id === 'kyoko' ? S.strKyo : S.strRen; return v === 1 || v === 2 ? v : 0; };
const strMoves = () => STRINGS[HERO.id === 'kyoko' ? 'kyoko' : 'ren'][strStyle()];
const allL = (q: string) => q.length > 0 && /^L+$/.test(q);
const STR_ROUTES: Record<string, Record<string, string>> = {};
function strRoutes(kyo: boolean): Record<string, string> {
  const base = kyo ? KROUTES : ROUTES, st = strStyle(); if (!st) return base;
  const key = (kyo ? 'k' : 'r') + st; if (STR_ROUTES[key]) return STR_ROUTES[key];
  const R = { ...base }; for (let i = 1; i <= 7; i++) delete R['L'.repeat(i)];
  STRINGS[kyo ? 'kyoko' : 'ren'][st].forEach((m, i) => { R['L'.repeat(i + 1)] = m; });
  return (STR_ROUTES[key] = R);
}
const KROUTE_TAG: Record<string, string> = { HHHH: 'CRIMSON DANCE', LLLLLL: 'TANTO DRAW', LHLHLH: 'SEVERING LINE', LLH: 'OFUDA TOSS', HLLH: 'OFUDA TOSS', LLLLLH: 'CHARM STORM', HHLH: 'IAIDO', LLHLH: 'CRANE CYCLONE' };
// held heavy (half a second) powers these up: more damage, and they crush an elite's guard
const CHARGE = new Set(['hv1', 'hv4', 'hstraight', 'hspin', 'haxe', 'round', 'hammer', 'shoulder', 'whirl', 'dsweep', 'backthrow', 'sweep', 'charm', 'tanto']);
const CHARGE_T = 0.45, BUF = 0.2;
const NO_ARMOR = new Set(['super', 'boom', 'bowl', 'erupt', 'revive', 'fin']);
// v47 (Philip 6 Dec): golem armour soaks hits without flinching until it breaks; hold heavy to charge a guard-break kick
const GOLEM_POISE = 10, GOLEM_ARMOR_DMG = 0.7, ARMOR_REGEN = 2.6, ARMOR_DOWN = 5, GB_T = 0.55, GB_MAX = 1.3;
type EdgeKey = 'attackP' | 'tauntP' | 'jumpP' | 'dashP' | 'specialP' | 'ultP';
const EDGE_KEYS: EdgeKey[] = ['attackP', 'tauntP', 'jumpP', 'dashP', 'specialP', 'ultP'];
export const STYLE_RANKS = ['D', 'C', 'B', 'A', 'S'], STYLE_AT = [0, 90, 200, 340, 500];
const ROUTE_TAG: Record<string, string> = { HHHH: 'HELLFIRE BARRAGE', LHLHLH: 'HAMMER OF HELL', LLHHHH: 'DEMON CYCLONE', LLHLH: 'CYCLONE KICK', LLLHLH: 'FREIGHT TRAIN', HHLH: 'GRAVE DIGGER', HLLLH: 'COFFIN NAIL', LLLLLH: 'COFFIN NAIL' };
// heavy after n light hits: 0 straight, 1-2 launcher, 3-4 spinning back kick, 5 axe kick (ground bounce)
const HEAVY_AT = ['hstraight', 'upper', 'upper', 'hspin', 'hspin', 'haxe', 'haxe'];
const frameOf = (m: Move, t: number): [Atlas, number] => {
  for (const [a, f, until] of m.anim) if (t < until || until === 9) { const at = a(); if (at.frames[f]) return [at, f]; break; }
  return [m.fb[0](), m.fb[1]];
};

// ---------------- enemy types ----------------
interface EDef { finish?: boolean; a: () => Atlas; hp: number; speed: number; reach: number; dmg: number; wind: number; armor: number; sc: number;
  idle: number; walk: number[]; atk: number; wind_f: number; hurt: number; air: number; wall: number; down: number; die: number; score: number; heavy?: boolean; w?: () => Atlas; elite?: boolean }
// the mid-bosses' title cards: name, the line under it, and what they say as the fight starts
const MID_INFO: Record<string, [string, string, string]> = {
  inspector: ['THE INSPECTOR', 'NO TICKET, NO RIDE', 'TICKETS, PLEASE.'],
  collector: ['DAIGO THE COLLECTOR', 'EVERY DEBT GETS PAID', 'PAY UP, HERO.'],
  diver: ['THE DROWNED DIVER', "COME DOWN WHERE IT'S QUIET", 'THE DEEP WANTS YOU.'],
  major: ['MAJOR HAGANE', 'QUARANTINE IS ABSOLUTE', 'NOBODY LEAVES THE ZONE.'],
  gatekeeper: ['THE GATEKEEPER', 'NONE PASS THE THOUSAND GATES', 'TURN BACK, MORTAL.'],
};
// the finale's rival is the other fighter: what the card says depends on who you are playing
const midInfo = (t: string): [string, string, string] => t === 'rival' ? (hv() === 'kyo' ? ['REN ASAGIRI', 'PRIVATE EYE. GOT HERE FIRST.', 'GO HOME, SHIBA. SHE\'S MY CLIENT\'S DAUGHTER.'] : ['KYOKO SHIBA', 'MINISTRY EXORCIST. NO EXCEPTIONS.', 'THE GIRL IS SEALED WITH IT, ASAGIRI. ORDERS.']) : MID_INFO[t] ?? MID_INFO.inspector;
const ED: Record<EType, EDef> = {
  punk: { a: () => A.punk, hp: 70, speed: 150, reach: 74, dmg: 8, wind: 0.34, armor: 0, sc: 1, idle: 0, walk: [0, 1], atk: 2, wind_f: 0, hurt: 3, air: 4, wall: 5, down: 6, die: 7, score: 100, w: () => A.punkW },
  brute: { a: () => A.brute, hp: 210, speed: 92, reach: 92, dmg: 18, wind: 0.6, armor: 0, sc: 1, idle: 0, walk: [0, 1], atk: 3, wind_f: 2, hurt: 4, air: 5, wall: 5, down: 6, die: 7, score: 400, heavy: true, elite: true, w: () => A.bruteW },
  knife: { a: () => A.knife, hp: 55, speed: 240, reach: 96, dmg: 11, wind: 0.24, armor: 0, sc: 1, idle: 0, walk: [1, 0], atk: 2, wind_f: 0, hurt: 4, air: 5, wall: 5, down: 6, die: 7, score: 200, w: () => A.knifeW },
  cop: { a: () => (A.cop.frames.length ? A.cop : A.punk), hp: 76, speed: 130, reach: 80, dmg: 10, wind: 0.36, armor: 0, sc: 1, idle: 0, walk: [0, 1], atk: 2, wind_f: 0, hurt: 5, air: 6, wall: 6, down: 6, die: 7, score: 150, w: () => A.copW },
  // possessed office workers: fast, flimsy, come in packs, swing their briefcases
  salary: { a: () => (A.salary.frames.length ? A.salary : A.punk), hp: 45, speed: 175, reach: 78, dmg: 7, wind: 0.3, armor: 0, sc: 1, idle: 0, walk: [1, 0], atk: 3, wind_f: 2, hurt: 4, air: 5, wall: 5, down: 6, die: 7, score: 80, w: () => A.salaryW },
  // bloated commuters that hang back and spit burning bile in an arc
  // mid-boss of Car 2: a possessed ticket inspector with a giant brass ticket punch
  inspector: { a: () => (A.inspector.frames.length ? A.inspector : A.brute), hp: 620, speed: 118, reach: 118, dmg: 15, wind: 0.42, armor: 0, sc: 1, idle: 0, walk: [1, 0], atk: 3, wind_f: 2, hurt: 4, air: 5, wall: 5, down: 6, die: 7, score: 3000, heavy: true, elite: true },
  // stage 2 and 3 mid-bosses, one per stage (same sheet layout as the Inspector)
  collector: { a: () => A.collector, hp: 700, speed: 125, reach: 132, dmg: 16, wind: 0.46, armor: 0, sc: 1, idle: 0, walk: [1, 0], atk: 3, wind_f: 2, hurt: 4, air: 5, wall: 5, down: 6, die: 7, score: 4000, heavy: true, elite: true },
  diver: { a: () => A.diver, hp: 820, speed: 96, reach: 150, dmg: 18, wind: 0.52, armor: 0, sc: 1, idle: 0, walk: [1, 0], atk: 3, wind_f: 2, hurt: 4, air: 5, wall: 5, down: 6, die: 7, score: 4500, heavy: true, elite: true },
  major: { a: () => A.major, hp: 760, speed: 116, reach: 122, dmg: 15, wind: 0.42, armor: 0, sc: 1, idle: 0, walk: [1, 0], atk: 3, wind_f: 2, hurt: 4, air: 5, wall: 5, down: 6, die: 7, score: 4000, heavy: true, elite: true },
  gatekeeper: { a: () => A.gatekeeper, hp: 900, speed: 104, reach: 142, dmg: 20, wind: 0.5, armor: 0, sc: 1, idle: 0, walk: [1, 0], atk: 3, wind_f: 2, hurt: 4, air: 5, wall: 5, down: 6, die: 7, score: 5000, heavy: true, elite: true },
  crow: { a: () => A.crow, hp: 60, speed: 230, reach: 60, dmg: 10, wind: 0.5, armor: 0, sc: 1, idle: 0, walk: [0, 1], atk: 3, wind_f: 2, hurt: 4, air: 5, wall: 5, down: 6, die: 5, score: 300 },
  lantern: { a: () => A.lantern, hp: 72, speed: 150, reach: 60, dmg: 12, wind: 0.6, armor: 0, sc: 1, idle: 0, walk: [0, 1], atk: 3, wind_f: 2, hurt: 4, air: 5, wall: 5, down: 6, die: 5, score: 300 },
  drone: { a: () => A.drone, hp: 80, speed: 200, reach: 60, dmg: 6, wind: 0.45, armor: 0, sc: 1, idle: 0, walk: [0, 1], atk: 3, wind_f: 2, hurt: 4, air: 5, wall: 5, down: 6, die: 5, score: 350 },
  hostess: { a: () => A.hostess, hp: 110, speed: 125, reach: 86, dmg: 11, wind: 0.42, armor: 0, sc: 1, idle: 0, walk: [1, 2], atk: 7, wind_f: 3, hurt: 4, air: 5, wall: 5, down: 6, die: 6, score: 350 },
  // scenery enemies (v19): Shinsen General's nurses (scalpel) and surgeons (machete), the Ministry camp's possessed soldiers
  nurse: { a: () => A.nurse, hp: 60, speed: 205, reach: 92, dmg: 10, wind: 0.26, armor: 0, sc: 1, idle: 0, walk: [1, 0], atk: 3, wind_f: 2, hurt: 4, air: 5, wall: 5, down: 6, die: 7, score: 200 },
  doctor: { a: () => A.doctor, hp: 115, speed: 125, reach: 116, dmg: 15, wind: 0.44, armor: 0, sc: 1, idle: 0, walk: [1, 0], atk: 3, wind_f: 2, hurt: 4, air: 5, wall: 5, down: 6, die: 7, score: 350 },
  soldier: { a: () => A.soldier, hp: 95, speed: 170, reach: 86, dmg: 11, wind: 0.3, armor: 0, sc: 1, idle: 0, walk: [1, 0], atk: 3, wind_f: 2, hurt: 4, air: 5, wall: 5, down: 6, die: 7, score: 220 },
  spitter: { finish: true, a: () => (A.spitter.frames.length ? A.spitter : A.cop), hp: 95, speed: 70, reach: 70, dmg: 9, wind: 0.4, armor: 0, sc: 1, idle: 0, walk: [1, 0], atk: 3, wind_f: 2, hurt: 4, air: 5, wall: 5, down: 6, die: 7, score: 250, w: () => A.spitterW },
  // stage 4 (Red Lantern Row): the masked geisha dancers spin in with bladed fans; the festival taiko drummers beat the floor into shockwaves
  dancer: { a: () => A.dancer, hp: 70, speed: 215, reach: 100, dmg: 10, wind: 0.3, armor: 0, sc: 1, idle: 0, walk: [1, 0], atk: 3, wind_f: 2, hurt: 4, air: 5, wall: 5, down: 6, die: 7, score: 250 },
  // Kyoko's stage 4 (the Floodworks): drowned rescue divers lunge out of the water; bloated flood workers swing pipe wrenches
  drowned: { a: () => A.drowned, hp: 75, speed: 205, reach: 100, dmg: 10, wind: 0.32, armor: 0, sc: 1, idle: 0, walk: [1, 0], atk: 3, wind_f: 2, hurt: 4, air: 5, wall: 5, down: 6, die: 7, score: 260 },
  worker: { a: () => A.worker, hp: 200, speed: 90, reach: 112, dmg: 17, wind: 0.62, armor: 0, sc: 1, idle: 0, walk: [1, 0], atk: 3, wind_f: 2, hurt: 4, air: 5, wall: 5, down: 6, die: 7, score: 430, heavy: true, elite: true },
  // Ren's stage 5 (Dead Air): cameramen blind you with the camera light then ram you with it; boom operators sweep the long pole
  camera: { a: () => A.camera, hp: 150, speed: 120, reach: 108, dmg: 14, wind: 0.5, armor: 0, sc: 1, idle: 0, walk: [1, 0], atk: 3, wind_f: 2, hurt: 4, air: 5, wall: 5, down: 6, die: 7, score: 360 },
  // Kyoko's stage 5 (Ministry Tower): agents rush in with crackling stun batons; cleaners in hazmat suits spray clouds of grey gas
  agent: { a: () => A.agent, hp: 110, speed: 200, reach: 104, dmg: 12, wind: 0.34, armor: 0, sc: 1, idle: 0, walk: [1, 0], atk: 3, wind_f: 2, hurt: 4, air: 5, wall: 5, down: 6, die: 7, score: 320 },
  hazmat: { a: () => A.hazmat, hp: 170, speed: 95, reach: 150, dmg: 13, wind: 0.6, armor: 0, sc: 1, idle: 0, walk: [1, 0], atk: 3, wind_f: 2, hurt: 4, air: 5, wall: 5, down: 6, die: 7, score: 400 },
  // the finale (THE LAST STOP): pale passengers off the last train come in crowds, quick and flimsy; baggage porters swing a tower of suitcases
  passenger: { a: () => A.passenger, hp: 50, speed: 190, reach: 82, dmg: 8, wind: 0.3, armor: 0, sc: 1, idle: 0, walk: [1, 0], atk: 3, wind_f: 2, hurt: 4, air: 5, wall: 5, down: 6, die: 7, score: 140 },
  porter: { a: () => A.porter, hp: 230, speed: 85, reach: 118, dmg: 18, wind: 0.64, armor: 0, sc: 1, idle: 0, walk: [1, 0], atk: 3, wind_f: 2, hurt: 4, air: 5, wall: 5, down: 6, die: 7, score: 460, heavy: true, elite: true },
  // the finale's mid-boss: the other fighter, drawn from their own sheets (Ren meets Kyoko, Kyoko meets Ren)
  rival: { a: () => (hv() === 'kyo' ? A.rivalRen : A.rivalKyo), hp: 950, speed: 150, reach: 122, dmg: 15, wind: 0.36, armor: 0, sc: 1, idle: 0, walk: [1, 0], atk: 3, wind_f: 2, hurt: 4, air: 5, wall: 5, down: 6, die: 7, score: 6000, heavy: true, elite: true },
  boom: { a: () => A.boom, hp: 90, speed: 175, reach: 150, dmg: 11, wind: 0.38, armor: 0, sc: 1, idle: 0, walk: [1, 0], atk: 3, wind_f: 2, hurt: 4, air: 5, wall: 5, down: 6, die: 7, score: 300 },
  taiko: { a: () => A.taiko, hp: 190, speed: 95, reach: 104, dmg: 16, wind: 0.6, armor: 0, sc: 1, idle: 0, walk: [1, 0], atk: 3, wind_f: 2, hurt: 4, air: 5, wall: 5, down: 6, die: 7, score: 420, heavy: true, elite: true },
  boss: { a: bossSheet, hp: 900, speed: 110, reach: 190, dmg: 16, wind: 0.55, armor: 99, sc: 1, idle: 0, walk: [0, 1], atk: 2, wind_f: 0, hurt: 6, air: 4, wall: 6, down: 6, die: 7, score: 5000, heavy: true },
};

export type EState = 'enter' | 'idle' | 'walk' | 'wind' | 'atk' | 'hurt' | 'air' | 'wall' | 'down' | 'getup' | 'dying' | 'aim' | 'flip' | 'summon' | 'leap' | 'land' | 'guard' | 'fin' | 'hold' | 'held' | 'scream' | 'lever' | 'tired' | 'dgrab' | 'stuck' | 'xleap' | 'xwait' | 'xdive' | 'dragc' | 'xform';
// the three ultimates per fighter, picked on the select screen
export const ULTS: Record<'ren' | 'kyoko', string[]> = { ren: ['DEMON GATE', 'HELLHOUND STAMPEDE', 'BLACK SUN'], kyoko: ['CRIMSON REQUIEM', 'HUNDRED-PETAL SEAL', 'MOONLIGHT IAIDO'] };
export const ULT_TIPS: Record<'ren' | 'kyoko', string[]> = {
  ren: ['One demon cut across the whole screen.', 'Flame hounds tear across the floor, then a rising blast.', 'A black sun drags everyone in, then bursts.'],
  kyoko: ['A crimson cut across the whole screen.', 'Charms stick to every enemy, then go off in a chain.', 'One moonlit draw. Everything splits a beat later.'],
};
interface Hound { x: number; z: number; dir: number; hit: Set<Enemy> }
interface Sup { t: number; kind: number; a: number; go: boolean; ended: boolean; hounds?: Hound[]; sx?: number; tg?: Enemy[]; boomI?: number; booms?: { x: number; y: number; t: number }[]; fromX?: number; toX?: number; hy?: number; lastChip?: number; claws?: { e: Enemy; hx: number; hy: number; got?: boolean }[]; gx?: number; cx?: number; cy?: number; cDir?: number; hitSet?: Set<Enemy>; flashed?: boolean }
export class Enemy {
  x = 0; z = 50; y = 0; vx = 0; vy = 0; vz = 0; face = -1; hp: number; max: number; st: EState = 'enter'; t = 0; d: EDef;
  lf = 0; turnAt = -9; lph = -1; xfAt = -9; xfPend = false; // v58 boss walk sheet: turn frame + phase-transformation pose
  ultMark = false; doom = false; cutT = -1; stompAt = -9; // v68 last stomp, for the painted stomp reaction
  hitT = 0; burnT = 0; cool = rnd(0.4, 1.4); hits = 0; armorHits = 0; tgt = 0; tgtT = 0; poise = 0; armBreak = 0; armAt = -9; gone = false; slot = rnd(-1, 1); spin = 0; rot = 0;
  bounced = false; gb = false; gbKick = 0; clawHp = 150; clawOff = 0; hitFront = true; xf = 0; gp = 3; dizzy = 0; blockT = 0; hurtF = 0; finT = 0; finCd = 0; pat = 'swipe'; swipe = 0; sprint = false; lastHitBy = ''; gun: boolean; ammo = 0; atkHit = false; flash = 0; jugg = 0; mode = 0; tx = 0; otg = 0; scooped = false; tauntT = 0; kdPh = 0; finF = false; phase = 0; dgCd = 0; lvCd = 6; guardian = false; away = false; missed = false; diveX = 0; diveZ = 0; drawA: Atlas | null = null; drawI = 0; drawSc = 1; wallN = 0;
  // how this one comes at you: rushers sprint straight in, circlers orbit for a few seconds then commit,
  // stalkers hang back while others attack but lose patience and come in anyway; gunmen walk in shooting
  temper: 'rush' | 'circle' | 'stalk' | 'gun' = 'stalk'; circleT = 0; ang = rnd(0, 6.28); spinDir = Math.random() < 0.5 ? -1 : 1; waitT = 0; patience = rnd(1.6, 3.2);
  constructor(public type: EType, public name: string, x: number, z: number, gun = false) {
    this.d = ED[type]; this.hp = this.max = this.d.hp * [0.75, 1, 1.3][S.diff ?? 1]; this.x = x; this.z = z; this.gun = gun; this.ammo = gun ? 6 : 0;
    if (gun) this.temper = 'gun';
    else if (type !== 'boss') { const r = Math.random(), rushy = type === 'knife' || type === 'punk' || type === 'salary' || type === 'nurse' || type === 'soldier' ? 0.55 : type === 'brute' ? 0.35 : 0.25;
      this.temper = r < rushy ? 'rush' : r < rushy + 0.35 && type !== 'spitter' ? 'circle' : 'stalk';
      // some of the dead don't shamble: they sprint straight at you
      if ((type === 'punk' || type === 'salary' || type === 'knife' || type === 'nurse' || type === 'soldier') && Math.random() < 0.35) { this.temper = 'rush'; this.sprint = true; } }
    // v47 (Philip 6 Dec): golems wear a bit of armour and always walk straight in to grab you
    if (type === 'brute') { this.poise = GOLEM_POISE; this.temper = 'rush'; this.sprint = false; }
    if (this.temper === 'circle') this.circleT = rnd(1.6, 3.4);
  }
  get a() { return this.d.a(); }
  get alive() { return this.hp > 0; }
}

export interface Prop { kind: PropDef['kind']; x: number; z: number; hp: number; item?: PropDef['item']; gone: boolean; shake: number }
export interface Item { kind: 'rifle' | 'pistol' | 'bento' | 'coffee'; x: number; z: number; y: number; vy: number; vx: number; spin: number; t: number; gone: boolean }
interface P { x: number; y: number; vx: number; vy: number; t: number; life: number; kind: 'star' | 'spark' | 'hspark' | 'hburst' | 'aura' | 'debris' | 'dust' | 'ash' | 'shell' | 'glass' | 'puff' | 'ring' | 'tracer' | 'flash' | 'crack' | 'spike' | 'gore' | 'gib' | 'splat' | 'slashfx' | 'charm' | 'sealring' | 'charmfly' | 'claw' | 'steam' | 'drop' | 'ripple'; col: string; s: number; r: number; vr: number; x2?: number; y2?: number; floor?: number; front?: boolean }
interface Light { x: number; y: number; r: number; col: [number, number, number]; i: number; t: number; life: number }
interface Tag { text: string; t: number }

// ---------------- hero ----------------
export type HState = 'idle' | 'walk' | 'run' | 'jump' | 'atk' | 'hurt' | 'knock' | 'down' | 'getup' | 'pick' | 'shoot' | 'duck' | 'dead' | 'climb' | 'cine' | 'skid' | 'grabbed' | 'hold';
export class Hero {
  x = 160; z = 60; y = 0; vx = 0; vy = 0; face = 1; hp = 100; lives = 5; spirit = 34; st: HState = 'idle'; t = 0;
  move: Move | null = null; chain = 0; queued = ''; hitSet = new Set<Enemy | Prop>(); inv = 0; walkT = 0;
  gun: { kind: 'rifle' | 'pistol'; ammo: number } | null = null; fireT = 0; shotT = 0; lastTapX = 0; tapT = 0; airAtk = false; flash = 0; chainT = 0; lights = 0; skidT = 0; landT = 0; seq = ''; bumpT = 0; mash = 0; recoil = 0; grabBy: Enemy | null = null;
  vic = -1; // v68 boss-clear victory pose start time (game clock), -1 = not posing
  hold: Enemy | null = null; holdN = 0; kneeT = 0; rh: Enemy | null = null; rhT = 0; airDash = false; adT = 0; wallK = false; pile: Enemy | null = null; parryAt = -9; lAt = -9; hAt = -9; gbGo = false;
  bufA = -9; bufH = -9; launchT = 0; chase = false; airN = 0; charge = 0; charged = false; dcN = 0; dc = 0; qD = -9; qS = -9; qSx = 0;
}

// the Conductor's entrance, in seconds: lights die and he walks in, four stills, the ticket, the split-screen card
const CI_LEN = 10.8, CI_STILLS = 2.4, CI_TICKET = 5.6, CI_CARD = 7.6;
export class Game {
  room!: Room; ri = 0; hero = new Hero(); enemies: Enemy[] = []; props: Prop[] = []; items: Item[] = []; parts: P[] = []; lights: Light[] = []; bolts: { x: number; z: number; y: number; dir: number; t: number; hit: Set<Enemy>; kyo?: boolean }[] = []; globs: { x: number; z: number; y: number; vx: number; vy: number; vz: number; t: number }[] = []; shots: Shot[] = []; acid: { x: number; z: number; t: number; tick: number }[] = [];
  waveT = 9; cam = 0; lockL = 0; lockR = 0; locked = false; wave = 0; pending: { s: Spawn; t: number }[] = []; time = 0; clock = 0;
  justDodges = 0;
  score = 0; combo = 0; comboT = 0; comboBest = 0; tags: Tag[] = []; freeze = 0; shake = 0; shakeX = 0; shakeY = 0;
  goT = 0; fade = 0; fadeDir = 0; nextRoom = -1; banner = ''; bannerT = 0; target: Enemy | null = null; targetT = 0;
  over = false; cleared = false; bossDead = 0; vicT = -99; beamT = 4; beamX = -1; tunnelT = 0; kills = 0; hitsTotal = 0; damageTaken = 0;
  god = false; started = false;
  // God mode extras (set from the God mode menu)
  godSpirit = false; godGun: '' | 'pistol' | 'rifle' = ''; godPower = false; godGunT = 0;
  tfx: TrainFx = { time: 0, cam: 0, ri: 0, pass: 0, passDir: 1, nextPass: 6, burst: 0, wasOut: false, cans: [] };
  fin: { e: Enemy; t: number; kind: number; kyo?: boolean; byKyo?: boolean; qte?: { fill: number; n: number; rt: number } } | null = null; finGun: { kind: 'rifle' | 'pistol'; ammo: number } | null = null; finCount = 0; finZoom = 0;
  ultNag = -9; lampHit = new Map<object, number>(); steamT = 0; stepT = 0; finishers = 0; bossIntro = 0; bossIntroLen = 2.6; bossSeen = false; rflash = 0; lurch = 0; lurchDir = 1; waves: { x: number; z: number; dir: number; t: number; hit: boolean }[] = []; fires: { x: number; z: number; t: number; life: number; tick: number }[] = []; fireT = 0;
  // the Conductor's set pieces: the uncoupled gap, lights out, the windscreen drag to the roof, the rival train
  gapX = 0; uncT = 0; carBack = 0; edgeCd = 0; darkT = 0; darkCd = 0; drag: { t: number; e: Enemy } | null = null; dragFade = 0; onRoof = false; rival: { t: number; life: number } | null = null; rivalCd = 0;
  // the finale: the other fighter leaps in now and then and hits the Last Passenger
  ally: { t: number; x0: number; x1: number; z: number; s: number; hit: boolean } | null = null; allyCd = 8;
  // OVA impact panels: on a big hit the background drops out for a flat colour burst with coloured speed lines
  panel: { t: number; life: number; x: number; y: number; c1: string; c2: string; seed: number } | null = null; panelCd = 0;
  sets: SetState = newSets(); slow = 0; lightsT = 0; flyHint = false; wflash = 0; camKick = 0; impact = 0; midIntro = 0; midBoss: Enemy | null = null; sup: Sup | null = null; supFx = 0; ultPose = 0; poseKind = 0; pin = 0; pinT = 0; parries = 0;
  // v20 effects: afterimage ghosts (world x), the wet-floor reflection pass, the last-enemy KO beat, the old-tape film look
  ghosts: { a: Atlas; i: number; x: number; y: number; f: boolean; t: number }[] = []; ghostLast = 0; reflecting = false; koT = 0; koE: Enemy | null = null; filmK = 0;
  // v63 Ultimate + finisher upgrades (Philip 6 Dec 18:37 / 18:38)
  inkK = 0; negT = 0; negCd = 0; doomT = 0; supWas = false; finSlow = false; stampT = 0; stampKyo = false; scorch: { x: number; z: number; t: number; s: number; v: number }[] = [];
  orbs: { x: number; y: number; t: number; kyo: boolean }[] = [];
  pe: Partial<Record<EdgeKey, boolean>> = {};
  // v50 co-op (Philip 6 Dec): two heroes on one screen. this.hero always points at the one being updated or drawn;
  // as(i) swaps the pointer, the sprite sheets and the move set over to that player's fighter.
  coop = false; cpu = false; heroes: Hero[] = []; hid: ('ren' | 'kyoko')[] = ['ren']; pi = 0; lead = 0; pe2: Partial<Record<EdgeKey, boolean>> = {}; frameN = 0;
  as(i: number) {
    if (!this.coop) return; this.pi = i; this.hero = this.heroes[i];
    if (HERO.id !== this.hid[i]) { setHero(this.hid[i]); applyHeroMoves(this.hid[i]); }
  }
  enableCoop(ids: ['ren' | 'kyoko', 'ren' | 'kyoko']) {
    this.coop = true; this.hid = ids; const h2 = new Hero(); h2.lives = this.hero.lives; h2.x = this.hero.x - 60; h2.z = 30; h2.face = 1;
    this.heroes = [this.hero, h2]; this.pi = 0; setHero(ids[0]); applyHeroMoves(ids[0]);
  }
  // who an enemy goes for: the nearest fighter still standing, re-chosen every couple of seconds
  tgtOf(e: Enemy, dt: number): number {
    e.tgtT -= dt; const dead = (i: number) => this.heroes[i].st === 'dead';
    if (e.tgtT <= 0 || dead(e.tgt)) {
      const d = (i: number) => dead(i) ? 1e9 : Math.abs(this.heroes[i].x - e.x) + 2 * Math.abs(this.heroes[i].z - e.z);
      e.tgt = d(1) < d(0) * (e.tgt === 1 ? 1.25 : 0.8) ? 1 : 0; e.tgtT = rnd(1.4, 2.8);
    }
    return e.tgt;
  }
  booms: { x: number; y: number; t: number; s: number }[] = [];
  style = 0; styleRank = 0; styleRecent: string[] = [];
  // v55: one set of scratch canvases shared by every Game (a new Game per stage used to allocate fresh ones; iPad Safari is slow to free canvas memory)
  lc = SCRATCH.lc; lx: CanvasRenderingContext2D; tc = SCRATCH.tc; tx: CanvasRenderingContext2D;
  constructor() {
    this.lx = SCRATCH.lx; this.tx = SCRATCH.tx;
  }

  // ---------- rooms ----------
  load(i: number) {
    this.ri = i; this.room = ROOMS[i]; bossSkin = (this.room.boss as BossSkin) || (heroOf(this.room) === 'kyo' ? 'matron' : 'conductor'); this.enemies = []; this.items = []; this.parts = []; this.lights = []; this.bolts = []; this.globs = []; this.shots = []; this.acid = []; this.pending = [];
    this.props = this.room.props.map((p) => ({ ...p, hp: p.kind === 'drum' ? 20 : p.kind === 'crate' ? 24 : 14, gone: false, shake: 0 }));
    this.sets = newSets(); this.wave = 0; this.locked = false; this.cam = 0; this.goT = 0; this.waves = []; this.fires = []; this.lurch = 0;
    this.gapX = 0; this.uncT = 0; this.carBack = 0; this.darkT = 0; this.darkCd = 0; this.drag = null; this.dragFade = 0; this.onRoof = false; this.rival = null; this.rivalCd = 0;
    this.tfx.cans = newCans(this.room); this.tfx.pass = 0; this.tfx.nextPass = 5 + Math.random() * 4; this.tfx.wasOut = false; this.tfx.burst = 0;
    const h = this.hero; h.x = 120; h.z = 55; h.y = 0; h.vx = 0; h.vy = 0; h.face = 1; if (h.st !== 'cine') this.setH('idle');
    if (this.coop) for (const q of this.heroes) if (q !== h && q.st !== 'dead') { q.x = 70; q.z = 28; q.y = 0; q.vx = 0; q.vy = 0; q.face = 1; q.st = 'idle'; q.t = 0; q.grabBy = null; q.hold = null; q.move = null; }
    this.banner = this.room.title; this.bannerT = 2.2; this.beamT = 3.5; this.beamX = -1;
    this.ally = null; this.allyCd = 8; if (bossSkin === 'lastpass') this.fireT = 5;
  }
  // the furthest back anyone may stand at world x: a little in front of the floor's back edge, and in front of the
  // painted furniture that pokes out onto the floor (BACK_Y, per picture, mirrored like the picture is)
  zTop(x: number) {
    const r = this.room, span = r.floorBot - r.floorTop; let top = 95;
    const pw = 1083, k = Math.max(0, Math.floor(x / pw)), key = r.bg[k % r.bg.length], ys = BACK_Y[key];
    if (ys && !r.roof) {
      const mir = k % 2 === (r.mirror === 'even' ? 0 : 1) && (!!r.mirror || r.bg.length === 1 || r.bg[0] === r.bg[1]);
      let lx = x - k * pw; if (mir) lx = pw - lx; const f = clamp(lx / pw, 0, 1) * (ys.length - 1), i = Math.min(ys.length - 2, Math.floor(f)), y = ys[i] + (ys[i + 1] - ys[i]) * (f - i);
      top = Math.min(top, ((r.floorBot - (y + 8)) / span) * 100);
    }
    return clamp(top, 40, 100);
  }
  fy(z: number) { const r = this.room; return r.floorBot - (z / 100) * (r.floorBot - r.floorTop); }   // screen y of the floor at depth z

  // ---------- update ----------
  update(dt: number, pad: Pad, pad2?: Pad) {
    const padOne = pad;
    if (this.coop) this.as(this.sup || this.fin || this.drag ? this.lead : 0);
    if (this.coop && pad2) { if (this.fin || this.sup || this.bossIntro > 0 || this.midIntro > 0 || this.drag) this.pe2 = {}; else for (const k of EDGE_KEYS) if (pad2[k]) this.pe2[k] = true; if (this.lead === 1) pad = pad2; }
    // presses made during hit-stop or slow frames are kept for the next frame Ren can act on (they used to be dropped)
    if (this.fin || this.sup || this.bossIntro > 0 || this.midIntro > 0 || this.drag) this.pe = {}; else for (const k of EDGE_KEYS) if (pad[k]) this.pe[k] = true;
    if (this.fadeDir) {
      this.fade = clamp(this.fade + this.fadeDir * dt * 3, 0, 1);
      if (this.fade >= 1 && this.fadeDir > 0) { this.load(this.nextRoom); this.fadeDir = -1; }
      else if (this.fade <= 0 && this.fadeDir < 0) this.fadeDir = 0;
    }
    // parry slow motion: the world runs at a third of the speed for a moment
    if (this.slow > 0) { this.slow -= dt; dt *= 0.3; }
    // last enemy down: the world drops to a crawl, then eases back to speed
    if (this.koT > 0) { this.koT -= dt; const k = Math.max(0, this.koT) / KO_LEN; dt *= 1 - 0.78 * Math.min(1, k * 1.6); if (this.koT <= 0) this.koE = null; }
    // v63: the ink-wash freeze (the stage drains to ink while an Ultimate plays), impact frames, the soul orbs and the EXORCISED stamp
    { const on = this.sup ? 1 : 0; this.inkK += (on - this.inkK) * Math.min(1, dt * (on ? 10 : 4)); if (this.inkK < 0.01) this.inkK = 0; }
    this.negT = Math.max(0, this.negT - dt); this.negCd = Math.max(0, this.negCd - dt); this.stampT = Math.max(0, this.stampT - dt);
    for (const o of this.orbs) o.t += dt; this.orbs = this.orbs.filter((o) => o.t < ORB_T + 0.25);
    for (const q of this.scorch) q.t += dt; this.scorch = this.scorch.filter((q) => q.t < SCORCH_T);
    if (this.finSlow && this.slow <= 0) { this.finSlow = false; this.wflash = 0.14; this.shake = Math.max(this.shake, 12); }
    { const supNow = !!this.sup; if (this.supWas && !supNow) this.doomStart(); this.supWas = supNow; }
    if (this.doomT > 0) { this.doomT -= dt; if (this.doomT <= 0) this.doomBurst(); }
    { const on = this.sup || this.supFx > 0 || this.bossIntro > 0 || this.midIntro > 0 ? 1 : 0; this.filmK += (on - this.filmK) * Math.min(1, dt * (on ? 9 : 4)); if (this.filmK < 0.01) this.filmK = 0; }
    if (this.panel) { this.panel.t += dt; if (this.panel.t > this.panel.life) this.panel = null; } this.panelCd -= dt;
    this.wflash = Math.max(0, this.wflash - dt); this.camKick *= Math.pow(0.0005, dt); this.impact = Math.max(0, this.impact - dt); this.lightsT = Math.max(0, this.lightsT - dt); this.supFx = Math.max(0, this.supFx - dt); this.ultPose = Math.max(0, this.ultPose - dt); this.pinT -= dt; if (this.pinT <= 0) this.pin = 0;
    this.time += dt;
    this.godTick(dt);
    this.rflash = Math.max(0, this.rflash - dt);
    if (this.bossIntro > 0) {
      if (this.bossIntroLen === CI_LEN) this.condIntro(dt, pad);
      this.bossIntro -= dt; this.updateParts(dt); return; }
    if (this.midIntro > 0) { this.midIntro -= dt; this.updateParts(dt); if (this.midIntro <= 0) this.addTag(midInfo(this.midBoss?.type ?? 'inspector')[2], 0); return; }
    if (this.sup) { this.updateSuper(dt); this.updateParts(dt); for (const l of this.lights) l.t += dt; this.lights = this.lights.filter((l) => l.t < l.life); return; }
    if (this.freeze > 0) { this.freeze -= dt; this.updateParts(dt * 0.25); for (const q of this.parts) if (q.kind === 'hspark' || q.kind === 'hburst') { q.t += dt * 0.6; q.x += q.vx * dt * 0.6; q.y += q.vy * dt * 0.6; } return; }
    if (!this.over && !this.cleared) this.clock += dt;
    if (this.style > 0) { this.style = Math.max(0, this.style - dt * (14 + this.style * 0.05)); let r = 0; for (let i = 0; i < STYLE_AT.length; i++) if (this.style >= STYLE_AT[i]) r = i; this.styleRank = Math.min(this.styleRank, r); }
    this.shake = Math.max(0, this.shake - dt * 30);
    const rs = (this.room.shake || 0) * (S.shake ? 1 : 0);
    { const sk = S.shake ? 1 : 0; this.shakeX = ((Math.random() - 0.5) * this.shake + Math.sin(this.time * 9) * rs * 0.6) * sk; this.shakeY = ((Math.random() - 0.5) * this.shake + Math.sin(this.time * 13.7) * rs) * sk; }
    this.finZoom += ((this.fin ? 1 : 0) - this.finZoom) * Math.min(1, dt * 6);
    this.tfx.time = this.time; this.tfx.cam = this.cam; updateTrain(this.tfx, this.room, dt, [this.hero, ...this.enemies], sfx);
    if (this.tfx.pass > 1.0 && this.tfx.pass - dt <= 1.0) this.shake = Math.max(this.shake, 5);
    if (this.drag) { this.updateDrag(dt); this.updateParts(dt); for (const l of this.lights) l.t += dt; this.lights = this.lights.filter((l) => l.t < l.life); for (const t of this.tags) t.t -= dt; this.tags = this.tags.filter((t) => t.t > 0); return; }
    this.dragFade = Math.max(0, this.dragFade - dt * 1.6);
    if (this.fin) { this.updateFinisher(dt, pad); this.updateParts(dt); for (const l of this.lights) l.t += dt; this.lights = this.lights.filter((l) => l.t < l.life); for (const t of this.tags) t.t -= dt; this.tags = this.tags.filter((t) => t.t > 0); return; }
    if (this.coop && pad2) {
      const pads = [padOne, pad2];
      for (let i = 0; i < 2; i++) {
        this.as(i); if (this.hero.st === 'dead') continue;
        const pe = i ? this.pe2 : this.pe, pp: Pad = { ...blankPad(), ...pads[i] }; for (const k of EDGE_KEYS) if (pe[k]) pp[k] = true; if (i) this.pe2 = {}; else this.pe = {};
        const had = !!(this.sup || this.fin); this.updateHero(dt, pp); if (!had && (this.sup || this.fin)) this.lead = i; this.edgeCheck(dt);
      }
      this.as(0);
    } else {
      { const pp: Pad = { ...blankPad(), ...pad }; for (const k of EDGE_KEYS) if (this.pe[k]) pp[k] = true; this.pe = {}; this.updateHero(dt, pp); }
      this.edgeCheck(dt);
    }
    if (this.room.lift) updateLift(this, dt); else this.updateWaves(dt);
    updateSets(this, dt);
    for (const e of this.enemies) { if (e.doom && this.doomT > 0) continue; if (this.coop) this.as(this.tgtOf(e, dt)); const hadDrag = !!this.drag; this.updateEnemy(e, dt); if (this.coop && !hadDrag && this.drag) this.lead = this.pi; }
    this.enemies = this.enemies.filter((e) => !e.gone);
    // hazards and pick-ups check one fighter a frame in turn (each still gets checked every other frame)
    if (this.coop) { this.frameN++; const k = this.frameN % 2; this.as(this.heroes[k].st === 'dead' ? 1 - k : k); }
    this.updateItems(dt); this.updateBolts(dt); this.updateGlobs(dt); updateShots(this, dt); this.updateParts(dt); this.updateBossFx(dt); this.updateWeather(dt);
    if (this.room.roof) this.updateBeams(dt);
    this.comboT -= dt; if (this.comboT <= 0 && this.combo) { this.combo = 0; }
    for (const t of this.tags) t.t -= dt; this.tags = this.tags.filter((t) => t.t > 0);
    this.bannerT -= dt; this.targetT -= dt; if (this.targetT <= 0) this.target = null;
    for (const l of this.lights) l.t += dt; this.lights = this.lights.filter((l) => l.t < l.life);
    for (const p of this.props) p.shake = Math.max(0, p.shake - dt * 8);
    // camera
    if (this.coop) this.as(0);
    const h = this.hero; let want = h.x - W * 0.42 + h.face * 40;
    if (this.coop) { const up = this.heroes.filter((q) => q.st !== 'dead'); if (up.length) { const a = Math.min(...up.map((q) => q.x)), b = Math.max(...up.map((q) => q.x)); want = clamp((a + b) / 2 - W / 2, b - W + 60, a - 60); } }
    let lo = 0, hi = this.room.width - W; if (this.locked) { lo = Math.max(lo, this.lockL); hi = Math.min(hi, this.lockR - W); }
    this.cam += (clamp(want, lo, Math.max(lo, hi)) - this.cam) * Math.min(1, dt * 6);
    this.cam = clamp(this.cam, lo, Math.max(lo, hi));
    if (this.coop) for (const q of this.heroes) if (q.st !== 'dead' && q.st !== 'cine') q.x = clamp(q.x, this.cam + 24, this.cam + W - 24);
    if (this.bossDead > 0) { this.bossDead -= dt; if (this.bossDead <= 0) this.cleared = true; }
    // v68 Philip: after the boss, the hero turns his back and lights up (Ren) / Kyoko's own pose, before the results
    if (this.vicT > -50 && this.bossDead > 0) { this.vicT += dt;
      if (this.vicT >= 0 && !this.fin && !this.sup && this.ultPose <= 0) for (const q of (this.coop ? this.heroes : [this.hero])) if (q.vic < 0 && q.st !== 'dead' && q.y <= 0 && q.st !== 'grabbed') {
        q.vic = this.time; q.move = null; q.hold = null; q.vx = 0; q.vy = 0; q.st = 'cine'; q.t = 0; q.gun = null;
        if (this.target && this.target.type === 'boss') q.face = this.target.x > q.x ? 1 : -1; } }
  }

  // ---------- waves ----------
  updateWaves(dt: number) {
    const r = this.room, h = this.hero;
    if (!this.locked && this.wave < r.waves.length && (this.wave === 0 && !r.boss ? this.started && h.st !== 'cine' && this.bannerT < 1.6 : h.x > r.waves[this.wave].at + W * 0.15)) {
      const wv = r.waves[this.wave];
      this.locked = true; this.lockL = this.cam; this.lockR = this.cam + W; if (wv.spawns.some((sp) => sp.type !== 'boss')) voice('th', 'call', 0.6);
      if (r.id === 'cab') { this.lockL = 0; this.lockR = r.width; }
      wv.spawns.forEach((s) => this.pending.push({ s, t: s.delay || 0 })); this.waveT = 0;
      this.wave++; this.goT = 0;
    }
    this.waveT += dt;
    for (const p of this.pending) { p.t -= dt; if (p.t <= 0) this.spawn(p.s); }
    this.pending = this.pending.filter((p) => p.t > 0);
    if (this.locked && !this.pending.length && !this.enemies.some((e) => e.alive)) {
      this.locked = false; this.goT = 3; sfx('go');
    }
    if (this.goT > 0) this.goT -= dt;
    // exit at the right end, once every wave is done
    if (!this.locked && this.wave >= r.waves.length && r.exit.kind !== 'boss' && h.x > r.width - 90 && !this.fadeDir && this.ri < ROOMS.length - 1 && stageOf(ROOMS[this.ri + 1]) === stageOf(r)) {
      this.nextRoom = this.ri + 1; this.fadeDir = 1; sfx(r.exit.kind === 'door' ? 'door' : 'step');
    }
  }
  spawn(s: Spawn) {
    // co-op: both heroes are already here, so the finale skips the hero-vs-hero fight
    if (this.coop && s.type === 'rival') return;
    const z = s.z ?? rnd(10, 90);
    // the first ones of a fight are already in view and coming at you; later ones arrive from off screen
    const x = s.side === 'L' ? this.cam - 80 : s.side === 'T' ? this.hero.x + 200 : this.cam + W + (this.waveT < 0.5 && s.type !== 'boss' && !MIDS.has(s.type) ? -30 : 80);
    const e = new Enemy(s.type, s.name || s.type.toUpperCase(), x, z, !!s.gun);
    e.face = s.side === 'L' ? 1 : -1; e.st = 'enter'; e.t = 0;
    if (s.type === 'boss') { e.x = this.room.width - 220; e.z = 50; e.st = 'idle'; this.target = e; this.targetT = 999; e.cool = 1.2; if (!this.bossSeen) { this.bossSeen = true;
        // the Conductor gets the full film treatment: lights die, the whistle, the stills, the ticket, the split-screen card
        if (bossSkin === 'conductor' && this.room.id === 'cab' && IMG['cs_cond_1']?.naturalWidth) { this.bossIntro = this.bossIntroLen = CI_LEN; e.st = 'walk'; this.bannerT = 0; }
        else { this.bossIntro = this.bossIntroLen = 2.6; sfx('bossRoar'); if (NEWBOSS.has(bossSkin)) voice(bossSkin, 'taunt'); } } }
    doorSpawn(this, e);
    if (FLY.has(s.type)) { e.y = (HOVER[s.type] ?? 240) - 30; e.st = 'walk'; e.cool = rnd(1.2, 2.2); if (!this.flyHint) { this.flyHint = true; this.addTag('FLYERS: JUMP ATTACK OR UPPERCUT TO KNOCK THEM DOWN', 0); } }
    if (s.name === 'BODYGUARD') e.guardian = true;
    if (MIDS.has(s.type)) { this.target = e; this.targetT = 999; this.midIntro = 2.2; this.midBoss = e; sfx('whistle'); sfx('bossRoar'); e.x = this.cam + W - 120; e.st = 'idle'; e.cool = 1.4; }
    this.enemies.push(e);
  }

  // ---------- hero ----------
  setH(st: HState) { const h = this.hero; h.st = st; h.t = 0; }
  updateHero(dt: number, p: Pad) {
    const h = this.hero; if (S.aura) this.aura(dt); h.t += dt * (h.st === 'atk' && h.move && !h.move.spirit ? movePace(h.move.name, h.seq) : 1); h.chainT -= dt; h.landT -= dt; if (h.chainT <= 0 && h.st !== 'atk') h.chain = 0; h.inv = Math.max(0, h.inv - dt); h.flash = Math.max(0, h.flash - dt); h.shotT = Math.max(0, h.shotT - dt); h.recoil = Math.max(0, h.recoil - dt);
    const r = this.room; const zmin = 0, zmax = 100;
    const canAct = h.st === 'idle' || h.st === 'walk' || h.st === 'run';
    if (h.st === 'cine' || h.st === 'dead') return;
    if (manGun(this, dt, p)) return;
    h.kneeT -= dt;
    if (h.rh) { const e = h.rh; if (h.st !== 'atk' || h.move !== M.rhouse || !e.alive) { if (e.st === 'held') { e.st = 'hurt'; e.t = 0; } h.rh = null; } else { e.x = h.x + h.face * 60; e.z = h.z; e.y = 0; h.rhT -= dt; if (h.rhT <= 0) this.roundLand(); } }
    if (p.attackP) h.lAt = this.time; if (p.tauntP) { h.hAt = this.time; h.parryAt = this.time; }
    h.launchT -= dt; h.dc -= dt;
    // press buffer: a hit pressed while still recovering (stagger, skid, getting up, an ender's follow-through, just before landing) comes out as soon as Ren can move
    { const mv = h.move; const bufOk = h.st === 'hurt' || h.st === 'skid' || h.st === 'getup' || h.st === 'pick' || (h.st === 'atk' && !!mv && (ENDERS.has(mv.name) || !!mv.spirit) && h.t > mv.start) || (h.st === 'jump' && h.airAtk && h.y < 70 && h.vy > 0);
      if (bufOk) { if (p.attackP) h.bufA = this.time; if (p.tauntP) h.bufH = this.time; } }
    // the ULTIMATE button (or light + heavy together) on a full spirit bar: the OVA super, big damage to everything on screen
    if (p.ultP && h.st !== 'grabbed' && !this.fin) {
      if (h.spirit >= 100 && h.st !== 'knock' && h.st !== 'down') { if (h.gun) { this.items.push({ kind: h.gun.kind, x: h.x, z: h.z, y: 60, vy: -420, vx: -h.face * 80, spin: 0, t: 0, gone: false }); h.gun = null; } this.startSuper(); return; }
      if (h.spirit < 100 && this.time - this.ultNag > 0.6) { this.ultNag = this.time; this.addTag('SPIRIT NOT FULL', 0); sfx('empty'); }
    }
    // light + heavy together on a full spirit bar: the OVA super
    if (h.spirit >= 100 && !h.gun && (p.attackP || p.tauntP) && Math.abs(h.lAt - h.hAt) < 0.12 && (canAct || h.st === 'skid' || (h.st === 'atk' && h.t < 0.16))) { this.startSuper(); return; }
    // horizontal limits: the room, and the screen while a wave is on
    const xmin = Math.max(this.gapX ? this.gapX + 20 : 0, this.locked ? this.lockL + 30 : Math.max(40, this.cam + 30)), xmax = Math.min(this.locked ? this.lockR - 30 : r.width - 30, this.coop ? this.cam + W - 30 : 1e9);
    if (canAct) {
      // double-tap to run
      if (p.leftP || p.rightP) { const dir = p.rightP ? 1 : -1; if (h.tapT > 0 && h.lastTapX === dir) this.setH('run'); h.lastTapX = dir; h.tapT = 0.25; }
      h.tapT -= dt;
      if (p.dash && Math.abs(p.x) > 0.2 && h.st !== 'run') this.setH('run');
      const sp = h.st === 'run' ? 430 : 245;
      const mx = p.x, mz = -p.y;
      if (h.st === 'run') { if (Math.abs(mx) < 0.2 || Math.sign(mx) !== h.face) { this.setH('skid'); h.vx = h.face * 300; } }
      // running into someone is a hit: it staggers them (no knockdown) and opens a combo
      if (h.st === 'run' && h.t > 0.08) for (const e of this.enemies) {
        if (!e.alive || e.st === 'air' || e.st === 'down' || e.st === 'dying' || e.st === 'enter' || e.st === 'getup') continue;
        const dx = (e.x - h.x) * h.face; if (dx < 10 || dx > 66 || Math.abs(e.z - h.z) > 20) continue;
        this.hitEnemy(e, 4, h.face * 40, 0, false, 'bump'); if (e.st === 'hurt') { e.t = -0.25; e.vx = h.face * 90; }
        this.setH('idle'); h.chainT = 0.5; h.seq = ''; h.x -= h.face * 6; this.addTag('DASH HIT', 10); break;
      }
      h.x += mx * sp * dt; h.z += mz * 165 * dt;
      if (Math.abs(mx) > 0.1) h.face = mx > 0 ? 1 : -1;
      // walking into a staggered enemy grabs them
      if (h.st === 'walk' && !h.gun && mx * h.face > 0.3) for (const e of this.enemies) {
        if (!e.alive || e.type === 'boss' || e.y > 5) continue;
        const stunned = (e.st === 'hurt' && e.t > -0.05) || (e.dizzy > 0 && (e.st === 'idle' || e.st === 'walk' || e.st === 'hurt'));
        // v37 (Philip 6 Dec: both heroes grapple): any ordinary zombie that isn't mid-attack can be grabbed by walking right up to it, Final Fight style;
        // elites still need to be dizzy, mid-bosses and bosses can't be held
        const free = !e.d.elite && !MIDS.has(e.type) && (e.st === 'idle' || e.st === 'walk');
        if ((!stunned && !free) || (e.d.elite && e.dizzy <= 0) || MIDS.has(e.type)) continue;
        const dx = (e.x - h.x) * h.face; if (dx < 20 || dx > (stunned ? 80 : 62) || Math.abs(e.z - h.z) > 16) continue;
        this.grab(e); return;
      }
      if (h.st !== 'run') { if (Math.abs(mx) + Math.abs(mz) > 0.15) { if (h.st !== 'walk') this.setH('walk'); h.walkT += dt * (0.6 + Math.hypot(mx, mz)); } else if (h.st !== 'idle') this.setH('idle'); }
      else h.walkT += dt * 2;
      // roof: duck under beams
      if (r.roof && p.y > 0.6 && h.st !== 'run') { this.setH('duck'); }
      // actions
      const bA = !p.attackP && this.time - h.bufA < BUF && !h.gun, bH = !p.tauntP && this.time - h.bufH < BUF && !h.gun; if (bA) h.bufA = -9; if (bH) h.bufH = -9;
      if (p.jumpP && h.launchT > 0) this.chaseJump();
      else if (p.jumpP) { this.setH('jump'); h.vy = -640; h.vx = mx * (h.st === 'run' ? 360 : 240); h.airAtk = false; sfx('jump'); }
      else if (p.specialP && Math.abs(p.x) > 0.5 && h.spirit >= 17) { h.face = p.x > 0 ? 1 : -1; this.startMove('blast'); }
      else if (p.specialP && h.spirit >= 34) this.startMove('slam');
      else if (p.attackP || bA || (p.attack && h.gun?.kind === 'rifle')) {
        if (h.gun) this.fire(); else if (h.st === 'run') { h.seq = ''; this.startMove('slide'); } else this.startMove(this.route(p.y < -0.6 ? 'H' : 'L', p), true);
      }
      else if (p.tauntP || bH) { if (!this.tryFinisher() && !h.gun) this.startMove(this.route('H', p), true); }
      // pick up what you walk over
      else for (const it of this.items) if (!it.gone && it.y === 0 && Math.abs(it.x - h.x) < 34 && Math.abs(it.z - h.z) < 16 && it.t > 0.4) { this.pickup(it); break; }
    }
    switch (h.st) {
      case 'jump': {
        // air dash: a short flat burst (dash button), once per jump
        if (h.adT > 0) { h.adT -= dt; h.vy = Math.min(h.vy, 30); if (Math.random() < 0.6) this.parts.push({ x: h.x - h.face * 30, y: this.fy(h.z) - h.y - rnd(40, 160), vx: -h.face * 200, vy: 0, t: 0, life: 0.25, kind: 'puff', col: '#a060ff', s: rnd(3, 6), r: 0, vr: 0 }); }
        else h.vy += GRAV * (h.pile ? 1.8 : 1) * dt;
        // air string: each air hit holds Ren up for a moment so the next one connects
        if (h.chase && h.airAtk && h.move && h.move !== M.dive && h.t < h.move.start + h.move.act + 0.08) h.vy = Math.min(h.vy, 40);
        h.y -= h.vy * dt; h.x += h.vx * dt; h.z += -p.y * 90 * dt;
        if (h.airAtk && h.move === M.crashdive && h.vy > -200) h.vy = Math.max(h.vy, 900);
        if (p.dashP && !h.airDash && !h.pile && !(h.airAtk && h.move === M.crashdive)) { h.airDash = true; h.adT = 0.2; if (Math.abs(p.x) > 0.3) h.face = p.x > 0 ? 1 : -1; h.vx = h.face * 640; h.vy = Math.min(h.vy, 0); sfx('whoosh'); this.addTag('AIR DASH', 0); }
        // kick off the carriage wall (or the screen edge) to stay up
        const atWall = h.x <= xmin + 22 ? 1 : h.x >= xmax - 22 ? -1 : 0;
        if (p.jumpP && atWall && !h.wallK && h.y > 30 && !h.pile) { h.wallK = true; h.vy = -660; h.vx = atWall * 380; h.face = atWall; h.airAtk = false; h.airDash = false; h.adT = 0; this.dust(h.x - atWall * 20, h.z, 4); sfx('jump'); this.addTag('WALL KICK', 20); this.stars(h.x - atWall * 30, this.fy(h.z) - h.y - 80, 2); }
        const amv = h.move, aDone = h.airAtk && !!amv && (amv === M.air1 || amv === M.air2) && h.t >= amv.start + amv.act + 0.02;
        if ((p.attackP || p.tauntP) && h.chase && !h.pile && (!h.airAtk || aDone)) {
          // after a launcher: jump, light, light, heavy = spike them into the floor (they bounce for one more hit)
          h.bufA = h.bufH = -9; h.hitSet.clear(); h.t = 0; h.airAtk = true;
          if (p.tauntP || h.airN >= 2) { this.move(M.dive); h.vy = Math.max(h.vy, 380); h.vx = h.face * 120; this.addTag('SPIKE', 40); sfx('swingH'); }
          else { this.move(h.airN === 0 ? M.air1 : M.air2); h.airN++; h.vx = h.face * 40; sfx('swing'); voice(hv(), 'atk', 0.35); }
        }
        else if ((p.attackP || p.tauntP) && !h.airAtk && !h.pile) { h.bufA = h.bufH = -9;
          // an airborne enemy within reach gets grabbed and piledriven into the floor
          const tgt = p.attackP ? this.enemies.find((e) => e.alive && e.st === 'air' && e.type !== 'boss' && Math.abs(e.z - h.z) < 26 && (e.x - h.x) * h.face > -20 && (e.x - h.x) * h.face < 100 && Math.abs(e.y - h.y) < 100) : undefined;
          if (tgt) { h.pile = tgt; h.airAtk = true; this.move(M.pile); h.t = 0; tgt.st = 'held'; tgt.t = 0; tgt.vx = 0; tgt.vy = 0; h.vy = -260; h.vx = h.face * 40; h.adT = 0; sfx('swingH'); this.addTag('AIR GRAB', 20); }
          else { h.airAtk = true; this.move(p.tauntP ? M.dive : M.fly); h.hitSet.clear(); if (p.tauntP) { h.vy = Math.max(h.vy, 300); h.vx = h.face * 260; } h.t = 0; }
        }
        if (h.pile) { const e = h.pile; e.x = h.x + h.face * 26; e.y = h.y + 30; e.z = h.z; e.face = -h.face; if (!e.alive && e.st !== 'held') h.pile = null; }
        else if (h.airAtk && !((h.move === M.air1 || h.move === M.air2) && (h.t < h.move.start || h.t >= h.move.start + h.move.act))) this.activeHits(h.move!);
        if (h.y <= 0 && h.vy > 0) { const crash = h.airAtk && h.move === M.crashdive; const pl = h.pile; h.y = 0; h.vy = 0; this.setH('idle'); h.landT = 0.1; if (h.chase) { h.seq = ''; h.chainT = 0.3; } h.chase = false; h.airN = 0; h.airDash = false; h.wallK = false; h.adT = 0; this.dust(h.x, h.z, 4); sfx('land'); if (crash) { this.eruption(); h.chainT = 0.45; } if (pl) this.piledrive(pl); }
        break;
      }
      case 'atk': {
        const m = h.move!;
        // the next press is remembered from the first frame of the move (more forgiving than waiting for the half-way point)
        if (p.attackP && h.t > 0) h.queued = p.y < -0.6 ? 'upper' : 'next';
        if (p.tauntP && h.t > 0) h.queued = 'heavy';
        // launcher connected: jump to chase them up for an air string
        if (p.jumpP && h.launchT > 0 && (m.name === 'upper' || m.name === 'dragon') && h.t >= m.start) { this.chaseJump(); break; }
        // dash cancel: cut the recovery short, slide in, keep the string and the hit count going
        if (p.dashP) h.qD = this.time; if (p.specialP) { h.qS = this.time; h.qSx = p.x; }
        if (this.time - h.qD < 0.3 && h.t >= m.start && h.dcN < 2 && !m.spirit && m.name !== 'crash' && m.name !== 'slide') {
          h.qD = -9; h.dcN++; const dir = Math.abs(p.x) > 0.3 ? Math.sign(p.x) : h.face; h.face = dir; const sq = h.seq; this.setH('skid'); h.seq = sq; h.vx = dir * 720; h.dc = 0.26; h.chainT = 0.6; h.queued = '';
          if (this.combo) this.comboT = Math.max(this.comboT, 1.6); sfx('whoosh'); this.addTag('DASH CANCEL', 40); this.dust(h.x, h.z, 3); break;
        }
        // spirit cancel: special in the middle of a string fires the spirit move for a little less spirit (forward = bolt, else slam)
        if (this.time - h.qS < 0.3 && h.t >= m.start && !m.spirit && m.name !== 'crash') {
          h.qS = -9; const sx = Math.abs(p.x) > 0.5 ? p.x : h.qSx; const fwd = Math.abs(sx) > 0.5, n2 = fwd ? 'blast' : 'slam', cost = fwd ? 12 : 26;
          if (h.spirit >= cost) { if (fwd) h.face = sx > 0 ? 1 : -1; const sq = h.seq; this.startMove(n2, true, cost); h.seq = sq; h.chainT = 0.5; this.addTag('SPIRIT CANCEL', 60); this.light(h.x, this.fy(h.z) - 120, 200, HERO.id === 'kyoko' ? [255, 50, 90] : [190, 70, 255], 0.8, 0.25); break; }
        }
        // v47 (Philip 6 Dec): keep heavy held past the first heavy's wind-up and it becomes a charged guard-break kick (both heroes)
        if (m.name === 'hv1' && p.taunt && h.t + dt >= m.start && this.time - h.hAt > 0.1 && this.time - h.hAt < 1.5) { this.startMove('gbreak', true); h.charge = 0.001; break; }
        let gbHold = false;
        if (m.name === 'gbreak' && !h.gbGo && h.t >= m.start - 0.03) {
          if (p.taunt && h.charge < GB_MAX) {
            gbHold = true; h.charge += dt; h.t = m.start - 0.03;
            const col = HERO.id === 'kyoko' ? '#ff4070' : '#c060ff';
            if (Math.random() < 0.8) { const a0 = rnd(0, 6.28), rr = rnd(55, 100); this.parts.push({ x: h.x + Math.cos(a0) * rr, y: this.fy(h.z) - 110 + Math.sin(a0) * rr, vx: -Math.cos(a0) * rr * 4, vy: -Math.sin(a0) * rr * 4, t: 0, life: 0.22, kind: 'puff', col: h.charged ? '#ffffff' : col, s: rnd(3, 6), r: 0, vr: 0 }); }
            if (h.charge >= GB_T && !h.charged) { h.charged = true; sfx('burst'); this.addTag('CHARGED!', 0); this.light(h.x, this.fy(h.z) - 110, 260, HERO.id === 'kyoko' ? [255, 60, 90] : [200, 80, 255], 1.2, 0.35); this.shake = Math.max(this.shake, 4); }
          } else { h.gbGo = true; if (h.charged) { sfx('whoosh'); this.dust(h.x, h.z, 5); } }
        }
        // hold heavy through the wind-up to charge an ender
        if (CHARGE.has(m.name) && h.t < m.start && h.t + dt >= m.start && p.taunt && h.charge < CHARGE_T && this.time - h.hAt < 1.5) {
          h.charge += dt; h.t -= dt;
          if (Math.random() < 0.7) { const a0 = rnd(0, 6.28), rr = rnd(50, 90); this.parts.push({ x: h.x + Math.cos(a0) * rr, y: this.fy(h.z) - 120 + Math.sin(a0) * rr, vx: -Math.cos(a0) * rr * 4, vy: -Math.sin(a0) * rr * 4, t: 0, life: 0.22, kind: 'puff', col: HERO.id === 'kyoko' ? '#ff4070' : '#c060ff', s: rnd(3, 5), r: 0, vr: 0 }); }
          if (h.charge >= CHARGE_T && !h.charged) { h.charged = true; sfx('burst'); this.addTag('CHARGED!', 0); this.light(h.x, this.fy(h.z) - 120, 220, HERO.id === 'kyoko' ? [255, 60, 90] : [200, 80, 255], 1, 0.3); }
        }
        if (h.t < m.start + m.act && !gbHold) h.x += h.face * m.lunge * dt * movePace(m.name, h.seq) * (m.name === 'slide' ? 1 : 0.9);
        // swing trail sparks: white flecks peel off the fist or foot along the strike
        if (S.swingSparks && !m.spirit && h.t >= m.start - 0.03 && h.t < m.start + m.act + 0.05) this.swingSparks(m, dt);
        if (m.name === 'slide' && h.t > m.start && h.t < m.start + m.act && Math.random() < 0.5) this.dust(h.x + h.face * 40, h.z, 1);
        if (h.t >= m.start && h.t < m.start + m.act) this.activeHits(m);
        if (m.name === 'slam' && h.t >= m.start && !h.hitSet.has(h as unknown as Enemy)) { h.hitSet.add(h as unknown as Enemy); this.slamFx(); }
        if (m.name === 'blast' && h.t >= m.start && !h.hitSet.has(h as unknown as Enemy)) { h.hitSet.add(h as unknown as Enemy); const kyo = HERO.id === 'kyoko'; this.bolts.push({ x: h.x + h.face * (kyo ? 96 : 70), z: h.z, y: kyo ? 128 : 120, dir: h.face, t: 0, hit: new Set(), kyo }); if (kyo) { sfx('magnum'); sfx('seal'); this.shake = 8; this.light(h.x + h.face * 96, this.fy(h.z) - 128, 280, [255, 60, 90], 1.4, 0.2); } else { sfx('summon'); this.shake = 5; this.light(h.x + h.face * 70, this.fy(h.z) - 120, 260, [220, 60, 255], 1.4, 0.2); } }
        // an alternative string's own middle moves keep chaining even if they're enders elsewhere (v73)
        const ender = ENDERS.has(m.name) && !(strStyle() && allL(h.seq) && h.seq.length < strMoves().length);
        if (m.name === 'crash' && h.t >= m.start) { this.setH('jump'); h.vy = -820; h.vx = h.face * 110; h.airAtk = true; h.move = M.crashdive; h.hitSet.clear(); h.y = 2; sfx('jump'); break; }
        if (m.name === 'whirl' && h.t >= m.start && h.t < m.start + m.act) this.whirlHits();
        if ((m.name === 'whirl' || m.name === 'fknee') && (m.anim[0][0] === K6A || m.anim[0][0] === K6B)) { const T = m.start + m.act + (m.name === 'whirl' ? 0.06 : 0.04), k = clamp(h.t / T, 0, 1); h.y = h.t < T ? (m.name === 'whirl' ? 70 : 50) * Math.sin(Math.PI * k) : 0; }
        if (m.name === 'charm' && h.t >= m.start && h.t - dt < m.start) { sfx('seal'); for (let q = 0; q < 5; q++) this.parts.push({ x: h.x + h.face * 50, y: this.fy(h.z) - rnd(110, 150), vx: h.face * rnd(700, 950), vy: rnd(-90, 90), t: 0, life: 0.26, kind: 'puff', col: q % 2 ? '#f4e6c8' : '#ff3050', s: rnd(5, 8), r: 0, vr: 0 }); this.light(h.x + h.face * 120, this.fy(h.z) - 130, 220, [255, 50, 80], 0.9, 0.25); }
        if (m.name === 'hv3' && h.t >= m.start && h.t - dt < m.start) this.hvTrail();
        if (m.name === 'hv3' && HERO.id === 'kyoko') { const k = clamp(h.t / (m.start + m.act + 0.06), 0, 1); h.y = h.t < m.start + m.act + 0.06 ? 54 * Math.sin(Math.PI * k) : 0; }
        if (m.name === 'hv4') { h.y = h.t < m.start ? 46 * Math.sin(Math.PI * h.t / m.start) : 0; if (h.t >= m.start && h.t - dt < m.start) this.hvBurst(); }
        if (m.name === 'tanto' && h.t >= m.start && h.t - dt < m.start) { sfx('blade'); this.light(h.x + h.face * 60, this.fy(h.z) - 120, 240, [255, 40, 70], 1, 0.25); }
        if (m.name === 'dragon') {
          // up with the fist, wrapped in demon fire (crimson for Kyoko), then back down
          const k = clamp((h.t - m.start) / (m.act + m.rec), 0, 1); h.y = h.t < m.start ? 0 : 175 * Math.sin(Math.PI * k);
          if (h.t >= m.start && h.t - dt < m.start) { sfx('burst'); this.dust(h.x, h.z, 10); this.shake = Math.max(this.shake, 6); }
          if (h.t >= m.start && k < 0.6 && !IMG.fx_fire?.naturalWidth) { const kyo = HERO.id === 'kyoko'; for (let q = 0; q < 3; q++) this.parts.push({ x: h.x + h.face * rnd(20, 60), y: this.fy(h.z) - h.y - rnd(120, 230), vx: rnd(-60, 60), vy: -rnd(80, 260), t: 0, life: rnd(0.3, 0.55), kind: 'puff', col: kyo ? (q % 2 ? '#ff3050' : '#ffb0a0') : (q % 2 ? '#b040ff' : '#ff5a90'), s: rnd(6, 14), r: 0, vr: 0 }); }
        }
        if (h.t >= m.start + m.act && h.queued && !ender) {
          const q = h.queued; h.queued = '';
          if (!(q === 'heavy' && this.tryFinisher())) this.startMove(this.route(q === 'heavy' || q === 'upper' ? 'H' : 'L', p), true);
        } else if (h.t >= m.start + m.act + m.rec) { h.chainT = ender ? 0 : m.name === 'slide' ? 0.6 : 0.5; if (!h.chainT) { h.chain = 0; h.seq = ''; } h.queued = ''; this.setH('idle'); }
        break;
      }
      case 'shoot': {
        // walk and turn while firing: legs keep moving, Ren faces whichever way you push
        if (Math.abs(p.x) > 0.25) h.face = p.x > 0 ? 1 : -1;
        h.vx = p.x * 150; h.x += h.vx * dt; h.z += -p.y * 90 * dt;
        // the magnum's kick keeps shoving Ren back for a moment after the shot, boots scraping
        if (h.recoil > 0) { h.x -= h.face * 360 * (h.recoil / 0.22) * dt; if (Math.random() < 0.4) this.dust(h.x, h.z, 1); } if (Math.abs(p.x) + Math.abs(p.y) > 0.15) h.walkT += dt * 1.3;
        if (p.attack && h.gun?.kind === 'rifle') this.fire();
        else if (p.attackP && h.gun) this.fire();
        if (h.t > 0.22 && !p.attack) { h.vx = 0; this.setH('idle'); }
        if (p.tauntP && this.tryFinisher()) break;
        if (p.jumpP) { this.setH('jump'); h.vy = -640; h.vx = p.x * 240; }
        break;
      }
      case 'hold': {
        // v37 grapple (Philip 6 Dec): light = knee (two), then forward + light (or a third light) = throw, heavy = roundhouse that sends them flying;
        // back + light = throw behind, up/down + heavy = throw into the depth of the scene, jump = let go
        const e = h.hold;
        if (!e || e.st !== 'held') { h.hold = null; this.setH('idle'); break; }
        e.x = h.x + h.face * 60; e.z = h.z; e.face = -h.face; e.y = 0;
        const back = p.x * h.face < -0.5;
        // up or down + heavy throws them into the depth of the scene: off the platform edge, out of an open door, off the roof
        if (p.tauntP && Math.abs(p.y) > 0.5 && !back) { this.tossZ(p.y > 0 ? -1 : 1); break; }
        if (p.tauntP) { this.roundhouse(); break; }
        if ((p.attackP && back) || (p.attackP && h.holdN >= 2)) { this.toss(back ? -h.face : h.face); break; }
        if (p.attackP) { h.holdN++; if (h.holdN === 2) this.addTag('FWD+L THROW / H KICK', 0); h.kneeT = 0.15; h.t = Math.min(h.t, 0.6); this.holdHit(e); if (h.st !== 'hold') break; }
        if (p.jumpP || h.t > 1.6) this.letGo();
        break;
      }
      case 'grabbed': {
        if (p.attackP || p.jumpP || p.tauntP || p.specialP || p.leftP || p.rightP || p.upP || p.downP) h.mash++;
        if (!h.grabBy || h.grabBy.st !== 'hold') { h.grabBy = null; this.setH('idle'); }
        break;
      }
      case 'skid': h.vx *= 0.86; h.x += h.vx * dt;
        if (h.dc > 0 && !h.gun && (p.attackP || p.tauntP)) { h.dc = 0; h.bufA = h.bufH = -9; this.startMove(this.route(p.tauntP || p.y < -0.6 ? 'H' : 'L', p), true); break; }
        if (h.t > 0.16) this.setH('idle'); break;
      case 'duck': if (!(p.y > 0.6)) this.setH('idle'); break;
      case 'pick': if (h.t > 0.22) this.setH('idle'); break;
      case 'hurt': if (h.t > 0.32) this.setH('idle'); break;
      case 'knock': {
        h.vy += GRAV * dt; h.y -= h.vy * dt; h.x += h.vx * dt;
        if (h.y <= 0 && h.vy > 0) { h.y = 0; this.setH('down'); this.dust(h.x, h.z, 8); sfx('thud'); this.shake = Math.max(this.shake, 6); }
        break;
      }
      case 'down': if (h.t > 0.55) { if (h.hp <= 0) this.loseLife(); else { this.setH('getup'); } } break;
      case 'getup': if (h.t > 0.3) { this.setH('idle'); h.inv = 1.2; } break;
    }
    // crates and drums are solid: Ren stops against them instead of walking through
    if (h.y < 40) for (const pr of this.props) if (!pr.gone && Math.abs(pr.z - h.z) < 14 && Math.abs(pr.x - h.x) < 38) h.x = pr.x + Math.sign(h.x - pr.x || -h.face) * 38;
    // v66 never left hanging in the air: a light hit mid-jump puts Ren in 'hurt' with his height kept, and the grounded states that follow
    // (idle, walk, the pistol walk...) never applied gravity, so he stood on nothing (Philip 6 Dec). Grounded states now drop to the floor.
    if (h.y > 0 && GROUNDED.has(h.st)) { h.vy = Math.max(h.vy, 0) + GRAV * dt; h.y = Math.max(0, h.y - h.vy * dt); if (h.y === 0) h.vy = 0; }
    h.x = clamp(h.x, xmin, xmax); h.z = clamp(h.z, zmin, Math.min(zmax, this.zTop(h.x)));
  }
  // the next move of a combo route: the string of light/heavy presses so far picks it
  route(kind: 'L' | 'H', p: Pad): string {
    const h = this.hero;
    // nobody standing in front but someone on the floor: stomp them, or scoop them back up (once)
    const dn = this.downTarget(); if (dn) { h.seq = ''; return kind === 'L' || dn.scooped ? 'stomp' : 'scoop'; }
    const going = h.chainT > 0 || h.st === 'atk' || h.dc > 0; if (!going) h.dcN = 0;
    const kyo = HERO.id === 'kyoko', R = strRoutes(kyo);
    let sq = going ? h.seq + kind : kind; if (sq.length > 7) sq = kind;
    let n = R[sq]; if (!n) { sq = kind; n = R[sq]; }
    if (kind === 'H' && p.y < -0.6) n = 'upper';
    else if (kind === 'H' && (n === 'hstraight' || n === 'hv1')) {
      const air = this.enemies.some((e) => e.alive && e.st === 'air' && Math.abs(e.z - h.z) < 22 && (e.x - h.x) * h.face > -20 && (e.x - h.x) * h.face < 140 && e.y > 30);
      if (air) n = 'haxe';
    }
    // the rising uppercut: three lights, then forward + heavy (Philip 3 Dec picked the short version; was five lights)
    if (kind === 'H' && (sq === 'LLLH' || sq === 'LLLLLH') && p.x * h.face > 0.5) { n = 'dragon'; h.seq = sq; this.addTag(HERO.id === 'kyoko' ? 'CRIMSON ASCENT' : 'RISING DEMON', 200); return n; }
    // three enders for any string: down + heavy sweeps, back + heavy throws them behind, forward + heavy launches
    if (kind === 'H' && going && sq.length >= 2) {
      const fwd = p.x * h.face > 0.5, back = p.x * h.face < -0.5, down = p.y > 0.6 && !this.room.roof;
      if (down) { h.seq = sq; this.addTag('LEG SWEEP', 40); return 'dsweep'; }
      if (back) { h.seq = sq; this.addTag('REVERSAL THROW', 60); return 'backthrow'; }
      if (fwd) { h.seq = sq; return 'upper'; }
    }
    h.seq = sq; const st = strStyle();
    if (st) { if (allL(sq)) { if (sq.length === strMoves().length) this.addTag(STR_END[kyo ? 'kyoko' : 'ren'][st], 120); return n; } }
    const tag = (kyo ? KROUTE_TAG[sq] : undefined) ?? ROUTE_TAG[sq]; if (tag) this.addTag(tag, 120);
    return n;
  }
  startMove(n: string, chained = false, cost?: number) {
    const h = this.hero; const m = M[n]; if (!chained) h.chain = n === 'jab' ? 0 : h.chain; h.charge = 0; h.charged = false; h.gbGo = false;
    if (CHAIN.includes(n)) h.lights = n === 'jab' && !chained ? 1 : h.lights + 1;
    if (m.spirit) { const sc = cost ?? m.spirit; if (h.spirit < sc) return; h.spirit -= sc; }
    this.move(m); this.setH('atk'); h.hitSet.clear(); h.queued = '';
    sfx(m.heavy ? 'swingH' : 'swing');
    if (m.name === 'dragon') voice(hv(), 'rise'); else if (ENDERS.has(m.name) || m.name === 'blast') voice(hv(), 'big', 0.8); else voice(hv(), 'atk', 0.35);
  }
  // jump after a launcher to follow them up
  chaseJump() {
    const h = this.hero; this.setH('jump'); h.vy = -900; h.vx = h.face * 90; h.y = Math.max(h.y, 2); h.airAtk = false; h.chase = true; h.airN = 0; h.airDash = false; h.adT = 0; h.launchT = 0; h.bufA = h.bufH = -9;
    sfx('jump'); this.addTag('AIR COMBO', 20); this.dust(h.x, h.z, 4);
  }
  // style rank: varied hits raise it, the same move over and over barely moves it, getting hit knocks it down
  styleHit(by: string, airborne: boolean) {
    const rec = this.styleRecent, rep = rec.filter((x) => x === by).length;
    let g = rep === 0 ? 26 : rep === 1 ? 12 : rep === 2 ? 4 : -10; if (ENDERS.has(by)) g += 14; if (airborne) g += 6; if (this.hero.charged) g += 10;
    this.style = clamp(this.style + g, 0, 700); rec.push(by); if (rec.length > 6) rec.shift(); this.rankUpd();
  }
  rankUpd() {
    let r = 0; for (let i = 0; i < STYLE_AT.length; i++) if (this.style >= STYLE_AT[i]) r = i;
    if (r > this.styleRank) { this.addTag('STYLE ' + STYLE_RANKS[r] + (r === 4 ? ' - SAVAGE' : ''), 50 * r); if (r >= 3) sfx('burst'); }
    this.styleRank = r;
  }
  move(m: Move) { this.hero.move = m; }
  activeHits(m: Move) {
    const h = this.hero;
    if (m.aoe) return;
    const hy = h.y;
    for (const e of this.enemies) {
      if (!e.alive && e.st !== 'air' || h.hitSet.has(e) || e.st === 'dying' || e.st === 'enter' && e.t < 0.1) continue;
      const ground = m.name === 'stomp' || m.name === 'scoop';
      if (e.st === 'down' && m.name !== 'slam' && !ground) continue;
      if (ground && e.st !== 'down') continue;
      const dx = (e.x - h.x) * h.face; const reach = m.reach * (e.type === 'boss' ? 1.4 : e.type === 'brute' ? 1.15 : 1);
      if (dx < -18 || dx > reach || Math.abs(e.z - h.z) > 20) continue;
      if (e.y - hy > (m.up ?? 190) || hy - e.y > 150) continue;
      h.hitSet.add(e); this.hitEnemy(e, m.dmg, m.kb * h.face, m.lift, m.heavy || false, m.name);
    }
    // a spitter's bile in flight can be swatted out of the air by any blow that meets it
    for (const g of this.globs) {
      const dx = (g.x - h.x) * h.face; if (g.t > 50 || dx < -20 || dx > m.reach + 30 || Math.abs(g.z - h.z) > 26 || g.y < 30 || Math.abs(g.y - (hy + 120)) > 110) continue;
      g.t = 99; this.addTag('SWATTED!', 60); h.spirit = Math.min(100, h.spirit + (3) * SPIRIT_GAIN); sfx('clank'); this.sparks(g.x, this.fy(g.z) - g.y, 8, '#b8ff60', h.face); this.bile(g.x, this.fy(g.z) - g.y, 8, this.fy(g.z));
    }
    for (const pr of this.props) {
      if (pr.gone || h.hitSet.has(pr)) continue;
      const dx = (pr.x - h.x) * h.face; if (dx < -10 || dx > m.reach || Math.abs(pr.z - h.z) > 22) continue;
      h.hitSet.add(pr); this.hitProp(pr, m.dmg + 4, h.face);
    }
  }
  // heavy string hit 3: a spinning backfist wrapped in demon fire (Ren) or a crimson-lit knee (Kyoko)
  hvTrail() {
    const h = this.hero, kyo = HERO.id === 'kyoko', y = this.fy(h.z) - (kyo ? 100 : 140);
    for (let q = 0; q < 10; q++) this.parts.push({ x: h.x + h.face * rnd(20, 110), y: y + rnd(-26, 26), vx: h.face * rnd(120, 420), vy: -rnd(40, 220), t: 0, life: rnd(0.22, 0.42), kind: 'puff', col: kyo ? (q % 2 ? '#ff3050' : '#ffb0a0') : (q % 3 ? '#ff7a20' : '#ffd060'), s: rnd(5, 11), r: 0, vr: 0 });
    this.light(h.x + h.face * 70, y, 200, kyo ? [255, 50, 80] : [255, 120, 40], 0.9, 0.2); sfx(kyo ? 'seal' : 'burn');
  }
  // heavy string hit 4: the fists (or her heel) hit the floor and it bursts in fire / a crimson ward, catching anyone close
  hvBurst() {
    const h = this.hero, kyo = HERO.id === 'kyoko', x = h.x + h.face * 80, y = this.fy(h.z), r = 120;
    this.parts.push({ x, y, vx: 0, vy: 0, t: 0, life: 0.45, kind: 'ring', col: kyo ? '#ff3050' : '#ff7a20', s: r, r: 0, vr: 0 });
    if (kyo) this.parts.push({ x, y, vx: 0, vy: 0, t: 0, life: 0.35, kind: 'sealring', col: '#ff3050', s: r * 0.7, r: 0, vr: 0 });
    else this.boom(x, y + 10, 0.75);
    for (let i = 0; i < 12; i++) this.parts.push({ x: x + rnd(-50, 50), y: y - rnd(0, 30), vx: rnd(-320, 320), vy: -rnd(200, 600), t: 0, life: rnd(0.3, 0.6), kind: 'puff', col: kyo ? (i % 2 ? '#ff3050' : '#ffb0a0') : (i % 2 ? '#ff9030' : '#ffd060'), s: rnd(8, 18), r: 0, vr: 0 });
    this.light(x, y - 40, 300, kyo ? [255, 50, 80] : [255, 130, 40], 1.3, 0.3); this.shake = Math.max(this.shake, 14); this.dust(x, h.z, 10); sfx('slam'); sfx(kyo ? 'seal' : 'boom');
    for (const e of this.enemies) if (e.alive && e.st !== 'dying' && !h.hitSet.has(e) && Math.abs(e.x - x) < r && Math.abs(e.z - h.z) < 40 && e.y < 200) { h.hitSet.add(e); e.burnT = 0.2; this.hitEnemy(e, 14, Math.sign(e.x - x || h.face) * 260, 420, true, 'erupt'); }
  }
  // the leap-and-crash from the LLHHH route: demon energy erupts out of the floor
  eruption() {
    const h = this.hero, r = 170, y = this.fy(h.z);
    this.parts.push({ x: h.x, y, vx: 0, vy: 0, t: 0, life: 0.5, kind: 'ring', col: '#c040ff', s: r, r: 0, vr: 0 });
    for (let i = 0; i < 14; i++) { const a = rnd(-1, 1); this.parts.push({ x: h.x + a * 120, y, vx: a * 60, vy: rnd(-900, -500), t: 0, life: rnd(0.25, 0.45), kind: 'spike', col: i % 3 ? '#d040ff' : '#ff3a8a', s: rnd(40, 110), r: 0, vr: 0, floor: y }); }
    this.light(h.x, y - 30, 260, [200, 60, 255], 0.8, 0.25); this.shake = 14; this.freeze = 0.07; sfx('slam'); this.dust(h.x, h.z, 12);
    for (const e of this.enemies) if (e.alive && e.st !== 'dying' && Math.abs(e.x - h.x) < r && Math.abs(e.z - h.z) < 50) this.hitEnemy(e, 16, Math.sign(e.x - h.x || h.face) * 200, 620, true, 'erupt');
    for (const p of this.props) if (!p.gone && Math.abs(p.x - h.x) < r && Math.abs(p.z - h.z) < 50) this.hitProp(p, 30, Math.sign(p.x - h.x || 1));
    this.addTag('ERUPTION', 80);
  }
  // the demon cyclone: a spinning kick that catches everyone around Ren
  whirlHits() {
    const h = this.hero, m = M.whirl;
    for (const e of this.enemies) {
      if (!e.alive || e.st === 'dying' || e.st === 'down' || h.hitSet.has(e)) continue;
      if (Math.abs(e.x - h.x) > m.aoe! || Math.abs(e.z - h.z) > 34 || e.y > 260) continue;
      h.hitSet.add(e); this.hitEnemy(e, m.dmg, Math.sign(e.x - h.x || h.face) * m.kb, m.lift, true, 'whirl');
    }
    if (h.t < m.start + 0.02) { this.parts.push({ x: h.x, y: this.fy(h.z) - 60, vx: 0, vy: 0, t: 0, life: 0.35, kind: 'ring', col: '#3ab8ff', s: m.aoe!, r: 0, vr: 0 }); this.light(h.x, this.fy(h.z) - 60, 220, [60, 170, 255], 0.5, 0.2); }
  }
  slamFx() {
    const h = this.hero; const r = M.slam.aoe!;
    if (HERO.id === 'kyoko') {
      // CHARM STORM: a ring of paper charms bursts out from her hand seal and blows up in crimson
      this.parts.push({ x: h.x, y: this.fy(h.z), vx: 0, vy: 0, t: 0, life: 0.5, kind: 'ring', col: '#ff3050', s: r, r: 0, vr: 0 });
      this.parts.push({ x: h.x, y: this.fy(h.z), vx: 0, vy: 0, t: 0, life: 0.35, kind: 'sealring', col: '#ff3050', s: r * 0.7, r: 0, vr: 0 });
      for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; this.parts.push({ x: h.x + Math.cos(a) * 30, y: this.fy(h.z) - 100 + Math.sin(a) * 40, vx: Math.cos(a) * rnd(380, 560), vy: Math.sin(a) * rnd(160, 260) - 80, t: 0, life: 0.45, kind: 'charmfly', col: '#f4e6c8', s: 1, r: a, vr: rnd(-14, 14) }); }
      for (let k = 0; k < 18; k++) { const a = rnd(0, Math.PI * 2); this.parts.push({ x: h.x + Math.cos(a) * r * 0.8, y: this.fy(h.z) - rnd(20, 160), vx: 0, vy: -rnd(40, 120), t: 0, life: rnd(0.3, 0.6), kind: 'puff', col: k % 2 ? '#ff3050' : '#ffb0a0', s: rnd(6, 12), r: 0, vr: 0 }); }
      this.light(h.x, this.fy(h.z) - 60, 400, [255, 50, 80], 1.4, 0.35); this.shake = 12; this.freeze = 0.06; sfx('seal'); sfx('burst'); this.addTag('CHARM STORM', 20);
      for (const e of this.enemies) if (e.alive && e.st !== 'dying' && Math.abs(e.x - h.x) < r && Math.abs(e.z - h.z) < 50) { e.burnT = 0.2; this.hitEnemy(e, M.slam.dmg, Math.sign(e.x - h.x || 1) * M.slam.kb, M.slam.lift, true, 'slam'); }
      for (const p of this.props) if (!p.gone && Math.abs(p.x - h.x) < r && Math.abs(p.z - h.z) < 50) this.hitProp(p, 30, Math.sign(p.x - h.x || 1));
      return;
    }
    this.parts.push({ x: h.x + h.face * 30, y: this.fy(h.z), vx: 0, vy: 0, t: 0, life: 0.45, kind: 'ring', col: '#ffd84a', s: r, r: 0, vr: 0 });
    this.light(h.x + h.face * 30, this.fy(h.z) - 30, 380, [255, 200, 80], 1.4, 0.35);
    this.shake = 12; this.freeze = 0.06; sfx('slam');
    this.dust(h.x, h.z, 14);
    for (const e of this.enemies) if (e.alive && e.st !== 'dying' && Math.abs(e.x - h.x) < r && Math.abs(e.z - h.z) < 50) this.hitEnemy(e, M.slam.dmg, Math.sign(e.x - h.x || 1) * M.slam.kb, M.slam.lift, true, 'slam');
    for (const p of this.props) if (!p.gone && Math.abs(p.x - h.x) < r && Math.abs(p.z - h.z) < 50) this.hitProp(p, 30, Math.sign(p.x - h.x || 1));
  }

  // ---------- weather and a room that reacts: steam vents, splashing feet, jolted lamps ----------
  updateWeather(dt: number) {
    const r = this.room, h = this.hero;
    for (const [l, t] of this.lampHit) { if (t - dt <= 0) this.lampHit.delete(l); else this.lampHit.set(l, t - dt); }
    if (r.steam) { this.steamT -= dt; if (this.steamT <= 0) { this.steamT = 0.12;
      for (const x of r.steam) if (x > this.cam - 100 && x < this.cam + W + 100) this.parts.push({ x: x + rnd(-24, 24), y: r.floorTop - rnd(0, 14), vx: rnd(-14, 22), vy: -rnd(30, 60), t: 0, life: rnd(2.2, 3.4), kind: 'steam', col: '#9aa4b8', s: rnd(14, 24), r: 0, vr: 0 }); } }
    if (r.wet) {
      // feet in puddles: a little crown of water every few steps (hero and anyone running)
      this.stepT -= dt;
      const run = (x: number, z: number, vx: number, y: number) => { if (y > 2 || Math.abs(vx) < 60) return; const fy = this.fy(z); for (let i = 0; i < 4; i++) this.parts.push({ x: x + rnd(-14, 14), y: fy - 2, vx: rnd(-90, 90) - vx * 0.1, vy: -rnd(90, 220), t: 0, life: 0.45, kind: 'drop', col: '#a8c4e8', s: rnd(1.5, 3), r: 0, vr: 0, floor: fy }); this.parts.push({ x, y: fy, vx: 0, vy: 0, t: 0, life: 0.5, kind: 'ripple', col: '#a8c4e8', s: 26, r: 0, vr: 0 }); };
      if (this.stepT <= 0) { this.stepT = 0.2; const hv = h.st === 'walk' || h.st === 'run' ? (h.st === 'run' ? 400 : 120) * h.face : h.vx; run(h.x, h.z, hv, h.y); for (const e of this.enemies) if (e.alive && (e.st === 'walk' || e.st === 'enter' || e.st === 'air' && e.y < 4)) run(e.x, e.z, e.st === 'air' ? e.vx : e.d.speed * e.face, e.y); }
    }
  }
  // a body slams into the scenery: the nearest signs and lamps spark and stutter, glass cracks round the impact
  jolt(x: number, y: number, power = 1) {
    for (const l of this.room.lamps) { const d = Math.abs(l.x - x); if (d > 300) continue; this.lampHit.set(l, 0.9 * power);
      for (let i = 0; i < 10 * power; i++) this.parts.push({ x: l.x + rnd(-20, 20), y: l.y + rnd(-6, 6), vx: rnd(-160, 160), vy: rnd(-200, 40), t: 0, life: rnd(0.4, 0.9), kind: 'spark', col: Math.random() < 0.5 ? '#ffd060' : hexOf(l.col), s: 2, r: 0, vr: 0 }); }
    for (let i = 0; i < 8 * power; i++) this.parts.push({ x: x + rnd(-20, 20), y: y + rnd(-30, 30), vx: rnd(-260, 260), vy: rnd(-320, 40), t: 0, life: 1.2, kind: 'glass', col: '#cfe8ff', s: rnd(2, 5), r: rnd(0, 6), vr: rnd(-14, 14), floor: this.room.floorBot - rnd(0, 60) });
    this.parts.push({ x: x + rnd(-10, 10), y: y - 30, vx: 0, vy: 0, t: 0, life: 6, kind: 'crack', col: '#000', s: 60 * power, r: Math.random() * 6, vr: 0 });
    sfx('glass');
  }

  // ---------- the Conductor's cab: whistle waves, the brake lurch, the fire ----------
  updateBossFx(dt: number) {
    const h = this.hero;
    for (const w of this.waves) {
      w.t += dt; w.x += w.dir * 720 * dt;
      if (!w.hit && Math.abs(h.x - w.x) < 40 && Math.abs(h.z - w.z) < 60 && h.y < 50 && h.st !== 'cine') { w.hit = true; this.hurtHero(14, w.dir, true); h.vx = w.dir * 520; }
    }
    this.waves = this.waves.filter((w) => w.t < 1.6);
    if (this.lurch > 0) {
      this.lurch -= dt; const v = this.lurchDir * 420 * dt; this.shake = Math.max(this.shake, 4);
      if (h.st !== 'cine' && h.st !== 'grabbed') h.x += v;
      const wl = this.locked ? this.lockL + 20 : 20, wr = this.locked ? this.lockR - 20 : this.room.width - 20;
      for (const e of this.enemies) if (e.alive && e.st !== 'dying' && e.st !== 'fin') {
        e.x += v * (e.type === 'boss' ? 0.9 : 1.2);
        if (e.type === 'boss' && (e.x < wl + 60 || e.x > wr - 60) && e.st !== 'hurt') { e.st = 'hurt'; e.t = -1; e.dizzy = 1.6; e.hp -= 30; this.addTag('WALL SLAM', 200); this.stars(e.x, this.fy(e.z) - 200, 6); sfx('wall'); if (!this.room.train) this.jolt(e.x, this.fy(e.z) - 180, 1.4); this.shake = 16; this.parts.push({ x: e.x + this.lurchDir * 60, y: this.fy(e.z) - 150, vx: 0, vy: 0, t: 0, life: 6, kind: 'crack', col: '#000', s: 70, r: 1, vr: 0 }); }
      }
      if (Math.random() < 0.5) this.parts.push({ x: this.cam + rnd(0, W), y: this.fy(rnd(0, 100)), vx: this.lurchDir * 300, vy: -rnd(20, 80), t: 0, life: 0.4, kind: 'spark', col: '#ffb040', s: 2, r: 0, vr: 0 });
    }
    this.updateAlly(dt);
    // phase 3: fire spreads over the cab floor, the safe ground shrinks
    if (this.fireT > 0 && this.enemies.some((e) => e.type === 'boss' && e.alive)) {
      this.fireT -= dt;
      if (this.fireT <= 0 && bossSkin === 'lastpass') { const b = this.enemies.find((e) => e.type === 'boss' && e.alive && e.st !== 'dying'); if (b && (b.st === 'idle' || b.st === 'walk')) { throwTrains(this, b, 1 + (b.phase || 0)); this.fireT = 3.4 - 0.5 * (b.phase || 0); } else this.fireT = 0.25; }
      if (this.fireT <= 0 && bossSkin === 'director') { const b = this.enemies.find((e) => e.type === 'boss' && e.alive && e.st !== 'dying'); if (b && (b.st === 'idle' || b.st === 'walk')) { throwSeals(this, b, 2 + (b.phase || 0)); this.fireT = 2.6 - 0.4 * (b.phase || 0); } else this.fireT = 0.25; }
      if (this.fireT <= 0 && bossSkin === 'anchor') { const b = this.enemies.find((e) => e.type === 'boss' && e.alive && e.st !== 'dying'); if (b && (b.st === 'idle' || b.st === 'walk')) { throwStatic(this, b, 1 + (b.phase || 0)); this.fireT = 2.2 - 0.35 * (b.phase || 0); } else this.fireT = 0.25; }
      if (this.fireT <= 0 && bossSkin === 'hag') { const b = this.enemies.find((e) => e.type === 'boss' && e.alive && e.st !== 'dying'); if (b && (b.st === 'idle' || b.st === 'walk')) { throwWater(this, b, 2 + (b.phase || 0)); this.fireT = 2.4 - 0.35 * (b.phase || 0); } else this.fireT = 0.25; }
      if (this.fireT <= 0 && bossSkin === 'madam') { const b = this.enemies.find((e) => e.type === 'boss' && e.alive && e.st !== 'dying'); if (b && (b.st === 'idle' || b.st === 'walk')) { throwMasks(this, b, 3 + (b.phase || 0)); this.fireT = 2.6 - 0.4 * (b.phase || 0); } else if (!b || (b.phase || 0) < 2) this.fireT = 0.25; }
      if (this.fireT <= 0 && bossSkin === 'matron') { this.fireT = 1.6; if (this.acid.length < 6) { this.acid.push({ x: clamp(h.x + rnd(-320, 320), this.cam + 80, this.cam + W - 80), z: rnd(10, 90), t: 0, tick: 0 }); sfx('burn'); } }
      if (this.fireT <= 0) { this.fireT = 2.4; if (this.fires.length < 5) { const x = clamp(h.x + rnd(-320, 320), this.cam + 80, this.cam + W - 80); this.fires.push({ x, z: rnd(10, 90), t: 0, life: rnd(7, 10), tick: 0 }); sfx('burn'); } }
    }
    for (const f of this.fires) {
      f.t += dt; f.tick -= dt; const r = 60 * Math.min(1, f.t / 0.8);
      if (f.tick <= 0 && Math.abs(h.x - f.x) < r && Math.abs(h.z - f.z) < 22 && h.y < 30 && h.st !== 'cine') { f.tick = 0.5; if (!this.god) h.hp -= 4; h.flash = 0.12; sfx('hurt'); if (h.hp <= 0) this.hurtHero(1, 1, true); }
      if (Math.random() < 0.5) this.parts.push({ x: f.x + rnd(-r, r) * 0.8, y: this.fy(f.z) - 4, vx: rnd(-10, 10), vy: -rnd(60, 160), t: 0, life: 0.6, kind: 'puff', col: hex(BOSS_INFO[bossSkin].fire[Math.random() < 0.5 ? 1 : 0]), s: rnd(4, 9), r: 0, vr: 0 });
    }
    this.fires = this.fires.filter((f) => f.t < f.life);
    const boss = this.enemies.find((e) => e.type === 'boss' && e.alive && e.st !== 'dying');
    // the uncoupling: a wrench of metal, the back wall tears away and the rest of the train falls behind
    if (this.uncT > 0 && !this.gapX) {
      this.uncT += dt;
      if (this.uncT > 0.35 && this.uncT - dt <= 0.35) { sfx('clank'); this.addTag("HE'S UNCOUPLING THE CAB!", 0); }
      if (this.uncT > 0.9) {
        this.gapX = 240; this.carBack = 0; this.shake = 28; this.freeze = 0.12; this.wflash = 0.1; sfx('boom'); sfx('brake'); sfx('clank'); this.addTag('UNCOUPLED!', 0);
        for (let i = 0; i < 26; i++) this.parts.push({ x: this.gapX + rnd(-20, 20), y: rnd(80, this.room.floorBot), vx: rnd(-500, 120), vy: rnd(-300, 100), t: 0, life: 1.4, kind: 'debris', col: i % 2 ? '#3a3036' : '#6a5a5e', s: rnd(5, 14), r: rnd(0, 6), vr: rnd(-12, 12), floor: H + 40 });
        if (h.x < this.gapX + 40) h.x = this.gapX + 40;
        for (const e of this.enemies) if (e.x < this.gapX + 30) e.x = this.gapX + 30;
        this.props = this.props.filter((pr) => pr.x > this.gapX + 30);
      }
    }
    if (this.gapX) {
      this.carBack += dt;
      // the coupling grinds: sparks pour up out of the gap, the floor edge glows
      for (let k = 0; k < 2; k++) if (Math.random() < 0.7) this.parts.push({ x: rnd(10, this.gapX - 10), y: H - rnd(0, 20), vx: rnd(-260, 60), vy: -rnd(260, 620), t: 0, life: rnd(0.3, 0.6), kind: 'spark', col: Math.random() < 0.5 ? '#ffb040' : '#ffe080', s: 2, r: 0, vr: 0 });
    }
    // lights out: in phase 2 the cab goes black now and then; only his eyes and claw show
    if (boss && bossSkin === 'conductor' && this.room.id === 'cab' && boss.phase >= 1 && !this.onRoof) {
      if (this.darkT > 0) { this.darkT -= dt; if (this.darkT <= 0) { sfx('clank'); this.addTag('LIGHTS BACK', 0); } }
      else { this.darkCd -= dt; if (this.darkCd <= 0 && (boss.st === 'idle' || boss.st === 'walk')) { this.darkT = 5; this.darkCd = 13; sfx('clank'); sfx('warn'); this.addTag('LIGHTS OUT', 0); } }
    } else this.darkT = 0;
    // the roof: now and then a train comes up alongside on the next track
    if (this.onRoof && boss) {
      if (this.rival) { this.rival.t += dt; if (this.rival.t > this.rival.life) this.rival = null; }
      else { this.rivalCd -= dt; if (this.rivalCd <= 0) { this.rival = { t: 0, life: 8 }; this.rivalCd = 15; sfx('whoosh'); this.addTag('TRAIN ALONGSIDE!', 0); } }
    }
  }
  // the cab's back wall is gone: getting knocked to the edge hurts, a thrown thrall goes over it
  edgeCheck(dt: number) {
    this.edgeCd -= dt; if (!this.gapX) return;
    const h = this.hero;
    if (h.x < this.gapX + 28 && (h.st === 'knock' || h.st === 'down') && this.edgeCd <= 0) {
      this.edgeCd = 2; if (!this.god) h.hp -= 6; h.vx = 260; h.flash = 0.15; this.shake = 12; sfx('clank'); sfx('hurt'); this.addTag('OVER THE EDGE!', 0);
      this.sparks(this.gapX, this.fy(h.z) - 20, 12, '#ffb040'); if (h.hp <= 0 && h.st !== 'knock') this.hurtHero(1, 1, true);
    }
  }
  offTrain(e: Enemy) {
    e.hp = 0; this.startDying(e); e.x = this.gapX - 20; e.y = 0; this.score += 500; this.addCombo(2); this.addTag('OFF THE TRAIN!', 500); sfx('clank'); this.shake = 10;
    for (let i = 0; i < 20; i++) this.parts.push({ x: this.gapX - rnd(0, 60), y: this.fy(e.z) - rnd(0, 60), vx: rnd(-400, 100), vy: -rnd(100, 500), t: 0, life: 0.6, kind: 'spark', col: '#ffd060', s: 2, r: 0, vr: 0 });
  }
  clawStuck(e: Enemy) {
    e.st = 'stuck'; e.t = 0; e.vx = 0; this.addTag(bossSkin === 'conductor' ? 'CLAW STUCK!' : 'STUCK FAST!', 0); sfx('clank'); sfx('wall'); this.shake = 12; this.freeze = 0.06;
    const cx = e.x + e.face * 150, cy = this.fy(e.z) - 150;
    this.debris(cx, cy, 12, '#7a6a6a'); this.sparks(cx, cy, 10, '#ffb040');
    this.parts.push({ x: cx, y: cy, vx: 0, vy: 0, t: 0, life: 6, kind: 'crack', col: '#000', s: 60, r: 0, vr: 0 });
  }
  // ---------- phase 3: dragged through the windscreen and up onto the roof ----------
  // the partner assist (stage 6 boss): from the far side, a leap in, one heavy kick into the Last Passenger, a leap back out
  updateAlly(dt: number) {
    if (bossSkin !== 'lastpass' || this.bossIntro > 0) return;
    const b = this.enemies.find((e) => e.type === 'boss' && e.alive && e.st !== 'dying');
    const al = this.ally;
    if (!al) {
      if (!b || this.hero.st === 'dead') return;
      this.allyCd -= dt; if (this.allyCd > 0) return;
      this.allyCd = rnd(6.5, 8.5);
      const s = this.hero.x < b.x ? 1 : -1, x0 = s > 0 ? this.cam + W + 80 : this.cam - 80;
      this.ally = { t: 0, x0, x1: b.x + s * 95, z: b.z, s, hit: false }; sfx('whoosh');
      this.addTag(hv() === 'kyo' ? 'REN: HEADS UP!' : 'KYOKO: MOVE!', 0); return;
    }
    al.t += dt;
    if (b && al.t < 0.45) { al.x1 = b.x + al.s * 95; al.z += (b.z - al.z) * Math.min(1, dt * 6); }
    if (!al.hit && al.t >= 0.55) {
      al.hit = true;
      if (b && Math.abs(b.x - al.x1) < 140) { this.hitEnemy(b, 45, -al.s * 160, 0, true, 'blast'); this.sparks(b.x + al.s * 40, this.fy(b.z) - 160, 10, hv() === 'kyo' ? '#d060ff' : '#ff4070'); this.shake = Math.max(this.shake, 10); this.freeze = Math.max(this.freeze, 0.06); sfx('hitH'); this.addTag('TEAM UP', 150); }
    }
    if (al.t > 1.3) this.ally = null;
  }
  // where the partner is and which frame: [x, y above the floor, frame]
  allyPose(): [number, number, number] | null {
    const al = this.ally; if (!al) return null; const t = al.t;
    if (t < 0.45) { const p = t / 0.45; return [al.x0 + (al.x1 - al.x0) * p, Math.sin(p * Math.PI) * 170, 8]; }
    if (t < 0.8) return [al.x1, 0, t < 0.5 ? 10 : 9];
    const p = (t - 0.8) / 0.5; return [al.x1 + (al.x0 - al.x1) * p, Math.sin(p * Math.PI) * 190, 8];
  }
  bossPhase(e: Enemy, want: number) {
    const h = this.hero;
    // phase 3 in the cab: he grabs Ren and smashes out through the windscreen, up onto the roof
      if (want === 2 && bossSkin === 'conductor' && this.room.id === 'cab' && h.st !== 'dead') { e.phase = want; this.startDrag(e); return; }
      e.phase = want; e.st = 'summon'; e.t = 0.4; e.atkHit = true; this.freeze = 0.3; this.shake = 22; this.rflash = 0.4; sfx('bossRoar');
      // phase 2: he hauls the coupling pin, the cab tears free of the train and the back wall is gone
      if (want === 1 && bossSkin === 'conductor' && this.room.id === 'cab' && !this.gapX) { this.uncT = 0.01; this.darkCd = 6; }
      this.addTag(BOSS_INFO[bossSkin].phase[want - 1], 0);
      this.light(e.x, this.fy(e.z) - 160, 500, BOSS_INFO[bossSkin].wave, 1.6, 0.8);
      if (Math.abs(h.x - e.x) < 220) { this.hurtHero(4, Math.sign(h.x - e.x || 1), true); }
      if (want === 2 || (want === 1 && (bossSkin === 'madam' || bossSkin === 'hag' || bossSkin === 'anchor' || bossSkin === 'director' || bossSkin === 'lastpass'))) this.fireT = 1;
  }
  startDrag(e: Enemy) {
    const h = this.hero; if (h.hold) this.letGo(); h.grabBy = null; h.move = null;
    this.drag = { t: 0, e }; e.st = 'dragc'; e.t = 0; e.vx = 0; e.y = 0; this.darkT = 0; this.waves = []; this.lurch = 0;
    this.setH('cine'); h.inv = 99; this.freeze = 0; this.rflash = 0.4; this.shake = 20; sfx('bossRoar'); this.addTag('PHASE 3: THE LAST STOP', 0);
  }
  updateDrag(dt: number) {
    const d = this.drag!, e = d.e, h = this.hero, t0 = d.t; d.t += dt; const t = d.t, at = (k: number) => t0 < k && t >= k;
    this.shake = Math.max(0, this.shake - dt * 30); this.shakeX = (Math.random() - 0.5) * this.shake; this.shakeY = (Math.random() - 0.5) * this.shake;
    const screen = this.room.width - 70;
    if (t < 0.45) { e.face = h.x > e.x ? 1 : -1; e.x += clamp(h.x - e.face * 80 - e.x, -900 * dt, 900 * dt); e.z += (h.z - e.z) * Math.min(1, dt * 8); }
    if (at(0.45)) { sfx('hitH'); sfx('growl'); this.shake = 14; this.addTag("HE'S GOT YOU!", 0); }
    if (t >= 0.45 && t < 1.35) {
      // he grabs Ren by the collar and charges the windscreen with him
      e.face = 1; h.face = -1; e.x = Math.min(screen - 80, e.x + 700 * dt); h.x = e.x + 80; h.z = e.z; h.y = 30 + Math.sin(t * 30) * 4;
      if (Math.random() < 0.5) this.dust(e.x, e.z, 2);
    }
    if (at(1.35)) {
      this.wflash = 0.14; this.rflash = 0.5; this.shake = 32; this.freeze = 0.15; sfx('glass'); sfx('slam'); this.addTag('THROUGH THE WINDSCREEN!', 0);
      for (let i = 0; i < 40; i++) this.parts.push({ x: screen + rnd(-30, 30), y: this.fy(h.z) - rnd(60, 260), vx: rnd(150, 800), vy: rnd(-500, 80), t: 0, life: 1.6, kind: 'glass', col: '#cfe8ff', s: rnd(3, 9), r: rnd(0, 6), vr: rnd(-14, 14), floor: this.fy(h.z) });
    }
    if (t > 1.35 && t < 2.0) { h.x += 500 * dt; e.x += 500 * dt; h.y += 260 * dt; e.y += 260 * dt; }
    this.dragFade = t < 1.4 ? 0 : t < 2.0 ? (t - 1.4) / 0.6 : 1;
    if (at(2.0)) this.toRoof(e);
    if (t > 2.0) this.dragFade = Math.max(0, 1 - (t - 2.0) / 0.7);
    if (t > 2.0) { const k = this.enemies.includes(e) ? e : null; if (k && k.st === 'leap') this.bossAI(k, dt); }
    if (t > 2.8) { this.drag = null; this.dragFade = 0; h.inv = 1.2; this.setH('down'); h.t = 0.1; e.cool = Math.max(e.cool, 1); }
  }
  toRoof(e: Enemy) {
    const h = this.hero;
    this.room = CAB_ROOF; this.onRoof = true; this.gapX = 0; this.uncT = 0; this.darkT = 0; this.rival = null; this.rivalCd = 4;
    this.enemies = [e]; this.props = []; this.items = []; this.parts = []; this.lights = []; this.bolts = []; this.globs = []; this.shots = []; this.acid = []; this.pending = []; this.waves = []; this.fires = [];
    this.locked = true; this.lockL = 0; this.lockR = this.room.width; this.cam = 0; this.wave = this.room.waves.length; this.beamT = 7; this.beamX = -1;
    this.tfx.cans = newCans(this.room);
    h.x = 300; h.z = 50; h.y = 0; h.vx = 0; h.vy = 0; h.face = 1; if (!this.god) h.hp = Math.max(1, h.hp - 10); this.setH('cine');
    e.x = 760; e.z = 50; e.y = 420; e.vy = 0; e.tx = 760; e.st = 'leap'; e.t = 0; e.atkHit = false; e.face = -1;
    this.banner = 'THE ROOF - LAST STOP'; this.bannerT = 2.2; this.fireT = 3; this.shake = 14; sfx('slam');
    this.target = e; this.targetT = 999;
  }
  grab(e: Enemy) {
    const h = this.hero; h.hold = e; h.holdN = 0; h.kneeT = 0; this.setH('hold'); h.move = null;
    e.st = 'held'; e.t = 0; e.vx = 0; e.y = 0; e.face = -h.face; e.x = h.x + h.face * 60; e.z = h.z;
    sfx('hit'); this.addTag('GRAB', 10);
  }
  holdHit(e: Enemy) {
    const h = this.hero; const ch = h.spirit / 100;
    e.hp -= 7 * (1 + 0.6 * ch); e.hitT = 0.12; e.flash = 0.06; e.hits++; e.lastHitBy = 'knee';
    this.addCombo(1); h.spirit = Math.min(100, h.spirit + (2.6) * SPIRIT_GAIN); this.target = e; this.targetT = 2.5;
    const ix = e.x - h.face * 10, iy = this.fy(e.z) - 100; this.stars(ix, iy, 4); this.freeze = 0.05; this.shake = Math.max(this.shake, 5); sfx('hit');
    this.addTag(h.holdN > 1 ? 'KNEE x' + h.holdN : 'KNEE', 10);
    if (e.hp <= 0) this.toss(h.face);
  }
  roundhouse() {
    const h = this.hero, e = h.hold; if (!e) return; h.hold = null;
    h.rh = e; h.rhT = M.rhouse.start; e.st = 'held'; e.t = 0;
    this.move(M.rhouse); this.setH('atk'); h.hitSet.clear(); h.queued = ''; h.seq = ''; h.chainT = 0; sfx('swingH');
  }
  // the kick lands: the body flies across the screen, bowling over anyone in the way and splatting on the wall
  roundLand() {
    const h = this.hero, e = h.rh; h.rh = null; if (!e || !e.alive) return;
    const ch = h.spirit / 100;
    e.st = 'air'; e.t = 0; e.bounced = false; e.otg = 0; e.x = h.x + h.face * 70; e.y = 60; e.vx = h.face * 1350; e.vy = -330; e.vz = 0; e.spin = h.face * 13; e.jugg++;
    e.hp -= 16 * (1 + 0.6 * ch); e.hitT = 0.15; e.flash = 0.08; e.hits++; e.lastHitBy = 'round';
    this.addCombo(1); h.spirit = Math.min(100, h.spirit + (5) * SPIRIT_GAIN); this.target = e; this.targetT = 2.5;
    const ix = e.x - h.face * 20, iy = this.fy(e.z) - 150; this.stars(ix, iy, 8); this.panelAt(ix, iy, 'hit'); this.freeze = 0.09; this.shake = Math.max(this.shake, 14);
    sfx('hitH'); this.addTag('ROUNDHOUSE', 60);
  }
  toss(dir: number) {
    const h = this.hero, e = h.hold; if (!e) return; h.hold = null;
    const behind = dir !== h.face;
    e.st = 'air'; e.t = 0; e.bounced = false; e.otg = 0; e.x = h.x + dir * (behind ? 30 : 50); e.y = 40; e.vx = dir * 820; e.vy = -360; e.spin = dir * 9; e.jugg++;
    e.hp -= 8; e.lastHitBy = 'toss';
    h.face = dir; this.move(M.toss); this.setH('atk'); h.hitSet.clear(); h.queued = ''; h.seq = ''; h.chainT = 0;
    this.shake = Math.max(this.shake, 8); sfx('swingH'); this.addTag(behind ? 'BACK THROW' : 'THROW', 40);
  }
  tossZ(dz: number) {
    const h = this.hero, e = h.hold; if (!e) return; h.hold = null;
    e.st = 'air'; e.t = 0; e.bounced = false; e.otg = 0; e.y = 40; e.vx = h.face * 160; e.vy = -420; e.vz = dz * 210; e.spin = h.face * 7; e.jugg++;
    e.hp -= 8; e.lastHitBy = 'toss';
    this.move(M.toss); this.setH('atk'); h.hitSet.clear(); h.queued = ''; h.seq = ''; h.chainT = 0;
    this.shake = Math.max(this.shake, 8); sfx('swingH'); this.addTag(dz < 0 ? 'THROW DOWN' : 'THROW BACK', 40);
  }
  letGo() {
    const h = this.hero, e = h.hold; h.hold = null; if (h.st === 'hold') this.setH('idle');
    if (e && e.st === 'held') { e.st = 'hurt'; e.t = 0; e.vx = h.face * 160; e.cool = Math.max(e.cool, 0.5); }
  }
  // the air grab lands: head first into the floor, the shock knocks the others off their feet
  piledrive(e: Enemy) {
    const h = this.hero; h.pile = null; h.airAtk = false; h.move = null;
    e.y = 0; e.st = 'hurt';
    this.hitEnemy(e, 24, h.face * 140, 460, true, 'pile');
    const y = this.fy(h.z);
    this.parts.push({ x: e.x, y, vx: 0, vy: 0, t: 0, life: 0.45, kind: 'ring', col: '#ffd84a', s: 150, r: 0, vr: 0 });
    this.light(e.x, y - 30, 300, [255, 200, 90], 1.1, 0.3); this.shake = 16; this.freeze = 0.1; this.dust(e.x, e.z, 14); this.debris(e.x, y, 8, '#888'); sfx('slam');
    for (const o of this.enemies) if (o !== e && o.alive && o.type !== 'boss' && (o.st === 'idle' || o.st === 'walk' || o.st === 'wind' || o.st === 'hurt') && Math.abs(o.x - e.x) < 130 && Math.abs(o.z - e.z) < 40) this.hitEnemy(o, 6, Math.sign(o.x - e.x || 1) * 220, 300, true, 'erupt');
    this.addTag('PILEDRIVER', 300); this.setH('atk'); this.move(M.toss); h.t = 0.05;
  }
  downTarget(): Enemy | null {
    const h = this.hero; let best: Enemy | null = null;
    for (const e of this.enemies) {
      const dx = (e.x - h.x) * h.face; if (dx < -10 || Math.abs(e.z - h.z) > 20) continue;
      if (e.alive && (e.st === 'idle' || e.st === 'walk' || e.st === 'hurt' || e.st === 'wind' || e.st === 'atk' || e.st === 'guard' || e.st === 'air' || e.st === 'held') && dx < 110) return null;
      if (e.st === 'down' && e.alive && dx < 110 && e.t < 0.7 && !best) best = e;
    }
    return best;
  }
  // ---------- parry: heavy pressed just before a blow lands turns it aside ----------
  tryParry(e: Enemy): boolean {
    const h = this.hero;
    if (this.time - h.parryAt > 0.2 || h.gun || e.type === 'boss' && e.st !== 'atk') return false;
    if (h.st === 'knock' || h.st === 'down' || h.st === 'getup' || h.st === 'cine' || h.st === 'grabbed' || h.st === 'hold' || h.st === 'dead' || h.y > 20) return false;
    h.parryAt = -9; this.parries++;
    this.slow = 0.4; this.wflash = 0.14; this.freeze = 0.05; this.shake = Math.max(this.shake, 6); sfx('clank'); sfx('hitH');
    const ix = (e.x + h.x) / 2, iy = this.fy(e.z) - 140; this.sparks(ix, iy, 12, '#ffffff'); this.sparks(ix, iy, 6, '#ffd23a'); this.light(ix, iy, 220, [255, 240, 200], 1.1, 0.2);
    e.st = 'hurt'; e.t = -0.35; e.vx = -e.face * 120; e.dizzy = Math.max(e.dizzy, e.d.elite ? 1.2 : 0.8); e.atkHit = true;
    h.face = Math.sign(e.x - h.x) || h.face; h.spirit = Math.min(100, h.spirit + (12) * SPIRIT_GAIN); h.inv = Math.max(h.inv, 0.35);
    if (h.hold) this.letGo();
    h.seq = ''; h.chainT = 0; h.chain = 0; this.startMove('counter'); this.addTag('COUNTER!', 150); this.panelAt(ix, iy, 'big');
    return true;
  }
  // ---------- the OVA super: full spirit, light + heavy together ----------
  startSuper() {
    const h = this.hero; this.sup = { t: 0, kind: S.ult?.[HERO.id as 'ren' | 'kyoko'] ?? 0, a: 0, go: false, ended: false }; h.spirit = 0; h.move = null; h.hold = null; this.setH('cine'); h.inv = 3; h.queued = ''; h.seq = '';
    for (const e of this.enemies) if (e.st === 'held') { e.st = 'hurt'; e.t = 0; }
    sfx('summon'); sfx('whoosh'); voice(hv(), 'sup');
  }
  updateSuper(dt: number) {
    const sp = this.sup!; sp.t += dt;
    if (sp.t >= 1.05) { if (!sp.go) { sp.go = true; this.ultStart(sp); } sp.a += dt; this.ultAct(sp, dt); }
  }
  // DEMON GATE's blast: one cut across the screen hits everyone, the painted gate fades behind it
  ultBlast() {
    const h = this.hero; hush(false);
    {
      this.sup = null; this.poseKind = 0; this.supFx = SUPFX; this.ultPose = POSE_LEN + SUPFX; this.setH('idle'); h.inv = 0.8;
      this.shake = 24; this.freeze = 0.12; sfx('slam'); sfx('hitH'); sfx('burst');
      for (let k = 0; k < 5; k++) this.light(this.cam + W * (0.1 + k * 0.2), H * 0.45, 380, [200, 60, 255], 1.0, 0.6);
      for (const e of this.enemies) {
        if (!e.alive || e.st === 'dying' || e.x < this.cam - 40 || e.x > this.cam + W + 40) continue;
        if (e.st === 'held') e.st = 'idle';
        const dir = Math.sign(e.x - h.x) || h.face;
        // big damage, not an instant kill: weaker thralls drop, the tough ones get up hurting
        this.hitEnemy(e, e.type === 'boss' ? 110 : e.d.elite ? 90 : 62, dir * 620, 560, true, 'super');
        const fy = this.fy(e.z) - 120; this.gore(e.x, fy, 10, dir, 0.8, 0.8, this.fy(e.z));
        for (let i = 0; i < 6; i++) this.parts.push({ x: e.x + rnd(-30, 30), y: fy + rnd(-60, 40), vx: rnd(-200, 200), vy: rnd(-300, -60), t: 0, life: 0.5, kind: 'puff', col: i % 2 ? '#c040ff' : '#ff3a8a', s: rnd(6, 12), r: 0, vr: 0 });
      }
      this.addTag(ULTS[HERO.id === 'kyoko' ? 'kyoko' : 'ren'][0], 2000);
    }
  }
  superName() { return ULTS[HERO.id === 'kyoko' ? 'kyoko' : 'ren'][this.sup?.kind ?? 0]; }
  // the enemies an ultimate can reach: everyone alive on screen
  ultTargets() { return this.enemies.filter((e) => e.alive && e.st !== 'dying' && e.st !== 'fin' && !e.away && e.x > this.cam - 40 && e.x < this.cam + W + 40); }
  ultBase(e: Enemy) { return e.type === 'boss' ? 110 : e.d.elite ? 90 : 62; }
  ultHit(e: Enemy, k: number, kbx: number, lift: number, col: string) {
    if (e.st === 'held') e.st = 'idle';
    this.hitEnemy(e, this.ultBase(e) * k, kbx, lift, true, 'super');
    const fy = this.fy(e.z) - 120; for (let i = 0; i < 6; i++) this.parts.push({ x: e.x + rnd(-30, 30), y: fy + rnd(-60, 40), vx: rnd(-200, 200), vy: rnd(-300, -60), t: 0, life: 0.5, kind: 'puff', col, s: rnd(6, 12), r: 0, vr: 0 });
  }
  ultEnd(sp: Sup) { if (sp.ended) return; sp.ended = true; hush(false); const h = this.hero, name = this.superName(); this.poseKind = sp.kind ?? 0; this.sup = null; this.ultPose = POSE_LEN; this.setH('idle'); h.inv = 0.8; this.addTag(name, 2000); }
  ultStart(sp: Sup) {
    const h = this.hero;
    if (sp.kind === 0 && HERO.id !== 'kyoko') {
      // DEMON GATE: the gate opens over the room and shadow arms reach out of it for every enemy
      sp.gx = this.cam + W / 2; sp.claws = this.ultTargets().map((e) => ({ e, hx: sp.gx!, hy: H * 0.42 })); sfx('summon'); sfx('slam'); this.shake = 10;
    } else if (sp.kind === 0) {
      // CRIMSON REQUIEM: the crane spirit rises behind Kyoko, then sweeps low across the whole room
      sp.cDir = h.face || 1; sp.hitSet = new Set(); sp.cx = sp.cDir > 0 ? this.cam - 320 : this.cam + W + 320; sp.cy = H * 0.3; sfx('seal'); sfx('summon');
    } else if (sp.kind === 1 && HERO.id !== 'kyoko') {
      // HELLHOUND STAMPEDE: Ren's fist hits the floor and six flame hounds tear across in both directions
      sp.hounds = []; for (let i = 0; i < 6; i++) { const dir = i % 2 ? -1 : 1; sp.hounds.push({ x: dir > 0 ? this.cam - 160 - i * 90 : this.cam + W + 160 + i * 90, z: 8 + i * 16, dir, hit: new Set() }); }
      this.shake = 14; sfx('slam'); sfx('bossRoar'); this.dust(h.x, h.z, 14); this.light(h.x, this.fy(h.z) - 40, 320, [255, 60, 30], 1.4, 0.4);
    } else if (sp.kind === 2 && HERO.id !== 'kyoko') {
      // BLACK SUN: a ball of black fire in the middle of the screen drags everyone in, then bursts
      sp.sx = this.cam + W / 2; sp.lastChip = 0; sfx('summon'); sfx('whoosh'); this.shake = 6;
    } else if (sp.kind === 1) {
      // HUNDRED-PETAL SEAL: a fan of charms, one stuck to every enemy, then a clap and a chain of seals
      sp.tg = this.ultTargets().sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x)); sp.boomI = 0; sp.booms = []; sfx('swing'); sfx('seal');
    } else {
      // MOONLIGHT IAIDO: black screen, one white cut; Kyoko is already on the far side, sheathing
      sp.tg = this.ultTargets(); sp.fromX = h.x; sp.hy = this.fy(h.z) - 110; sp.toX = clamp(h.face > 0 ? this.cam + W - 150 : this.cam + 150, 40, this.room.width - 40); sfx('blade');
    }
  }
  ultAct(sp: Sup, dt: number) {
    const h = this.hero, a = sp.a, kyo = HERO.id === 'kyoko';
    if (!kyo && sp.kind === 0) {
      const gx = sp.gx!, gy = H * 0.42;
      if (a >= 0.22 && a - dt < 0.22) { sfx('whoosh'); sfx('growl'); }
      sp.claws!.forEach((cl, i) => {
        const e = cl.e; if (!e.alive && e.st !== 'dying') return;
        // each arm shoots out of the gap, a little after the one before, and closes its claw on its enemy
        const k = clamp((a - 0.22 - i * 0.03) / 0.28, 0, 1), ek = 1 - (1 - k) ** 3, tx = e.x, ty = this.fy(e.z) - e.y - 160;
        cl.hx = gx + (tx - gx) * ek; cl.hy = gy + (ty - gy) * ek;
        if (k >= 1 && !cl.got) { cl.got = true; this.ultHit(e, 0.12, 0, 0, '#7a10ff'); sfx('hit'); this.shake = Math.max(this.shake, 6); this.light(e.x, ty, 160, [170, 60, 255], 1.0, 0.25); }
        // then hauls them to the doors (a boss is held where it stands)
        if (cl.got && a > 0.55 && e.type !== 'boss') { const want = gx + (Math.sign(e.x - gx) || (i % 2 ? 1 : -1)) * (50 + (i % 3) * 34); e.x += (want - e.x) * Math.min(1, dt * 3.4); e.z += (40 - e.z) * Math.min(1, dt * 2); e.face = Math.sign(gx - e.x) || 1;
          if (Math.random() < 0.5) this.parts.push({ x: e.x + rnd(-20, 20), y: this.fy(e.z) - rnd(0, 10), vx: rnd(-60, 60), vy: -rnd(20, 80), t: 0, life: 0.4, kind: 'puff', col: '#2a1030', s: rnd(6, 11), r: 0, vr: 0 }); }
      });
      if (a > 0.55) this.shake = Math.max(this.shake, 3);
      if (a >= 1.15) this.ultBlast();
      return;
    }
    if (kyo && sp.kind === 0) {
      if (a >= 0.4 && a - dt < 0.4) { sfx('whoosh'); sfx('swingH'); this.shake = Math.max(this.shake, 6); }
      if (a >= 0.4 && a < 1.25) {
        // the crane's flight: in from behind Kyoko, a low dive through the middle of the room, out the far side
        const u = clamp((a - 0.4) / 0.8, 0, 1), x0 = sp.cDir! > 0 ? this.cam - 320 : this.cam + W + 320, x1 = sp.cDir! > 0 ? this.cam + W + 320 : this.cam - 320;
        sp.cx = x0 + (x1 - x0) * u; sp.cy = H * 0.3 + Math.sin(u * Math.PI) * H * 0.24;
        for (const e of this.ultTargets()) if (!sp.hitSet!.has(e) && Math.abs(e.x - sp.cx) < 110) {
          sp.hitSet!.add(e); const y = this.fy(e.z) - 120; this.ultHit(e, 1.0, sp.cDir! * 520, 520, '#ff2a40'); sfx('hitH'); sfx('blade'); this.shake = Math.max(this.shake, 10); this.light(e.x, y, 240, [255, 40, 70], 1.3, 0.25);
          for (let q = 0; q < 10; q++) this.parts.push({ x: e.x + rnd(-30, 30), y: y + rnd(-50, 40), vx: sp.cDir! * rnd(80, 420), vy: rnd(-260, 40), t: 0, life: rnd(0.4, 0.8), kind: 'puff', col: q % 3 ? '#ff2a40' : '#ffd0d8', s: rnd(4, 9), r: 0, vr: 0 });
        }
        for (let q = 0; q < 3; q++) this.parts.push({ x: sp.cx - sp.cDir! * rnd(40, 200), y: sp.cy + rnd(-70, 90), vx: -sp.cDir! * rnd(20, 120), vy: rnd(10, 90), t: 0, life: rnd(0.5, 0.9), kind: 'puff', col: q % 2 ? '#ff3050' : '#ffb0c0', s: rnd(4, 8), r: 0, vr: 0 });
      }
      if (a >= 1.2 && !sp.flashed) { sp.flashed = true; sfx('burst'); this.wflash = 0.1; this.shake = Math.max(this.shake, 14); for (let k = 0; k < 4; k++) this.light(this.cam + W * (0.15 + k * 0.23), H * 0.45, 340, [255, 40, 70], 1.0, 0.45); }
      if (a > 1.5) this.ultEnd(sp);
      return;
    }
    if (!kyo && sp.kind === 1) {
      for (const d of sp.hounds!) {
        d.x += d.dir * 1500 * dt;
        if (Math.random() < 0.9) this.parts.push({ x: d.x - d.dir * rnd(10, 70), y: this.fy(d.z) - rnd(20, 90), vx: -d.dir * rnd(60, 200), vy: -rnd(40, 160), t: 0, life: rnd(0.25, 0.45), kind: 'puff', col: Math.random() < 0.5 ? '#ff3a10' : '#ffb040', s: rnd(7, 14), r: 0, vr: 0 });
        for (const e of this.ultTargets()) if (!d.hit.has(e) && Math.abs(e.x - d.x) < 70 && Math.abs(e.z - d.z) < 26) { d.hit.add(e); this.ultHit(e, 0.15, d.dir * 380, 420, '#ff4a20'); sfx('hitH'); this.shake = Math.max(this.shake, 8); }
      }
      if (a >= 1.0 && a - dt < 1.0) {
        // the rising blast: a pillar of demon fire from Ren's fist hits everyone left standing
        sfx('burst'); sfx('upper'); this.shake = 22; this.wflash = 0.12; this.freeze = 0.1;
        for (let k = 0; k < 5; k++) this.light(this.cam + W * (0.1 + k * 0.2), H * 0.45, 360, [255, 70, 30], 1.0, 0.5);
        for (const e of this.ultTargets()) this.ultHit(e, 0.7, (Math.sign(e.x - h.x) || h.face) * 300, 700, '#ff6a20');
      }
      if (a > 1.35) this.ultEnd(sp);
      return;
    }
    if (!kyo && sp.kind === 2) {
      const sx = sp.sx!;
      if (a >= 0.72 && a - dt < 0.72) hush(true);
      if (a < 0.95) {
        for (const e of this.ultTargets()) { if (e.type === 'boss') continue; e.x += (sx - e.x) * Math.min(1, dt * 2.6); e.z += (50 - e.z) * Math.min(1, dt * 2); e.face = Math.sign(sx - e.x) || 1; }
        if (a - (sp.lastChip || 0) > 0.3) { sp.lastChip = a; for (const e of this.ultTargets()) this.ultHit(e, 0.1, 0, 0, '#ff2050'); sfx('hit'); }
        for (let q = 0; q < 3; q++) { const an = rnd(0, 6.28), r = rnd(220, 380); this.parts.push({ x: sx + Math.cos(an) * r, y: H * 0.36 + Math.sin(an) * r * 0.6, vx: -Math.cos(an) * r * 2.2, vy: -Math.sin(an) * r * 1.3, t: 0, life: 0.45, kind: 'puff', col: q % 2 ? '#ff2050' : '#7a10ff', s: rnd(4, 8), r: 0, vr: 0 }); }
        this.shake = Math.max(this.shake, 3);
      } else if (a - dt < 0.95) {
        hush(false); sfx('boom'); sfx('burst'); this.shake = 26; this.wflash = 0.14; this.freeze = 0.12;
        this.light(sx, H * 0.4, 560, [255, 40, 80], 1.6, 0.6);
        for (const e of this.ultTargets()) { const dir = Math.sign(e.x - sx) || (Math.random() < 0.5 ? -1 : 1); this.ultHit(e, 0.75, dir * 760, 620, '#ff3060'); }
        for (let q = 0; q < 40; q++) { const an = rnd(0, 6.28), v = rnd(300, 900); this.parts.push({ x: sx, y: H * 0.36, vx: Math.cos(an) * v, vy: Math.sin(an) * v, t: 0, life: rnd(0.4, 0.8), kind: 'puff', col: q % 3 ? '#ff3060' : '#200010', s: rnd(8, 16), r: 0, vr: 0 }); }
      }
      if (a > 1.45) this.ultEnd(sp);
      return;
    }
    if (kyo && sp.kind === 1) {
      const tg = sp.tg!;
      if (a >= 0.5 && a - dt < 0.5) { sfx('seal'); sfx('clank'); this.wflash = 0.08; }
      if (a >= 0.6) {
        const i = Math.floor((a - 0.6) / 0.13);
        while (sp.boomI! <= i && sp.boomI! < tg.length) { const e = tg[sp.boomI!]; sp.boomI!++; if (!e.alive && e.st !== 'dying') continue; const y = this.fy(e.z) - 120; sp.booms!.push({ x: e.x, y, t: 0 }); this.ultHit(e, 1.0, (Math.sign(e.x - h.x) || h.face) * 420, 480, '#a8e0ff'); sfx('seal'); sfx('hitH'); this.shake = Math.max(this.shake, 12); this.light(e.x, y, 260, [150, 210, 255], 1.3, 0.3); }
      }
      for (const b of sp.booms!) b.t += dt;
      if (a > 0.6 + tg.length * 0.13 + 0.5) this.ultEnd(sp);
      return;
    }
    // MOONLIGHT IAIDO
    if (a >= 0.35 && a - dt < 0.35) { h.x = sp.toX!; this.cam = clamp(this.cam, 0, this.room.width - W); sfx('sheathe'); }
    if (a >= 0.85 && a - dt < 0.85) {
      sfx('blade'); sfx('hitH'); this.shake = 20; this.wflash = 0.1; this.freeze = 0.1;
      for (const e of sp.tg!) { if (!e.alive && e.st !== 'dying') continue; this.ultHit(e, 1.05, (Math.sign(e.x - h.x) || -h.face) * 300, 380, '#ff2a40'); const y = this.fy(e.z) - 120; for (let q = 0; q < 10; q++) this.parts.push({ x: e.x + rnd(-50, 50), y: y + rnd(-50, 50), vx: rnd(-40, 40), vy: rnd(-40, 40), t: 0, life: 0.6, kind: 'puff', col: q % 2 ? '#ff1a30' : '#ffe0e8', s: rnd(4, 9), r: 0, vr: 0 }); }
    }
    if (a > 1.35) this.ultEnd(sp);
  }
  // one shadow arm of DEMON GATE: a tapering black limb with a violet rim, ending in a four-talon claw (closed once it has hold)
  drawClaw(c: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, shut: boolean, i: number) {
    const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, wv = Math.sin(this.time * 7 + i * 1.9) * Math.min(60, L * 0.25);
    const mx = x0 + dx * 0.5 + nx * wv, my = y0 + dy * 0.5 + ny * wv, N = 18, pts: [number, number][] = [];
    for (let q = 0; q <= N; q++) { const t = q / N, u = 1 - t; pts.push([u * u * x0 + 2 * u * t * mx + t * t * x1, u * u * y0 + 2 * u * t * my + t * t * y1]); }
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(170,50,255,0.4)'; c.lineWidth = 46; c.beginPath(); pts.forEach(([x, y], q) => (q ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
    c.globalCompositeOperation = 'source-over';
    for (let q = 0; q < N; q++) { c.strokeStyle = '#07000c'; c.lineWidth = 34 - q * 1.1; c.beginPath(); c.moveTo(pts[q][0], pts[q][1]); c.lineTo(pts[q + 1][0], pts[q + 1][1]); c.stroke(); }
    // the claw: four hooked talons, splayed while reaching, curled shut once it holds
    const an = Math.atan2(y1 - pts[N - 2][1], x1 - pts[N - 2][0]); c.translate(x1, y1); c.rotate(an); c.scale(1.8, 1.8);
    { c.globalCompositeOperation = 'lighter'; const hg = c.createRadialGradient(10, 0, 0, 10, 0, 50); hg.addColorStop(0, 'rgba(190,70,255,0.55)'); hg.addColorStop(1, 'rgba(120,0,200,0)'); c.fillStyle = hg; c.beginPath(); c.arc(10, 0, 50, 0, 7); c.fill(); c.globalCompositeOperation = 'source-over'; }
    const HP = IMG['fx_hands'];
    if (HP?.naturalWidth) { // v51: the painted shadow hand (ChatGPT): splayed while reaching, a fist once it holds
      const [sx, sy, sw, sh] = shut ? [267, 17, 228, 115] : [0, 0, 263, 150], k = 0.4; c.drawImage(HP, sx, sy, sw, sh, -sw * k * 0.42, -sh * k / 2, sw * k, sh * k); c.restore(); return;
    }
    c.fillStyle = '#07000c'; c.beginPath(); c.ellipse(2, 0, 19, 13, 0, 0, 7); c.fill();
    for (const s0 of [-0.75, -0.25, 0.25, 0.75]) {
      // a hooked talon: thick at the knuckle, bowed outward, its point bent back in
      const sg = Math.sign(s0), s1 = s0 * (shut ? 0.45 : 1.15), len = shut ? 34 : 46, bx = 12, by = s0 * 12, tx = bx + Math.cos(s1) * len, ty = by + Math.sin(s1) * len - sg * (shut ? 14 : 6);
      const l = Math.hypot(tx - bx, ty - by) || 1, px = -(ty - by) / l, py = (tx - bx) / l, mx = (bx + tx) / 2, my = (by + ty) / 2 + sg * (shut ? 12 : 7);
      c.beginPath(); c.moveTo(bx + px * 5, by + py * 5); c.quadraticCurveTo(mx + px * 3, my + py * 3, tx, ty); c.quadraticCurveTo(mx - px * 2, my - py * 2, bx - px * 5, by - py * 5); c.closePath();
      c.fillStyle = '#07000c'; c.fill(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(200,90,255,0.75)'; c.lineWidth = 1.2; c.stroke(); c.globalCompositeOperation = 'source-over';
    }
    c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(255,60,120,0.9)'; c.beginPath(); c.arc(-2, 0, 2, 0, 7); c.fill();
    c.restore();
  }
  // MOONLIGHT IAIDO's cut: the whole picture slides apart along one huge diagonal for a beat, then rejoins
  splitC: HTMLCanvasElement | null = SCRATCH.split;
  drawSplit(c: CanvasRenderingContext2D, k: number) {
    if (k <= 0) return;
    if (!this.splitC) { this.splitC = SCRATCH.split = document.createElement('canvas'); this.splitC.width = W; this.splitC.height = H; }
    const sx = this.splitC.getContext('2d')!; sx.clearRect(0, 0, W, H); sx.drawImage(c.canvas, 0, 0);
    const ax = -60, ay = H * 0.82, bx = W + 60, by = H * 0.14, L = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / L, uy = (by - ay) / L, nx = -uy, ny = ux, d = 48 * k;
    c.save(); c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
    for (const sg of [-1, 1]) {
      c.save(); c.translate(sg * (ux * d + nx * d * 0.35), sg * (uy * d + ny * d * 0.35)); c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by);
      if (sg < 0) { c.lineTo(W + 80, -80); c.lineTo(-80, -80); } else { c.lineTo(W + 80, H + 80); c.lineTo(-80, H + 80); }
      c.closePath(); c.clip(); c.drawImage(this.splitC, 0, 0); c.restore();
    }
    c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    c.strokeStyle = `rgba(255,30,60,${0.45 * k})`; c.lineWidth = 10 + 16 * k; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke();
    c.strokeStyle = `rgba(255,255,255,${k})`; c.lineWidth = 2 + 3 * k; c.stroke();
    c.restore();
  }
  // the ultimates' own effects, drawn over the world after the cut-in
  drawUlt(c: CanvasRenderingContext2D, sp: Sup) {
    const a = sp.a, cam = this.cam, kyo = HERO.id === 'kyoko', h = this.hero;
    c.save();
    if (!kyo && sp.kind === 0) {
      // DEMON GATE: the painted gate stands open over the room; shadow arms reach out of the gap for every enemy
      const op = Math.min(1, a / 0.3), gx = sp.gx! - cam, gy = H * 0.42, pim = IMG.ult_gate;
      c.fillStyle = `rgba(8,0,14,${0.55 * op})`; c.fillRect(0, 0, W, H);
      c.globalCompositeOperation = 'lighter';
      if (pim?.naturalWidth) { const ph = H * 1.05 * (0.9 + 0.06 * op), pw = ph * pim.naturalWidth / pim.naturalHeight; c.globalAlpha = op * 0.42; c.drawImage(pim, gx - pw / 2, (H - ph) / 2 + (1 - op) * 30, pw, ph); c.globalAlpha = 1; }
      const gg = c.createRadialGradient(gx, gy, 0, gx, gy, 260); gg.addColorStop(0, `rgba(190,60,255,${0.5 * op})`); gg.addColorStop(1, 'rgba(120,0,200,0)'); c.fillStyle = gg; c.fillRect(gx - 260, gy - 260, 520, 520);
      sp.claws!.forEach((cl, i) => { if (a < 0.22 + i * 0.03) return; this.drawClaw(c, gx, gy, cl.hx - cam, cl.hy, !!cl.got, i); });
    } else if (kyo && sp.kind === 0) {
      // CRIMSON REQUIEM: the crane spirit rises behind Kyoko, then dives across the room
      const pim = IMG.ult_spirit, hx = h.x - cam, out = a > 1.2 ? Math.max(0, 1 - (a - 1.2) / 0.3) : 1;
      c.fillStyle = `rgba(34,0,8,${0.5 * Math.min(1, a / 0.2) * out})`; c.fillRect(0, 0, W, H);
      c.globalCompositeOperation = 'lighter';
      if (a < 0.5) { const u = a / 0.5, ph = H * (0.8 + 0.2 * u), pw = ph * 1.5; c.globalAlpha = Math.min(1, u * 3) * (a > 0.4 ? 1 - (a - 0.4) / 0.1 : 1);
        if (pim?.naturalWidth) c.drawImage(pim, hx - pw / 2, H - ph + 20 - u * 50, pw, ph); c.globalAlpha = 1; }
      if (a >= 0.4 && a < 1.25) {
        const x = sp.cx! - cam, y = sp.cy!, ph = H * 0.66, pw = ph * 1.5, flap = 1 + 0.12 * Math.sin(this.time * 16);
        const tg = c.createRadialGradient(x, y, 0, x, y, 260); tg.addColorStop(0, 'rgba(255,40,70,0.45)'); tg.addColorStop(1, 'rgba(255,0,40,0)'); c.fillStyle = tg; c.fillRect(x - 260, y - 260, 520, 520);
        c.save(); c.translate(x, y); c.rotate(sp.cDir! * 0.5); c.scale(sp.cDir! < 0 ? -1 : 1, flap); c.globalAlpha = Math.min(1, (a - 0.4) / 0.08);
        if (pim?.naturalWidth) c.drawImage(pim, -pw / 2, -ph / 2, pw, ph);
        else { c.fillStyle = 'rgba(255,40,70,0.8)'; c.beginPath(); c.ellipse(0, 0, 150, 50, 0, 0, 7); c.fill(); }
        c.restore();
      }
    } else if (!kyo && sp.kind === 1) {
      c.fillStyle = `rgba(20,0,0,${0.35 * Math.max(0, 1 - a / 1.3)})`; c.fillRect(0, 0, W, H);
      c.globalCompositeOperation = 'lighter';
      for (const d of sp.hounds!) {
        const x = d.x - cam, y = this.fy(d.z) - 58; if (x < -200 || x > W + 200) continue;
        // the painted hound: an 8-frame run cycle of a hound made of fire
        if (drawFx(c, 'fx_hound', Math.floor(this.time * 20 + d.z), x, this.fy(d.z) + 10, 150 + (d.z % 3) * 12, 1, undefined, d.dir < 0, true)) { c.globalCompositeOperation = 'lighter'; continue; }
        c.save(); c.translate(x, y); c.scale(d.dir, 1);
        // a hound of red flame: long body, head low, jaws open, two hot eyes
        const g = c.createLinearGradient(-150, 0, 40, 0); g.addColorStop(0, 'rgba(255,40,0,0)'); g.addColorStop(0.6, 'rgba(255,60,10,0.75)'); g.addColorStop(1, 'rgba(255,190,80,0.95)');
        c.fillStyle = g; c.beginPath(); c.moveTo(-150, -10); c.quadraticCurveTo(-60, -46, 10, -30); c.lineTo(44, -18); c.lineTo(62, -4); c.lineTo(36, 2); c.lineTo(58, 14); c.lineTo(20, 12); c.quadraticCurveTo(-60, 30, -150, 6); c.closePath(); c.fill();
        // ears and four running legs
        c.beginPath(); c.moveTo(14, -30); c.lineTo(20, -58); c.lineTo(30, -28); c.moveTo(26, -28); c.lineTo(36, -52); c.lineTo(40, -22); c.fill();
        c.strokeStyle = 'rgba(255,110,30,0.85)'; c.lineWidth = 9; c.lineCap = 'round'; const gt = this.time * 26;
        for (let q = 0; q < 4; q++) { const lx = q < 2 ? 0 - q * 14 : -100 - (q - 2) * 14, sw = Math.sin(gt + q * 1.7) * 22; c.beginPath(); c.moveTo(lx, 8); c.lineTo(lx + sw, 44); c.stroke(); }
        c.fillStyle = '#fff2a0'; c.beginPath(); c.arc(30, -20, 4, 0, 7); c.fill();
        c.restore();
      }
      if (a > 1.0) { const k = Math.max(0, 1 - (a - 1.0) / 0.35), x = h.x - cam; const g = c.createLinearGradient(x - 90, 0, x + 90, 0); g.addColorStop(0, 'rgba(255,40,0,0)'); g.addColorStop(0.5, `rgba(255,150,60,${0.9 * k})`); g.addColorStop(1, 'rgba(255,40,0,0)'); c.fillStyle = g; c.fillRect(x - 90, 0, 180, this.fy(h.z)); }
    } else if (!kyo && sp.kind === 2) {
      const x = sp.sx! - cam, y = H * 0.36, grow = Math.min(1, a / 0.5), pop = a > 0.95 ? Math.max(0, 1 - (a - 0.95) / 0.4) : 1;
      c.fillStyle = `rgba(10,0,14,${0.45 * pop})`; c.fillRect(0, 0, W, H);
      // the collapse: for the last beat before the burst the sun shrinks to a single hot point
      const col = a > 0.72 && a < 0.95 ? Math.max(0.03, (1 - (a - 0.72) / 0.23) ** 2) : 1;
      const r = (30 + 60 * grow) * (a > 0.95 ? 1 + (a - 0.95) * 6 : col);
      c.globalCompositeOperation = 'lighter';
      const cg = c.createRadialGradient(x, y, r * 0.6, x, y, r * 2.2); cg.addColorStop(0, `rgba(255,40,90,${0.9 * pop})`); cg.addColorStop(0.4, `rgba(160,20,255,${0.5 * pop})`); cg.addColorStop(1, 'rgba(80,0,120,0)'); c.fillStyle = cg; c.beginPath(); c.arc(x, y, r * 2.2, 0, 7); c.fill();
      c.globalCompositeOperation = 'source-over';
      if (col < 1) { c.fillStyle = `rgba(0,0,0,${0.35 * (1 - col)})`; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'lighter'; const pr = 3 + 10 * (1 - col), pg = c.createRadialGradient(x, y, 0, x, y, pr * 5); pg.addColorStop(0, 'rgba(255,255,255,1)'); pg.addColorStop(0.25, 'rgba(255,120,170,0.8)'); pg.addColorStop(1, 'rgba(255,0,80,0)'); c.fillStyle = pg; c.beginPath(); c.arc(x, y, pr * 5, 0, 7); c.fill(); c.globalCompositeOperation = 'source-over'; }
      const sun = IMG.ult_sun;
      if (sun?.naturalWidth) {
        // the painted sun: a black core with its corona of black and red fire, turning slowly; it blows apart at the burst
        const d = r * 4.2 * (a > 0.95 ? 1 + (a - 0.95) * 2 : 1);
        if (a < 0.95) { c.fillStyle = '#030006'; c.beginPath(); c.arc(x, y, r * 0.9, 0, 7); c.fill(); }
        c.save(); c.translate(x, y); c.rotate(this.time * 0.6); c.globalCompositeOperation = 'lighter'; c.globalAlpha = pop; c.drawImage(sun, -d / 2, -d / 2, d, d); c.restore();
      } else if (a < 0.95) { c.fillStyle = '#05000a'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.strokeStyle = 'rgba(255,80,120,0.9)'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke();
        c.strokeStyle = 'rgba(255,60,120,0.5)'; c.lineWidth = 2; for (let k = 0; k < 6; k++) { const an = this.time * 4 + k * 1.05; c.beginPath(); c.arc(x, y, r * (1.3 + 0.25 * Math.sin(this.time * 6 + k)), an, an + 0.9); c.stroke(); } }
    } else if (kyo && sp.kind === 1) {
      c.fillStyle = `rgba(0,6,20,${0.3})`; c.fillRect(0, 0, W, H);
      const tg = sp.tg!, hx = h.x - cam, hy = this.fy(h.z) - 130;
      tg.forEach((e, i) => {
        if (i < sp.boomI!) return; const k = clamp((a - i * 0.03) / 0.4, 0, 1), ex = e.x - cam, ey = this.fy(e.z) - e.y - 130;
        const x = hx + (ex - hx) * k, y = hy + (ey - hy) * k - Math.sin(k * Math.PI) * 60;
        if (drawCell(c, 'fx_charm', i % 4, x, y, 72, k < 1 ? this.time * 12 + i : 0.2)) return;
        c.save(); c.translate(x, y); c.rotate(k < 1 ? this.time * 12 + i : 0.2); c.fillStyle = '#f4ecd8'; c.fillRect(-7, -14, 14, 28); c.fillStyle = '#c0101a'; c.fillRect(-4, -10, 8, 3); c.fillRect(-1, -8, 2, 16); c.restore();
      });
      if (IMG.fx_charm?.naturalWidth) for (const b of sp.booms!) { const k = Math.min(1, b.t / 0.7); if (k >= 1) continue; const x = b.x - cam;
        for (let q = 0; q < 9; q++) { const an = q * 0.7 + b.x * 0.01, d = 30 + 150 * Math.sqrt(k); drawCell(c, 'fx_charm', 4 + (q % 4), x + Math.cos(an) * d, b.y + Math.sin(an) * d * 0.7 + k * 40, 44, an + k * 6, 1 - k * k); } }
      c.globalCompositeOperation = 'lighter';
      for (const b of sp.booms!) { const k = Math.min(1, b.t / 0.45), x = b.x - cam; c.globalAlpha = 1 - k; c.strokeStyle = '#bfe6ff'; c.lineWidth = 4; c.beginPath(); c.arc(x, b.y, 30 + 90 * k, 0, 7); c.stroke(); c.lineWidth = 2; c.beginPath(); c.arc(x, b.y, 18 + 60 * k, 0, 7); c.stroke();
        // a kuji grid (five across, four down) inside the ring
        const rr = (18 + 60 * k) * 0.62; c.beginPath(); for (let q = 0; q < 5; q++) { const yy = b.y - rr + q * rr / 2; c.moveTo(x - rr, yy); c.lineTo(x + rr, yy); } for (let q = 0; q < 4; q++) { const xx = x - rr + q * rr * 2 / 3; c.moveTo(xx, b.y - rr); c.lineTo(xx, b.y + rr); } c.stroke(); }
      c.globalAlpha = 1;
    } else {
      // black screen, then the moonlit cut fades
      const dark = a < 0.35 ? 0.92 : Math.max(0, 0.92 - (a - 0.35) * 1.6); c.fillStyle = `rgba(0,0,6,${dark})`; c.fillRect(0, 0, W, H);
      const moon = IMG.ult_moon; if (moon?.naturalWidth) { c.globalAlpha = Math.min(1, dark / 0.92) * (a < 0.12 ? a / 0.12 : 1); drawBand(c, moon, 0, H, 1.0 + a * 0.06); c.globalAlpha = 1; }
      const lk = a < 0.25 ? a / 0.25 : 1, fade = a < 0.4 ? 1 : Math.max(0, 1 - (a - 0.4) / 0.5), x0 = sp.fromX! - cam, x1 = sp.toX! - cam, y = sp.hy!;
      c.globalCompositeOperation = 'lighter'; c.strokeStyle = `rgba(255,70,90,${fade})`; c.lineWidth = 3; c.beginPath(); c.moveTo(Math.min(x0, x1) - 200, y + 20); c.lineTo(Math.min(x0, x1) - 200 + (Math.abs(x1 - x0) + 400) * lk, y - 20); c.stroke();
      c.strokeStyle = `rgba(255,20,60,${0.4 * fade})`; c.lineWidth = 12; c.stroke();
      if (a >= 0.85) { const k = Math.min(1, (a - 0.85) / 0.4); for (const e of sp.tg!) { const ex = e.x - cam, ey = this.fy(e.z) - 120; c.strokeStyle = `rgba(255,40,70,${1 - k})`; c.lineWidth = 5; c.beginPath(); c.moveTo(ex - 70, ey + 60); c.lineTo(ex + 70, ey - 60); c.stroke(); } }
    }
    c.restore();
  }

  // ---------- guns ----------
  // where the barrel ends, measured off the sprite frames (pixels from the feet anchor)
  // the barrel's end on the frame being drawn (measured off the pixels), turned with the magnum's kick, as a screen offset from the feet
  heroPose = { a: null as Atlas | null, i: 0, rot: 0, bob: 0 };
  muzzle(): [number, number] {
    const h = this.hero; const rifle = h.gun?.kind !== 'pistol';
    const gunA = A.renGun, i = (rifle ? 0 : 4) + (Math.abs(h.vx) > 20 ? Math.floor(h.walkT * 7) % 4 : 0);
    let tip: [number, number] | null = gunA.frames.length > 7 ? tipOf(gunA, i, 'punch') : null;
    if (!tip) tip = gunA.frames.length > 7 ? (rifle ? MUZ_GUN.rifle : MUZ_GUN.pistol) : rifle ? [80, -152] : [100, -164];
    // the bore sits a few pixels under the top edge of the barrel
    const px = h.face * (tip[0] - 2), py = tip[1] + (rifle ? 3 : 4) - this.heroPose.bob;
    const rot = h.st === 'shoot' && h.recoil > 0 ? -h.recoil * 0.75 : 0; if (!rot) return [px * h.face, py];
    // drawFrame turns the sprite about half its height; turn the muzzle the same way
    const f = gunA.frames[i], piv = f ? f[5] * 0.5 : 100, flip = (h.face > 0) !== gunA.faceRight, th = flip ? -rot : rot;
    const dy = py + piv, rx = px * Math.cos(th) - dy * Math.sin(th), ry = px * Math.sin(th) + dy * Math.cos(th) - piv;
    return [rx * h.face, ry];
  }
  muzzleAngle(): number { const h = this.hero; if (h.st !== 'shoot' || h.recoil <= 0) return 0; const rot = -h.recoil * 0.75, flip = (h.face > 0) !== A.renGun.faceRight; return flip ? -rot : rot; }
  fire() {
    const h = this.hero; const g = h.gun!; if (h.fireT > this.time) { if (h.st !== 'shoot') this.setH('shoot'); return; }
    const rifle = g.kind === 'rifle';
    h.fireT = this.time + (rifle ? 0.085 : 0.5); this.setH('shoot'); h.shotT = rifle ? 0.06 : 0.12; g.ammo--;
    // the magnum kicks: Ren is shoved back, the barrel jumps, the screen shakes
    if (!rifle) { h.recoil = 0.22; h.x -= h.face * 22; this.shake = Math.max(this.shake, 13); this.freeze = 0.04; this.dust(h.x, h.z, 4); }
    const [mdx, mdy] = this.muzzle(); const mx = h.x + h.face * mdx, my = this.fy(h.z) - h.y + mdy;
    this.light(mx, my, rifle ? 300 : 380, [255, 170, 60], rifle ? 1.3 : 2, rifle ? 0.07 : 0.12);
    this.parts.push({ x: h.x + h.face * 20, y: my + 6, vx: -h.face * rnd(80, 160), vy: rnd(-300, -180), t: 0, life: 1.2, kind: 'shell', col: '#e8c050', s: 3, r: 0, vr: rnd(-20, 20), floor: this.fy(h.z) });
    sfx(rifle ? 'rifle' : 'magnum');
    // hitscan: nearest body or prop in the line
    let best: Enemy | Prop | null = null, bd = 900;
    for (const e of this.enemies) { if (!e.alive || e.st === 'dying' || e.away) continue; const d = (e.x - h.x) * h.face; if (d > 10 && d < bd && Math.abs(e.z - h.z) < 22 + (e.type === 'boss' ? 20 : 0)) { bd = d; best = e; } }
    for (const p of this.props) { if (p.gone) continue; const d = (p.x - h.x) * h.face; if (d > 10 && d < bd && Math.abs(p.z - h.z) < 20) { bd = d; best = p; } }
    const ex = h.x + h.face * (best ? bd : 900);
    this.parts.push({ x: mx, y: my + rnd(-3, 3), x2: ex, y2: my + rnd(-6, 6), vx: 0, vy: 0, t: 0, life: 0.08, kind: 'tracer', col: '#ffd060', s: 2, r: 0, vr: 0 });
    // guns hit 50% harder than before; a magnum round blows straight through the first body into the next
    if (best && 'type' in best) { const e = best as Enemy; e.burnT = 0.16; this.hitEnemy(e, rifle ? 9.4 : 42.5, h.face * (rifle ? 30 : 860), rifle ? 0 : 520, !rifle, 'gun'); if (!rifle && e.st === 'air') { e.spin = h.face * 7; this.addTag('BLOWN AWAY', 40); }
      if (!rifle) { const nx = this.enemies.filter((o) => o !== e && o.alive && o.st !== 'dying' && (o.x - h.x) * h.face > bd && Math.abs(o.z - h.z) < 24).sort((a2, b2) => Math.abs(a2.x - h.x) - Math.abs(b2.x - h.x))[0]; if (nx) { nx.burnT = 0.12; this.hitEnemy(nx, 25, h.face * 600, 360, true, 'gun'); } this.gore(e.x, this.fy(e.z) - 130, 14, h.face, 0.8, 0.6, this.fy(e.z)); } }
    else if (best) this.hitProp(best as Prop, rifle ? 9 : 30, h.face);
    if (g.ammo <= 0) {
      this.items.push({ kind: g.kind, x: h.x, z: h.z, y: 40, vy: -420, vx: -h.face * 120, spin: 0, t: -99, gone: false });
      h.gun = null; sfx('empty');
    }
  }
  pickup(it: Item) {
    const h = this.hero; it.gone = true; this.setH('pick');
    if (it.kind === 'bento') { h.hp = Math.min(100, h.hp + 45); this.tag('BENTO +45 HP'); sfx('eat'); }
    else if (it.kind === 'coffee') { h.hp = Math.min(100, h.hp + 20); h.spirit = Math.min(100, h.spirit + (20) * SPIRIT_GAIN); this.tag('CANNED COFFEE'); sfx('eat'); }
    else { h.gun = { kind: it.kind, ammo: it.kind === 'rifle' ? 120 : 12 }; this.tag(it.kind === 'rifle' ? 'ASSAULT RIFLE' : '.44 MAGNUM'); sfx('pickup'); }
  }

  // ---------- hitting ----------
  godTick(dt: number) {
    const h = this.hero;
    if (this.fin === null && this.finGun && !h.gun && h.st !== 'cine') { h.gun = this.finGun; this.finGun = null; }
    if (this.god) { h.hp = 100; h.lives = Math.max(h.lives, 5); }
    if (this.godSpirit && !this.sup) h.spirit = 100;
    if (this.godGun) {
      if (h.gun) h.gun.ammo = Math.max(h.gun.ammo, h.gun.kind === 'rifle' ? 60 : 6);
      else if (!this.fin && !this.sup && (h.st === 'idle' || h.st === 'walk')) { this.godGunT += dt; if (this.godGunT > 0.6) { this.godGunT = 0; h.gun = { kind: this.godGun, ammo: this.godGun === 'rifle' ? 120 : 12 }; } }
    }
  }
  // a blow that lands in the back half of a wind-up breaks the attack: more damage, a longer stagger, spirit back
  hitEnemy(e: Enemy, dmg: number, kb: number, lift: number, heavy: boolean, by: string) {
    const broke = e.st === 'wind' && e.type !== 'boss' && !FLY.has(e.type) && by !== 'gun' && by !== 'boom' && e.t > e.d.wind * 0.45 && e.alive;
    if (broke) dmg *= 1.35;
    this.hitEnemy0(e, dmg, kb, lift, heavy, by);
    if (!broke || e.hp <= 0) return;
    if (e.st === 'hurt') e.t = Math.min(e.t, -0.45);
    e.cool = Math.max(e.cool, 0.9); this.hero.spirit = Math.min(100, this.hero.spirit + (6) * SPIRIT_GAIN);
    this.addTag('BROKEN!', 120); this.sparks(e.x - e.face * 20, this.fy(e.z) - 150, 7, '#ffe060', Math.sign(kb || this.hero.face)); this.freeze = Math.max(this.freeze, 0.08); sfx('clank');
  }
  hitEnemy0(e: Enemy, dmg: number, kb: number, lift: number, heavy: boolean, by: string) {
    const h = this.hero;
    const airborne = e.st === 'air' || e.st === 'wall' || FLY.has(e.type) && e.y > 20;
    if (FLY.has(e.type) && e.y > 60 && e.st !== 'air') { this.addTag('KNOCKED OUT OF THE SKY', 150); this.shake = Math.max(this.shake, 6); }
    if (e.st === 'dying' || e.st === 'fin' || e.away || e.st === 'dragc') return;
    if (e.st === 'xform') { this.sparks(e.x, this.fy(e.z) - 150, 4, '#c060ff'); sfx('clank'); this.addTag('NO EFFECT', 0); return; }
    if (by === 'super') { e.ultMark = true; if (this.negCd <= 0) { this.negT = NEG_T; this.negCd = 0.3; } }
    if (e.type !== 'boss') voice('th', 'hurt', heavy ? 0.45 : 0.22, thRate(e));
    // elites (the big brutes) block: light hits bounce off the guard, a heavy or a worn-down guard breaks it
    const meleeHit = by in M || by === 'bump';
    if (e.d.elite && e.type !== 'brute' && meleeHit && !(h.charged && h.move?.name === by) && e.dizzy <= 0 && (e.st === 'idle' || e.st === 'walk' || e.st === 'guard') && Math.sign(h.x - e.x || 1) === e.face) {
      const breaks = heavy || e.gp <= 1;
      if (breaks && e.st === 'guard' || e.gp <= 1) { this.guardBreak(e); return; }
      if (!heavy && (e.st === 'guard' || Math.random() < [0.35, 0.55, 0.7][S.diff ?? 1] + (e.type === 'major' ? 0.2 : 0))) {
        e.st = 'guard'; e.t = 0; e.blockT = 0.14; e.gp--; e.hp = Math.max(1, e.hp - 1);
        h.x -= h.face * 16; this.sparks(e.x - e.face * 40, this.fy(e.z) - 150, 6, '#8fd8ff'); this.freeze = 0.03; this.shake = Math.max(this.shake, 3); sfx('clank');
        this.addTag('BLOCKED', 0); return;
      }
    }
    // the fuller the spirit bar, the harder Ren's fists land (demon-charged)
    const melee = by !== 'gun' && by !== 'boom' && by !== 'revive' && by !== 'bolt' && by !== 'blast' && by !== 'super';
    const charge = melee ? h.spirit / 100 : 0;
    if (melee) { dmg *= 1 + 0.6 * charge; kb *= 1 + 0.2 * charge; }
    if (e.type === 'boss') {
      if (e.st === 'stuck') { dmg *= 1.6; this.sparks(e.x, this.fy(e.z) - 150, 5, '#ff7040'); }
      if (e.clawOff > 0) dmg *= 1.5;
      if (e.st === 'tired') { dmg *= 2; this.addTag('WEAK SPOT', 40); this.sparks(e.x, this.fy(e.z) - 150, 6, '#ff7040'); }
      if (this.enemies.some((o) => o.guardian && o.alive)) { dmg *= 0.4; this.sparks(e.x - e.face * 30, this.fy(e.z) - 160, 4, '#ff3040'); this.addTag('GUARDED', 0); }
      if (e.st === 'tired' && heavy && e.y < 5) {
        e.st = 'hurt'; e.t = -1.4; e.dizzy = 2; e.vx = 0; this.addTag('STUNNED', 100); this.freeze = 0.1; this.shake = 12; sfx('hitH');
        if (e.hp - dmg < e.max * 0.25) { e.finT = FIN_BOSS; this.addTag('FINISH!', 0); sfx('warn'); }
      }
    }
    if (this.godPower) dmg *= e.type === 'boss' ? 4 : 20;
    const ch = melee && h.charged && h.move?.name === by && by !== 'gbreak';
    if (ch) { dmg *= 1.5; kb *= 1.15; if (e.d.elite && e.type !== 'boss') { e.gp = 0; e.dizzy = Math.max(e.dizzy, 1.6); this.addTag('GUARD CRUSH', 80); } this.sparks(e.x, this.fy(e.z) - 150, 8, HERO.id === 'kyoko' ? '#ff4070' : '#d060ff'); }
    const armd = this.armoured(e) && by !== 'gbreak';
    if (armd) dmg *= GOLEM_ARMOR_DMG;
    const wasUp = e.hp > 0; e.hp -= dmg; e.hitT = 0.12; e.flash = 0.06; e.lastHitBy = by; e.hits++;
    if (e.hp > 0) this.offerFinish(e);
    this.target = e; this.targetT = 2.5;
    this.addCombo(1);
    if (by !== 'bowl') this.styleHit(by, airborne);
    h.spirit = Math.min(100, h.spirit + ((by === 'gun' ? 0.6 : 2.6) * (1 + 0.15 * this.styleRank)) * SPIRIT_GAIN);
    if ((by === 'upper' || by === 'dragon') && e.type !== 'boss' && !MIDS.has(e.type) && e.hp > 0) h.launchT = 0.55;
    const ix = e.x - Math.sign(kb || h.face) * 18, iy = this.fy(e.z) - e.y - 110 * (e.type === 'boss' ? 1.4 : 1);
    if (by !== 'gun') { this.hitSparks(ix, iy, Math.sign(kb || h.face), heavy); this.stars(ix, iy, heavy ? 7 : 4); this.sparks(ix, iy, heavy ? 6 : 3, heavy ? '#ffd060' : '#ffe8a0', Math.sign(kb || h.face)); this.freeze = heavy ? 0.085 + Math.min(this.combo, 15) * 0.004 : 0.045; this.shake = Math.max(this.shake, heavy ? 9 : 4); sfx(heavy ? 'hitH' : 'hit'); }
    // a combo ender lands hard: a longer freeze, the camera kicks with the blow and a two-frame red/black impact frame
    const ender = heavy && melee && ENDERS.has(by) && e.type !== 'boss';
    if (ender || (heavy && melee && e.type === 'boss' && ENDERS.has(by))) { this.freeze = 0.12 + Math.min(this.combo, 20) * 0.004; this.shake = Math.max(this.shake, 14); this.camKick = Math.sign(kb || h.face) * 18; this.impact = 0.09; }
    if (melee && (by === 'dragon' || by === 'super')) this.impact = Math.max(this.impact, 0.09);
    if (wasUp && e.hp <= 0 && e.type !== 'boss' && this.locked && !this.pending.length && !this.enemies.some((o) => o !== e && o.alive)) this.lastKO(e, ix, iy);
    if (ender && by !== 'haxe' && by !== 'hammer' && by !== 'hv4') { kb = Math.sign(kb || h.face) * Math.max(Math.abs(kb), 780); lift = Math.max(lift, 320); }
    else { this.sparks(ix, iy, 3, '#ffb040'); sfx('bullet'); }
    if (heavy) this.puff(ix, iy);
    if (heavy && by !== 'gun' && (ENDERS.has(by) || e.hp <= 0 || by === 'upper' || by === 'super' || by === 'dive')) this.panelAt(ix, iy, e.hp <= 0 || by === 'super' ? 'big' : 'hit');
    if (charge >= 0.34) { this.sparks(ix, iy, charge >= 0.67 ? 7 : 4, charge >= 0.67 ? '#d050ff' : '#a060ff'); if (charge >= 0.67 && heavy) this.light(ix, iy, 140, [190, 70, 255], 0.5, 0.12); }
    if (airborne && by !== 'gun') this.addTag('AIR STRIKE', 100);
    if (e.st === 'down' && by === 'stomp') {
      e.otg++; if (e.otg <= 3) e.t = Math.max(0, e.t - 0.3); this.dust(e.x, e.z, 6); e.stompAt = this.time; e.hitT = 0.12; this.shake = Math.max(this.shake, 7); this.sparks(e.x, this.fy(e.z) - 18, 4, '#ffffff'); this.addTag(e.otg > 1 ? 'STOMP x' + e.otg : 'STOMP', 20);
      if (e.hp <= 0) this.startDying(e); return;
    }
    if (e.st === 'down' && by === 'scoop') { e.scooped = true; e.y = 2; this.addTag('RE-LAUNCH', 60); }
    // v47 charged guard-break kick: shatters golem armour, breaks an elite's guard, cracks a boss open; all of them are stunned
    if (by === 'gbreak' && h.charged && e.hp > 0) {
      this.freeze = 0.12; this.shake = Math.max(this.shake, 14); this.impact = 0.09; this.panelAt(ix, iy, 'big');
      if (e.type === 'brute') { this.armorBreak(e); return; }
      if (e.type === 'boss') { e.clawOff = Math.max(e.clawOff, 6.5); e.clawHp = 150; if (e.st !== 'stuck' && e.st !== 'leap' && e.st !== 'land') { e.st = 'hurt'; e.t = -1.0; e.vx = h.face * 120; } this.stars(e.x, this.fy(e.z) - 230, 6); this.addTag('GUARD BROKEN!', 300); sfx('clank'); sfx('glass'); return; }
      if (e.d.elite) { this.guardBreak(e); e.t = -1.0; return; }
      e.st = 'hurt'; e.t = -1.2; e.dizzy = 2; e.vx = h.face * 260; this.stars(e.x, this.fy(e.z) - 170, 5); this.addTag('STUNNED', 80); sfx('hitH'); return;
    }
    // v47 golem armour: hits land (for less) but don't stop it walking in; enough of them, or the guard-break kick, shatters it
    if (armd && e.hp > 0 && !NO_ARMOR.has(by)) {
      e.armAt = this.time; e.flash = 0.08; e.x += Math.sign(kb || h.face) * (heavy ? 6 : 2);
      e.poise -= by === 'gbreak' || ENDERS.has(by) || ch ? 3 : heavy ? 2 : by === 'gun' ? 0.5 : 1;
      for (let q = 0; q < (heavy ? 6 : 3); q++) this.parts.push({ x: e.x - e.face * 10 + rnd(-20, 20), y: this.fy(e.z) - rnd(110, 170), vx: Math.sign(kb || h.face) * rnd(60, 260), vy: rnd(-260, -40), t: 0, life: rnd(0.2, 0.4), kind: 'spark', col: q % 2 ? '#e8f0ff' : '#9ab0d0', s: 2, r: 0, vr: 0 });
      sfx('clank');
      if (e.poise <= 0) { this.armorBreak(e); return; }
      if (Math.random() < 0.3) this.addTag('ARMOR', 0);
      return;
    }
    const boss = e.type === 'boss';
    // armour: big ones shrug off light hits
    const light = !heavy && !airborne;
    if (boss) {
      // the Conductor's claw: hits from the front land on it; break it and it hangs limp for a few seconds
      if (melee) {
        const front = Math.sign(h.x - e.x || 1) === e.face; e.hitFront = front;
        if (front && e.clawOff <= 0 && e.st !== 'stuck' && e.hp > 0) {
          e.clawHp -= dmg * 0.5; this.sparks(e.x + e.face * 90, this.fy(e.z) - 110, 3, '#ffb040');
          if (e.clawHp <= 0) { e.clawOff = 6.5; e.clawHp = 150; this.addTag(bossSkin === 'conductor' ? 'CLAW BROKEN!' : 'GUARD BROKEN!', 500); sfx('clank'); sfx('glass'); this.shake = 14; this.freeze = 0.1; this.debris(e.x + e.face * 90, this.fy(e.z) - 100, 12, '#b08a40'); this.panelAt(e.x + e.face * 90, this.fy(e.z) - 110, 'big'); if (e.st === 'idle' || e.st === 'walk' || e.st === 'wind' || e.st === 'atk') { e.st = 'hurt'; e.t = -0.6; } }
          // a light hit while he stands square on: he takes it on the brass
          else if (!heavy && (e.st === 'idle' || e.st === 'walk') && Math.random() < 0.3) { e.blockT = 0.35; e.hp += dmg * 0.7; this.sparks(e.x + e.face * 60, this.fy(e.z) - 150, 6, '#ffd080'); sfx('clank'); this.addTag('GUARDED', 0); return; }
        }
      }
      if (e.hp <= 0) { if (e.finT > 0 || e.st === 'hurt' && e.dizzy > 0) { e.hp = 1; e.finT = Math.max(e.finT, FIN_BOSS - 0.6); } else { this.killBoss(e); return; } }
      if (e.st === 'hurt' && e.t < 0) return;
      // a stuck claw holds him in place: he takes everything and can't be knocked out of it
      if (e.st === 'stuck') { if (e.hp < e.max * 0.25 && e.finT <= 0) { e.finT = FIN_BOSS; this.addTag('FINISH!', 0); sfx('warn'); } return; }
      if (heavy || e.armorHits++ > 6) { e.armorHits = 0; if (e.st !== 'leap' && e.st !== 'land') { e.st = 'hurt'; e.t = 0; e.vx = kb * 0.15; } }
      return;
    }
    // pinned on the wall: more hits keep them there (four at most), an ender peels them off
    if (e.st === 'wall' && e.hp > 0 && !ENDERS.has(by) && by !== 'gun' && e.wallN < 4) { e.wallN++; e.t = Math.min(e.t, 0.2); e.y = Math.max(e.y, 20); this.addTag(e.wallN > 1 ? 'WALL COMBO x' + e.wallN : 'WALL COMBO', 30 * e.wallN); return; }
    if (e.d.elite && !airborne && e.hp > 0 && !ENDERS.has(by) && by !== 'boom' && by !== 'erupt' && by !== 'whirl' && by !== 'scoop' && by !== 'pile' && by !== 'super' && by !== 'bowl' && e.st !== 'held' && !(e.dizzy > 0 && lift >= 500)) {
      e.st = 'hurt'; e.t = heavy ? -0.12 : 0; e.vx = kb * 0.35; e.hurtF = (e.hurtF + 1) % 3; return;
    }
    if (e.hp <= 0 && !airborne && !heavy && by !== 'gun') { heavy = true; lift = Math.max(lift, 380); kb = (kb || h.face) * 0 + h.face * 480; }
    if (light && e.hp > 0 && e.d.armor && e.armorHits++ < e.d.armor && e.st !== 'hurt') { e.flash = 0.1; return; }
    e.armorHits = 0;
    // v71 Philip 7 Dec: the light string's middle hits keep an ordinary enemy on its feet and close by (no launch, short slide,
    // a longer stun for the slower pace), so the whole string lands and only its last hit knocks them down
    if ((strStyle() && allL(h.seq) ? by === strMoves()[h.seq.length - 1] && h.seq.length < strMoves().length : STRING_HOLD.has(by)) && !airborne && e.hp > 0 && e.st !== 'air' && e.y <= 2 && !ch) {
      e.st = 'hurt'; e.t = -0.14; e.vx = Math.sign(kb || h.face) * Math.min(Math.abs(kb), 40) * 1.5; e.hurtF = (e.hurtF + 1) % 3; if (by === 'knee') e.hitT = 0.14; return;
    }
    if (M[by]?.stag && !airborne && e.hp > 0 && e.st !== 'air') {
      // the heavy string's first three hits rock them on their feet so the next one connects
      e.st = 'hurt'; e.t = -0.17; e.vx = kb * 1.4; e.hurtF = (e.hurtF + 1) % 3; if (M[by].crumple) { e.t = -0.3; this.addTag('CRUMPLE', 20); }
    } else if (airborne || heavy || lift > 0 || e.hp <= 0 && by !== 'gun') {
      // into the air (juggle keeps them up)
      e.st = 'air'; e.t = 0; e.bounced = false; e.otg = 0;
      e.vx = kb * (e.d.heavy ? 0.7 : 1); e.vy = -(airborne ? Math.max(380, lift * 0.75) : Math.max(lift, heavy ? 240 : 0)) * (e.d.heavy ? 0.8 : 1);
      if (airborne && !heavy) { e.vx = Math.sign(kb || h.face) * 60; }
      e.spin = (Math.random() < 0.5 ? 1 : -1) * rnd(6, 11) * (Math.abs(e.vy) > 500 ? 1 : 0.4); e.jugg++;
      if (e.hp <= 0 && heavy && by !== 'gun') this.addTag('BRUTAL HIT', 75);
      if (by === 'haxe' || by === 'dive' || by === 'hammer' || by === 'hv4') { e.gb = true; e.gbKick = by === 'dive' ? 0 : Math.sign(kb || h.face); e.vy = airborne ? 760 : 120; e.vx = Math.sign(kb || h.face) * 40; if (!airborne) e.y = Math.max(e.y, 6); this.addTag(by === 'hv4' ? (HERO.id === 'kyoko' ? 'CRESCENT AXE' : 'HAMMER FIST') : by === 'hammer' ? 'HAMMER' : airborne ? 'SPIKE' : 'AXE KICK', 30); }
      if (by === 'upper' && !airborne) this.addTag('LAUNCHER', 20);
    } else if (e.hp <= 0) {
      this.startDying(e);
    } else {
      e.st = 'hurt'; e.t = 0; e.vx = kb * 1.8; if (M[by]?.crumple) { e.t = -0.3; this.addTag('CRUMPLE', 20); }
    }
  }
  // ---------- finishers: a worn-down elite can be torn apart with heavy ----------
  // low health opens a short window (the elite staggers, FINISH! shows); heavy inside it starts a finisher
  finishable(e: Enemy) { return (!!e.d.elite || !!e.d.finish || e.type === 'boss') && e.alive && e.finT > 0 && e.st !== 'air' && e.st !== 'down' && e.st !== 'wall' && e.st !== 'dying' && e.st !== 'fin' && e.y < 10; }
  offerFinish(e: Enemy) { if (!(e.d.elite || e.d.finish) || !e.alive || e.finT > 0 || e.finCd > 0 || e.hp > e.max * 0.3) return; e.finT = FIN_ELITE; e.dizzy = Math.max(e.dizzy, FIN_ELITE); e.finCd = 9 + FIN_ELITE - 2.2;
    // a bloater reels, gurgling, long enough to be finished
    if (!e.d.elite && e.st !== 'air' && e.st !== 'down') { e.st = 'hurt'; e.t = -2.0; e.vx = 0; } this.addTag('FINISH!', 0); sfx('warn'); }
  tryFinisher(): boolean {
    const h = this.hero; if (h.y > 0) return false;
    // in front up to 150 px, or close behind (turns round): works with or without a gun in hand
    const ok = (o: Enemy) => this.finishable(o) && Math.abs(o.z - h.z) < 26;
    const e = this.enemies.find((o) => ok(o) && (o.x - h.x) * h.face > -30 && (o.x - h.x) * h.face < 150) || this.enemies.find((o) => ok(o) && Math.abs(o.x - h.x) < 110);
    if (!e) return false;
    if (h.gun) { this.finGun = h.gun; h.gun = null; }
    const kind = e.type === 'boss' ? 3 : h.spirit >= 67 ? 2 : h.spirit >= 34 ? 1 : 0; this.finCount++;
    this.fin = { e, t: 0, kind, kyo: HERO.id === 'kyoko' && kind < 3, byKyo: HERO.id === 'kyoko' }; voice(hv(), kind >= 2 ? 'sup' : 'big');
    // the Conductor goes out on a mash: Ren seizes the claw arm and has to tear it off
    if (kind === 3) { this.fin.qte = { fill: 0, n: 0, rt: -1 }; if (this.darkT > 0) { this.darkT = 0; this.darkCd = 8; } } e.st = 'fin'; e.t = 0; e.vx = 0; e.face = h.x < e.x ? -1 : 1;
    h.face = -e.face; h.x = e.x - h.face * 104; h.z = e.z; h.move = null; this.setH('cine'); h.inv = 3;
    sfx('summon'); this.addTag('FINISHER', 0); return true;
  }
  gore(x: number, y: number, n: number, dir: number, spread = 1, up = 1, floor = 0) {
    for (let i = 0; i < n; i++) this.parts.push({ x: x + rnd(-6, 6), y: y + rnd(-8, 8), vx: dir * rnd(120, 620) * spread + rnd(-80, 80), vy: -rnd(120, 560) * up, t: 0, life: 2.5, kind: 'gore', col: Math.random() < 0.7 ? '#12060a' : '#5a0a1e', s: rnd(3, 8), r: 0, vr: 0, floor: floor + rnd(-6, 10) });
  }
  gibs(x: number, y: number, n: number, dir: number, floor: number) {
    for (let i = 0; i < n; i++) this.parts.push({ x, y, vx: dir * rnd(80, 420) + rnd(-60, 60), vy: -rnd(300, 700), t: 0, life: 3, kind: 'gib', col: i % 2 ? '#6d7a5e' : '#3a1a22', s: rnd(6, 12), r: rnd(0, 6), vr: rnd(-12, 12), floor });
  }
  updateFinisher(dt: number, pad?: Pad) {
    const f = this.fin!, e = f.e, h = this.hero, t0 = f.t; f.t += dt; const t = f.t;
    // elites without the golem's own exorcism sheet crumble to white ash on their own sprite
    { const ct = [1.55, 1.75, 1.7][f.kind] ?? 1.7; if (!f.qte && e.type !== 'brute' && e.type !== 'boss' && e.type !== 'spitter' && t0 < ct && t >= ct) this.ash(e); }
    const fz0 = this.freeze;
    if (f.qte) { this.updateQte(dt, pad); if (this.freeze > fz0 && this.freeze >= 0.15) { this.panelAt(e.x, this.fy(e.z) - 140, 'boss'); this.impact = 0.09; } return; }
    const at = (k: number) => t0 < k && t >= k;
    const fl = this.fy(e.z), cx = e.x, chest = fl - 130;
    if (f.kyo) this.kyoFinisher(f.kind, t0, t, cx, chest, fl);
    else if (f.kind === 0) {
      // BONE BREAKER (low spirit): two knees to the gut, a headbutt, then a two-hand hammer that folds him into the floor
      for (const k of [0.3, 0.6]) if (at(k)) { this.freeze = 0.06; this.shake = 8; sfx('hitH'); this.stars(cx - h.face * 10, fl - 110, 5); this.gore(cx, fl - 110, 6, h.face, 0.4, 0.4, fl); }
      if (at(0.95)) { this.freeze = 0.08; this.shake = 10; sfx('hitH'); this.stars(cx - h.face * 20, fl - 170, 6); this.addTag('BONE BREAKER', 0); }
      if (at(1.35)) { this.freeze = 0.14; this.shake = 18; sfx('slam'); sfx('hitH'); this.dust(cx, e.z, 16); this.debris(cx, fl, 10, '#888'); this.gore(cx, fl - 40, 30, 1, 0.8, 0.5, fl); this.gore(cx, fl - 40, 20, -1, 0.8, 0.5, fl);
        this.parts.push({ x: cx, y: fl, vx: 0, vy: 0, t: 0, life: 0.5, kind: 'ring', col: '#ffd84a', s: 170, r: 0, vr: 0 }); this.parts.push({ x: cx, y: fl - 2, vx: 0, vy: 0, t: 0, life: 6, kind: 'crack', col: '#000', s: 60, r: 0, vr: 0 }); }
    } else if (f.kind === 1) {
      // DEMON HAND: the demon arm punches through his chest and rips back out
      if (t < 0.45 && Math.random() < 0.6) this.parts.push({ x: h.x - h.face * 30 + rnd(-20, 20), y: fl - rnd(90, 170), vx: rnd(-40, 40), vy: -rnd(60, 160), t: 0, life: 0.5, kind: 'puff', col: '#a040ff', s: rnd(6, 12), r: 0, vr: 0 });
      if (at(0.45)) { this.freeze = 0.16; this.shake = 18; sfx('hitH'); sfx('slam'); this.light(cx, chest, 220, [190, 60, 255], 0.55, 0.3); this.gore(cx + h.face * 30, chest, 46, h.face, 1, 0.6, fl); this.addTag('DEMON HAND', 0); }
      if (t > 0.45 && t < 1.2 && Math.random() < 0.35) this.gore(cx + h.face * 30, chest + 20, 2, h.face, 0.3, 0.2, fl);
      if (at(1.2)) { this.shake = 14; sfx('hitH'); this.gore(cx - h.face * 10, chest, 40, -h.face, 0.8, 0.9, fl); this.gibs(cx, chest, 7, -h.face, fl); this.light(cx, chest, 200, [190, 60, 255], 0.5, 0.25); }
    } else {
      // SOUL RIP: grab him, plunge the demon claw in and tear the demon out of him; the body bursts
      if (at(0.62)) { this.freeze = 0.12; this.shake = 14; sfx('hitH'); this.addTag('SOUL RIP', 0); this.light(cx, chest, 200, [190, 60, 255], 0.55, 0.3); this.gore(cx + h.face * 20, chest, 16, h.face, 0.6, 0.5, fl); }
      if (t > 0.62 && t < 1.3 && Math.random() < 0.6) { const k = rnd(0, 1); this.parts.push({ x: cx + rnd(-30, 30), y: fl - rnd(60, 200), vx: -h.face * rnd(200, 420), vy: rnd(-60, 60), t: 0, life: 0.4, kind: 'puff', col: k < 0.5 ? '#b040ff' : '#ff3a8a', s: rnd(3, 7), r: 0, vr: 0 }); }
      if (at(1.3)) {
        this.freeze = 0.16; this.shake = 20; sfx('slam'); sfx('hitH'); this.light(cx, chest, 240, [190, 60, 255], 0.6, 0.35);
        this.gore(cx, chest, 70, 1, 1.1, 1.1, fl); this.gore(cx, chest, 40, -1, 0.9, 1, fl); this.gibs(cx, chest, 12, h.face, fl);
        for (let k2 = 0; k2 < 12; k2++) { const a = rnd(0, Math.PI * 2); this.parts.push({ x: cx, y: chest, vx: Math.cos(a) * rnd(100, 340), vy: Math.sin(a) * rnd(100, 340), t: 0, life: rnd(0.3, 0.55), kind: 'puff', col: '#a040ff', s: rnd(5, 11), r: 0, vr: 0 }); }
      }
    }
    if (this.freeze > fz0 && this.freeze >= 0.1) { this.panelAt(cx, chest, 'big'); this.impact = 0.09; if (e.type === 'spitter') this.bile(cx, chest, this.freeze >= 0.14 ? 60 : 24, fl); }
    if (e.type === 'spitter' && t > 0.2 && Math.random() < 0.5) this.bile(cx, chest + rnd(-20, 20), 1, fl);
    // he crumbles to ash either way
    const crumble = finCrumble(f);
    // v62 (Philip 6 Dec 18:36): finished enemies burst into flames again, in the finishing hero's colour (Ren purple, Kyoko red)
    if (f.kind < 3 && e.type !== 'boss' && at(crumble - FIN_FIRE_LEAD)) { sfx('boom'); sfx('burn'); this.shake = Math.max(this.shake, 8); this.light(cx, chest, 260, heroCol(!!f.byKyo), 0.7, 0.6); this.finDeath(e, cx, chest, fl, h.face); }
    // v63: the last blow lands in slow motion with the colour drained out, then snaps back with a flash
    { const hs = finHits(f), last = hs[hs.length - 1]; if (f.kind < 3 && at(last - 0.08)) { this.slow = 0.45; this.finSlow = true; } }
    if (t > crumble && t < crumble + 0.6 && Math.random() < 0.8) this.parts.push({ x: cx + rnd(-50, 50), y: fl - rnd(10, 160), vx: rnd(-30, 30), vy: -rnd(30, 90), t: 0, life: 1.4, kind: 'ash', col: Math.random() < 0.5 ? '#1a1418' : '#3a2a2e', s: rnd(3, 6), r: rnd(0, 6), vr: rnd(-4, 4) });
    if (t > 2.6) {
      this.fin = null;
      if (f.kind === 3) { e.hp = 0; this.killBoss(e); h.spirit = 100; this.setH('idle'); h.inv = 3; return; }
      this.orbs.push({ x: cx, y: chest, t: 0, kyo: !!f.byKyo }); this.stampT = 1.5; this.stampKyo = !!f.byKyo; sfx('seal');
      e.hp = 0; e.gone = true; this.enemies = this.enemies.filter((o) => !o.gone); this.kills++; this.finishers++; this.score += [2000, 3000, 4000][f.kind] ?? 3000; this.addTag('EXORCISED', 3000); this.addCombo(5);
      h.spirit = Math.min(100, h.spirit + (50) * SPIRIT_GAIN); this.addTag('SPIRIT +50', 0); h.hp = Math.min(100, h.hp + 10); this.setH('idle'); h.inv = 0.6; h.chainT = 0; h.seq = '';
    }
  }
  panelAt(x: number, y: number, kind: 'hit' | 'big' | 'boss' = 'hit') {
    if (this.panelCd > 0 && kind === 'hit') return;
    const kyo = HERO.id === 'kyoko', ch = this.hero.spirit >= 67;
    const [c1, c2] = kind === 'boss' ? ['#ff6a10', '#ffd040'] : kyo ? ['#a00820', '#ff4060'] : ch ? ['#5a10a0', '#d060ff'] : kind === 'big' ? ['#b00818', '#ffb020'] : ['#1a2a90', '#40c0ff'];
    this.panel = { t: 0, life: kind === 'hit' ? 0.14 : 0.2, x, y, c1, c2, seed: Math.random() * 1000 }; this.panelCd = 0.5;
  }
  drawPanel(c: CanvasRenderingContext2D, cam: number) {
    const p = this.panel!, k = 1 - p.t / p.life, a = Math.min(1, k * 3), x = p.x - cam, y = p.y;
    c.save(); c.globalAlpha = 0.9 * a;
    const g = c.createRadialGradient(x, y, 10, x, y, W); g.addColorStop(0, p.c2); g.addColorStop(0.25, p.c1); g.addColorStop(1, '#08020c'); c.fillStyle = g; c.fillRect(-W, -H, W * 3, H * 3);
    // coloured speed lines rushing into the hit (never white)
    for (let i = 0; i < 46; i++) { const r1 = (Math.sin(p.seed + i * 12.9898) * 43758.5453) % 1, ang = (i / 46) * Math.PI * 2 + r1 * 0.12, w = 0.012 + Math.abs(r1) * 0.03, r0 = 60 + Math.abs(r1) * 120 + (1 - k) * 60;
      c.fillStyle = i % 3 === 0 ? p.c2 : i % 3 === 1 ? '#000000' : p.c1; c.globalAlpha = (i % 3 === 1 ? 0.45 : 0.75) * a;
      c.beginPath(); c.moveTo(x + Math.cos(ang) * r0, y + Math.sin(ang) * r0); c.lineTo(x + Math.cos(ang - w) * W * 1.3, y + Math.sin(ang - w) * W * 1.3); c.lineTo(x + Math.cos(ang + w) * W * 1.3, y + Math.sin(ang + w) * W * 1.3); c.closePath(); c.fill(); }
    c.restore();
  }
  // ---------- the Conductor's last stop: a camera-zoom mash to rip the claw off his arm ----------
  updateQte(dt: number, pad?: Pad) {
    const f = this.fin!, q = f.qte!, e = f.e, h = this.hero, t = f.t, t0 = t - dt, at = (k: number) => t0 < k && t >= k;
    const fl = this.fy(e.z), cx = e.x, arm = { x: e.x + e.face * 70, y: fl - 165 };
    if (at(0.05)) { sfx('hitH'); this.shake = 10; this.addTag(bossSkin === 'conductor' ? 'GRAB THE CLAW!' : 'GRAB THE ARM!', 0); }
    if (q.rt < 0) {
      if (t > 0.5) {
        const press = !!pad && (pad.attackP || pad.tauntP || pad.jumpP || pad.specialP);
        if (press) { q.n++; q.fill += 0.1; this.shake = Math.max(this.shake, 5); sfx(q.n % 2 ? 'hit' : 'clank'); this.sparks(arm.x, arm.y, 3, q.n % 3 ? '#ff4050' : '#ffb040');
          this.gore(arm.x, arm.y, 3, -e.face, 0.3, 0.4, fl); }
        q.fill = Math.max(0, q.fill - dt * 0.13);
        if (q.fill >= 1) {
          q.rt = t; this.freeze = 0.2; this.shake = 30; this.rflash = 0.5; sfx('hitH'); sfx('slam'); sfx('bossRoar'); this.addTag('RIPPED OFF!', 0);
          this.gore(arm.x, arm.y, 60, -e.face, 1, 0.9, fl); this.gibs(arm.x, arm.y, 6, -e.face, fl); this.light(arm.x, arm.y, 260, [255, 40, 40], 0.8, 0.3);
          if (bossSkin === 'conductor' || !bossF()) this.parts.push({ x: arm.x, y: arm.y, vx: -e.face * 120, vy: -520, t: 0, life: 0.7, kind: 'claw', col: '#140608', s: 1, r: 0, vr: -e.face * 14 });
        } else if (t > 3.4) {
          // too slow: he throws Ren off and the claw is still his
          this.fin = null; e.st = 'tired'; e.t = 0; e.finT = 0; e.finCd = 0; this.addTag(SHE.has(bossSkin) ? 'SHE THREW YOU OFF' : 'HE THREW YOU OFF', 0); sfx('bossRoar'); this.shake = 16;
          h.inv = 0; this.setH('knock'); h.vy = -460; h.vx = -e.face * 0 + Math.sign(h.x - e.x || -1) * 320; h.y = 1; if (!this.god) h.hp = Math.max(1, h.hp - 10);
          return;
        }
      }
      return;
    }
    const k = t - q.rt;
    // he staggers, armless; Ren catches the claw and drives it back into his chest
    if (k > 0.7 && k - dt <= 0.7) { this.freeze = 0.18; this.shake = 26; sfx('hitH'); sfx('slam'); this.addTag(bossF() && bossSkin !== 'conductor' ? FIN_NAME[bossSkin]?.[1] || '' : SHE.has(bossSkin) ? 'HER OWN CLAW' : 'HIS OWN CLAW', 0); this.light(cx, fl - 140, 300, [255, 60, 40], 1, 0.4);
      this.gore(cx, fl - 140, 70, h.face, 1.1, 1, fl); this.gore(cx, fl - 140, 30, -h.face, 0.8, 0.8, fl); this.parts.push({ x: cx, y: fl - 140, vx: 0, vy: 0, t: 0, life: 0.6, kind: 'ring', col: '#ff3040', s: 240, r: 0, vr: 0 }); }
    if (k > 0.7 && k < 1.6 && Math.random() < 0.7) this.parts.push({ x: cx + rnd(-50, 50), y: fl - rnd(10, 200), vx: rnd(-30, 30), vy: -rnd(30, 90), t: 0, life: 1.4, kind: 'ash', col: Math.random() < 0.5 ? '#1a1418' : '#3a2a2e', s: rnd(3, 6), r: rnd(0, 6), vr: rnd(-4, 4) });
    if (k > 1.7) { this.fin = null; e.hp = 0; e.finF = true; this.finishers++; this.killBoss(e); h.spirit = 100; this.setH('idle'); h.inv = 3; }
  }
  // ---------- Kyoko's three finishers (her own: tanto, charm + magnum, sealing circle) ----------
  kyoFinisher(kind: number, t0: number, t: number, cx: number, chest: number, fl: number) {
    const h = this.hero, at = (k: number) => t0 < k && t >= k, CR: [number, number, number] = [255, 40, 70];
    const slashLine = (y: number, ang: number, len = 170) => this.parts.push({ x: cx, y, vx: 0, vy: 0, t: 0, life: 0.35, kind: 'slashfx', col: '#ff3050', s: len, r: ang, vr: 0 });
    if (kind === 0) {
      // SEVERING DANCE: reverse-grip tanto, three cuts, a spinning heel, then she turns away and sheathes; the cuts open
      for (const [k, ang] of [[0.3, -0.5], [0.6, 0.45], [0.95, -1.2]] as [number, number][]) if (at(k)) { this.freeze = 0.05; this.shake = 6; sfx('blade'); sfx('hit'); slashLine(chest + rnd(-20, 20), ang); this.light(cx, chest, 140, CR, 0.4, 0.15); this.gore(cx, chest, 5, h.face, 0.4, 0.4, fl); }
      if (at(1.35)) { this.freeze = 0.1; this.shake = 12; sfx('hitH'); sfx('swingH'); this.stars(cx, fl - 170, 6); this.addTag('SEVERING DANCE', 0); }
      if (at(1.55)) { sfx('sheathe'); }
      if (at(1.75)) { this.freeze = 0.12; this.shake = 16; sfx('slam'); for (const a of [-0.5, 0.45, -1.2]) slashLine(chest, a, 230); this.light(cx, chest, 230, CR, 0.6, 0.3); this.gore(cx, chest, 40, 1, 0.9, 0.8, fl); this.gore(cx, chest, 30, -1, 0.9, 0.8, fl); this.gibs(cx, chest, 6, h.face, fl); }
    } else if (kind === 1) {
      // OFUDA BULLET: a paper charm slapped on his chest, three magnum rounds through it, then the charm detonates
      if (at(0.2)) { sfx('seal'); sfx('hit'); this.light(cx, chest, 120, CR, 0.5, 0.2); }
      if (t > 0.2 && t < 1.2) this.parts.push({ x: cx - h.face * 6 + rnd(-4, 4), y: chest + rnd(-4, 4), vx: 0, vy: 0, t: 0, life: 0.05, kind: 'charm', col: '#ffe8c0', s: 1, r: 0, vr: 0 });
      for (const k of [0.45, 0.7, 0.95]) if (at(k)) { this.freeze = 0.06; this.shake = 10; sfx('magnum'); this.light(h.x + h.face * 80, chest - 30, 200, [255, 200, 120], 0.5, 0.12); this.gore(cx, chest, 8, h.face, 0.6, 0.3, fl); }
      if (at(0.45)) this.addTag('OFUDA BULLET', 0);
      if (at(1.2)) { this.freeze = 0.16; this.shake = 20; sfx('boom'); this.light(cx, chest, 280, CR, 0.7, 0.4); this.parts.push({ x: cx, y: chest, vx: 0, vy: 0, t: 0, life: 0.5, kind: 'ring', col: '#ff3050', s: 200, r: 0, vr: 0 });
        this.gore(cx, chest, 50, 1, 1, 1, fl); this.gore(cx, chest, 40, -1, 1, 1, fl); this.gibs(cx, chest, 10, h.face, fl);
        for (let k2 = 0; k2 < 16; k2++) { const a = rnd(0, Math.PI * 2); this.parts.push({ x: cx, y: chest, vx: Math.cos(a) * rnd(120, 380), vy: Math.sin(a) * rnd(120, 380), t: 0, life: rnd(0.3, 0.6), kind: 'puff', col: k2 % 2 ? '#ff3050' : '#ffd0a0', s: rnd(5, 11), r: 0, vr: 0 }); } }
    } else {
      // CRIMSON SEAL: charm on his chest, a hand seal, a ring of crimson light closes round him and burns the demon out
      if (at(0.25)) { sfx('seal'); sfx('hit'); this.light(cx, chest, 120, CR, 0.5, 0.2); }
      if (at(0.62)) { this.freeze = 0.1; this.shake = 10; sfx('seal'); sfx('summon'); this.addTag('CRIMSON SEAL', 0); }
      if (t > 0.62 && t < 1.3) {
        if (Math.random() < 0.9) { const a = rnd(0, Math.PI * 2); this.parts.push({ x: cx + Math.cos(a) * 110, y: fl + Math.sin(a) * 22, vx: 0, vy: -rnd(260, 520), t: 0, life: 0.45, kind: 'puff', col: Math.random() < 0.5 ? '#ff2a50' : '#ff90a0', s: rnd(4, 8), r: 0, vr: 0 }); }
        this.parts.push({ x: cx, y: fl, vx: 0, vy: 0, t: 0, life: 0.05, kind: 'sealring', col: '#ff3050', s: 120 * (1.3 - t) / 0.68 + 30, r: t, vr: 0 });
      }
      if (at(1.3)) { this.freeze = 0.18; this.shake = 22; sfx('boom'); sfx('burn'); this.light(cx, chest, 300, CR, 0.8, 0.45);
        this.parts.push({ x: cx, y: fl, vx: 0, vy: 0, t: 0, life: 0.6, kind: 'ring', col: '#ff3050', s: 230, r: 0, vr: 0 });
        this.gore(cx, chest, 40, 1, 0.8, 1.2, fl); this.gore(cx, chest, 30, -1, 0.8, 1.2, fl);
        for (let k2 = 0; k2 < 26; k2++) this.parts.push({ x: cx + rnd(-40, 40), y: fl - rnd(0, 200), vx: rnd(-40, 40), vy: -rnd(100, 300), t: 0, life: rnd(0.6, 1.2), kind: 'puff', col: k2 % 3 ? '#ff3050' : '#ffb070', s: rnd(4, 9), r: 0, vr: 0 }); }
      if (at(1.75)) sfx('sheathe');
    }
  }
  endAttack(e: Enemy) { e.st = 'idle'; e.t = 0; e.vx = 0; e.y = 0; e.cool = rnd(0.9, 1.8) / [0.8, 1, 1.25][S.diff ?? 1] * (1 - 0.4 * this.fero); }
  release(e: Enemy, shook: boolean) {
    const h = this.hero; h.grabBy = null; if (h.st === 'grabbed') { this.setH('idle'); h.inv = 0.5; }
    e.st = 'hurt'; e.t = 0; e.vx = e.face * -260; e.cool = 1;
    if (shook) { this.addTag('BREAK FREE', 20); this.stars(e.x, this.fy(e.z) - 140, 3); sfx('hit'); this.shake = 6; }
  }
  // v47 golem armour is up while it stands, walks, winds up, swings or bites (not while dizzy or offered as a finisher)
  armoured(e: Enemy) { return e.type === 'brute' && e.poise > 0 && e.armBreak <= 0 && e.dizzy <= 0 && e.finT <= 0 && e.hp > 0 && (e.st === 'idle' || e.st === 'walk' || e.st === 'guard' || e.st === 'wind' || e.st === 'atk' || e.st === 'hold'); }
  armorBreak(e: Enemy) {
    const h = this.hero; if (e.st === 'hold') this.release(e, false);
    e.poise = 0; e.armBreak = ARMOR_DOWN; e.st = 'hurt'; e.t = -1.3; e.dizzy = 2.6; e.vx = h.face * 160; e.hurtF = 2; e.gp = 0;
    for (let q = 0; q < 16; q++) this.parts.push({ x: e.x + rnd(-40, 40), y: this.fy(e.z) - rnd(80, 190), vx: rnd(-320, 320), vy: rnd(-420, -80), t: 0, life: rnd(0.4, 0.8), kind: 'spark', col: q % 3 ? '#dfe8ff' : '#7a90b8', s: 3, r: 0, vr: 0 });
    this.debris(e.x, this.fy(e.z) - 150, 10, '#8a96aa'); this.stars(e.x, this.fy(e.z) - 200, 6);
    this.freeze = Math.max(this.freeze, 0.1); this.shake = Math.max(this.shake, 12); sfx('glass'); sfx('hitH');
    this.addTag('ARMOR BREAK!', 200); this.panelAt(e.x, this.fy(e.z) - 160, 'big');
  }
  guardBreak(e: Enemy) {
    e.st = 'hurt'; e.t = -0.2; e.dizzy = 2.2; e.gp = 3; e.vx = this.hero.face * 120; e.hurtF = 2;
    this.sparks(e.x, this.fy(e.z) - 160, 10, '#8fd8ff'); this.stars(e.x, this.fy(e.z) - 170, 5); this.freeze = 0.09; this.shake = 10; sfx('hitH');
    this.addTag('GUARD BREAK', 60); this.panelAt(e.x, this.fy(e.z) - 160, 'big');
  }
  // the last body of a fight drops: a hard freeze, an impact frame, a big panel, then slow motion while the camera leans in
  lastKO(e: Enemy, ix: number, iy: number) {
    this.koT = KO_LEN; this.koE = e; this.impact = Math.max(this.impact, 0.11); this.freeze = Math.max(this.freeze, 0.16); this.shake = Math.max(this.shake, 16);
    this.panelCd = 0; this.panelAt(ix, iy, 'big'); this.light(ix, iy, 260, HERO.id === 'kyoko' ? [255, 40, 80] : [230, 40, 40], 0.7, 0.5);
  }
  startDying(e: Enemy) {
    if (e.st === 'dying') return;
    // v39 (Philip 6 Dec: "don't want enemies to burn on death... fall on their back... flashing white and their body disappears... fade in ash"):
    // 0-0.3 s fall, then flat on the back strobing white, solid white at 1.0 s, crumbling to pale ash from 1.3 s, gone at 2.0 s
    const wasDown = e.st === 'down';
    e.st = 'dying'; e.t = wasDown ? DIE_FALL : 0; e.y = 0; e.burnT = 0; e.vx = 0; this.kills++;
    if (e.type !== 'boss' && e.type !== 'rival') voice('th', 'die', 0.55, thRate(e));
    if (e.type === 'rival') { e.burnT = 0; this.addTag(hv() === 'kyo' ? 'REN: OKAY. OKAY. WE DO THIS TOGETHER.' : 'KYOKO: ...FINE. WE END THIS TOGETHER.', 0); }
    this.score += Math.round(e.d.score * Math.max(1, Math.floor(this.combo / 10)) * (1 + 0.25 * this.styleRank));
    if (e.lastHitBy === 'gun' && this.combo >= 5) this.addTag('GUN COMBO', 50);
  }
  killBoss(e: Enemy) {
    this.panelAt(e.x, this.fy(e.z) - 160, 'boss'); e.st = 'dying'; e.t = 0; this.score += 5000; this.bossDead = 4.5; this.freeze = 0.2; this.slow = 1.4; this.wflash = 0.14; this.rflash = 0.8; this.shake = 24; sfx('bossDie'); if (bossSkin === 'conductor') sfx('brake');
    // the Conductor dies slowly: a frozen frame, a stagger, the cap falls, the claw tears loose and crawls off
    this.bossDead += VIC_LEN; this.vicT = -VIC_DELAY;
    if (bossSkin === 'conductor' && A.condDeath.frames.length >= 8) { this.bossDead = 7.2 + VIC_LEN; this.slow = 0; this.freeze = 0.55; this.impact = 0.5; e.vx = 0; e.vy = 0; e.y = 0; } if (NEWBOSS.has(bossSkin)) voice(bossSkin, 'die'); if (this.room.id === 'r3_rift') this.addTag('THE COCOON BREAKS - MIO IS FREE', 0); if (this.room.id === 'k3_stone') this.addTag('THE STONE IS SEALED AGAIN', 0); this.addTag(BOSS_INFO[bossSkin].down, 1000);
    this.fires = []; this.waves = [];
    for (let i = 0; i < 6; i++) this.light(e.x + rnd(-80, 80), this.fy(e.z) - rnd(40, 240), 300, [255, 90, 40], 1.2, 1.2 + i * 0.2);
    this.boom(e.x, this.fy(e.z) + 6, 1.6); this.boom(e.x - 90, this.fy(e.z) - 40, 0.9); this.boom(e.x + 100, this.fy(e.z) - 70, 0.8);
    // his thralls burn away with him
    for (const o of this.enemies) if (o !== e && o.alive && o.st !== 'dying') { o.hp = 0; this.startDying(o); }
    this.pending = [];
  }
  hitProp(p: Prop, dmg: number, dir: number) {
    p.hp -= dmg; p.shake = 1; sfx('wood');
    this.debris(p.x, this.fy(p.z) - 30, 4, p.kind === 'drum' ? '#5a6a80' : '#a07848');
    if (p.hp > 0) return;
    p.gone = true; this.addCombo(1);
    const y = this.fy(p.z);
    if (p.kind === 'drum') {
      // explodes: knocks everyone near up into the air
      this.light(p.x, y - 40, 420, [255, 140, 40], 1.6, 0.5); this.shake = 16; this.freeze = 0.08; sfx('boom'); this.boom(p.x, y + 10, 1.3);
      if (!IMG.fx_boom?.naturalWidth) for (let i = 0; i < 18; i++) this.parts.push({ x: p.x + rnd(-20, 20), y: y - rnd(10, 70), vx: rnd(-260, 260), vy: rnd(-500, -100), t: 0, life: rnd(0.5, 1.1), kind: 'puff', col: i % 2 ? '#ff9030' : '#ffd060', s: rnd(14, 30), r: 0, vr: 0 });
      this.debris(p.x, y - 30, 14, '#4a5464');
      for (const e of this.enemies) if (e.alive && Math.abs(e.x - p.x) < 170 && Math.abs(e.z - p.z) < 50) this.hitEnemy(e, 30, Math.sign(e.x - p.x || 1) * 420, 560, true, 'boom');
      const h = this.hero; if (Math.abs(h.x - p.x) < 120 && Math.abs(h.z - p.z) < 40) this.hurtHero(12, Math.sign(h.x - p.x || 1), true);
      this.addTag('KABOOM', 50);
    } else {
      this.debris(p.x, y - 30, 14, '#b08850'); sfx('crate');
      for (let i = 0; i < 6; i++) this.parts.push({ x: p.x, y: y - 30, vx: rnd(-200, 200), vy: rnd(-420, -160), t: 0, life: 0.9, kind: 'debris', col: '#c8a060', s: rnd(6, 12), r: rnd(0, 6), vr: rnd(-12, 12), floor: y });
    }
    if (p.item) {
      // the weapon spins out of the crate with a glowing trail
      const gun = p.item === 'rifle' || p.item === 'pistol';
      this.items.push({ kind: p.item, x: p.x, z: p.z, y: 20, vy: gun ? -760 : -420, vx: dir * rnd(40, 110), spin: 0, t: 0, gone: false });
      if (gun) sfx('gunOut');
    }
  }
  hurtHero(dmg: number, dir: number, heavy: boolean) {
    const h = this.hero;
    if (h.inv > 0 || h.st === 'knock' || h.st === 'down' || h.st === 'getup' || h.st === 'dead' || h.st === 'cine') return;
    // a dash cancel or an air dash that slips through a blow is a just-dodge: no damage, a beat of slow motion, spirit back
    if (h.dc > 0 || h.adT > 0 && h.st === 'jump') {
      h.inv = Math.max(h.inv, 0.4); this.slow = Math.max(this.slow, 0.35); h.spirit = Math.min(100, h.spirit + (10) * SPIRIT_GAIN); this.justDodges++;
      this.addTag('JUST DODGE!', 150); sfx('whoosh'); this.light(h.x, this.fy(h.z) - h.y - 110, 180, [140, 220, 255], 0.6, 0.25); return;
    }
    if (this.god) dmg = 0;
    if (h.hold) this.letGo();
    h.hp -= dmg * [0.6, 1, 1.35][S.diff ?? 1]; this.damageTaken += dmg; h.flash = 0.15; this.combo = 0; this.style *= 0.45; this.styleRank = Math.min(this.styleRank, STYLE_AT.filter((v) => this.style >= v).length - 1); this.shake = Math.max(this.shake, 7); sfx('hurt'); voice(hv(), 'hurt', 0.75);
    this.stars(h.x, this.fy(h.z) - h.y - 120, 3);
    if (h.gun && heavy) { this.items.push({ kind: h.gun.kind, x: h.x, z: h.z, y: 60, vy: -420, vx: -dir * 80, spin: 0, t: 0, gone: false }); h.gun = null; }
    if (heavy || h.hp <= 0) { this.setH('knock'); h.vy = -480; h.vx = dir * 260; h.y = 1; }
    else { this.setH('hurt'); h.x += dir * 14; h.inv = Math.max(h.inv, 0.3); }   // a short breather so three attackers can't chain one hit into the next
  }
  loseLife() {
    const h = this.hero; h.lives--;
    if (h.lives < 0) { h.lives = 0; this.setH('dead'); voice(hv(), 'die'); if (!this.coop || this.heroes.every((q) => q.st === 'dead')) { this.over = true; sfx('over'); } else this.addTag((HERO.id === 'kyoko' ? 'KYOKO' : 'REN') + ' IS DOWN!', 0); return; }
    h.hp = 100; h.spirit = Math.max(h.spirit, 34); this.setH('getup'); h.inv = 2.5;
    // clear the area like an arcade revive
    for (const e of this.enemies) if (e.alive && Math.abs(e.x - h.x) < 300 && e.type !== 'boss') this.hitEnemy(e, 10, Math.sign(e.x - h.x || 1) * 400, 400, true, 'revive');
    this.light(h.x, this.fy(h.z) - 100, 500, [255, 220, 120], 1.5, 0.5); sfx('slam');
  }

  // ---------- enemies ----------
  // the dead get wilder the deeper Ren goes: 0 on the street, 1 by the boss
  get fero() { const list = ROOMS.filter((r) => stageOf(r) === stageOf(this.room)); return clamp(list.indexOf(this.room) / Math.max(1, list.length - 2), 0, 1); }
  pickPattern(e: Enemy, dx: number): string {
    const f = this.fero, r = Math.random(), far = Math.abs(dx) > e.d.reach;
    switch (e.type) {
      case 'punk': return far ? 'swipe' : r < 0.2 + 0.2 * f ? 'bite' : r < 0.4 + 0.3 * f ? 'frenzy' : 'swipe';
      case 'cop': return far ? 'charge' : r < 0.35 ? 'smash' : r < 0.45 + 0.2 * f ? 'frenzy' : 'swipe';
      case 'knife': return far ? (r < 0.5 ? 'pounce' : 'lunge') : r < 0.35 + 0.3 * f ? 'frenzy' : 'swipe';
      case 'brute': return r < 0.72 ? 'grab' : r < 0.86 ? 'pound' : 'swipe';
      case 'salary': return r < 0.3 + 0.3 * f ? 'frenzy' : 'swipe';
      // the nurse darts in and slashes fast; the surgeon brings the machete down hard; soldiers charge and claw
      case 'nurse': return far ? 'lunge' : r < 0.4 + 0.3 * f ? 'frenzy' : 'swipe';
      case 'doctor': return far ? (r < 0.5 ? 'lunge' : 'charge') : r < 0.4 ? 'smash' : r < 0.6 + 0.2 * f ? 'combo3' : 'swipe';
      case 'dancer': return far ? 'lunge' : r < 0.5 + 0.2 * f ? 'frenzy' : 'swipe';
      case 'drowned': return far ? 'lunge' : r < 0.45 ? 'grab' : r < 0.75 ? 'frenzy' : 'swipe';
      case 'worker': return far ? 'charge' : r < 0.6 ? 'smash' : 'swipe';
      case 'camera': return far ? 'charge' : r < 0.5 ? 'smash' : 'swipe';
      case 'agent': return far ? 'lunge' : r < 0.5 ? 'frenzy' : 'swipe';
      case 'passenger': return far ? 'lunge' : r < 0.5 ? 'bite' : 'swipe';
      case 'porter': return far ? 'charge' : r < 0.65 ? 'smash' : 'swipe';
      case 'rival': return far ? (r < 0.6 ? 'lunge' : 'charge') : r < 0.45 ? 'combo3' : r < 0.75 ? 'swipe' : 'smash';
      case 'hazmat': return far ? 'charge' : r < 0.6 ? 'smash' : 'swipe';
      case 'boom': return far ? 'lunge' : r < 0.6 ? 'swipe' : 'frenzy';
      case 'taiko': return far ? 'pound' : r < 0.55 ? 'pound' : 'smash';
      case 'soldier': return far ? 'charge' : r < 0.2 + 0.2 * f ? 'bite' : r < 0.5 + 0.2 * f ? 'frenzy' : 'swipe';
      case 'inspector': return far ? (r < 0.6 ? 'lunge' : 'charge') : r < 0.25 ? 'bite' : r < 0.6 ? 'combo3' : 'smash';
      // Daigo swings for the floor (the smash sends a shock along it), the Diver drags you in with the anchor,
      // the Major leads with the shield, the Gatekeeper's club shakes the ground
      case 'collector': return far ? (r < 0.5 ? 'charge' : 'lunge') : r < 0.2 ? 'bite' : r < 0.5 ? 'combo3' : 'smash';
      case 'diver': return far ? (r < 0.7 ? 'lunge' : 'charge') : r < 0.35 ? 'bite' : r < 0.75 ? 'smash' : 'swipe';
      case 'major': return far ? (r < 0.75 ? 'charge' : 'lunge') : r < 0.4 ? 'combo3' : r < 0.7 ? 'smash' : 'swipe';
      case 'gatekeeper': return far ? (r < 0.5 ? 'charge' : 'lunge') : r < 0.5 ? 'smash' : r < 0.8 ? 'combo3' : 'swipe';
    }
    return 'swipe';
  }
  updateEnemy(e: Enemy, dt: number) {
    const h = this.hero, d = e.d; e.t += dt; e.hitT -= dt; e.flash -= dt; e.burnT -= dt; e.dizzy -= dt; e.blockT -= dt; e.finT -= dt; e.finCd -= dt;
    if (e.type === 'brute') { if (e.armBreak > 0) { e.armBreak -= dt; if (e.armBreak <= 0) { e.poise = GOLEM_POISE; if (e.hp > 0) this.sparks(e.x, this.fy(e.z) - 150, 6, '#c8d8ff'); } } else if (e.poise < GOLEM_POISE && this.time - e.armAt > ARMOR_REGEN) e.poise = GOLEM_POISE; }
    const dx = h.x - e.x, dz = h.z - e.z;
    // safety net: nothing stands around on an empty bar (v2 let a soaked last hit leave brutes walking at 0 hp)
    if (e.hp <= 0 && e.type !== 'boss' && (e.st === 'idle' || e.st === 'walk' || e.st === 'guard' || e.st === 'wind' || e.st === 'atk' || e.st === 'hold' || e.st === 'enter' || e.st === 'aim' || (e.st === 'hurt' && e.t > 0.25))) {
      if (e.st === 'hold') this.release(e, false);
      this.startDying(e); return;
    }
    // mid-boss turns: the Major calls his men in at half strength, the Gatekeeper's fury wakes at 40%
    if (e.type === 'major' && !e.phase && e.alive && e.hp < e.max * 0.5) { e.phase = 1; this.addTag('MEN! TO ME!', 0); sfx('whistle'); this.pending.push({ s: { type: 'cop', side: 'R', name: 'TROOPER', gun: true }, t: 0.6 }, { s: { type: 'soldier', side: 'L', name: 'SOLDIER' }, t: 1.4 }, { s: { type: 'soldier', side: 'R', name: 'SOLDIER' }, t: 2.0 }); }
    if (e.type === 'gatekeeper' && !e.phase && e.alive && e.hp < e.max * 0.4) { e.phase = 1; e.d = { ...e.d, speed: e.d.speed * 1.35, wind: e.d.wind * 0.7, dmg: e.d.dmg + 4 }; this.addTag('THE GATEKEEPER RAGES!', 0); sfx('bossRoar'); this.rflash = 0.3; this.shake = 12; }
    const zone = (x: number) => clamp(x, (this.locked ? this.lockL : this.cam) - 120, (this.locked ? this.lockR : this.cam + W) + 120);
    const wallL = Math.max(this.gapX ? this.gapX + 10 : 0, this.locked ? this.lockL + 20 : 20), wallR = this.locked ? this.lockR - 20 : this.room.width - 20;
    // the flyers have their own brain while they are up and fighting
    if (FLY.has(e.type) && (e.st === 'idle' || e.st === 'walk' || e.st === 'aim' || e.st === 'atk' || e.st === 'wind' || e.st === 'enter')) { flyAI(this, e, dt); e.x = zone(e.x); e.z = clamp(e.z, 0, 100); return; }
    switch (e.st) {
      case 'enter': { e.face = dx > 0 ? 1 : -1; e.x += e.face * d.speed * (e.sprint ? 2.4 : 1.6) * dt; e.z += Math.sign(e.slot * 40 + 50 - e.z) * 40 * dt; if (e.x > wallL + 30 && e.x < wallR - 30) { e.st = 'idle'; e.t = 0; } break; }
      case 'idle': case 'walk': {
        if (e.type === 'boss') { this.bossAI(e, dt); break; }
        if (e.dizzy > 0) { e.st = 'idle'; if (Math.random() < dt * 3) this.stars(e.x, this.fy(e.z) - 200, 1, true); break; }
        e.face = dx > 0 ? 1 : -1;
        e.cool -= dt;
        // up to three attack at once; the rest circle or hang back, but nobody waits for long
        const attackers = this.enemies.filter((o) => o !== e && (o.st === 'wind' || o.st === 'atk' || o.st === 'hold' || o.st === 'aim')).length;
        const crowd = attackers >= 3;
        if (e.tauntT > 0) { e.tauntT -= dt; e.st = 'idle'; break; }
        if (crowd && e.temper === 'stalk') e.waitT += dt; else e.waitT = Math.max(0, e.waitT - dt * 0.5);
        if (e.temper === 'stalk' && e.waitT > e.patience) { e.temper = 'rush'; sfx('growl'); }
        if (e.temper === 'circle') { e.circleT -= dt; if (e.circleT <= 0) { e.temper = 'rush'; sfx('growl'); } }
        if (e.temper === 'gun' && e.ammo <= 0) e.temper = 'rush';
        const side = e.x < h.x ? -1 : 1;
        const boss = e.guardian ? this.enemies.find((o) => o.type === 'boss' && o.alive) : undefined;
        let want: number, wz: number, run = 1;
        if (boss) { want = boss.x + Math.sign(h.x - boss.x || -1) * 130; wz = h.z + e.slot * 14; }
        else if (e.temper === 'gun') {
          // walks in on you and lines up for a shot: never backs off, stops at pistol range
          const tgt = 200 + e.slot * 30; want = Math.abs(dx) > tgt ? h.x + side * tgt : e.x; wz = h.z + e.slot * 6;
        } else if (e.temper === 'circle') {
          // orbits Ren at a distance, closing the ring as the timer runs down
          e.ang += dt * 1.5 * e.spinDir; const rad = 150 + 60 * Math.min(1, e.circleT / 2);
          want = h.x + Math.cos(e.ang) * rad; wz = h.z + Math.sin(e.ang) * 34; run = 1.25;
        } else if (e.temper === 'rush') { want = h.x + side * d.reach * 0.75; wz = h.z + e.slot * 8; run = e.type === 'brute' ? 1.15 : attackers >= 4 ? 0.8 : e.sprint ? 2.2 : 1.55; }
        else { want = h.x + side * (d.reach * 0.8 + (crowd ? 150 + 40 * Math.sin(this.time * 0.7 + e.slot * 4) : 0) + (e.type === 'spitter' ? 280 : 0)); wz = h.z + e.slot * 14 + (crowd ? Math.sin(this.time * 0.9 + e.slot * 6) * 30 : 0); }
        if (crowd && e.temper === 'stalk' && Math.random() < dt * 0.15) { e.tauntT = rnd(0.5, 0.9); sfx('growl'); break; }
        // an offset that would park them against the back wall goes in front of Ren instead, so nobody hugs the scenery
        { const top = this.zTop(want) - 3; if (wz > top) wz = Math.max(2, h.z - (wz - h.z)); wz = clamp(wz, 2, top); }
        const mx = want - e.x, mz = wz - e.z;
        if (Math.abs(mx) > 8 || Math.abs(mz) > 6) {
          e.st = 'walk'; const sp = d.speed * run * (crowd && e.temper === 'stalk' ? 0.6 : 1) * (1 + 0.45 * this.fero) * (0.8 + 0.2 * Math.abs(Math.sin(this.time * 3 + e.slot * 5)));
          e.x += Math.sign(mx) * Math.min(Math.abs(mx), sp * dt); e.z += Math.sign(mz) * Math.min(Math.abs(mz), sp * 0.6 * dt);
        } else e.st = 'idle';
        const inRange = Math.abs(dx) < d.reach && Math.abs(dz) < 16;
        const may = !crowd || e.temper === 'rush' && attackers < 4;
        if (e.cool <= 0 && may && h.st !== 'dead') {
          if (e.type === 'spitter' && Math.abs(dz) < 30 && Math.abs(dx) > 150 && Math.abs(dx) < 560) { e.st = 'aim'; e.t = 0; e.cool = rnd(1.8, 2.8) * (1 - 0.3 * this.fero); sfx('growl'); }
          else if (e.gun && e.ammo > 0 && Math.abs(dz) < 22 && Math.abs(dx) > 110 && Math.abs(dx) < 600) { e.st = 'aim'; e.t = 0; e.cool = rnd(0.9, 1.5) * (1 - 0.3 * this.fero); }
          else if (wantsNeck(this, e)) { e.pat = 'neck'; e.st = 'wind'; e.t = 0; e.atkHit = false; sfx('growl'); }
          else if (inRange) { e.pat = this.pickPattern(e, dx); e.st = 'wind'; e.t = 0; e.atkHit = false; e.swipe = 0; e.mode = 0; if (Math.random() < 0.6) sfx('growl'); if (e.temper === 'circle') e.circleT = Math.min(e.circleT, 0); }
          else if (e.type === 'knife' && Math.abs(dx) < 300 && Math.abs(dz) < 16) { e.pat = this.pickPattern(e, dx); e.st = 'wind'; e.t = 0; e.atkHit = false; e.mode = 1; }
          else if ((e.type === 'cop' || e.temper === 'rush') && e.type !== 'spitter' && e.type !== 'brute' && Math.abs(dx) < 360 && Math.abs(dx) > 120 && Math.abs(dz) < 14 && Math.random() < 0.015 + 0.025 * this.fero) { e.pat = 'charge'; e.st = 'wind'; e.t = 0; e.mode = 1; e.atkHit = false; }
        }
        break;
      }
      case 'aim': {
        e.face = dx > 0 ? 1 : -1;
        if (e.type === 'spitter') {
          // rears back, then hurls a glob of burning bile that lands where Ren is standing
          if (e.t > 0.5) { const T = 0.75, gx = e.x + e.face * 60, gy = 150; this.globs.push({ x: gx, z: e.z, y: gy, vx: (h.x - gx) / T, vy: -(0.5 * GRAV * T * T - gy) / T, vz: (h.z - e.z) / T, t: 0 }); sfx('swing'); sfx('burn'); this.bile(gx, this.fy(e.z) - gy, 10, this.fy(e.z)); e.st = 'idle'; e.t = 0; }
          break;
        }
        if (e.t > 0.55) {
          // fires at Ren
          e.ammo--; const my = this.fy(e.z) - 132; const mx = e.x + e.face * 96;
          this.light(mx, my, 240, [255, 160, 60], 1.1, 0.08); sfx('pistolE');
          const hit = Math.abs(h.z - e.z) < 16 && h.st !== 'duck' && h.y < 60;
          const ex = hit ? h.x : e.x + e.face * 900;
          this.parts.push({ x: mx, y: my, x2: ex, y2: my, vx: 0, vy: 0, t: 0, life: 0.08, kind: 'tracer', col: '#ff9040', s: 2, r: 0, vr: 0 });
          if (hit) this.hurtHero(9, e.face, false);
          e.st = 'idle'; e.t = 0;
        }
        break;
      }
      case 'wind': {
        e.face = dx > 0 ? 1 : -1;
        const pw: Record<string, number> = { neck: 1.5, combo3: 0.8, swipe: 1, frenzy: 0.8, bite: 1.25, lunge: 1, pounce: 0.9, smash: 1.4, charge: 1.3, grab: 0.9, pound: 1.3 };
        let wt = d.wind * (pw[e.pat] || 1) * (1 - 0.35 * this.fero);
        // Philip 6 Dec: the first boss winds up longer and you can see it coming (eyes, red glow, a pull back)
        if (e.type === 'boss' && FIERCE.has(bossSkin)) {
          wt = (e.pat === 'lunge' ? 0.95 : e.pat === 'combo3' ? 0.9 : wt * 1.6) * (1 - 0.08 * e.phase);
          e.x -= e.face * (e.pat === 'lunge' ? 34 : 18) * dt; e.z += clamp(h.z - e.z, -60 * dt, 60 * dt);
          if (e.t + dt > wt - 0.12 && e.t <= wt - 0.12) { sfx('glint'); this.light(e.x + e.face * 80, this.fy(e.z) - 150, 260, [255, 60, 40], 1.4, 0.18); }
        }
        if (e.t > wt) {
          e.st = 'atk'; e.t = 0; e.atkHit = false; sfx('eswing'); if (e.type === 'brute' || e.pat === 'smash') sfx('swingH');
          if (e.pat === 'lunge') e.vx = e.face * (e.type === 'boss' ? 1150 : 620);
          if (e.type === 'boss' && e.pat === 'lunge') { sfx('bossRoar'); sfx('whoosh'); this.shake = 8; this.dust(e.x, e.z, 10); }
          if (e.type === 'drowned' || e.type === 'worker') { if (e.type === 'drowned') sfx('whoosh'); for (let q = 0; q < 10; q++) this.parts.push({ x: e.x + rnd(-30, 30), y: this.fy(e.z) - rnd(20, 150), vx: e.face * rnd(40, 200), vy: rnd(-200, -20), t: 0, life: rnd(0.4, 0.7), kind: 'puff', col: q % 2 ? '#bfe8ff' : '#4a9ad0', s: rnd(3, 6), r: 0, vr: 0 }); }
          if (e.type === 'camera') { this.light(e.x + e.face * 50, this.fy(e.z) - 140, 420, [255, 255, 255], 2.2, 0.25); if (Math.abs(this.hero.x - e.x) < 320 && (this.hero.x - e.x) * e.face > 0) this.wflash = Math.max(this.wflash, 0.06); sfx('clank'); for (let q = 0; q < 8; q++) this.parts.push({ x: e.x + e.face * 50, y: this.fy(e.z) - 140, vx: e.face * rnd(80, 320), vy: rnd(-120, 120), t: 0, life: rnd(0.2, 0.4), kind: 'spark', col: '#ffffff', s: 2, r: 0, vr: 0 }); }
          if (e.type === 'boom') sfx('whoosh');
          if (e.type === 'agent') { sfx('whoosh'); this.light(e.x + e.face * 60, this.fy(e.z) - 110, 200, [150, 200, 255], 1.2, 0.15); for (let q = 0; q < 8; q++) this.parts.push({ x: e.x + e.face * 60, y: this.fy(e.z) - 110, vx: e.face * rnd(60, 260), vy: rnd(-140, 140), t: 0, life: rnd(0.15, 0.3), kind: 'spark', col: q % 2 ? '#ffffff' : '#8ac8ff', s: 2, r: 0, vr: 0 }); }
          if (e.type === 'porter') { this.shake = Math.max(this.shake, 6); this.dust(e.x + e.face * 90, e.z, 5); }
          if (e.type === 'passenger') for (let q = 0; q < 6; q++) this.parts.push({ x: e.x + e.face * rnd(20, 70), y: this.fy(e.z) - rnd(80, 150), vx: e.face * rnd(40, 140), vy: rnd(-60, 10), t: 0, life: rnd(0.3, 0.6), kind: 'puff', col: q % 2 ? '#bfffe4' : '#e8fff4', s: rnd(4, 8), r: 0, vr: 0 });
          if (e.type === 'hazmat') { sfx('burn'); for (let q = 0; q < 16; q++) this.parts.push({ x: e.x + e.face * rnd(40, 150), y: this.fy(e.z) - rnd(70, 130), vx: e.face * rnd(60, 220), vy: rnd(-60, 20), t: 0, life: rnd(0.6, 1.1), kind: 'puff', col: q % 3 ? '#9aa890' : '#d8e0c8', s: rnd(6, 12), r: 0, vr: 0 }); }
          if (e.type === 'dancer') { sfx('whoosh'); for (let q = 0; q < 8; q++) this.parts.push({ x: e.x + rnd(-30, 30), y: this.fy(e.z) - rnd(60, 150), vx: -e.face * rnd(40, 160), vy: rnd(-80, 40), t: 0, life: rnd(0.5, 0.9), kind: 'puff', col: q % 2 ? '#ffb8c8' : '#ff4060', s: rnd(3, 6), r: 0, vr: 0 }); }
          if (e.pat === 'charge') e.vx = e.face * (e.type === 'brute' ? 560 : 520);
          if (e.pat === 'bite' || e.pat === 'grab') e.vx = e.face * 380;
          if (e.pat === 'pounce') { e.vx = clamp(dx * 1.6, -560, 560); e.vy = -560; e.y = 1; sfx('growl'); }
        }
        break;
      }
      case 'atk': {
        if (e.pat === 'neck') { neckAtk(this, e); break; }
        e.x += e.vx * dt; e.vx *= Math.pow(0.02, dt);
        if (e.pat === 'pounce') { e.vy += GRAV * dt; e.y = Math.max(0, e.y - e.vy * dt); e.vx *= 1 / Math.pow(0.02, dt); }
        const reach = d.reach * (e.pat === 'lunge' || e.pat === 'charge' ? 0.9 : 1);
        const touching = Math.abs(h.x - e.x) < reach && (h.x - e.x) * e.face > -20 && Math.abs(h.z - e.z) < 18 && h.y < 80;
        const grabbable = h.st !== 'knock' && h.st !== 'down' && h.st !== 'getup' && h.st !== 'dead' && h.st !== 'cine' && h.st !== 'grabbed' && h.inv <= 0;
        if (e.type === 'boss' && e.pat === 'lunge') {
          // the lunge: he crosses the car claw-first; dodge or jump it and he skids past, wide open
          e.x = clamp(e.x, wallL, wallR); e.vx *= Math.pow(0.15, dt);
          if (Math.random() < dt * 30) this.dust(e.x - e.face * 40, e.z, 1);
          if (Math.random() < dt * 20) this.sparks(e.x + e.face * 110, this.fy(e.z) - 20, 2, '#ffb040');
          const hitBox = Math.abs(h.x - e.x) < 200 && (h.x - e.x) * e.face > -30 && Math.abs(h.z - e.z) < 22 && h.y < 70;
          if (!e.atkHit && hitBox && e.t < 0.55) { e.atkHit = true; e.missed = false; if (this.tryParry(e)) break; this.hurtHero(Math.round(d.dmg * 1.35), e.face, true); this.shake = 14; this.freeze = 0.06; sfx('hitH'); }
          if (e.t > 0.8) { this.endAttack(e); if (e.missed) { e.st = 'tired'; e.t = -0.4; this.addTag('HE OVERSHOT!', 0); } }
          break;
        }
        if (e.pat === 'combo3') {
          // the Conductor's ticket punch: three claw swipes with a beat between, each one parryable
          const k = Math.floor(e.t / 0.32); if (k !== e.swipe) { e.swipe = k; e.atkHit = false; if (k < 3) { sfx('swingH'); e.x += e.face * 30; } }
          const ph = e.t % 0.32;
          if (!e.atkHit && touching && ph > 0.06 && ph < 0.16 && e.t < 0.96) { e.atkHit = true; e.missed = false; if (this.tryParry(e)) break; this.hurtHero(Math.round(d.dmg * (k === 2 ? 1.3 : 0.8)), e.face, k === 2); }
          if (e.t > 1.05) { this.endAttack(e); if (e.type === 'boss') { if (e.missed) this.clawStuck(e); else { e.st = 'tired'; e.t = 0; } } }
          break;
        }
        if (e.pat === 'frenzy') {
          // three wild swipes in a row
          const k = Math.floor(e.t / 0.2); if (k !== e.swipe) { e.swipe = k; e.atkHit = false; if (k < 3) { sfx('swing'); e.x += e.face * 14; } }
          if (!e.atkHit && touching && e.t % 0.2 > 0.04 && e.t < 0.6) { e.atkHit = true; if (this.tryParry(e)) break; this.hurtHero(Math.ceil(d.dmg * 0.6), e.face, false); }
          if (e.t > 0.72) this.endAttack(e);
          break;
        }
        if ((e.pat === 'bite' || e.pat === 'grab') && !e.atkHit && e.t > 0.04 && e.t < 0.3 && touching && grabbable) {
          e.atkHit = true; if (this.tryParry(e)) break;
          if (e.pat === 'bite' || e.type === 'brute') { e.st = 'hold'; e.t = 0; e.vx = 0; h.grabBy = e; h.mash = 0; h.face = -e.face; this.setH('grabbed'); h.x = e.x + e.face * (e.type === 'brute' ? 78 : 62); this.addTag('GRABBED!', 0); sfx('growl'); sfx('bite'); }
          else { this.hurtHero(d.dmg, e.face, true); h.vx = e.face * 460; h.vy = -620; this.addTag('THROWN', 0); this.shake = 10; }
          break;
        }
        if (e.pat === 'pound') {
          if (e.t > 0.05 && !e.atkHit) {
            e.atkHit = true; this.parts.push({ x: e.x + e.face * 40, y: this.fy(e.z), vx: 0, vy: 0, t: 0, life: 0.5, kind: 'ring', col: '#c8b088', s: 220, r: 0, vr: 0 }); this.dust(e.x + e.face * 40, e.z, 14); this.shake = 12; sfx('slam');
            if (Math.abs(h.x - e.x - e.face * 40) < 220 && Math.abs(h.z - e.z) < 40 && h.y < 20) this.hurtHero(d.dmg, Math.sign(h.x - e.x || 1), true);
            // the taiko drummer's beat runs along the floor both ways: jump it
            if (e.type === 'taiko') { for (const dir of [-1, 1]) this.waves.push({ x: e.x + dir * 60, z: e.z, dir, t: 0, hit: false }); sfx('boom'); this.light(e.x, this.fy(e.z) - 40, 260, [255, 120, 60], 1.1, 0.3); }
          }
          if (e.t > 0.55) this.endAttack(e);
          break;
        }
        if (!e.atkHit && e.t > 0.03 && touching && e.pat !== 'bite' && e.pat !== 'grab' && (e.pat !== 'pounce' || e.y < 60)) {
          e.atkHit = true; if (this.tryParry(e)) break; this.hurtHero(e.pat === 'smash' ? Math.round(d.dmg * 1.4) : d.dmg, e.face, !!(d.heavy || e.pat === 'smash' || e.pat === 'charge' || e.pat === 'pounce' || e.pat === 'lunge'));
        }
        if (e.type === 'brute' && e.pat === 'swipe' && e.t < 0.05) { this.dust(e.x + e.face * 70, e.z, 8); this.shake = Math.max(this.shake, 6); }
        if (e.pat === 'smash' && e.t < 0.05 && e.t + dt >= 0.05) { this.dust(e.x + e.face * 60, e.z, 6); this.shake = Math.max(this.shake, 5); if (e.type === 'collector' || e.type === 'gatekeeper') quake(this, e, e.type === 'gatekeeper' ? 13 : 10); }
        const dur = e.pat === 'pounce' ? (e.y <= 0 && e.t > 0.1 ? 0 : 9) : e.pat === 'charge' || e.pat === 'lunge' ? 0.45 : e.pat === 'smash' ? 0.4 : e.pat === 'bite' || e.pat === 'grab' ? 0.4 : 0.28;
        if (e.t > dur) this.endAttack(e);
        break;
      }
      case 'hold': {
        if (e.type === 'boss') { this.bossAI(e, dt); break; }
        // biting: chips away until Ren shakes free (mash any button) or the zombie lets go
        e.face = dx > 0 ? 1 : -1;
        const bt = e.type === 'brute' ? 0.45 : 0.38, bd = e.type === 'brute' ? 5 : 3;
        if (Math.floor(e.t / bt) !== Math.floor((e.t - dt) / bt)) { if (e.type === 'brute') { sfx('bite'); this.shake = Math.max(this.shake, 5); } if (!this.god) h.hp -= bd; this.damageTaken += bd; h.flash = 0.1; sfx('hurt'); this.gore(h.x - h.face * 10, this.fy(h.z) - 150, 4, -e.face, 0.3, 0.4, this.fy(h.z)); if (h.hp <= 0) { this.release(e, false); this.hurtHero(1, e.face, true); } }
        if (h.st !== 'grabbed' || h.grabBy !== e) { e.st = 'idle'; e.t = 0; e.cool = 0.8; break; }
        { const need = e.type === 'brute' ? 10 : 7; if (h.mash >= need || e.t > (e.type === 'brute' ? 2.5 : 2.2)) this.release(e, h.mash >= need); }
        break;
      }
      case 'hurt': { e.x += e.vx * dt; e.vx *= Math.pow(0.001, dt);
        // a stunned body stumbling backwards knocks into the ones behind it
        if (Math.abs(e.vx) > 150) for (const o of this.enemies) if (o !== e && o.alive && (o.st === 'idle' || o.st === 'walk' || o.st === 'wind') && o.type !== 'boss' && !o.d.elite && Math.abs(o.x - e.x) < 44 && Math.abs(o.z - e.z) < 16 && Math.sign(o.x - e.x) === Math.sign(e.vx)) {
          o.st = 'hurt'; o.t = -0.08; o.vx = e.vx * 0.5; e.vx *= 0.6; this.addTag('STAGGER', 10); this.stars(o.x, this.fy(o.z) - 150, 2); sfx('hit');
        } if (e.t > (e.type === 'boss' ? 0.3 : 0.38)) { e.st = 'idle'; e.t = 0; e.cool = Math.max(e.cool, 0.4); } break; }
      case 'air': {
        e.vy += GRAV * (e.d.heavy ? 1.1 : 1) * dt; e.y -= e.vy * dt; e.x += e.vx * dt; e.rot += e.spin * dt; e.z += e.vz * dt;
        if (e.type !== 'boss' && edgeAir(this, e)) break;
        const ceil = this.room.ceiling;
        if (ceil && e.y > ceil && e.vy < 0) { e.y = ceil; e.vy = 200; this.addTag('CEILING SMASH', 25); this.stars(e.x, this.fy(e.z) - e.y - 40, 4); sfx('wall'); this.shake = 8; this.debris(e.x, this.fy(e.z) - e.y - 60, 6, '#888'); }
        // over the uncoupled gap: thrown off the train onto the tracks
        if (this.gapX && e.type !== 'boss' && e.x < this.gapX + 30 && e.vx < -150) { this.offTrain(e); break; }
        // smashed against the edge of the fight (carriage wall / screen edge)
        if ((e.x < wallL && e.vx < -220) || (e.x > wallR && e.vx > 220)) {
          const hard = Math.abs(e.vx) > 600; e.x = clamp(e.x, wallL, wallR); e.st = 'wall'; e.t = hard ? -0.3 : 0; e.wallN = 0; e.hp -= hard ? 10 : 6; this.addCombo(1); this.addTag(hard ? 'WALL SPLAT' : 'WALL SLAM', hard ? 60 : 10); if (hard) { this.panelAt(e.x, this.fy(e.z) - e.y - 100, 'hit'); this.impact = Math.max(this.impact, 0.06); this.styleHit('wall', true); }
          this.parts.push({ x: e.x + Math.sign(e.vx) * 30, y: this.fy(e.z) - e.y - 90, vx: 0, vy: 0, t: 0, life: 6, kind: 'crack', col: '#000', s: 50, r: Math.random() * 6, vr: 0 });
          this.stars(e.x + Math.sign(e.vx) * 20, this.fy(e.z) - e.y - 90, 6); this.debris(e.x, this.fy(e.z) - e.y - 90, 8, '#9aa'); this.freeze = 0.07; this.shake = 12; sfx('wall'); if (!this.room.train) this.jolt(e.x + Math.sign(e.vx) * 30, this.fy(e.z) - e.y - 90);
          e.vx = -Math.sign(e.vx) * 140; break;
        }
        // bodies flying through the crowd knock the others over
        if (Math.abs(e.vx) > 300) for (const o of this.enemies) if (o !== e && o.alive && o.st !== 'air' && o.st !== 'down' && o.st !== 'dying' && o.type !== 'boss' && Math.abs(o.x - e.x) < 46 && Math.abs(o.z - e.z) < 18 && e.y < 140) {
          this.hitEnemy(o, 12, e.vx * 0.8, 320, true, 'bowl'); e.vx *= 0.8; this.pin++; this.pinT = 1.4;
          if (this.pin === 3) { this.addTag('PINBALL!', 500); this.hero.spirit = Math.min(100, this.hero.spirit + (10) * SPIRIT_GAIN); sfx('burst'); this.light(o.x, this.fy(o.z) - 100, 260, [255, 210, 80], 0.8, 0.3); }
          else if (this.pin === 5) { this.addTag('MEGA PINBALL!', 1500); this.hero.spirit = Math.min(100, this.hero.spirit + (15) * SPIRIT_GAIN); sfx('burst'); }
          else if (this.pin < 3) this.addTag('HUMAN BOWLING', 30);
        }
        for (const p of this.props) if (!p.gone && Math.abs(p.x - e.x) < 40 && Math.abs(p.z - e.z) < 20 && e.y < 60 && Math.abs(e.vx) > 200) this.hitProp(p, 40, Math.sign(e.vx));
        if (e.y <= 0 && e.vy > 0) {
          e.y = 0;
          if (e.gb && e.gbKick) { e.gb = false; e.vy = -520; e.vx = e.gbKick * 900; e.spin = e.gbKick * 11; e.gbKick = 0; e.bounced = true; this.dust(e.x, e.z, 14); sfx('thud'); sfx('burst'); this.shake = Math.max(this.shake, 13); this.freeze = 0.06; this.addTag('LAUNCH!', 80); this.debris(e.x, this.fy(e.z), 8, '#888'); e.y = 1; }
          else if (e.gb) { e.gb = false; e.vy = -560; e.vx *= 0.3; this.dust(e.x, e.z, 10); sfx('thud'); this.shake = Math.max(this.shake, 9); this.addTag('GROUND BOUNCE', 40); this.debris(e.x, this.fy(e.z), 6, '#888'); e.y = 1; }
          else if (!e.bounced && e.vy > 500) { e.bounced = true; e.vy = -e.vy * 0.35; e.vx *= 0.5; this.dust(e.x, e.z, 8); sfx('thud'); this.shake = Math.max(this.shake, 5); }
          else { e.st = 'down'; e.t = 0; e.rot = 0; e.vx = Math.abs(e.vx) > 300 ? e.vx * 0.55 : 0; e.vz = 0; this.dust(e.x, e.z, 10); sfx('thud'); if (e.hp <= 0 && !e.vx) { this.startDying(e); } }
        }
        e.z = clamp(e.z, 0, e.y > 0 ? 100 : this.zTop(e.x));
        break;
      }
      case 'guard': {
        e.face = dx > 0 ? 1 : -1;
        // drops the guard after a moment; often swings straight back
        if (e.t > 0.7) { const close = Math.abs(dx) < d.reach && Math.abs(dz) < 16; if (close && Math.random() < 0.6) { e.st = 'wind'; e.t = 0; e.atkHit = false; e.mode = 0; sfx('growl'); } else { e.st = 'idle'; e.t = 0; e.cool = 0.3; } e.gp = Math.min(3, e.gp + 1); }
        break;
      }
      case 'wall': { if (e.t > 0) e.y = Math.max(0, e.y - 50 * dt); if (e.t > 0.28) { e.st = 'air'; e.t = 0; e.vy = 50; e.rot = 0; e.spin = 0; e.bounced = true; } break; }
      case 'down': { if (e.vx) { e.x += e.vx * dt; e.vx *= Math.pow(0.015, dt); if (Math.random() < 0.5) this.dust(e.x, e.z, 1); if (Math.abs(e.vx) < 40) { e.vx = 0; if (e.hp <= 0) { this.startDying(e); break; } } }
        if (e.t > 0.8) { if (e.hp <= 0) this.startDying(e); else { e.st = 'idle'; e.t = 0; e.cool = 0.6; e.otg = 0; e.scooped = false; } } break; }
      case 'held': { if (this.hero.hold !== e && this.hero.pile !== e) { e.st = 'hurt'; e.t = 0; e.vx = 0; } break; }
      case 'dying': {
        if (FLY.has(e.type)) flyFall(e, dt);
        if (e.type === 'boss' && bossSkin === 'conductor' && A.condDeath.frames.length >= 8) { this.condDeath(e, dt); break; }
        if (e.type === 'rival') { if (e.t > 1.8) e.gone = true; break; }
        { const t0 = e.t - dt; if (t0 < DIE_FALL && e.t >= DIE_FALL && e.y <= 0) { this.dust(e.x, e.z, 8); sfx('thud'); }
          if (t0 < DIE_ASH && e.t >= DIE_ASH) this.ash(e); if (e.t > DIE_ASH + DIE_FADE) e.gone = true; } break; }
      case 'leap': case 'land': case 'summon': case 'scream': case 'lever': case 'tired': case 'dgrab': case 'stuck': case 'xleap': case 'xwait': case 'xdive': case 'dragc': case 'xform': this.bossAI(e, dt); break;
    }
    if (e.st !== 'air' && e.st !== 'wall') e.x = e.st === 'enter' ? e.x : clamp(e.x, wallL - 40, wallR + 40);
    e.x = zone(e.x); e.z = clamp(e.z, 0, 100);
  }
  condDeath(e: Enemy, dt: number) {
    const t = e.t, t0 = t - dt, at = (k: number) => t0 < k && t >= k, fy = this.fy(e.z);
    if (t > 0.9 && t < 1.7) e.x -= e.face * 70 * dt;
    if (at(0.9)) { sfx('growl'); this.shake = 6; }
    if (at(1.7)) { sfx('thud'); sfx('clank'); this.shake = 10; this.dust(e.x, e.z, 6); }
    if (at(2.6)) { sfx('clank'); sfx('glass'); this.shake = 8; this.sparks(e.x + e.face * 70, fy - 110, 14, '#ffb040'); this.light(e.x + e.face * 70, fy - 110, 260, [255, 160, 60], 1.2, 0.4); }
    if (at(3.2)) { sfx('burn'); this.addTag('THE CLAW CRAWLS AWAY...', 0); }
    if (t > 3.2 && t < 4.9 && Math.random() < dt * 30) this.parts.push({ x: e.x + rnd(-60, 60), y: fy - rnd(10, 200), vx: rnd(-40, 40) - e.face * 60, vy: rnd(-160, -40), t: 0, life: rnd(0.6, 1.2), kind: 'puff', col: Math.random() < 0.5 ? '#ff6020' : '#3a2a2a', s: rnd(4, 10), r: 0, vr: 0 });
    const cx = this.crawlX(e);
    if (t > 3.2 && t < 5.0 && Math.floor(t * 8) !== Math.floor(t0 * 8)) { sfx('step'); this.sparks(cx, fy - 6, 1, '#ffb040'); }
    if (at(5.0)) { sfx('burn'); this.light(cx, fy - 20, 220, [255, 110, 30], 1.4, 0.8); }
    if (t > 5.0 && t < 5.8 && Math.random() < dt * 40) this.parts.push({ x: cx + rnd(-30, 30), y: fy - rnd(0, 40), vx: rnd(-30, 30), vy: rnd(-200, -60), t: 0, life: rnd(0.5, 1), kind: 'puff', col: Math.random() < 0.5 ? '#ff9030' : '#ffd060', s: rnd(3, 7), r: 0, vr: 0 });
    if (at(5.8)) { this.lightsT = 1.1; sfx('chime'); this.addTag('THE LAST TRAIN STOPS', 0); }
    if (t > 6.6) e.gone = true;
  }
  crawlX(e: Enemy) { return e.x + e.face * 60 - e.face * Math.max(0, Math.min(e.t, 5.0) - 3.2) * 110; }
  bossAI(e: Enemy, dt: number) {
    const h = this.hero, dx = h.x - e.x; if (e.st !== 'hold') e.face = dx > 0 ? 1 : -1;
    e.dgCd -= dt; e.lvCd -= dt;
    if (e.clawOff > 0) { e.clawOff -= dt; if (Math.random() < dt * 6) { this.puff(e.x + e.face * 70, this.fy(e.z) - 60); this.sparks(e.x + e.face * 70, this.fy(e.z) - 60, 1, '#ff9040'); } if (e.clawOff <= 0) { sfx('bossRoar'); sfx('clank'); this.addTag('THE CLAW KNITS BACK', 0); this.shake = 8; } }
    // three phases: the coat splits at two thirds, the face cracks open at one third
    const want = e.hp < e.max * 0.33 ? 2 : e.hp < e.max * 0.66 ? 1 : 0;
    if (want > e.phase && (e.st === 'idle' || e.st === 'walk' || e.st === 'tired')) {
      // the Conductor changes on screen first: the coat rips open, or the porcelain face cracks and burns
      if (bossSkin === 'conductor' && A.condXform.frames.length >= 8) { e.st = 'xform'; e.t = 0; e.xf = want; e.vx = 0; e.atkHit = false; this.freeze = 0.12; this.shake = 10; sfx('bossRoar'); this.light(e.x, this.fy(e.z) - 160, 420, want === 1 ? [190, 60, 255] : [255, 70, 20], 1.2, 0.6); return; }
      // v53: bosses with a react sheet are knocked flat first, get up, then change (the roar follows from idle)
      if (bossSkin !== 'conductor' && bossX() && e.kdPh < want && e.y < 5) { e.kdPh = want; e.st = 'down'; e.t = -0.7; e.vx = -e.face * 320; e.atkHit = true; this.shake = 14; this.freeze = 0.12; sfx('thud'); this.dust(e.x, e.z, 10); return; }
      this.bossPhase(e, want); return;
    }
    switch (e.st) {
      case 'idle': case 'walk': {
        e.cool -= dt * (this.darkT > 0 ? 1.7 : 1);
        const want = h.x - e.face * 170; const mx = want - e.x; const mz = h.z - e.z;
        if (e.st === 'walk' && bossSkin === 'conductor' && Math.random() < dt * 7) this.sparks(e.x + e.face * 105, this.fy(e.z) - 18, 2, '#ffb040');
        if (Math.abs(mx) > 20 || Math.abs(mz) > 8) { e.st = 'walk'; e.x += Math.sign(mx) * Math.min(Math.abs(mx), e.d.speed * (FIERCE.has(bossSkin) ? 1.3 : 1) * dt); e.z += Math.sign(mz) * Math.min(Math.abs(mz), 70 * dt); } else e.st = 'idle';
        if (e.cool <= 0) {
          const r = Math.random(), ph = e.phase, near = Math.abs(dx) < 250 && Math.abs(mz) < 22;
          const thralls = this.enemies.filter((o) => o.alive && o.type !== 'boss').length;
          // no claw: he can only kick and bite
          if (e.clawOff > 0 && near) { if (r < 0.6) { e.pat = 'swipe'; e.st = 'wind'; e.t = 0; e.atkHit = false; sfx('growl'); } else { e.st = 'dgrab'; e.t = 0.3; e.atkHit = false; } }
          else if (e.hp < e.max * 0.2 && e.dgCd <= 0 && near) { e.st = 'dgrab'; e.t = 0; e.atkHit = false; e.dgCd = 12; sfx('bossRoar'); this.addTag('!!', 0); }
          else if (this.rival && !e.away && this.rival.t > 1.2 && this.rival.t < this.rival.life - 3.4 && r < 0.7) { e.st = 'xleap'; e.t = 0; e.atkHit = false; sfx('jump'); sfx('bossRoar'); }
          // the Conductor hunts: from across the car he crouches, eyes blazing, then lunges claw-first
          else if (FIERCE.has(bossSkin) && Math.abs(dx) < 720 && Math.abs(mz) < 46 && (!near && r < 0.8 || near && r < 0.22)) { e.pat = 'lunge'; e.st = 'wind'; e.t = 0; e.atkHit = false; e.missed = true; e.vx = 0; sfx('growl'); sfx('warn'); }
          else if (near && r < (FIERCE.has(bossSkin) ? 0.7 : 0.45)) { if (NEWBOSS.has(bossSkin)) voice(bossSkin, 'atk', 0.5); else if (FIERCE.has(bossSkin)) sfx('warn'); e.pat = 'combo3'; e.st = 'wind'; e.t = 0; e.mode = 0; e.atkHit = false; e.swipe = -1; e.missed = true; sfx('growl'); }
          else if (r < 0.62) { e.st = 'scream'; e.t = 0; e.atkHit = false; }
          else if (ph >= 1 && e.lvCd <= 0 && r < 0.75 && !this.onRoof) { e.st = 'lever'; e.t = 0; e.atkHit = false; e.lvCd = 10; }
          else if (thralls < 2 && r < 0.86) { e.st = 'summon'; e.t = 0; sfx('summon'); }
          else { e.st = 'leap'; e.t = 0; e.tx = h.x; e.vy = -900; e.atkHit = false; sfx('jump'); }
          e.cool = [rnd(1.4, 2.1), rnd(1.0, 1.6), rnd(0.7, 1.2)][ph] * (FIERCE.has(bossSkin) ? 0.6 : 1);
          if (bossSkin === 'conductor') sfx('glint');
        }
        break;
      }
      case 'scream': {
        // he blows the whistle: a shrieking wave rolls along the floor both ways; jump it
        if (e.t > 0.6 && !e.atkHit) { e.atkHit = true; if (NEWBOSS.has(bossSkin)) voice(bossSkin, 'laugh'); else sfx('whistle'); this.shake = 8; for (const dir of [-1, 1]) this.waves.push({ x: e.x + dir * 50, z: e.z, dir, t: 0, hit: false }); this.light(e.x, this.fy(e.z) - 180, 300, [255, 60, 80], 1.2, 0.4); }
        if (e.t > 1.1) { e.st = 'tired'; e.t = 0; }
        break;
      }
      case 'lever': {
        // he hauls the brake: the whole cab lurches towards the front, everyone slides
        if (e.t > 0.5 && !e.atkHit) { e.atkHit = true; this.lurch = 0.9; this.lurchDir = h.x < e.x ? 1 : -1; this.shake = 16; if (bossSkin === 'conductor') { sfx('brake'); this.addTag('BRAKES!', 0); } else { sfx('slam'); sfx('rumble'); this.addTag('THE FLOOR HEAVES!', 0); this.dust(e.x, e.z, 16); this.light(e.x, this.fy(e.z) - 40, 320, BOSS_INFO[bossSkin].wave, 1.2, 0.4); } }
        if (e.t > 1.5) { e.st = 'idle'; e.t = 0; }
        break;
      }
      case 'tired': { if (e.t > 1.3) { e.st = 'idle'; e.t = 0; } break; }
      case 'dgrab': {
        // desperation: a red flash, then he lunges for Ren
        if (e.t < 0.55) { if (e.t < 0.05) this.rflash = 0.3; break; }
        e.x += e.face * 700 * dt;
        const touch = Math.abs(h.x - e.x) < 120 && Math.abs(h.z - e.z) < 24 && h.y < 60 && h.st !== 'knock' && h.st !== 'down' && h.st !== 'getup' && h.st !== 'cine' && h.inv <= 0;
        if (touch && !e.atkHit) { e.atkHit = true; if (this.tryParry(e)) break; if (h.hold) this.letGo(); e.st = 'hold'; e.t = 0; h.grabBy = e; h.mash = 0; h.face = -e.face; this.setH('grabbed'); h.x = e.x + e.face * 90; this.addTag('MASH TO BREAK FREE!', 0); sfx('bossRoar'); break; }
        if (e.t > 0.95) { e.st = 'tired'; e.t = 0; }
        break;
      }
      case 'hold': {
        e.face = h.x > e.x ? 1 : -1; h.x = e.x + e.face * 90;
        if (Math.floor(e.t / 0.4) !== Math.floor((e.t - dt) / 0.4)) { if (!this.god) h.hp -= 2; h.flash = 0.1; sfx('hurt'); this.shake = 4; }
        if (h.mash >= 12) { h.grabBy = null; this.setH('idle'); h.inv = 0.8; e.st = 'hurt'; e.t = -1.2; e.dizzy = 2.2; this.addTag('BREAK FREE', 200); this.stars(e.x, this.fy(e.z) - 220, 6); sfx('hitH'); this.shake = 10; if (e.hp < e.max * 0.25) { e.finT = FIN_BOSS; this.addTag('FINISH!', 0); sfx('warn'); } }
        else if (e.t > 2.4) {
          // too slow: hurled through the windscreen and out onto the tracks
          h.grabBy = null; e.st = 'idle'; e.t = 0; e.cool = 1.5; this.setH('knock'); h.vy = -560; h.vx = e.face * 900; h.y = 20; if (!this.god) h.hp = 0;
          this.wflash = 0.14; this.rflash = 0.5; this.shake = 22; this.freeze = 0.12; sfx(this.onRoof ? 'whoosh' : 'glass'); sfx('slam'); this.addTag(this.onRoof ? 'THROWN OFF THE TRAIN' : 'THROUGH THE WINDSCREEN', 0);
          for (let i = 0; i < 30; i++) this.parts.push({ x: h.x + e.face * 80, y: this.fy(h.z) - rnd(60, 220), vx: e.face * rnd(200, 700), vy: rnd(-400, 50), t: 0, life: 1.4, kind: 'glass', col: '#cfe8ff', s: rnd(3, 8), r: rnd(0, 6), vr: rnd(-14, 14), floor: this.fy(h.z) });
        }
        break;
      }
      case 'stuck': {
        // the claw is buried in the wall: he heaves at it, then tears it free with a roar
        if (Math.random() < 0.2) this.sparks(e.x + e.face * 150, this.fy(e.z) - 150, 1, '#ffb040');
        if (e.t > 2.0) { e.st = 'idle'; e.t = 0; e.cool = 0.5; sfx('bossRoar'); this.shake = 10; this.debris(e.x + e.face * 150, this.fy(e.z) - 150, 10, '#6a5a5a');
          if (Math.abs(h.x - e.x) < 140 && Math.abs(h.z - e.z) < 30) { h.vx = Math.sign(h.x - e.x || 1) * 400; this.hurtHero(4, Math.sign(h.x - e.x || 1), false); } }
        break;
      }
      case 'xleap': {
        // up and across onto the roof of the train running alongside
        const k = Math.min(1, e.t / 0.7); e.y = RIVAL_H * k + 170 * Math.sin(Math.PI * k);
        if (e.t >= 0.7) { e.away = true; e.st = 'xwait'; e.t = 0; this.shake = 8; sfx('slam'); this.addTag('HE JUMPED ACROSS!', 0); }
        break;
      }
      case 'xwait': {
        // he paces the other roof, matching Ren, then marks a spot and dives
        e.y = RIVAL_H; e.x += clamp(h.x - e.x, -180 * dt, 180 * dt);
        if (e.t < 1.5) { e.diveX = h.x; e.diveZ = h.z; }
        if (e.t > 1.0 && e.t - dt <= 1.0) { sfx('warn'); this.addTag('INCOMING!', 0); }
        if (e.t > 2.2 || !this.rival) { e.st = 'xdive'; e.t = 0; e.tx = e.x; e.away = false; sfx('bossRoar'); }
        break;
      }
      case 'xdive': {
        const k = Math.min(1, e.t / 0.45); e.x = e.tx + (e.diveX - e.tx) * k; e.z += (e.diveZ - e.z) * Math.min(1, dt * 10); e.y = RIVAL_H * (1 - k * k);
        if (k >= 1) { e.y = 0; e.st = 'land'; e.t = 0; this.shake = 22; this.freeze = 0.08; sfx('slam'); this.dust(e.x, e.z, 20);
          this.parts.push({ x: e.x, y: this.fy(e.z), vx: 0, vy: 0, t: 0, life: 0.5, kind: 'ring', col: '#ff3040', s: 280, r: 0, vr: 0 }); this.light(e.x, this.fy(e.z) - 20, 420, [255, 50, 40], 1.4, 0.4);
          if (Math.abs(h.x - e.x) < 150 && Math.abs(h.z - e.z) < 34 && h.y < 40) this.hurtHero(18, Math.sign(h.x - e.x || 1), true); }
        break;
      }
      case 'dragc': break;
      case 'xform': {
        e.vx = 0; const k = Math.min(3, Math.floor(e.t / 0.27)), pk = Math.min(3, Math.floor((e.t - dt) / 0.27));
        if (k !== pk) {
          const top = this.fy(e.z) - 150; this.shake = 6 + k * 4;
          if (e.xf === 1) { sfx(k === 1 ? 'hitH' : 'growl'); for (let n = 0; n < 8; n++) this.parts.push({ x: e.x + rnd(-60, 60), y: top + rnd(-60, 80), vx: rnd(-420, 420), vy: rnd(-500, -80), t: 0, life: 1.2, kind: 'debris', col: n % 2 ? '#2a1a2a' : '#7a2aa0', s: rnd(4, 10), r: rnd(0, 6), vr: rnd(-12, 12), floor: this.fy(e.z) }); }
          else { sfx(k === 1 ? 'glass' : 'hitH'); for (let n = 0; n < 8; n++) this.parts.push({ x: e.x + e.face * 10 + rnd(-20, 20), y: top - 70 + rnd(-20, 20), vx: rnd(-380, 380), vy: rnd(-520, -120), t: 0, life: 1.1, kind: 'glass', col: n % 2 ? '#f0ece0' : '#ff6020', s: rnd(3, 8), r: rnd(0, 6), vr: rnd(-14, 14), floor: this.fy(e.z) }); }
          this.light(e.x, top, 300, e.xf === 1 ? [190, 60, 255] : [255, 80, 20], 0.8, 0.4);
        }
        if (e.t >= 1.1) { e.st = 'idle'; e.t = 0; this.bossPhase(e, e.xf); }
        break;
      }
      case 'leap': {
        e.vy += GRAV * dt; e.y -= e.vy * dt; e.x += (e.tx - e.x) * Math.min(1, dt * 2.2);
        if (e.y <= 0 && e.vy > 0) { e.y = 0; e.st = 'land'; e.t = 0; this.shake = 18; this.freeze = 0.06; sfx('slam'); this.dust(e.x, e.z, 18);
          this.parts.push({ x: e.x, y: this.fy(e.z), vx: 0, vy: 0, t: 0, life: 0.5, kind: 'ring', col: '#ff3040', s: 260, r: 0, vr: 0 });
          this.light(e.x, this.fy(e.z) - 20, 420, [255, 50, 40], 1.4, 0.4);
          if (Math.abs(h.x - e.x) < 230 && Math.abs(h.z - e.z) < 60 && h.y < 30) this.hurtHero(16, Math.sign(h.x - e.x || 1), true);
        }
        break;
      }
      case 'land': if (e.t > 0.45) { e.st = 'tired'; e.t = 0.3; } break;
      case 'summon': {
        if (e.t > 0.5 && !e.atkHit) { e.atkHit = true; this.light(e.x, this.fy(e.z) - 200, 400, [255, 30, 40], 1.5, 0.6);
          const n = this.enemies.filter((o) => o.alive && o.type !== 'boss').length;
          // thralls with jobs: a bloater spits from the back, a brute stands guard in front of him
          const mi = BOSS_INFO[bossSkin].minions;
          if (n < 3) { this.spawn({ type: mi[0][0], side: 'L', name: mi[0][1], gun: mi[0][0] === 'cop' }); if (!this.enemies.some((o) => o.guardian && o.alive)) this.spawn({ type: mi[1][0], side: 'R', name: mi[1][1] }); else this.spawn({ type: mi[2][0], side: 'R', name: mi[2][1] }); } }
        if (e.t > 1.0) { e.st = 'idle'; e.t = 0; }
        break;
      }
    }
  }

  // ---------- roof beams (duck!) ----------
  updateBeams(dt: number) {
    if (this.locked || this.fadeDir) { /* beams keep coming while fighting too */ }
    this.beamT -= dt;
    if (this.beamT <= 0 && this.beamX < 0) { this.beamX = this.cam + W + 300; this.beamT = rnd(4.5, 7); sfx('warn'); }
    if (this.beamX >= 0) {
      this.beamX -= 1300 * dt;
      const h = this.hero;
      if (Math.abs(this.beamX - h.x) < 30 && h.st !== 'duck' && h.st !== 'down' && h.st !== 'knock' && h.y < 120) { this.hurtHero(14, -1, true); this.stars(h.x, this.fy(h.z) - 160, 5); }
      for (const e of this.enemies) if (e.alive && e.type !== 'boss' && Math.abs(this.beamX - e.x) < 30 && e.st !== 'down' && e.st !== 'dying') { this.hitEnemy(e, 25, -500, 300, true, 'beam'); this.addTag('LOW BRIDGE', 40); }
      if (this.beamX < this.cam - 300) this.beamX = -1;
    }
  }

  // ---------- items & particles ----------
  updateItems(dt: number) {
    for (const it of this.items) {
      it.t += dt; if (it.y > 0 || it.vy < 0) { it.vy += GRAV * 0.9 * dt; it.y -= it.vy * dt; it.x += it.vx * dt; it.spin += dt * 16;
        if (it.kind === 'rifle' || it.kind === 'pistol') if (Math.random() < 0.7) this.parts.push({ x: it.x, y: this.fy(it.z) - it.y - 12, vx: 0, vy: 0, t: 0, life: 0.3, kind: 'spark', col: '#ff9a30', s: 5, r: 0, vr: 0 });
        if (it.y <= 0) { it.y = 0; it.vy = 0; it.vx = 0; sfx('clank'); if (it.t < -50) it.gone = true; } }
    }
    this.items = this.items.filter((i) => !i.gone);
  }
  // green bile: drops that fly and splat into glowing puddle stains
  bile(x: number, y: number, n: number, floor: number) {
    for (let i = 0; i < n; i++) this.parts.push({ x: x + rnd(-8, 8), y: y + rnd(-8, 8), vx: rnd(-420, 420), vy: -rnd(80, 520), t: 0, life: 2.5, kind: 'gore', col: Math.random() < 0.6 ? '#7acc1a' : '#c8ff50', s: rnd(4, 10), r: 0, vr: 0, floor: floor + rnd(-6, 10) });
    if (n > 20) { this.light(x, y, 260, [150, 255, 60], 0.9, 0.35); for (let i = 0; i < 14; i++) this.parts.push({ x, y, vx: rnd(-200, 200), vy: rnd(-200, 60), t: 0, life: 0.7, kind: 'puff', col: '#9adf3a', s: rnd(10, 22), r: 0, vr: 0 }); }
  }
  updateGlobs(dt: number) {
    const h = this.hero;
    for (const g of this.globs) {
      g.t += dt; g.x += g.vx * dt; g.z += g.vz * dt; g.vy += GRAV * dt; g.y -= g.vy * dt;
      this.parts.push({ x: g.x, y: this.fy(g.z) - g.y, vx: rnd(-30, 30), vy: rnd(-20, 40), t: 0, life: 0.4, kind: 'puff', col: '#9adf3a', s: rnd(5, 8), r: 0, vr: 0 });
      if (Math.random() < 0.35) this.parts.push({ x: g.x + rnd(-6, 6), y: this.fy(g.z) - g.y + 8, vx: g.vx * 0.2, vy: 40, t: 0, life: 2, kind: 'gore', col: '#7acc1a', s: rnd(3, 5), r: 0, vr: 0, floor: this.fy(g.z) });
      if (g.y > 40 && Math.abs(g.x - h.x) < 34 && Math.abs(g.z - h.z) < 18 && Math.abs(g.y - (h.y + 110)) < 90 && h.inv <= 0) { this.hurtHero(10, Math.sign(g.vx || 1), false); g.t = 99; }
      if (g.y <= 0) { g.t = 99; this.acid.push({ x: g.x, z: g.z, t: 0, tick: 0 }); sfx('burn'); this.bile(g.x, this.fy(g.z) - 6, 12, this.fy(g.z)); for (let i = 0; i < 14; i++) this.parts.push({ x: g.x, y: this.fy(g.z), vx: rnd(-160, 160), vy: rnd(-260, -80), t: 0, life: 0.5, kind: 'spark', col: '#b8ff40', s: 3, r: 0, vr: 0 }); }
    }
    this.globs = this.globs.filter((g) => g.t < 5);
    // bile puddles burn whoever stands in them for a few seconds
    for (const a of this.acid) { a.t += dt; a.tick -= dt;
      if (a.tick <= 0 && h.y < 10 && Math.abs(h.x - a.x) < 60 && Math.abs(h.z - a.z) < 14 && h.inv <= 0 && h.st !== 'dead') { a.tick = 0.5; if (!this.god) h.hp -= 3; this.damageTaken += 3; h.flash = 0.1; sfx('hurt'); } }
    this.acid = this.acid.filter((a) => a.t < 4);
  }
  updateBolts(dt: number) {
    for (const b of this.bolts) {
      b.t += dt; b.x += b.dir * (b.kyo ? 1250 : 760) * dt;
      if (b.kyo) { if (Math.random() < 0.7) this.parts.push({ x: b.x - b.dir * rnd(10, 40), y: this.fy(b.z) - b.y + rnd(-6, 6), vx: -b.dir * rnd(20, 80), vy: rnd(-30, 30), t: 0, life: rnd(0.15, 0.3), kind: 'puff', col: Math.random() < 0.6 ? '#ff2a50' : '#ffd0b0', s: rnd(3, 6), r: 0, vr: 0 }); this.light(b.x, this.fy(b.z) - b.y, 180, [255, 50, 80], 0.9, 0.05); }
      else if (Math.random() < 0.8) this.parts.push({ x: b.x - b.dir * rnd(0, 20), y: this.fy(b.z) - b.y + rnd(-14, 14), vx: -b.dir * rnd(40, 120), vy: rnd(-40, 40), t: 0, life: rnd(0.2, 0.4), kind: 'puff', col: Math.random() < 0.5 ? '#c040ff' : '#ff3070', s: rnd(5, 10), r: 0, vr: 0 });
      if (!b.kyo) this.light(b.x, this.fy(b.z) - b.y, 220, [200, 50, 255], 0.9, 0.06);
      for (const e of this.enemies) {
        if (!e.alive || e.st === 'dying' || b.hit.has(e) || Math.abs(e.z - b.z) > 24 || Math.abs(e.x - b.x) > 50 || e.y > 220) continue;
        b.hit.add(e); e.burnT = 0.15; this.hitEnemy(e, e.type === 'boss' ? 22 : 16, b.dir * 560, 300, true, 'blast'); this.addTag(b.kyo ? 'SPIRIT ROUND' : 'DEMON BOLT', 30); if (b.kyo) { sfx('seal'); this.parts.push({ x: e.x, y: this.fy(e.z) - 120, vx: 0, vy: 0, t: 0, life: 0.35, kind: 'ring', col: '#ff3050', s: 90, r: 0, vr: 0 }); }
      }
      for (const pr of this.props) if (!pr.gone && Math.abs(pr.z - b.z) < 22 && Math.abs(pr.x - b.x) < 40) this.hitProp(pr, 40, b.dir);
    }
    this.bolts = this.bolts.filter((b) => b.t < (b.kyo ? 0.8 : 1.1) && b.hit.size < 3);
  }
  updateParts(dt: number) {
    for (const b of this.booms) b.t += dt; this.booms = this.booms.filter((b) => b.t < 0.6);
    for (const p of this.parts) {
      p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt;
      if (p.kind === 'debris' || p.kind === 'shell' || p.kind === 'glass') { p.vy += 1500 * dt; if (p.floor && p.y > p.floor) { p.y = p.floor; p.vy *= -0.3; p.vx *= 0.6; p.vr *= 0.5; } }
      else if (p.kind === 'ash') { p.vy -= 60 * dt; p.vx *= 0.98; }
      else if (p.kind === 'claw') p.vy += 1500 * dt;
      else if (p.kind === 'drop') { p.vy += 1400 * dt; if (p.floor && p.y > p.floor) p.t = p.life; }
      else if (p.kind === 'steam') { p.vx *= 0.995; p.vy *= 0.995; }
      else if (p.kind === 'puff' || p.kind === 'dust') { p.vx *= 0.92; p.vy *= 0.92; }
      else if (p.kind === 'charmfly') { p.vx *= 0.95; p.vy *= 0.95; p.r += p.vr * dt; }
      else if (p.kind === 'star') { p.vy += 500 * dt; p.vx *= 0.95; }
      else if (p.kind === 'aura') { p.vx += Math.sin(p.t * 9 + p.r) * 40 * dt; p.vy *= 0.985; }
      else if (p.kind === 'hspark') { const f = Math.pow(0.004, dt); p.vx *= f; p.vy = p.vy * f + 900 * dt; }
      else if (p.kind === 'spike') { p.x -= p.vx * dt; p.y -= p.vy * dt; }
      else if (p.kind === 'gore' || p.kind === 'gib') {
        p.vy += 1700 * dt;
        if (p.floor && p.y > p.floor) {
          if (p.kind === 'gore') { p.t = p.life; if (this.parts.length < 420) this.parts.push({ x: p.x, y: p.floor, vx: 0, vy: 0, t: 0, life: 6, kind: 'splat', col: p.col, s: p.s * rnd(1.4, 2.6), r: 0, vr: 0 }); }
          else { p.y = p.floor; p.vy *= -0.25; p.vx *= 0.5; p.vr *= 0.4; }
        }
      }
    }
    this.parts = this.parts.filter((p) => p.t < p.life);
  }
  stars(x: number, y: number, n: number, force = false) {
    // Philip 6 Dec: the gold hit stars are an option (HIT STARS, off by default); dizzy stars always show
    if (S.hitStars || force) for (let i = 0; i < n; i++) { const a = rnd(0, Math.PI * 2), s = rnd(140, 320); this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 80, t: 0, life: rnd(0.25, 0.45), kind: 'star', col: i % 3 ? '#ffd23a' : '#ffb020', s: rnd(5, 9), r: rnd(0, 6), vr: rnd(-14, 14) }); }
    this.sparks(x, y, n, '#ff8a20');
  }
  // Philip 6 Dec: white hit sparks (Fallen City Brawl look): bright white streaks that spray from the contact point
  // along the blow, slow down and fall, plus a quick white starburst on the hit itself. Heavies throw more and longer.
  hitSparks(x: number, y: number, dir: number, heavy: boolean) {
    this.parts.push({ x, y, vx: 0, vy: 0, t: 0, life: heavy ? 0.11 : 0.08, kind: 'hburst', col: '#ffffff', s: heavy ? 46 : 30, r: rnd(0, 1.5), vr: 0 });
    const n = heavy ? 14 : 8;
    for (let i = 0; i < n; i++) { const back = i < n * 0.25, a = (dir > 0 ? 0 : Math.PI) + (back ? Math.PI : 0) + rnd(-0.85, 0.85), sp = rnd(380, heavy ? 1100 : 820) * (back ? 0.5 : 1);
      const off = rnd(8, 26); this.parts.push({ x: x + Math.cos(a) * off, y: y + Math.sin(a) * off, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - rnd(0, 160), t: 0, life: rnd(0.16, heavy ? 0.34 : 0.26), kind: 'hspark', col: '#ffffff', s: rnd(2, heavy ? 4 : 3), r: 0, vr: 0 }); }
  }
  swingSparks(m: Move, dt: number) {
    const h = this.hero, k = clamp((h.t - m.start + 0.03) / (m.act + 0.08), 0, 1);
    const hy = m.arc === 'up' ? 190 - 60 * (1 - k) : m.arc === 'down' || m.arc === 'low' || m.name === 'stomp' ? 60 + 50 * (1 - k) : m.leg ? 110 : 150;
    const tx = h.x + h.face * (30 + (m.reach > 0 ? Math.min(m.reach, 140) : 90) * (0.35 + 0.65 * k)), ty = this.fy(h.z) - h.y - hy;
    const n = Math.random() < dt * (m.heavy ? 90 : 55) ? (m.heavy ? 2 : 1) : 0;
    for (let q = 0; q < n; q++) { const a = (h.face > 0 ? Math.PI : 0) + rnd(-0.5, 0.5) + (m.arc === 'up' ? (h.face > 0 ? 0.7 : -0.7) : m.arc === 'down' ? (h.face > 0 ? -0.7 : 0.7) : 0), sp = rnd(160, 420);
      this.parts.push({ x: tx + rnd(-10, 10), y: ty + rnd(-10, 10), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - rnd(0, 80), t: 0, life: rnd(0.1, 0.2), kind: 'hspark', col: '#ffffff', s: rnd(1.2, m.heavy ? 2.4 : 1.8), r: 0, vr: 0 }); }
  }
  // aura: pale flecks drift up off the hero while a fight is on, thicker as spirit fills (Philip 6 Dec)
  aura(dt: number) {
    const h = this.hero; if (h.st === 'dead' || h.st === 'cine' || h.st === 'down') return;
    const fighting = h.st === 'atk' || h.chainT > 0 || h.st === 'hurt' || this.enemies.some((e) => e.alive && Math.abs(e.x - h.x) < 420 && e.st !== 'enter');
    if (!fighting) return;
    const kyo = HERO.id === 'kyoko', rate = 16 + 26 * (h.spirit / 100) + (h.st === 'atk' ? 14 : 0);
    let n = Math.floor(rate * dt + Math.random() * 1); if (Math.random() > rate * dt % 1) n = Math.floor(rate * dt);
    for (let q = 0; q < n; q++) { const side = rnd(-1, 1), top = this.fy(h.z) - h.y;
      this.parts.push({ x: h.x + side * 34 - h.face * 6, y: top - rnd(20, 175), vx: side * rnd(4, 26), vy: -rnd(60, 170), t: 0, life: rnd(0.45, 0.9), kind: 'aura', col: q % 3 === 0 ? '#ffffff' : kyo ? '#ffc4d4' : '#d8c0ff', s: rnd(2.2, 4.2), r: rnd(0, 6), vr: 0 }); }
  }
  // sparks burst from the contact point; given a direction they fly on along the blow (a 70-degree fan), not all round
  sparks(x: number, y: number, n: number, col: string, dir = 0) { for (let i = 0; i < n; i++) { const a = dir ? (dir > 0 ? 0 : Math.PI) + rnd(-0.6, 0.6) : rnd(0, Math.PI * 2), s = rnd(200, 520) * (dir ? 1.3 : 1); this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 0, life: rnd(0.08, 0.18), kind: 'spark', col, s: rnd(2, 3), r: 0, vr: 0 }); } }
  puff(x: number, y: number) { for (let i = 0; i < 4; i++) this.parts.push({ x: x + rnd(-8, 8), y: y + rnd(-8, 8), vx: rnd(-120, 120), vy: rnd(-120, 60), t: 0, life: rnd(0.18, 0.3), kind: 'puff', col: i % 2 ? '#ff9a30' : '#ffcf50', s: rnd(5, 9), r: 0, vr: 0 }); }
  dust(x: number, z: number, n: number) { const y = this.fy(z); for (let i = 0; i < n; i++) this.parts.push({ x: x + rnd(-30, 30), y: y - rnd(0, 10), vx: rnd(-140, 140), vy: rnd(-60, -10), t: 0, life: rnd(0.3, 0.6), kind: 'dust', col: '#8a7a70', s: rnd(8, 16), r: 0, vr: 0 }); }
  debris(x: number, y: number, n: number, col: string) { for (let i = 0; i < n; i++) this.parts.push({ x, y, vx: rnd(-260, 260), vy: rnd(-460, -120), t: 0, life: rnd(0.5, 1), kind: 'debris', col, s: rnd(3, 7), r: rnd(0, 6), vr: rnd(-18, 18), floor: y + rnd(20, 50) }); }
  // a painted explosion at world x, screen-floor y
  boom(x: number, y: number, s = 1) { this.booms.push({ x, y, t: 0, s }); if (this.booms.length > 8) this.booms.shift(); }
  // the white body crumbles: pale ash lifting off where it lies (along the floor, as the body is flat on its back)
  // v63 finisher deaths by type (fired as the body catches fire)
  finDeath(e: Enemy, cx: number, chest: number, fl: number, dir: number) {
    if (FIN_POP.has(e.type)) { this.bile(cx, chest, 90, fl); this.boom(cx, chest + 40, 1.1); this.shake = Math.max(this.shake, 14); this.addTag('POP!', 0); }
    else if (FIN_STONE.has(e.type)) { sfx('thud'); sfx('clank'); this.dust(e.x, e.z, 16); this.shake = Math.max(this.shake, 14); this.addTag('SHATTERED', 0);
      for (let i = 0; i < 34; i++) this.parts.push({ x: cx + rnd(-50, 50), y: fl - rnd(20, 230), vx: rnd(-420, 420), vy: -rnd(160, 620), t: 0, life: 1.8, kind: 'debris', col: i % 3 === 0 ? '#8a8490' : i % 3 === 1 ? '#5a5260' : '#2e2830', s: rnd(7, 18), r: rnd(0, 6), vr: rnd(-12, 12), floor: fl + rnd(-6, 6) }); }
    else if (FIN_CUT.has(e.type)) { e.cutT = this.fin?.t ?? 0; sfx('blade'); sfx('hitH'); this.freeze = Math.max(this.freeze, 0.08); this.addTag('CUT IN TWO', 0);
      this.gore(cx, chest + 10, 30, dir, 1, 0.6, fl); this.gore(cx, chest + 10, 16, -dir, 0.6, 0.4, fl); }
    else if (FIN_SPRAY.has(e.type)) { this.addTag('BURST', 0); for (let i = 0; i < 40; i++) { const a = rnd(0, Math.PI * 2); this.parts.push({ x: cx, y: chest, vx: Math.cos(a) * rnd(120, 460), vy: Math.sin(a) * rnd(80, 380) - 160, t: 0, life: rnd(0.4, 0.8), kind: 'puff', col: i % 2 ? '#9fd8ff' : '#3a7ab0', s: rnd(4, 9), r: 0, vr: 0 }); } }
  }
  // v63 delayed kill: everyone an Ultimate killed freezes in place, glowing, for a beat, then they all burst at once
  doomStart() {
    const kyo = HERO.id === 'kyoko'; let n = 0;
    for (const e of this.enemies) { if (e.ultMark && e.hp <= 0 && e.type !== 'boss' && e.type !== 'rival' && !e.gone && e.st !== 'fin') { e.doom = true; n++; } e.ultMark = false; }
    if (n) { this.doomT = DOOM_T; this.stampKyo = kyo; }
    // the scorched floor where the Ultimate landed
    const h = this.hero; this.scorch.push({ x: h.x, z: h.z, t: 0, s: 1.3, v: Math.floor(Math.random() * 4) });
    for (const e of this.enemies) if (e.doom) this.scorch.push({ x: e.x, z: e.z, t: 0, s: 0.8, v: Math.floor(Math.random() * 4) });
    if (this.scorch.length > 10) this.scorch.splice(0, this.scorch.length - 10);
  }
  doomBurst() {
    const kyo = HERO.id === 'kyoko'; let n = 0;
    for (const e of this.enemies) { if (!e.doom) continue; e.doom = false; n++; const fl = this.fy(e.z), y = fl - e.y - 110;
      this.boom(e.x, y + 60, e.type === 'brute' ? 1.3 : 1); this.gore(e.x, y, 24, Math.sign(e.x - this.hero.x) || 1, 1, 0.9, fl); this.light(e.x, y, 260, heroCol(kyo), 0.9, 0.5);
      if (e.st !== 'dying') this.startDying(e); e.t = Math.max(e.t, DIE_ASH); this.ash(e); }
    if (n) { this.shake = Math.max(this.shake, 24); this.freeze = Math.max(this.freeze, 0.1); this.wflash = 0.14; this.negT = NEG_T; sfx('burst'); sfx('boom'); sfx('slam'); }
  }
  ash(e: Enemy) {
    const y = this.fy(e.z), big = e.type === 'brute' || e.type === 'boss' ? 2 : 1, flat = e.type !== 'boss';
    for (let i = 0; i < 30 * big; i++) this.parts.push({ x: e.x + (flat ? rnd(-90, 90) : rnd(-40, 40)) * big, y: y - (flat ? rnd(4, 50) : rnd(10, 180)) * big, vx: rnd(-50, 50), vy: rnd(-110, -20), t: 0, life: rnd(0.8, 1.8), kind: 'ash', col: i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? '#c9c9cf' : '#8a8a92', s: rnd(2, 7), r: rnd(0, 6), vr: rnd(-4, 4) });
    this.light(e.x, y - 40, 200, [230, 235, 255], 0.6, 0.4); sfx('whoosh');
  }
  light(x: number, y: number, r: number, col: [number, number, number], i: number, life: number) { this.lights.push({ x, y, r, col, i, t: 0, life }); }
  addCombo(n: number) { this.combo += n; this.hitsTotal += n; this.comboT = 2.4; this.comboBest = Math.max(this.comboBest, this.combo); this.score += 10 * n * (1 + Math.floor(this.combo / 25)); }
  addTag(text: string, pts: number) { this.score += pts; const t = pts ? text + ' +' + pts : text; const ex = this.tags.find((x) => x.text === t); if (ex) ex.t = 1.6; else this.tags.unshift({ text: t, t: 1.6 }); this.tags.length = Math.min(this.tags.length, 3); }
  tag(text: string) { this.tags.unshift({ text, t: 1.6 }); this.tags.length = Math.min(this.tags.length, 3); }

  // =================== drawing ===================
  draw(c: CanvasRenderingContext2D) {
    if (this.coop) this.as(this.sup || this.fin || this.drag ? this.lead : 0);
    const r = this.room, cam = Math.round(this.cam - this.shakeX - this.camKick);
    c.save(); c.translate(0, Math.round(this.shakeY));
    // the carriage rolls gently as the train sways
    if (r.train && S.shake) { const roll = sway(this.time) * 0.0045; c.translate(W / 2, H * 0.8); c.rotate(roll); c.scale(1.012, 1.012); c.translate(-W / 2, -H * 0.8); }
    // finisher: the camera pushes in on the two of them
    if (this.finZoom > 0.01) { const f = this.fin, fx = f ? (f.e.x + this.hero.x) / 2 - cam : W / 2, fy2 = f ? this.fy(f.e.z) - 110 : H / 2, z = 1 + (f?.qte ? 0.5 : 0.2) * this.finZoom; c.translate(fx, fy2); c.scale(z, z); c.translate(-fx, -fy2); }
    if (this.koT > 0 && this.koE) { const e = this.koE, k = Math.min(1, (KO_LEN - this.koT) * 10, this.koT * 2.5), kx = clamp(e.x - cam, 200, W - 200), ky = this.fy(e.z) - 120, z = 1 + 0.12 * k; c.translate(kx, ky); c.scale(z, z); c.translate(-kx, -ky); }
    // v63 Ultimate camera: a slow push-in on the hero during the cut-in, then a whip back out as it lands
    if (this.sup) { const sp = this.sup, hx = clamp(this.hero.x - cam, 160, W - 160), hy = this.fy(this.hero.z) - 130;
      const k = !sp.go ? ease(Math.min(1, sp.t / 1.05)) : sp.a < 0.28 ? Math.pow(1 - sp.a / 0.28, 2) : 0;
      if (k > 0.001) { const z = 1 + 0.16 * k, px = (W / 2 - hx) * 0.35 * k; c.translate(hx + px, hy); c.scale(z, z); c.translate(-hx, -hy); } }
    this.drawBg(c, cam);
    if (this.gapX) this.drawGap(c, cam);
    drawSetsBack(this, c, cam);
    if (this.inkK > 0) inkWash(c, this.inkK);
    for (const q of this.scorch) this.drawScorch(c, q, cam);
    if (this.rival) this.drawRival(c);
    for (const e of this.enemies) if (e.away) this.drawEnemy(c, e, cam);
    // where he's going to land: a red mark on the roof that follows Ren, then locks
    for (const e of this.enemies) if (e.st === 'xwait' && e.t > 1.0 || e.st === 'xdive') { const x = e.diveX - cam, yy = this.fy(e.diveZ), pu = 1 + 0.15 * Math.sin(this.time * 20), lk = e.st === 'xdive' || e.t > 1.5;
      c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = lk ? 'rgba(255,40,40,0.95)' : 'rgba(255,120,60,0.7)'; c.lineWidth = 4; c.beginPath(); c.ellipse(x, yy, 120 * pu, 26 * pu, 0, 0, 7); c.stroke();
      c.fillStyle = 'rgba(255,30,30,0.18)'; c.beginPath(); c.ellipse(x, yy, 120 * pu, 26 * pu, 0, 0, 7); c.fill(); c.restore(); }
    // floor decals (cracks)
    for (const p of this.parts) if (p.kind === 'crack' || p.kind === 'splat') this.drawPart(c, p, cam);
    for (const a of this.acid) { const x = a.x - cam, y = this.fy(a.z), k = Math.min(1, a.t * 6) * Math.min(1, (4 - a.t) * 2);
      if (IMG.fx_bile?.naturalWidth) { const gw = Math.min(1, a.t * 5); c.save(); c.translate(x, y + 12); c.scale(0.5 + 0.5 * gw, 1); drawFx(c, 'fx_bile', 4 + (Math.floor(this.time * 7 + a.x * 0.013) % 4), 0, 0, 70, 0.92 * k, undefined, (a.x | 0) % 2 === 0, true); c.restore(); if (Math.random() < 0.15) this.parts.push({ x: a.x + rnd(-44, 44), y: y - 4, vx: 0, vy: -rnd(30, 80), t: 0, life: 0.7, kind: 'puff', col: '#8adf3a', s: rnd(4, 7), r: 0, vr: 0 }); continue; }
      c.save(); c.globalAlpha = 0.75 * k; c.fillStyle = '#5a8a10'; c.beginPath(); c.ellipse(x, y, 60, 14, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(x + 30, y + 2, 22, 6, 0, 0, 7); c.ellipse(x - 34, y - 1, 18, 5, 0, 0, 7); c.fill(); c.globalCompositeOperation = 'lighter'; c.fillStyle = `rgba(170,255,60,${0.25 + 0.15 * Math.sin(this.time * 12 + a.x)})`; c.beginPath(); c.ellipse(x, y, 46, 9, 0, 0, 7); c.fill(); c.restore(); if (Math.random() < 0.3) this.parts.push({ x: a.x + rnd(-44, 44), y: y - 4, vx: 0, vy: -rnd(30, 80), t: 0, life: 0.7, kind: 'puff', col: '#8adf3a', s: rnd(4, 7), r: 0, vr: 0 }); }
    if (r.train) { this.tfx.cam = cam; drawCans(c, this.tfx, (z) => this.fy(z)); }
    if (this.panel) this.drawPanel(c, cam);
    if (!r.roof) { this.drawReflections(c, cam); if (this.coop) this.as(this.sup || this.fin || this.drag ? this.lead : 0); }
    // shadows
    c.fillStyle = 'rgba(0,0,0,0.45)';
    const ents: { y: number; f: () => void }[] = [];
    const h = this.hero;
    const shadow = (x: number, z: number, w: number) => { c.beginPath(); c.ellipse(x - cam, this.fy(z), w, w * 0.22, 0, 0, Math.PI * 2); c.fill(); };
    shadow(h.x, h.z, 46); if (this.coop) for (const q of this.heroes) if (q !== h && q.st !== 'dead') shadow(q.x, q.z, 46);
    for (const e of this.enemies) if (!e.away && !(e.y > 120 && (e.st === 'xleap' || e.st === 'xdive'))) shadow(e.x, e.z, e.type === 'boss' ? 90 : e.type === 'brute' ? 60 : 44);
    for (const p of this.props) if (!p.gone) shadow(p.x, p.z, 40);
    for (const it of this.items) shadow(it.x, it.z, 18);
    this.drawCastShadows(c, cam); if (this.coop) this.as(this.sup || this.fin || this.drag ? this.lead : 0); c.fillStyle = 'rgba(0,0,0,0.45)';
    if (this.coop) this.heroes.forEach((q, i) => { if (q.st !== 'dead') ents.push({ y: this.fy(q.z), f: () => { this.as(i); this.drawHero(c, cam); this.coopTag(c, cam, i); } }); });
    else ents.push({ y: this.fy(h.z), f: () => this.drawHero(c, cam) });
    { const pz = this.allyPose(), al = this.ally; if (pz && al) { const pa = hv() === 'kyo' ? A.rivalRen : A.rivalKyo, [px, py, pf] = pz; ents.push({ y: this.fy(al.z), f: () => { const fy = this.fy(al.z); c.save(); c.globalAlpha = 0.35; c.fillStyle = '#000'; c.beginPath(); c.ellipse(px - cam, fy, 46, 10, 0, 0, 7); c.fill(); c.restore(); this.sprite(c, pa, pa.frames[pf] ? pf : 0, px - cam, fy - py, al.t < 0.8 ? al.s < 0 : al.s > 0, { tint: hv() === 'kyo' ? '#a050ff' : '#ff3060', tintA: 0.12 }); } }); } }
    for (const e of this.enemies) if (!e.away) ents.push({ y: this.fy(e.z) + (e.st === 'dying' ? 0.1 : 0), f: () => this.drawEnemy(c, e, cam) });
    for (const p of this.props) if (!p.gone) ents.push({ y: this.fy(p.z), f: () => this.drawProp(c, p, cam) });
      else if (p.kind === 'crate' && A.props.frames[7]) ents.push({ y: this.fy(p.z) - 1, f: () => this.sprite(c, A.props, 7, p.x - cam, this.fy(p.z), true) });
    for (const it of this.items) ents.push({ y: this.fy(it.z) + 0.2, f: () => this.drawItem(c, it, cam) });
    ents.sort((a, b) => a.y - b.y); for (const e of ents) e.f();
    if (this.coop) this.as(this.sup || this.fin || this.drag ? this.lead : 0);
    for (const p of this.parts) if (p.kind !== 'crack' && p.kind !== 'splat') this.drawPart(c, p, cam);
    if (h.st === 'grabbed') { const x = h.x - cam, y = this.fy(h.z) - 240, pu = 1 + 0.12 * Math.abs(Math.sin(this.time * 14));
      c.save(); c.translate(x, y); c.scale(pu, pu); c.textAlign = 'center'; c.font = '700 22px Oswald, sans-serif'; c.lineWidth = 5; c.strokeStyle = '#000'; c.fillStyle = '#ffd23a'; c.strokeText('MASH!', 0, 0); c.fillText('MASH!', 0, 0); c.restore(); }
    // FINISH prompt over a worn-down elite
    if (!this.fin) for (const e of this.enemies) if (this.finishable(e)) { const x = e.x - cam, y = this.fy(e.z) - 250, pu = 1 + 0.08 * Math.sin(this.time * 10);
      c.save(); c.translate(x, y); c.scale(pu, pu); c.textAlign = 'center'; c.font = '700 22px Oswald, sans-serif'; c.lineWidth = 5; c.strokeStyle = '#000'; c.fillStyle = '#ff3040'; c.strokeText('FINISH!', 0, 0); c.fillText('FINISH!', 0, 0);
      c.font = '700 12px Oswald, sans-serif'; c.fillStyle = '#ffd23a'; c.strokeText('PRESS HEAVY', 0, 16); c.fillText('PRESS HEAVY', 0, 16); c.restore(); }
    if (r.roof && this.beamX >= 0) this.drawBeam(c, cam);
    // whistle waves: red shriek rings rolling along the floor
    // v58: the painted shockwave (ChatGPT greyscale sheet fx_wave), tinted to the boss's wave colour; the drawn rings are the fallback
    if (IMG.fx_wave?.naturalWidth) { const wc = BOSS_INFO[bossSkin].wave as Rgb, pal: [Rgb, Rgb, Rgb] = [[255, 255, 255].map((v, i) => (v + wc[i]) >> 1) as Rgb, wc, wc.map((v) => v * 0.35 | 0) as Rgb];
      for (const w of this.waves) { const x = w.x - cam, y = this.fy(w.z), a = Math.min(1, w.t * 8, (1.6 - w.t) * 3); drawFx(c, 'fx_wave', Math.floor(w.t * 16 + (w.dir > 0 ? 0 : 4)), x, y + 6, 128, a, pal, w.dir < 0); } }
    else for (const w of this.waves) { const x = w.x - cam, y = this.fy(w.z); c.save(); c.globalCompositeOperation = 'lighter'; c.lineWidth = 4;
      for (let k = 0; k < 3; k++) { { const wc = BOSS_INFO[bossSkin].wave; c.strokeStyle = `rgba(${wc[0]},${Math.min(255, wc[1] + k * 50)},${Math.min(255, wc[2] + k * 40)},${0.7 - k * 0.2})`; } c.beginPath(); c.ellipse(x - w.dir * k * 22, y - 40, 18 + k * 6, 46 - k * 6, 0, w.dir > 0 ? -1.3 : 1.84, w.dir > 0 ? 1.3 : 4.44); c.stroke(); } c.restore(); }
    // burning floor
    for (const f of this.fires) { const x = f.x - cam, y = this.fy(f.z), rr = 60 * Math.min(1, f.t / 0.8), k = Math.min(1, (f.life - f.t) * 2);
      // painted flames: three tongues of the fire loop, out of step with each other
      if (IMG.fx_fire?.naturalWidth) { const fc = BOSS_INFO[bossSkin].fire, fr = Math.floor(this.time * 14 + f.x * 0.01); for (let i = 0; i < 3; i++) drawFx(c, 'fx_fire', fr + i * 3, x + (i - 1) * rr * 0.75, y + 6 + (i % 2) * 4, (i === 1 ? 150 : 115) * (rr / 60), k, fc, i === 2); continue; }
      c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = k;
      const g = c.createRadialGradient(x, y - 10, 2, x, y - 10, rr * 1.3); const fc = BOSS_INFO[bossSkin].fire; g.addColorStop(0, rgba(fc[0], 0.9)); g.addColorStop(0.5, rgba(fc[1], 0.6)); g.addColorStop(1, rgba(fc[2], 0)); c.fillStyle = g;
      c.beginPath(); c.ellipse(x, y - 10, rr * 1.3, 24 + 6 * Math.sin(this.time * 17 + f.x), 0, 0, 7); c.fill();
      for (let i = 0; i < 4; i++) { const fx = x + (i - 1.5) * rr * 0.5, fh = 40 + 22 * Math.sin(this.time * 13 + i * 2 + f.x); c.fillStyle = rgba(fc[1], 0.5); c.beginPath(); c.moveTo(fx - 12, y); c.quadraticCurveTo(fx, y - fh * 1.4, fx + 12, y); c.fill(); } c.restore(); }
    // painted flames: the rising uppercut wrapped in demon fire, bodies burning away as they die
    { const hm = this.hero.move; if (this.hero.st === 'atk' && hm?.name === 'dragon' && this.hero.t >= hm.start) { const h2 = this.hero, k = clamp((h2.t - hm.start) / (hm.act + hm.rec), 0, 1);
      drawFx(c, 'fx_fire', Math.floor(this.time * 16), h2.x - cam + h2.face * 26, this.fy(h2.z) - h2.y + 30, 250, Math.min(1, (1 - k) * 2.2), HERO.id === 'kyoko' ? KYO_FIRE : REN_FIRE, h2.face < 0); } }
    // (Philip 6 Dec: no more bodies burning away on ordinary deaths; they fall, go white and fade to ash in drawEnemy)
    // v62: but a FINISHED enemy bursts into painted flames, purple for Ren and red for Kyoko, until the finisher ends
    { const f = this.fin; if (f && f.kind < 3 && f.e.type !== 'boss') { const e = f.e, t0 = finCrumble(f) - FIN_FIRE_LEAD; if (f.t > t0) { const k = Math.min(1, (f.t - t0) / 0.25), big = e.type === 'brute' ? 1.35 : 1;
      drawFx(c, 'fx_fire', Math.floor(f.t * 16 + e.slot * 5), e.x - cam, this.fy(e.z) + 4, 250 * big * (0.5 + 0.5 * k), Math.max(0, Math.min(1, (2.6 - f.t) * 3)), f.byKyo ? KYO_FIRE : REN_FIRE); } } }
    // painted explosions: 8 frames over 0.6 s
    for (const b of this.booms) drawFx(c, 'fx_boom', Math.min(7, Math.floor(b.t / 0.075)), b.x - cam, b.y, 300 * b.s, Math.min(1, (0.6 - b.t) * 4), undefined, false, true);
    drawShots(this, c, cam);
    // spitter bile: glowing green globs in flight
    // v58: painted bile (ChatGPT sheet fx_bile: 0-3 the glob in flight, 4-7 the bubbling puddle), the old drawn blob is the fallback
    const bileSh = keyed('fx_bile'), bim = IMG.fx_bile;
    if (bileSh && bim?.naturalWidth) for (const g of this.globs) { const x = g.x - cam, y = this.fy(g.z) - g.y, cw = bim.naturalWidth / 4, ch = bim.naturalHeight / 2, f = Math.floor(this.time * 14 + g.x * 0.01) % 4, sc = 0.26;
      c.save(); c.globalCompositeOperation = 'lighter'; const gg = c.createRadialGradient(x, y, 0, x, y, 30); gg.addColorStop(0, 'rgba(200,255,90,0.55)'); gg.addColorStop(1, 'rgba(60,140,0,0)'); c.fillStyle = gg; c.fillRect(x - 30, y - 30, 60, 60); c.restore();
      c.save(); c.translate(x, y); c.rotate(Math.atan2(g.vy, g.vx)); c.drawImage(bileSh, (f % 4) * cw, 0, cw, ch, -(cw - 62) * sc, -ch / 2 * sc, cw * sc, ch * sc); c.restore(); }
    else for (const g of this.globs) { const x = g.x - cam, y = this.fy(g.z) - g.y; c.save(); c.globalCompositeOperation = 'lighter'; const gg = c.createRadialGradient(x, y, 0, x, y, 32); gg.addColorStop(0, 'rgba(220,255,120,0.95)'); gg.addColorStop(0.4, 'rgba(120,220,40,0.7)'); gg.addColorStop(1, 'rgba(60,140,0,0)'); c.fillStyle = gg; c.fillRect(x - 32, y - 32, 64, 64); c.restore();
      c.save(); c.fillStyle = '#5a9a10'; c.beginPath(); c.ellipse(x, y, 11, 9, Math.atan2(g.vy, g.vx), 0, 7); c.fill(); c.restore(); }
    // demon bolts: a violet-red core with a hot white centre
    for (const b of this.bolts) if (b.kyo) {
      // Kyoko's SPIRIT ROUND: a white-hot slug in a crimson streak, a paper charm tumbling behind it
      const x = b.x - cam, y = this.fy(b.z) - b.y; c.save(); c.globalCompositeOperation = 'lighter';
      const g = c.createLinearGradient(x - b.dir * 150, 0, x, 0); g.addColorStop(0, 'rgba(255,30,70,0)'); g.addColorStop(0.7, 'rgba(255,40,80,0.7)'); g.addColorStop(1, 'rgba(255,240,240,1)');
      c.fillStyle = g; c.beginPath(); c.moveTo(x - b.dir * 150, y); c.lineTo(x, y - 7); c.lineTo(x + b.dir * 10, y); c.lineTo(x, y + 7); c.closePath(); c.fill();
      const rg = c.createRadialGradient(x, y, 0, x, y, 26); rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.4, 'rgba(255,60,90,0.7)'); rg.addColorStop(1, 'rgba(255,0,50,0)'); c.fillStyle = rg; c.beginPath(); c.arc(x, y, 26, 0, 7); c.fill(); c.restore();
      c.save(); c.translate(x - b.dir * 60, y + Math.sin(b.t * 30) * 4); c.rotate(b.t * 18); c.fillStyle = '#f4e6c8'; c.fillRect(-5, -10, 10, 20); c.fillStyle = '#c0102a'; c.fillRect(-1.5, -6, 3, 12); c.restore();
    }
    for (const b of this.bolts) if (!b.kyo) { const x = b.x - cam, y = this.fy(b.z) - b.y; c.save(); c.globalCompositeOperation = 'lighter';
      const g = c.createRadialGradient(x, y, 0, x, y, 46); g.addColorStop(0, 'rgba(255,235,255,1)'); g.addColorStop(0.25, 'rgba(230,80,255,0.9)'); g.addColorStop(0.6, 'rgba(255,40,110,0.45)'); g.addColorStop(1, 'rgba(120,0,80,0)');
      c.fillStyle = g; c.beginPath(); c.ellipse(x - b.dir * 10, y, 56, 30 + Math.sin(b.t * 40) * 4, 0, 0, 7); c.fill(); c.restore(); }
    this.drawLighting(c, cam);
    if (r.rain) this.drawRain(c, cam);
    if (this.darkT > 0) this.drawDarkGlow(c, cam);
    this.drawForeground(c, cam);
    drawSetsFront(this, c); drawBeamWarning(this, c);
    c.restore();
    if (this.dragFade > 0) { c.fillStyle = `rgba(0,0,0,${Math.min(1, this.dragFade)})`; c.fillRect(0, 0, W, H); }
    // vignette
    const g = c.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, W * 0.62); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.6)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (this.rflash > 0) { c.fillStyle = `rgba(200,10,20,${0.4 * Math.min(1, this.rflash / 0.3)})`; c.fillRect(0, 0, W, H); }
    // impact frame: for a blink the whole picture goes to hard black on red, like an OVA key hit
    if (this.impact > 0) impactFrame(c, 1, Math.floor(this.impact / 0.04));
    // the carriage lights stutter back on once he is gone
    if (this.lightsT > 0) { const on = (Math.floor(this.time * 18) % 3 !== 0 || this.lightsT < 0.4) ? 1 : 0; c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = `rgba(255,236,200,${0.22 * on * Math.min(1, this.lightsT / 0.4)})`; c.fillRect(0, 0, W, H); c.restore(); }
    if (this.bossIntro > 0) { if (this.bossIntroLen === CI_LEN) this.drawCondIntro(c, CI_LEN - this.bossIntro, cam); else this.drawBossIntro(c, 2.6 - this.bossIntro); }
    if (this.midIntro > 0 && this.midBoss) this.drawMidIntro(c, 2.2 - this.midIntro, this.midBoss);
    if (this.bossDead > 0) { const k = Math.min(1, (4.5 - this.bossDead) * 2); const b = 58 * k; c.fillStyle = '#000'; c.fillRect(0, 0, W, b); c.fillRect(0, H - b, W, b); }
    if (this.wflash > 0) { c.fillStyle = `rgba(255,250,240,${0.32 * this.wflash / 0.14})`; c.fillRect(0, 0, W, H); }
    if (this.sup) { if (this.sup.go) this.drawUlt(c, this.sup); else this.drawSuper(c, this.sup.t); }
    if (this.sup?.go && this.sup.kind === 2 && HERO.id === 'kyoko') { const a = this.sup.a; this.drawSplit(c, a < 0.85 ? 0 : a < 0.93 ? (a - 0.85) / 0.08 : a < 1.12 ? 1 : Math.max(0, 1 - (a - 1.12) / 0.16)); }
    if (this.ultPose > 0) this.drawPose(c, POSE_LEN - this.ultPose);
    if (this.supFx > 0) {
      // the super's slash: one violet cut right across the screen, fading
      const k = this.supFx / SUPFX, kyo = HERO.id === 'kyoko', kc = kyo ? '220,30,60' : '150,40,220', kg = kyo ? '255,50,80' : '200,60,255'; c.save(); c.globalCompositeOperation = 'lighter';
      c.fillStyle = `rgba(${kc},${0.2 * k})`; c.fillRect(0, 0, W, H);
      // the painted summon behind it all: Ren's DEMON GATE swings open over the room, Kyoko's crimson spirit rises behind her
      const pim = IMG[kyo ? 'ult_spirit' : 'ult_gate'];
      if (pim?.naturalWidth) { const u = 1 - k, ph = H * (kyo ? 1.0 : 1.05) * (0.92 + 0.12 * u), pw = ph * pim.naturalWidth / pim.naturalHeight, hx = kyo ? clamp(this.hero.x - this.cam, pw * 0.3, W - pw * 0.3) : W / 2;
        c.globalAlpha = Math.min(1, k * 2.4) * (u < 0.12 ? u / 0.12 : 1); c.drawImage(pim, hx - pw / 2, (kyo ? H - ph + 20 : (H - ph) / 2) - u * 30, pw, ph); c.globalAlpha = 1; }
      const yy = H * 0.5; const g = c.createLinearGradient(0, yy - 30, 0, yy + 30); g.addColorStop(0, `rgba(${kg},0)`); g.addColorStop(0.5, `rgba(${kg},${0.95 * k})`); g.addColorStop(1, `rgba(${kg},0)`);
      c.fillStyle = g; c.beginPath(); c.moveTo(-20, yy + 60); c.lineTo(W + 20, yy - 70); c.lineTo(W + 20, yy - 40 + 26 * (1 - k)); c.lineTo(-20, yy + 90 - 26 * (1 - k)); c.closePath(); c.fill(); c.restore();
    }
    // finisher letterbox, a blood-red wash on the big hits, and the move's name
    if (this.finZoom > 0.01) {
      const b = 58 * this.finZoom; c.fillStyle = '#000'; c.fillRect(0, 0, W, b); c.fillRect(0, H - b, W, b);
      const f = this.fin; if (f) {
        if (f.qte) this.drawQte(c, f);
        const hits = f.qte ? (f.qte.rt < 0 ? [] : [f.qte.rt, f.qte.rt + 0.7]) : f.kyo ? (f.kind === 0 ? [0.95, 1.75] : f.kind === 1 ? [0.45, 1.2] : [0.62, 1.3]) : f.kind === 0 ? [0.95, 1.35] : f.kind === 1 ? [0.45, 1.2] : [0.62, 1.3]; let red = 0; for (const k of hits) if (f.t > k && f.t < k + 0.25) red = Math.max(red, 1 - (f.t - k) / 0.25);
        if (red > 0) { c.fillStyle = `rgba(120,0,10,${0.35 * red})`; c.fillRect(0, 0, W, H); }
        const name = f.qte ? (bossF() ? FIN_NAME[bossSkin]?.[0] || 'DEMON ARM RIP' : bossSkin === 'conductor' ? 'CLAW RIP' : 'DEMON ARM RIP') : (f.kyo ? ['SEVERING DANCE', 'OFUDA BULLET', 'CRIMSON SEAL'] : ['BONE BREAKER', 'DEMON HAND', 'SOUL RIP', 'FINAL EXORCISM'])[f.kind]; const a = f.qte ? Math.min(1, f.t * 3) : Math.min(1, f.t * 3, (2.6 - f.t) * 3);
        c.save(); c.globalAlpha = Math.max(0, a); c.textAlign = 'left'; c.font = 'italic 700 30px Oswald, sans-serif'; c.lineWidth = 6; c.strokeStyle = '#000'; c.fillStyle = '#ff3040';
        c.strokeText(name, 40, H - b + 40); c.fillText(name, 40, H - b + 40); c.font = '700 13px Oswald, sans-serif'; c.fillStyle = '#d0b8ff'; c.fillText('FINISHER', 42, H - b + 12); c.restore();
      }
    }
    // v63: finisher slow motion drains the colour; the manga panels; soul orbs; the EXORCISED stamp; impact frames; the heavier OVA film during an Ultimate
    if (this.finSlow) { c.save(); c.globalCompositeOperation = 'saturation'; c.globalAlpha = 0.9; c.fillStyle = '#808080'; c.fillRect(0, 0, W, H); c.restore(); }
    if (this.stampT > 0) this.drawStamp(c, 1.5 - this.stampT);
    if (this.negT > 0) impactFrame(c, 1, this.negT > NEG_T / 2 ? 0 : 1, true);
    if (this.filmK > 0) filmLook(c, this.filmK, this.time);
    if (this.sup || this.ultPose > 0) ovaLines(c, this.time, HERO.id === 'kyoko', this.sup ? 1 : Math.min(1, this.ultPose / 0.4));
  }
  drawScorch(c: CanvasRenderingContext2D, q: { x: number; z: number; t: number; s: number; v: number }, cam: number) {
    const x = q.x - cam, y = this.fy(q.z) + 4, a = Math.min(1, q.t * 6) * Math.min(1, (SCORCH_T - q.t) / 1.2), kyo = HERO.id === 'kyoko', glow = Math.max(0, 1 - q.t / 1.6);
    if (x < -300 || x > W + 300 || a <= 0) return;
    const im = IMG.fx_scorch; c.save();
    if (im?.naturalWidth) { const cw = im.naturalWidth / 4, ch = im.naturalHeight / 2, w = 300 * q.s, h = w * ch / cw * 0.8, sh = keyed('fx_scorch', 3) || im, cool = clamp((q.t - 0.5) / 1.4, 0, 1);
      // v65 painted molten cracks (fx_scorch): a charred patch under them, fresh row cross-fading into the cooling row
      c.globalAlpha = 0.6 * a; c.fillStyle = '#060306'; c.beginPath(); c.ellipse(x, y, w * 0.4, h * 0.3, 0, 0, 7); c.fill();
      c.globalAlpha = a * (1 - cool); c.drawImage(sh, (q.v % 4) * cw, 0, cw, ch, x - w / 2, y - h / 2, w, h);
      c.globalAlpha = a * cool; c.drawImage(sh, (q.v % 4) * cw, ch, cw, ch, x - w / 2, y - h / 2, w, h); }
    else { c.globalAlpha = 0.75 * a; c.fillStyle = '#060306'; c.beginPath(); c.ellipse(x, y, 120 * q.s, 22 * q.s, 0, 0, 7); c.fill();
      c.strokeStyle = '#000'; c.lineWidth = 3; c.beginPath(); for (let k = 0; k < 7; k++) { const an = k * 0.9 + q.v, r1 = 30 * q.s, r2 = (110 + 30 * Math.sin(k * 3.1 + q.v)) * q.s; c.moveTo(x + Math.cos(an) * r1, y + Math.sin(an) * r1 * 0.2); c.lineTo(x + Math.cos(an) * r2, y + Math.sin(an) * r2 * 0.2); } c.stroke(); }
    if (glow > 0) { c.globalCompositeOperation = 'lighter'; const col = heroCol(kyo), g = c.createRadialGradient(x, y, 0, x, y, 130 * q.s); g.addColorStop(0, `rgba(${col},${0.55 * glow})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.save(); c.translate(x, y); c.scale(1, 0.25); c.translate(-x, -y); c.fillRect(x - 140 * q.s, y - 140 * q.s, 280 * q.s, 280 * q.s); c.restore(); }
    c.restore();
  }
  drawOrbs(c: CanvasRenderingContext2D) {
    for (const o of this.orbs) { const k = Math.min(1, o.t / ORB_T), sx = o.x - this.cam, sy = o.y - 40, tx = 200, ty = 62, cx = (sx + tx) / 2, cy = Math.max(110, Math.min(sy, ty + 120) - 60), u = ease(k);
      const x = (1 - u) * (1 - u) * sx + 2 * (1 - u) * u * cx + u * u * tx, y = (1 - u) * (1 - u) * sy + 2 * (1 - u) * u * cy + u * u * ty, col = heroCol(o.kyo), land = o.t > ORB_T ? (o.t - ORB_T) / 0.25 : 0;
      c.save(); c.globalCompositeOperation = 'lighter';
      for (let k2 = 1; k2 <= 5; k2++) { const uu = ease(Math.max(0, k - k2 * 0.03)), x2 = (1 - uu) * (1 - uu) * sx + 2 * (1 - uu) * uu * cx + uu * uu * tx, y2 = (1 - uu) * (1 - uu) * sy + 2 * (1 - uu) * uu * cy + uu * uu * ty; c.fillStyle = `rgba(${col},${0.22 - k2 * 0.035})`; c.beginPath(); c.arc(x2, y2, 16 - k2 * 2, 0, 7); c.fill(); }
      const r = land > 0 ? 18 + 50 * land : 18 + 4 * Math.sin(o.t * 30), a = land > 0 ? 1 - land : 1; const g = c.createRadialGradient(x, y, 0, x, y, r * 2); g.addColorStop(0, `rgba(255,255,255,${0.95 * a})`); g.addColorStop(0.3, `rgba(${col},${0.85 * a})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(x - r * 2, y - r * 2, r * 4, r * 4); c.restore(); }
  }
  drawStamp(c: CanvasRenderingContext2D, t: number) {
    const k = Math.min(1, t / 0.12), sc = 1 + (1 - k) * 1.4, a = Math.min(1, (1.5 - t) / 0.3), x = W / 2, y = 150;
    c.save(); c.globalAlpha = a; c.translate(x, y); c.rotate(-0.08); c.scale(sc, sc);
    const br = keyed('ult_brush'), bi = IMG.ult_brush; if (br && bi?.naturalWidth) { const bw = 460, bh = bw * bi.naturalHeight / bi.naturalWidth; c.drawImage(br, -bw / 2, -bh / 2, bw, bh); }
    c.textAlign = 'center'; c.font = '64px Bangers, Impact, sans-serif'; c.lineWidth = 9; c.strokeStyle = '#000'; c.strokeText('EXORCISED', 0, 22); c.fillStyle = this.stampKyo ? '#ff2a50' : '#c050ff'; c.fillText('EXORCISED', 0, 22);
    if (t > 0.18) { const sk = clamp((t - 0.18) / 0.08, 0, 1); stampSeal(c, this.stampKyo ? 7 : 6, 200, -20, 70 * (1 + (1 - sk) * 1.6), sk, 0.18); }
    c.restore();
  }
  // the cut-in: the world darkens, a band slides across with the fighter's eyes and the move's name
  // after an ultimate: the hero's painted closing pose in a band (walking away from the smoke), sliding through
  drawPose(c: CanvasRenderingContext2D, t: number) {
    if (t < 0) return; // waits for the spirit flourish to finish
    const im = IMG[HERO.id === 'kyoko' ? 'ult_end_kyo' : 'ult_end_ren']; if (!im?.naturalWidth) return;
    const bh = 170, by = H * 0.5 - bh / 2 + 40, inn = Math.min(1, t / 0.16), out = t > POSE_LEN - 0.22 ? (t - (POSE_LEN - 0.22)) / 0.22 : 0;
    c.save(); c.translate(-(1 - inn) * W + out * W * 1.2, 0);
    c.beginPath(); c.moveTo(0, by - 14); c.lineTo(W, by + 14); c.lineTo(W, by + bh + 14); c.lineTo(0, by + bh - 14); c.closePath(); c.save(); c.clip();
    c.fillStyle = '#000'; c.fillRect(0, by - 20, W, bh + 40); drawBand(c, im, by - 14, bh + 28, 1.04 + t * 0.05, 0.38); c.restore();
    c.strokeStyle = '#ffd23a'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, by - 14); c.lineTo(W, by + 14); c.moveTo(0, by + bh - 14); c.lineTo(W, by + bh + 14); c.stroke();
    // v65 the move's kanji brushed on stroke by stroke, then the red hanko stamped beside it (ult_kanji: 0-2 Ren, 3-5 Kyoko, 6 祓, 7 滅)
    const kyo = HERO.id === 'kyoko', kc = (kyo ? 3 : 0) + clamp(this.poseKind, 0, 2), kx = W - 150, ky = by + bh / 2 + 4;
    if (t > 0.1) brushKanji(c, kc, kx, ky, 170, clamp((t - 0.1) / 0.5, 0, 1), kyo);
    if (t > 0.66) { const sk = clamp((t - 0.66) / 0.08, 0, 1); stampSeal(c, kyo ? 7 : 6, kx + 92, ky + 52, 74 * (1 + (1 - sk) * 1.6), sk, -0.12); }
    c.restore();
  }
  drawSuper(c: CanvasRenderingContext2D, t: number) {
    const kyo = HERO.id === 'kyoko';
    c.save(); c.fillStyle = `rgba(4,0,10,${Math.min(0.7, t * 3)})`; c.fillRect(0, 0, W, H);
    const bh = 190, by = H * 0.5 - bh / 2 - 20, slide = Math.min(1, t / 0.14), off = (1 - slide) * W, out = t > 0.9 ? (t - 0.9) / 0.15 : 0;
    c.translate(off - out * W * 1.2, 0);
    c.beginPath(); c.moveTo(0, by + 18); c.lineTo(W, by - 18); c.lineTo(W, by + bh - 18); c.lineTo(0, by + bh + 18); c.closePath(); c.save(); c.clip();
    const bg = c.createLinearGradient(0, by, 0, by + bh); bg.addColorStop(0, '#2a0418'); bg.addColorStop(1, '#4a0a2a'); c.fillStyle = bg; c.fillRect(0, by - 30, W, bh + 60);
    const cn = `ult_${kyo ? 'k' : 'r'}${this.sup?.kind ?? 0}`, cut = IMG[cn], im = IMG[kyo ? 'ui_kyo_art' : 'op_eyes'];
    const eyes = IMG[kyo ? 'cut_kyo' : 'cut_ren'], ek = eyes?.naturalWidth ? clamp((0.62 - t) / 0.12, 0, 1) : 0;
    if (cut?.naturalWidth && ek < 1) { c.globalAlpha = 0.97 * (1 - ek); drawBand(c, cut, by - 18, bh + 36, 1.02 + t * 0.08, CUT_FY[cn] ?? 0.5); c.globalAlpha = 1; }
    // v65 moving cut-in: four painted strips (eyes shut, snap open, glare + hair whip, push-in) before the move's own painting
    if (ek > 0) { const f = t < 0.08 ? 0 : t < 0.17 ? 1 : t < 0.28 ? 2 : 3, sh = eyes.naturalHeight / 4, z = 1 + Math.max(0, t - 0.28) * 0.5 + (f === 3 ? 0.06 : 0), sw = sh * W / (bh + 36) / z, sh2 = sh / z, dx = (f - 1.5) * 6 + (f >= 2 ? Math.sin(t * 90) * 3 : 0);
      c.globalAlpha = ek; c.drawImage(eyes, clamp(eyes.naturalWidth / 2 - sw / 2 + dx, 0, eyes.naturalWidth - sw), f * sh + (sh - sh2) / 2, sw, sh2, 0, by - 18, W, bh + 36); c.globalAlpha = 1;
      if (f >= 1 && t < 0.3) { c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = `rgba(${heroCol(kyo)},${0.35 * (1 - (t % 0.09) / 0.09)})`; c.fillRect(0, by - 18, W, bh + 36); c.restore(); } }
    else if (cut?.naturalWidth) { /* drawn above */ }
    else if (im?.naturalWidth) {
      // a slow push-in on the eyes
      const [sx, sy, sw, sh] = kyo ? [372, 292, 300, 120] : [250, 240, 860, 190]; const z = 1 + t * 0.08, dw = W * z, dh = dw * sh / sw;
      c.globalAlpha = 0.95; c.drawImage(im, sx, sy, sw, sh, (W - dw) / 2, by + bh / 2 - dh / 2, dw, dh); c.globalAlpha = 1;
    }
    // violet speed streaks across the band (no white lines)
    c.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 14; k++) { const yy = by + ((k * 53) % bh), xx = ((k * 211 + t * 2600) % (W + 400)) - 200; c.fillStyle = k % 3 ? 'rgba(170,40,255,0.35)' : 'rgba(255,40,120,0.3)'; c.fillRect(W - xx, yy, 160 + (k % 4) * 60, 2 + (k % 2)); }
    c.restore();
    c.strokeStyle = '#ffd23a'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, by + 18); c.lineTo(W, by - 18); c.moveTo(0, by + bh + 18); c.lineTo(W, by + bh - 18); c.stroke();
    // the name, slammed in
    const nk = clamp((t - 0.25) / 0.12, 0, 1); if (nk > 0) { const sc = 1 + (1 - nk) * 0.6;
      c.save(); c.translate(W - 60, by + bh + 2); c.scale(sc, sc);
      { const br = keyed('ult_brush'), bi = IMG.ult_brush; if (br && bi?.naturalWidth) { const bw = 520, bhh = bw * bi.naturalHeight / bi.naturalWidth; c.globalAlpha = nk * 0.95; c.drawImage(br, -bw + 40, -bhh / 2 - 16, bw, bhh); c.globalAlpha = 1; } }
      c.textAlign = 'right'; c.font = 'italic 700 46px Oswald, sans-serif'; c.lineWidth = 8; c.strokeStyle = '#000'; c.fillStyle = '#ff2a40'; c.globalAlpha = nk;
      c.strokeText(this.superName(), 0, 0); c.fillText(this.superName(), 0, 0); c.font = '700 14px Oswald, sans-serif'; c.fillStyle = '#ffd23a'; c.lineWidth = 4; c.strokeText(HERO.name + '  ·  SPIRIT ART', 0, -48); c.fillText(HERO.name + '  ·  SPIRIT ART', 0, -48); c.restore(); }
    c.restore();
  }
  // the Conductor's entrance: his face in a red band, name slammed in
  // the mid-boss card: a thinner red band, his sprite large on one side, name and a line under it
  drawMidIntro(c: CanvasRenderingContext2D, t: number, e: Enemy) {
    c.save(); c.fillStyle = `rgba(6,0,2,${Math.min(0.6, t * 3)})`; c.fillRect(0, 0, W, H);
    const bh = 150, by = H * 0.5 - bh / 2, slide = Math.min(1, t / 0.16), out = t > 1.95 ? (t - 1.95) / 0.25 : 0;
    c.translate((1 - slide) * W - out * W * 1.2, 0);
    c.beginPath(); c.moveTo(0, by + 12); c.lineTo(W, by - 12); c.lineTo(W, by + bh - 12); c.lineTo(0, by + bh + 12); c.closePath(); c.save(); c.clip();
    c.fillStyle = '#12060e'; c.fillRect(0, by - 30, W, bh + 60);
    c.globalCompositeOperation = 'lighter'; for (let k = 0; k < 10; k++) { const yy = by + ((k * 53) % bh), xx = W - ((k * 211 + t * 2000) % (W + 400)); c.fillStyle = 'rgba(255,190,60,0.22)'; c.fillRect(xx, yy, 160, 2); }
    c.globalCompositeOperation = 'source-over';
    const a = e.a; if (a.frames[2]) { c.save(); c.translate(W * 0.74, by + bh + 300); c.scale(2.1, 2.1); drawFrame(c, a, 2, 0, 0, false, 1, 0); c.restore(); }
    c.restore();
    c.strokeStyle = '#ffb030'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, by + 12); c.lineTo(W, by - 12); c.moveTo(0, by + bh + 12); c.lineTo(W, by + bh - 12); c.stroke();
    const nk = clamp((t - 0.3) / 0.15, 0, 1); if (nk > 0) { const sc = 1 + (1 - nk) * 0.6;
      c.save(); c.translate(60, by + bh / 2 + 10); c.scale(sc, sc); c.globalAlpha = nk; c.textAlign = 'left'; c.font = 'italic 700 46px Oswald, sans-serif'; c.lineWidth = 8; c.strokeStyle = '#000'; c.fillStyle = '#ffb030';
      const [nm, ln] = midInfo(e.type);
      c.strokeText(nm, 0, 0); c.fillText(nm, 0, 0); c.font = '700 15px Oswald, sans-serif'; c.fillStyle = '#ff4a5a'; c.lineWidth = 4; c.strokeText(ln, 4, 24); c.fillText(ln, 4, 24); c.restore(); }
    c.restore();
  }
  // music for the Conductor's entrance: silence until the card, then the theme slams in
  introMusic(): 'hush' | 'boss' | null {
    if (this.bossIntro <= 0 || this.bossIntroLen !== CI_LEN) return null;
    return 'boss';
  }
  condIntro(dt: number, pad: Pad) {
    const T = CI_LEN - this.bossIntro, T0 = T - dt, at = (k: number) => T0 < k && T >= k;
    const e = this.enemies.find((o) => o.type === 'boss'); const home = this.room.width - 220;
    if (e) { if (T < CI_STILLS) { e.st = 'walk'; e.face = -1; e.x = home + 420 * (1 - Math.min(1, T / (CI_STILLS - 0.2))); } else if (e.st === 'walk') { e.x = home; e.st = 'idle'; } }
    // the carriage lights die, front to back, with a click each
    for (let k = 0; k < 6; k++) if (at(0.15 + k * 0.16)) { sfx('clank'); this.shake = 2; }
    if (at(1.0) || at(1.55)) sfx('whistle');
    for (let k = 0; k < 4; k++) if (at(1.75 + k * 0.17)) sfx('step');
    if (at(CI_STILLS)) { sfx('slam'); }
    if (at(CI_STILLS + 0.8)) { sfx('brake'); }
    if (at(CI_STILLS + 1.6)) { sfx('glint'); }
    if (at(CI_STILLS + 2.4)) { sfx('clank'); sfx('growl'); }
    if (at(CI_TICKET + 1.2)) { sfx('glass'); sfx('hitH'); sfx('slam'); this.shake = 18; this.rflash = 0.35; }
    if (at(CI_CARD)) { sfx('boom'); sfx('bossRoar'); this.rflash = 0.5; this.shake = 14; if (NEWBOSS.has(bossSkin)) voice(bossSkin, 'taunt'); }
    // a press skips to the card, and once on the card, out of it
    if (T > 0.8 && (pad.attackP || pad.jumpP)) { if (T < CI_CARD) this.bossIntro = CI_LEN - CI_CARD + 0.001; else if (T > CI_CARD + 0.8) this.bossIntro = Math.min(this.bossIntro, 0.25); }
    if (this.bossIntro - dt <= 0 && e) { e.x = home; e.st = 'idle'; e.cool = 1.0; }
  }
  drawCondIntro(c: CanvasRenderingContext2D, T: number, cam: number) {
    const e = this.enemies.find((o) => o.type === 'boss');
    const typed = (txt: string, t0: number, x: number, y: number, size: number, col = '#ffffff') => { const n = Math.floor(clamp((T - t0) / 0.045, 0, txt.length)); if (n <= 0) return;
      c.save(); c.font = `700 ${size}px Oswald, sans-serif`; c.textAlign = 'center'; c.lineWidth = 6; c.strokeStyle = '#000'; c.fillStyle = col; const s = txt.slice(0, n); c.strokeText(s, x, y); c.fillText(s, x, y); c.restore(); };
    const still = (key: string, t0: number, t1: number, zoom = 0.06, dx = 0) => { const im = IMG[key]; if (!im?.naturalWidth) return; const k = clamp((T - t0) / (t1 - t0), 0, 1), z = 1 + zoom * k, w = W * z, h = w * im.naturalHeight / im.naturalWidth;
      c.drawImage(im, (W - w) / 2 + dx * k, (H - h) / 2, w, h); const cut = clamp((T - t0) / 0.08, 0, 1); if (cut < 1) { c.fillStyle = `rgba(255,20,40,${0.5 * (1 - cut)})`; c.fillRect(0, 0, W, H); } };
    c.save();
    if (T < CI_STILLS) {
      // darkness sweeps from his end of the carriage towards Ren; only his eyes show in it
      const edge = W * (1.05 - clamp(T / 1.0, 0, 1) * 1.25), g = c.createLinearGradient(edge - 120, 0, edge + 60, 0);
      g.addColorStop(0, 'rgba(2,0,4,0)'); g.addColorStop(1, 'rgba(2,0,4,0.9)'); c.fillStyle = g; c.fillRect(edge - 120, 0, W - edge + 120, H);
      if (T > 0.2) { c.fillStyle = 'rgba(2,0,4,0.9)'; c.fillRect(edge + 60, 0, W, H); }
      if (e && T > 0.7) { const ex = e.x - cam + 14, ey = this.fy(e.z) - 262, k = clamp((T - 0.7) / 0.3, 0, 1) * (0.75 + 0.25 * Math.sin(T * 30));
        c.globalCompositeOperation = 'lighter'; for (const o of [-9, 9]) { const g2 = c.createRadialGradient(ex + o, ey, 0, ex + o, ey, 26); g2.addColorStop(0, `rgba(255,220,210,${k})`); g2.addColorStop(0.3, `rgba(255,30,40,${0.8 * k})`); g2.addColorStop(1, 'rgba(255,0,0,0)'); c.fillStyle = g2; c.fillRect(ex + o - 26, ey - 26, 52, 52); }
        c.globalCompositeOperation = 'source-over'; }
      if (T > 1.0 && T < 1.9) typed('* WHEEEET *', 1.0, W / 2, H - 60, 22, '#ff8a8a');
    } else if (T < CI_CARD) {
      c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
      const S = CI_STILLS;
      if (T < S + 0.8) still('cs_cond_1', S, S + 0.8, 0.12);
      else if (T < S + 1.6) still('cs_cond_2', S + 0.8, S + 1.6, 0.05, -20);
      else if (T < S + 2.4) still('cs_cond_3', S + 1.6, S + 2.4, 0.1);
      else if (T < CI_TICKET) still('cs_cond_4', S + 2.4, CI_TICKET, 0.06, 20);
      else if (T < CI_TICKET + 1.2) { still('cs_cond_5', CI_TICKET, CI_TICKET + 1.2, 0.04); }
      else { const sh = T < CI_TICKET + 1.45 ? (Math.random() - 0.5) * 16 : 0; c.translate(sh, sh * 0.5); still('cs_cond_6', CI_TICKET + 1.2, CI_CARD, 0.1); c.setTransform(1, 0, 0, 1, 0, 0); }
      // letterbox
      c.fillStyle = '#000'; c.fillRect(0, 0, W, 64); c.fillRect(0, H - 64, W, 64);
      if (T > CI_TICKET + 0.35 && T < CI_TICKET + 1.2) typed('"TICKET."', CI_TICKET + 0.35, W / 2, H - 22, 30);
    } else {
      // split screen: Ren from the left, the Conductor from the right, red speed lines, a typed line under them
      const t = T - CI_CARD, slide = clamp(t / 0.22, 0, 1), out = T > CI_LEN - 0.3 ? (T - (CI_LEN - 0.3)) / 0.3 : 0;
      c.fillStyle = `rgba(4,0,2,${0.85 * (1 - out)})`; c.fillRect(0, 0, W, H);
      const top = 70, bot = H - 90, mid = W / 2;
      const half = (key: string, left: boolean, fy: number) => { const im = IMG[key]; c.save(); c.beginPath();
        if (left) { c.moveTo(0, top); c.lineTo(mid + 50, top); c.lineTo(mid - 50, bot); c.lineTo(0, bot); } else { c.moveTo(mid + 58, top); c.lineTo(W, top); c.lineTo(W, bot); c.lineTo(mid - 42, bot); }
        c.closePath(); c.clip(); c.fillStyle = left ? '#0a0818' : '#1a0206'; c.fillRect(0, top, W, bot - top);
        const off = (1 - slide) * (left ? -W * 0.6 : W * 0.6) + (left ? -1 : 1) * out * W;
        if (im?.naturalWidth) { const dw = W * 0.62 * (1 + t * 0.02), dh = dw * im.naturalHeight / im.naturalWidth; c.drawImage(im, (left ? mid * 0.5 : mid * 1.5) - dw / 2 + off, (top + bot) / 2 - dh * fy, dw, dh); }
        c.globalCompositeOperation = 'lighter'; for (let k = 0; k < 10; k++) { const yy = top + ((k * 53) % (bot - top)), xx = ((k * 211 + t * 2600 * (left ? 1 : -1)) % (W + 400) + W + 400) % (W + 400) - 200; c.fillStyle = left ? 'rgba(80,90,255,0.28)' : 'rgba(255,30,50,0.3)'; c.fillRect(xx, yy, 170, 2); }
        c.restore(); };
      half(HERO.id === 'kyoko' ? 'op_k_face' : 'op_face', true, 0.45); half(BOSS_INFO[bossSkin].face, false, 0.42);
      c.strokeStyle = '#ff2a40'; c.lineWidth = 5; c.beginPath(); c.moveTo(mid + 54, top - 10); c.lineTo(mid - 46, bot + 10); c.stroke();
      c.strokeStyle = '#ffd23a'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, top); c.lineTo(W, top); c.moveTo(0, bot); c.lineTo(W, bot); c.stroke();
      if (t < 0.12) { c.fillStyle = `rgba(255,20,40,${0.6 * (1 - t / 0.12)})`; c.fillRect(0, 0, W, H); }
      const nk = clamp((t - 0.25) / 0.15, 0, 1); if (nk > 0) { c.save(); c.globalAlpha = nk * (1 - out); c.font = 'italic 700 40px Oswald, sans-serif'; c.lineWidth = 7; c.strokeStyle = '#000';
        c.textAlign = 'left'; c.fillStyle = '#e8e0ff'; c.strokeText(HERO.name, 24, bot - 16); c.fillText(HERO.name, 24, bot - 16);
        c.textAlign = 'right'; c.fillStyle = '#ff2a40'; const bi = BOSS_INFO[bossSkin]; c.strokeText(bi.name, W - 24, top + 46); c.fillText(bi.name, W - 24, top + 46);
        c.font = '700 14px Oswald, sans-serif'; c.lineWidth = 4; c.fillStyle = '#ffd23a'; c.strokeText(bi.sub, W - 26, top + 66); c.fillText(bi.sub, W - 26, top + 66);
        c.font = 'italic 700 72px Oswald, sans-serif'; c.textAlign = 'center'; c.fillStyle = '#ffd23a'; c.lineWidth = 9; c.strokeText('VS', mid + 4, (top + bot) / 2 + 24); c.fillText('VS', mid + 4, (top + bot) / 2 + 24); c.restore(); }
      if (out <= 0) typed('LAST STOP, PASSENGER. EVERYBODY OFF.', CI_CARD + 0.6, W / 2, H - 40, 22, '#ffb0b0');
    }
    c.restore();
  }
  drawBossIntro(c: CanvasRenderingContext2D, t: number) {
    c.save(); c.fillStyle = `rgba(6,0,2,${Math.min(0.75, t * 3)})`; c.fillRect(0, 0, W, H);
    const bh = 210, by = H * 0.5 - bh / 2 - 10, slide = Math.min(1, t / 0.18), out = t > 2.35 ? (t - 2.35) / 0.25 : 0;
    c.translate((1 - slide) * -W + out * W * 1.2, 0);
    c.beginPath(); c.moveTo(0, by - 16); c.lineTo(W, by + 16); c.lineTo(W, by + bh + 16); c.lineTo(0, by + bh - 16); c.closePath(); c.save(); c.clip();
    c.fillStyle = '#1a0206'; c.fillRect(0, by - 30, W, bh + 60);
    const im = IMG[BOSS_INFO[bossSkin].face];
    if (im?.naturalWidth) { const z = 1.05 + t * 0.05, dw = W * z, dh = dw * im.naturalHeight / im.naturalWidth; c.drawImage(im, (W - dw) / 2, by + bh / 2 - dh * (BOSS_INFO[bossSkin].fy ?? 0.42), dw, dh); }
    else { const b = A.boss, fr = b.frames[0]; if (fr) { c.save(); c.translate(W * 0.3, by + bh + 380); c.scale(3.2, 3.2); drawFrame(c, b, 0, 0, 0, false, 1, 0); c.restore(); } }
    c.globalCompositeOperation = 'lighter'; for (let k = 0; k < 12; k++) { const yy = by + ((k * 61) % bh), xx = ((k * 197 + t * 2200) % (W + 400)) - 200; c.fillStyle = 'rgba(255,30,50,0.3)'; c.fillRect(xx, yy, 180, 2); }
    c.restore();
    c.strokeStyle = '#ff2a40'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, by - 16); c.lineTo(W, by + 16); c.moveTo(0, by + bh - 16); c.lineTo(W, by + bh + 16); c.stroke();
    const nk = clamp((t - 0.45) / 0.15, 0, 1); if (nk > 0) { const sc = 1 + (1 - nk) * 0.7;
      c.save(); c.translate(60, by + bh + 46); c.scale(sc, sc); c.textAlign = 'left'; c.globalAlpha = nk; c.font = 'italic 700 52px Oswald, sans-serif'; c.lineWidth = 8; c.strokeStyle = '#000'; c.fillStyle = '#ff2a40';
      const bi = BOSS_INFO[bossSkin]; c.strokeText(bi.name, 0, 0); c.fillText(bi.name, 0, 0); c.font = '700 15px Oswald, sans-serif'; c.fillStyle = '#ffd23a'; c.lineWidth = 4; c.strokeText(bi.sub, 4, 24); c.fillText(bi.sub, 4, 24); c.restore(); }
    c.restore();
  }
  drawBg(c: CanvasRenderingContext2D, cam: number) {
    const r = this.room;
    if (r.lift) { drawLiftBg(this, c, cam); return; }
    const imgs = r.bg.map((k) => IMG[k]).filter((i) => i && i.naturalWidth);
    if (imgs.length && r.roof) {
      // the picture's top (tunnel wall) streams past; the bottom (the train roof) moves with the camera
      const im = imgs[0], s = H / im.naturalHeight, w = Math.ceil(im.naturalWidth * s), sy = r.split || 330, ss = sy / s;
      const strip = (x: number, k: number, top: boolean) => { c.save(); c.translate(x, 0); if (k % 2) { c.translate(w, 0); c.scale(-1, 1); }
        if (top) c.drawImage(im, 0, 0, im.naturalWidth, ss, 0, 0, w + 1, sy); else c.drawImage(im, 0, ss, im.naturalWidth, im.naturalHeight - ss, 0, sy, w + 1, H - sy); c.restore(); };
      const off = (this.time * 1300 + cam) % (w * 2);
      for (let k = 0, x = -off; x < W; k++, x += w) if (x + w > 0) strip(x, k, true);
      for (let k = 0, x = 0; x < r.width + 10; k++, x += w) if (x + w > cam && x < cam + W) strip(x - cam, k, false);
    } else if (imgs.length) {
      let x = 0;
      for (let k = 0; x < r.width + 10; k++) {
        const im = imgs[k % imgs.length]; const s = H / im.naturalHeight; const w = Math.ceil(im.naturalWidth * s);
        if (x + w > cam && x < cam + W) { if (k % 2 === (r.mirror === 'even' ? 0 : 1) && (r.mirror || imgs.length === 1 || imgs[0] === imgs[1])) { c.save(); c.translate(x - cam + w, 0); c.scale(-1, 1); c.drawImage(im, 0, 0, w + 1, H); c.restore(); } else c.drawImage(im, x - cam, 0, w + 1, H); }
        x += w;
        if (r.roof) break;
      }
      if (r.roof) this.drawTunnel(c, cam);
      if (r.id === 'r5_lobby') drawTvs(c, this.time, cam, r.width, r.mirror === 'odd');
      this.tfx.time = this.time; this.tfx.cam = cam; drawWindows(c, this.tfx, r);
    } else {
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, r.bgFallback[0]); g.addColorStop(1, r.bgFallback[1]); c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.fillStyle = 'rgba(255,255,255,0.04)'; for (let x = -((cam * 1) % 240); x < W; x += 240) c.fillRect(x, 140, 160, 170);
      c.fillStyle = '#1a1014'; c.fillRect(0, r.floorTop - 6, W, H - r.floorTop + 6);
    }
    // rushing tunnel lights through the windows
    const wl = windowLight(this.tfx, r);
    if (r.sweep && !r.roof && wl.sweep > 0.01) {
      const every = r.sweep.every; const ph = (this.time % every) / every;
      c.save(); c.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 2; k++) {
        const x = W * 1.3 - ((ph + k * 0.5) % 1) * W * 1.8;
        const g = c.createLinearGradient(x - 120, 0, x + 120, 0); const [R, G, B] = r.sweep.col;
        g.addColorStop(0, `rgba(${R},${G},${B},0)`); g.addColorStop(0.5, `rgba(${R},${G},${B},0.22)`); g.addColorStop(1, `rgba(${R},${G},${B},0)`);
        // a slanted shaft from the windows down across the seats and floor
        c.save(); c.transform(1, 0, -0.55, 1, 0.55 * r.sweep.y0, 0); c.fillStyle = g;
        c.globalAlpha = 0.7 * wl.sweep; c.fillRect(x - 120, r.sweep.y0, 240, r.floorBot - r.sweep.y0); c.restore();
      }
      c.restore();
    }
  }
  drawTunnel(c: CanvasRenderingContext2D, cam: number) {
    // the roof image stays put (the train), the tunnel wall streams past behind it
    this.tunnelT += 1 / 60;
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 6; i++) { const x = W + 200 - ((this.time * 1500 + i * 320) % (W + 400)); c.fillStyle = 'rgba(255,170,80,0.22)'; c.fillRect(x, 60, 14, 220); c.fillStyle = 'rgba(255,190,110,0.5)'; c.beginPath(); c.arc(x + 7, 70, 10, 0, 7); c.fill(); }
    c.restore();
  }
  // rain: thin blue-grey streaks at two depths (never white), rings popping on the floor
  drawRain(c: CanvasRenderingContext2D, cam: number) {
    const t = this.time, r = this.room; c.save(); c.lineCap = 'round';
    for (const [n, sp, len, col, par] of [[70, 900, 16, 'rgba(120,150,200,0.22)', 0.6], [46, 1300, 30, 'rgba(150,180,225,0.3)', 1.15]] as [number, number, number, string, number][]) {
      c.strokeStyle = col; c.lineWidth = par > 1 ? 1.6 : 1; c.beginPath();
      for (let i = 0; i < n; i++) { const hx = hash(i * 7.31 + par), hy = hash(i * 3.17 + par * 9); const y = ((hy * H + t * sp) % (H + 60)) - 30; const x = ((hx * (W + 200) - cam * par * 0.2 - y * 0.18) % (W + 200) + W + 200) % (W + 200) - 100;
        c.moveTo(x, y); c.lineTo(x - len * 0.18, y + len); }
      c.stroke(); }
    c.strokeStyle = 'rgba(160,190,230,0.35)'; c.lineWidth = 1;
    for (let i = 0; i < 18; i++) { const ph = (t * 1.7 + hash(i * 1.9)) % 1, k = Math.floor(t * 1.7 + hash(i * 1.9)); const x = hash(i * 5.3 + k * 1.1) * W, y = r.floorTop + 10 + hash(i * 2.7 + k * 0.7) * (r.floorBot - r.floorTop - 10);
      c.globalAlpha = 1 - ph; c.beginPath(); c.ellipse(x, y, 3 + ph * 16, 1 + ph * 4, 0, 0, 7); c.stroke(); }
    c.restore();
  }
  drawBeam(c: CanvasRenderingContext2D, cam: number) {
    const x = this.beamX - cam; c.fillStyle = '#0a0608'; c.fillRect(x - 26, 0, 52, this.room.floorTop - 150);
    c.fillStyle = '#f0c020'; for (let y = 0; y < this.room.floorTop - 150; y += 40) { c.save(); c.beginPath(); c.rect(x - 26, y, 52, 20); c.clip(); c.fillRect(x - 26, y, 52, 20); c.restore(); }
    c.fillStyle = '#1a1010'; c.fillRect(x - 40, this.room.floorTop - 170, 80, 24);
    if (this.beamX > this.cam + W) { c.font = '42px Bangers, Impact'; c.fillStyle = '#ffd23a'; c.textAlign = 'center'; c.fillText('DUCK!  ↓', W - 120, 180); }
  }
  sprite(c: CanvasRenderingContext2D, a: Atlas, f: number, x: number, y: number, face: boolean, opts: { tint?: string; tintA?: number; rot?: number; sc?: number; alpha?: number } = {}) {
    const fr = a.frames[f]; if (!fr) return;
    const sc = opts.sc || 1;
    if (!opts.tint) { c.save(); if (opts.alpha !== undefined) c.globalAlpha = opts.alpha; drawFrame(c, a, f, x, y, face, sc, opts.rot || 0); c.restore(); return; }
    // tinted copy: light from muzzle flashes, burning, the demon glow
    const t = this.tx; const w = Math.ceil(fr[2] * sc) + 4, hh = Math.ceil(fr[3] * sc) + 4;
    if (this.tc.width < w) this.tc.width = w; if (this.tc.height < hh) this.tc.height = hh;
    t.clearRect(0, 0, w, hh); t.globalCompositeOperation = 'source-over';
    drawFrame(t, a, f, fr[4] * sc + 2, fr[5] * sc + 2, a.faceRight, sc, 0);
    t.globalCompositeOperation = 'source-atop'; t.globalAlpha = opts.tintA ?? 0.5; t.fillStyle = opts.tint; t.fillRect(0, 0, w, hh); t.globalAlpha = 1;
    c.save(); if (opts.alpha !== undefined) c.globalAlpha = opts.alpha; c.translate(x, y);
    if (opts.rot) { c.translate(0, -hh * 0.5); c.rotate(opts.rot * (face !== a.faceRight ? -1 : 1)); c.translate(0, hh * 0.5); }
    if (face !== a.faceRight) c.scale(-1, 1);
    c.drawImage(this.tc, 0, 0, w, hh, -fr[4] * sc - 2, -fr[5] * sc - 2, w, hh); c.restore();
  }
  // light that reaches a body from the flashes / demon glow nearby
  litBy(x: number, y: number): [string, number] | null {
    let best = 0, col: [number, number, number] = [0, 0, 0];
    for (const l of this.lights) { const k = Math.max(0, 1 - Math.hypot(l.x - x, l.y - y) / l.r) * l.i * (1 - l.t / l.life); if (k > best) { best = k; col = l.col; } }
    const dm = this.room.demon; if (dm !== undefined) { const k = clamp((x - dm) / 600, 0, 1) * 0.25 + (dm === 0 ? 0.1 : 0); if (k > best) { best = k; col = [190, 20, 30]; } }
    if (best < 0.06) return null; return [`rgb(${col[0]},${col[1]},${col[2]})`, Math.min(0.28, best * 0.35)];
  }
  // wet floor: every body drawn again upside down about its own feet into a half-size layer, then laid on the floor with a slow ripple
  drawCastShadows(c: CanvasRenderingContext2D, cam: number) {
    const r = this.room, x = shadowCanvas(); if (!x) return;
    this.reflecting = true;
    const one = (wx: number, z: number, draw: () => void) => { x.save(); castAbout(x, wx - cam, this.fy(z)); draw(); x.restore(); };
    try {
      for (const e of this.enemies) if (!e.away && e.st !== 'dying' && !(e.y > 120 && (e.st === 'xleap' || e.st === 'xdive'))) one(e.x, e.z, () => this.drawEnemy(x, e, cam));
      if (this.coop) this.heroes.forEach((q, i) => { if (q.st !== 'dead') { this.as(i); one(q.x, q.z, () => this.drawHero(x, cam)); } });
      else { const h = this.hero; if (h.st !== 'dead') one(h.x, h.z, () => this.drawHero(x, cam)); }
    } finally { this.reflecting = false; }
    blitShadows(c, r.floorTop, r.blackout ? 0.34 : 0.64);
  }
  // co-op: a P1 / P2 marker over each fighter's head
  coopTag(c: CanvasRenderingContext2D, cam: number, i: number) {
    if (this.reflecting) return; const h = this.heroes[i], x = h.x - cam, y = this.fy(h.z) - h.y - 236, col = i ? '#4ac8ff' : '#ffd23a';
    c.save(); c.fillStyle = col; c.beginPath(); c.moveTo(x - 7, y); c.lineTo(x + 7, y); c.lineTo(x, y + 9); c.closePath(); c.fill();
    c.font = '700 14px Oswald, sans-serif'; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = '#05030a'; { const lb = i ? (this.cpu ? 'CPU' : 'P2') : 'P1'; c.strokeText(lb, x, y - 4); c.fillText(lb, x, y - 4); } c.restore();
  }
  drawReflections(c: CanvasRenderingContext2D, cam: number) {
    const r = this.room, x = reflectCanvas(); if (!x) return;
    this.reflecting = true;
    const one = (z: number, draw: () => void) => { x.save(); mirrorAbout(x, this.fy(z)); draw(); x.restore(); };
    try {
      for (const e of this.enemies) if (!e.away && e.st !== 'dying') one(e.z, () => this.drawEnemy(x, e, cam));
      if (this.coop) this.heroes.forEach((q, i) => { if (q.st !== 'dead') { this.as(i); one(q.z, () => this.drawHero(x, cam)); } }); else one(this.hero.z, () => this.drawHero(x, cam));
    } finally { this.reflecting = false; }
    blitReflections(c, r.floorTop, r.wet || r.rain ? 0.5 : r.train ? 0.36 : 0.26, this.time);
  }
  drawHero(c: CanvasRenderingContext2D, cam: number) {
    const h = this.hero; const x = h.x - cam, y = this.fy(h.z) - h.y; const f = h.face > 0;
    let a = A.renMove, i = 0, rot = 0;
    const has = (at: Atlas, n: number) => at.frames.length > n;
    const gunA = A.renGun, gunBase = h.gun?.kind === 'pistol' ? 4 : 0;
    switch (h.st) {
      case 'idle': case 'cine':
        if (h.gun && has(gunA, 7)) { a = gunA; i = gunBase; }
        else if (h.gun) { a = A.renHg; i = h.gun.kind === 'rifle' ? 4 : 6; }
        else if (h.landT > 0 && has(A.renIdle, 6)) { a = A.renIdle; i = 6; }
        else if (has(A.renIdle, 3)) { a = A.renIdle; i = [0, 1, 3, 1][Math.floor(this.time * 5) % 4]; }
        else { a = A.renMove; i = 0; }
        break;
      case 'walk':
        if (h.gun && has(gunA, 7)) { a = gunA; i = gunBase + (Math.floor(h.walkT * 7) % 4); }
        else if (h.gun) { a = A.renHg; i = h.gun.kind === 'rifle' ? 4 : 6; }
        else if (has(A.renWalk, 7)) { a = A.renWalk; i = Math.floor(h.walkT * (HERO.id === 'kyoko' ? 6.6 : 11)) % 8; }
        else { a = A.renMove; i = 2 + (Math.floor(h.walkT * 7) % 4); }
        break;
      case 'run':
        if (has(A.renRun, 7)) { a = A.renRun; i = h.t < 0.09 ? 6 : Math.floor(h.walkT * 8) % 6; } else { a = A.renMove; i = 6; }
        break;
      case 'skid': if (has(A.renRun, 7)) { a = A.renRun; i = 7; } else { a = A.renMove; i = 0; } break;
      case 'hold':
        if (h.kneeT > 0 && has(A.renLight, 6)) { a = A.renLight; i = 6; } else if (has(A.renMix, 7)) { a = A.renMix; i = 7; } else { a = A.renHg; i = 7; }
        break;
      case 'jump':
        if (h.adT > 0 && has(A.renRun, 6)) { a = A.renRun; i = 6; }
        else if (h.airAtk) [a, i] = frameOf(h.move!, h.t);
        else if (has(A.renIdle, 5)) { a = A.renIdle; i = h.vy < 0 ? 4 : 5; } else { a = A.renMove; i = 7; }
        break;
      case 'atk': [a, i] = frameOf(h.move!, h.t); if (h.move!.name === 'cross' && h.t > 0.02 && h.t < h.move!.start + h.move!.act + 0.06) rot = 0.1; if (h.move!.name === 'slam' && h.t < h.move!.start) { a = A.renMove; i = 7; } break;
      case 'shoot':
        if (h.gun && has(gunA, 7)) { a = gunA; i = gunBase + (Math.abs(h.vx) > 20 ? Math.floor(h.walkT * 7) % 4 : 0); if (h.recoil > 0) rot = -h.recoil * 0.75; }
        else { a = A.renHg; i = h.gun?.kind === 'pistol' || !h.gun ? 6 : (h.shotT > 0 ? 5 : 4); }
        break;
      case 'hurt': case 'grabbed': a = A.renHg; i = 0; if (h.st === 'grabbed') rot = Math.sin(this.time * 30) * 0.03; break;
      case 'knock': a = A.renHg; i = 1; break;
      case 'down': case 'dead': a = A.renHg; i = 2; break;
      case 'getup': a = A.renHg; i = 3; break;
      case 'pick': case 'duck': a = A.renHg; i = 7; break;
    }
    // walking bob so a stride never looks like it pops
    const bob = h.st === 'walk' && !has(A.renWalk, 7) ? Math.abs(Math.sin(h.walkT * 11)) * 2 : 0; this.heroPose.bob = bob;
    // anticipation squash / lunge stretch for punch
    if (this.fin) {
      const t = this.fin.t, F = A.renFin.frames.length >= 8 ? A.renFin : null, X = A.renMix.frames.length >= 8 ? A.renMix : null;
      const pick = (fa: Atlas | null, fi: number, oa: Atlas, oi: number) => { if (fa) { a = fa; i = fi; } else { a = oa; i = oi; } };
      if (this.fin.kyo) {
        // her own sheet (kyo_fx): 0 draw, 1 cut, 2 rising cut, 3 charm slap, 4 hand seal, 5 magnum point-blank, 6 heel kick, 7 sheathe turned away
        const K = A.kyoFx.frames.length >= 8 ? A.kyoFx : null, L = A.renLight, Hv = A.renHeavy, G = A.renHg;
        const kp = (ki: number, oa: Atlas, oi: number) => { if (K) { a = K; i = ki; } else { a = oa; i = oi; } };
        if (this.fin.kind === 0) { if (t < 0.25) kp(0, L, 0); else if (t < 0.5) kp(1, L, 6); else if (t < 0.55) kp(0, L, 0); else if (t < 0.85) kp(2, L, 2); else if (t < 0.9) kp(0, L, 0); else if (t < 1.25) kp(1, L, 6); else if (t < 1.5) kp(6, Hv, 5); else kp(7, A.renIdle, 0); }
        else if (this.fin.kind === 1) { if (t < 0.15) kp(0, L, 0); else if (t < 0.38) kp(3, L, 2); else if (t < 1.4) kp(5, G, 6); else kp(7, A.renIdle, 0); }
        else { if (t < 0.18) kp(0, L, 0); else if (t < 0.55) kp(3, L, 2); else if (t < 1.6) kp(4, Hv, 0); else kp(7, A.renIdle, 0); }
        if (K && (i === 5) && this.fin.kind === 1) { /* muzzle flash on the shots */ }
      }
      else if (this.fin.qte) { const q = this.fin.qte; if (q.rt < 0) { if (t < 0.5 || q.n % 2 === 0) pick(X, 7, A.renHg, 7); else pick(F, 3, A.renHeavy, 0); rot = Math.sin(this.time * 40) * 0.02; } else { const k = t - q.rt; if (k < 0.55) pick(F, 3, A.renHeavy, 0); else if (k < 1.1) pick(F, 2, A.renHeavy, 1); else pick(F, 6, A.renIdle, 0); } }
      else if (this.fin.kind === 0) { if (t < 0.22) pick(X, 7, A.renLight, 0); else if (t < 0.45) pick(A.renLight, 6, A.renLight, 6); else if (t < 0.52) pick(X, 7, A.renLight, 0); else if (t < 0.75) pick(A.renLight, 6, A.renLight, 6); else if (t < 1.1) pick(X, 2, A.renLight, 2); else if (t < 1.35) pick(X, 6, A.renHeavy, 5); else if (t < 1.8) pick(A.renHeavy, 6, A.renHeavy, 6); else if (t < 2.2) pick(F, 6, A.renIdle, 0); else pick(F, 7, A.renIdle, 0); }
      else if (this.fin.kind === 1) { if (t < 0.45) pick(F, 1, A.renHeavy, 0); else if (t < 1.2) pick(F, 2, A.renHeavy, 1); else if (t < 1.75) pick(F, 3, A.renHeavy, 0); else if (t < 2.2) pick(F, 6, A.renIdle, 0); else pick(F, 7, A.renIdle, 0); }
      else { if (t < 0.3) pick(X, 7, A.renLight, 1); else if (t < 0.62) pick(F, 1, A.renHeavy, 0); else if (t < 1.3) pick(F, 2, A.renHeavy, 1); else if (t < 1.7) pick(F, 3, A.renHeavy, 0); else if (t < 2.2) pick(F, 6, A.renIdle, 0); else pick(F, 7, A.renIdle, 0); }
      // v65 each hero's own painted killing blow (renKill / kyoKill): uppercut row for the first finisher, palm/blade row for the others
      { const K = (A as unknown as Record<string, Atlas>)[this.fin.kyo ? 'kyoKill' : 'renKill']; if (K && K.frames.length >= 8 && this.fin.kind < 3 && !this.fin.qte) { const hs = finHits(this.fin), d = t - hs[hs.length - 1];
        if (d > -0.24 && d < 0.62) { a = K; i = (this.fin.kind === 0 ? 0 : 4) + (d < -0.08 ? 0 : d < 0.1 ? 1 : d < 0.3 ? 2 : 3); } } }
      if (!a.frames[i]) { a = A.renMove; i = 0; }
    }
    // v68 victory pose (renWin / kyoWin, 4x2): play through once, then the last two frames breathe/smoke in a slow loop
    if (h.vic >= 0) { const V = (A as unknown as Record<string, Atlas>)[HERO.id === 'kyoko' ? 'kyoWin' : 'renWin']; if (V && V.frames.length >= 8) { const vt = this.time - h.vic;
      let k = 0; while (k < 7 && vt >= VIC_AT[k + 1]) k++; a = V; i = k; rot = 0; } }
    let sc = 1;
    if (h.st === 'atk' && h.t < (h.move?.start || 0)) sc = 0.97;
    // v67 spirit aura (Philip: back, fainter, on every animation): the painted flame loop (fx_aura, tinted per hero) poured into a dilated,
    // rising copy of the hero's current frame, so it hugs whatever pose is on screen (slide, duck, kicks...). Full spirit, the Ultimate, its pose.
    { const ult = !!this.sup || this.ultPose > 0, full = h.spirit >= 100 && h.st !== 'dead', k = ult ? 0.6 : full ? 0.4 + 0.06 * Math.sin(this.time * 6) : 0;
      if (k > 0 && IMG.fx_aura?.naturalWidth) drawAura(c, a, i, x, y - bob, f, sc, HERO.id === 'kyoko', k, this.time); }
    // afterimages: red ghosts left behind on the sprint, the air dash, the rising uppercut and the spin kicks
    { const mvn = h.move?.name ?? '', striking = (h.st === 'atk' || h.st === 'jump' && h.airAtk) && GHOST_MOVES.has(mvn) && h.t < (h.move?.start ?? 0) + (h.move?.act ?? 0) + 0.1;
      const on = h.st === 'run' || h.adT > 0 || h.dc > 0 || striking || !!this.sup?.go || this.ultPose > POSE_LEN - 0.3 || !!this.fin && h.st === 'cine' && Math.abs(h.x - (this.ghosts[this.ghosts.length - 1]?.x ?? -999)) > 4;
      if (!this.reflecting) {
        if (on && this.time - this.ghostLast > (striking || h.adT > 0 ? 0.03 : 0.06)) { this.ghostLast = this.time; this.ghosts.push({ a, i, x: h.x, y: this.fy(h.z) - h.y - bob, f, t: this.time }); if (this.ghosts.length > 9) this.ghosts.shift(); }
        this.ghosts = this.ghosts.filter((g) => this.time - g.t < GHOST_LIFE && this.time >= g.t);
      }
      const gc = HERO.id === 'kyoko' ? '#ff2a5a' : '#e01818';
      for (const g of this.ghosts) { const k = 1 - (this.time - g.t) / GHOST_LIFE; if (k > 0.02) this.sprite(c, g.a, g.i, g.x - cam, g.y, g.f, { tint: gc, tintA: 0.85, alpha: 0.6 * k * k }); } }
    // hand-drawn smear: for the first frames of a strike the limb is painted stretched back along its path
    { const mv = h.move; if (mv?.arc && mv.arc !== 'ring' && (h.st === 'atk' || h.st === 'jump' && h.airAtk) && h.t >= mv.start - 0.01 && h.t < mv.start + Math.min(mv.act, mv.heavy ? 0.1 : 0.07)) this.drawSmear(c, a, i, x, y - bob, h.face, mv, sc); }
    const lit = this.litBy(h.x, this.fy(h.z) - 100);
    const chg = h.st === 'atk' && h.charge > 0 && h.t <= (h.move?.start ?? 0) + 0.02;
    const tint = h.flash > 0 ? '#ffd6cc' : chg ? (HERO.id === 'kyoko' ? '#ff3060' : '#b040ff') : lit?.[0]; const tA = h.flash > 0 ? 0.34 * Math.min(1, h.flash / 0.1) : chg ? (h.charged ? 0.45 + 0.15 * Math.sin(this.time * 40) : 0.15 + 0.3 * h.charge / CHARGE_T) : lit?.[1];
    this.sprite(c, a, i, x, y - bob, f, { tint, tintA: tA, rot, sc, alpha: h.inv > 0 && h.st !== 'getup' ? 0.72 + 0.18 * Math.sin(this.time * 14) : undefined });
    if (h.vic >= 0 && (a === (A as unknown as Record<string, Atlas>).renWin)) drawVicSmoke(c, i, x, y - bob, f, this.time, this.time - h.vic);
    if (h.vic >= 0 && (a === (A as unknown as Record<string, Atlas>).kyoWin)) drawVicCharm(c, i, x, y - bob, f, this.time, this.time - h.vic - VIC_AT[6]);
    // slash trail on every strike: red for light, blue for heavy, purple when spirit-charged
    const mv = h.move; if (mv?.arc && (h.st === 'atk' || h.st === 'jump' && h.airAtk) && h.t >= mv.start - 0.02 && h.t < mv.start + mv.act + 0.12) {
      const k = clamp((h.t - mv.start + 0.02) / (mv.act + 0.04), 0, 1), fade = h.t > mv.start + mv.act ? 1 - (h.t - mv.start - mv.act) / 0.12 : 1;
      const col = h.spirit >= 67 ? [200, 70, 255] : mv.heavy ? [60, 180, 255] : [255, 50, 80];
      const [sa, si] = frameOf(mv, mv.start + mv.act * 0.6); const tip = tipOf(sa, si, mv.arc === 'thrust' ? 'punch' : mv.arc === 'low' ? 'low' : mv.arc === 'up' && !mv.leg ? 'top' : 'fwd');
      this.drawTrail(c, x, y - bob, h.face, mv.arc, k, fade, col, tip, !!mv.leg);
    }
    if (h.gun && h.shotT > 0 && a === A.renGun) {
      const rifle = h.gun.kind === 'rifle'; const [mdx, mdy] = this.muzzle(); const mx = x + h.face * mdx, my = y + mdy;
      c.save(); c.globalCompositeOperation = 'lighter'; c.translate(mx, my); c.rotate(this.muzzleAngle()); c.scale(h.face, 1);
      const g = c.createRadialGradient(8, 0, 0, 8, 0, rifle ? 26 : 22); g.addColorStop(0, 'rgba(255,240,180,0.95)'); g.addColorStop(0.4, 'rgba(255,170,60,0.7)'); g.addColorStop(1, 'rgba(255,120,20,0)');
      c.fillStyle = g; c.beginPath(); c.moveTo(0, -7); c.lineTo(rifle ? 34 : 26, 0); c.lineTo(0, 7); c.closePath(); c.fill(); c.beginPath(); c.arc(4, 0, 9, 0, 7); c.fill(); c.restore();
    }
  }
  drawSmear(c: CanvasRenderingContext2D, a: Atlas, i: number, x: number, y: number, face: number, mv: Move, sc: number) {
    const arc = mv.arc!, tip = tipOf(a, i, arc === 'thrust' ? 'punch' : arc === 'low' ? 'low' : arc === 'up' && !mv.leg ? 'top' : 'fwd'); if (!tip) return;
    // the tip pixel sits on the limb's top-front corner: centre the smear on the limb itself
    const tx = x + face * (tip[0] - 6) * sc, ty = y + (tip[1] + (arc === 'up' || arc === 'down' ? 0 : mv.leg ? 10 : 8)) * sc;
    // where the limb came from
    let dx = -face, dy = 0; if (arc === 'up') { dx = -face * 0.45; dy = 0.9; } else if (arc === 'down') { dx = -face * 0.35; dy = -0.95; }
    const n = Math.hypot(dx, dy); dx /= n; dy /= n; const L = (mv.heavy ? 130 : 90) * (mv.leg ? 1.2 : 1), wd = mv.leg ? 30 : 24, px = -dy, py = dx;
    const suit = HERO.id === 'kyoko' ? '#26222e' : '#2c1c46', edge = HERO.id === 'kyoko' ? '#5a2030' : '#4a2a70';
    c.save();
    // ghost copies of the limb, clipped to the strip it swept through (sideways strikes only; on rising/falling ones the strip cuts the body)
    if (arc !== 'up' && arc !== 'down') { c.beginPath(); c.moveTo(tx + px * 36 + dx * -26, ty + py * 36 + dy * -26); c.lineTo(tx - px * 36 + dx * -26, ty - py * 36 + dy * -26); c.lineTo(tx - px * 36 + dx * L, ty - py * 36 + dy * L); c.lineTo(tx + px * 36 + dx * L, ty + py * 36 + dy * L); c.closePath(); c.clip();
    for (let j = 3; j >= 1; j--) { c.globalAlpha = 0.66 - j * 0.14; drawFrame(c, a, i, x + dx * L * j / 3.4, y + dy * L * j / 3.4, face > 0, sc, 0); } }
    c.restore();
    // the painted streak: a rubbery tapered stroke in the suit's colour, a hot edge only at the very tip
    c.save(); c.globalAlpha = 0.92;
    const bend = (mv.leg ? 18 : 10) * (arc === 'up' ? -1 : 1);
    c.beginPath(); c.moveTo(tx + px * wd * 0.5, ty + py * wd * 0.5);
    c.quadraticCurveTo(tx + dx * L * 0.5 + px * (wd * 0.4 + bend), ty + dy * L * 0.5 + py * (wd * 0.4 + bend), tx + dx * L + px * 1.5, ty + dy * L + py * 1.5);
    c.lineTo(tx + dx * L - px * 1.5, ty + dy * L - py * 1.5);
    c.quadraticCurveTo(tx + dx * L * 0.5 - px * (wd * 0.4 - bend), ty + dy * L * 0.5 - py * (wd * 0.4 - bend), tx - px * wd * 0.5, ty - py * wd * 0.5); c.closePath();
    const g = c.createLinearGradient(tx, ty, tx + dx * L, ty + dy * L); g.addColorStop(0, suit); g.addColorStop(0.7, edge); g.addColorStop(1, 'rgba(40,20,60,0)'); c.fillStyle = g; c.fill();
    c.strokeStyle = 'rgba(255,236,244,0.75)'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(tx + px * wd * 0.5, ty + py * wd * 0.5); c.lineTo(tx + px * wd * 0.5 + dx * 22, ty + py * wd * 0.5 + dy * 22); c.stroke();
    c.restore();
  }
  // a swoosh that ends exactly on the striking fist or foot (tip measured off the frame), sized to the limb's reach
  drawTrail(c: CanvasRenderingContext2D, x: number, y: number, face: number, arc: string, k: number, fade: number, col: number[], tip: [number, number] | null, leg = false, sz = 1) {
    c.save(); c.globalCompositeOperation = 'lighter'; c.translate(x, y); c.scale(face, 1);
    const rgba = (a: number) => `rgba(${col[0]},${col[1]},${col[2]},${a * fade})`;
    const crescent = (cx: number, cy: number, R: number, a0: number, a1: number, w: number, sy = 1) => {
      const kk = Math.min(1, k / 0.5), a = a0 + (a1 - a0) * kk, tail = a0 + (a1 - a0) * Math.max(0, k * 1.4 - 0.75);
      c.save(); c.translate(cx, cy); c.scale(1, sy);
      const g = c.createRadialGradient(0, 0, Math.max(1, R - w), 0, 0, R); g.addColorStop(0, rgba(0)); g.addColorStop(0.6, rgba(0.5)); g.addColorStop(1, rgba(0.95));
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, R, tail, a, a < tail); c.arc(0, 0, Math.max(1, R - w), a, tail, !(a < tail)); c.closePath(); c.fill();
      c.strokeStyle = `rgba(255,240,250,${0.55 * fade})`; c.lineWidth = 1.5; c.beginPath(); c.arc(0, 0, R - 1, tail + (a - tail) * 0.4, a, a < tail); c.stroke(); c.restore();
    };
    const [tx, ty] = tip || [70 * sz, -130 * sz];
    if (arc === 'ring') crescent(0, -60 * sz, 150, 0, Math.PI * 2 * 0.999, 18, 0.3);
    else if (arc === 'thrust') { // a tapered streak running along the arm into the fist
      const x1 = tx + 4, len = Math.min(120, Math.max(40, tx - 10)) * (0.45 + 0.55 * k), x0 = x1 - len;
      const g = c.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, rgba(0)); g.addColorStop(1, rgba(0.9));
      c.fillStyle = g; c.beginPath(); c.moveTo(x0, ty); c.lineTo(x1 - 8, ty - 7 * sz); c.lineTo(x1 + 6, ty); c.lineTo(x1 - 8, ty + 7 * sz); c.closePath(); c.fill();
      c.fillStyle = `rgba(255,245,250,${0.7 * fade})`; c.fillRect(x0 + len * 0.4, ty - 1, len * 0.6, 2);
    } else {
      // legs swing about the hip and come up from below; arms swing about the shoulder, flat and from behind
      const low = arc === 'low', flat = !leg && arc === 'mid', sy = low ? 0.4 : flat ? 0.5 : 1;
      const px = low ? -6 * sz : flat ? -20 * sz : 0, py = low ? ty - 6 : leg ? -88 * sz : flat ? ty : -132 * sz;
      const dx = tx - px, dy = (ty - py) / sy, R = Math.max(30, Math.hypot(dx, dy)) + 4, a1 = Math.atan2(dy, dx);
      const sweep = arc === 'down' ? -1.8 : low ? 2.4 : flat ? -2.3 : leg ? 1.7 : arc === 'up' ? 1.6 : -1.5;
      crescent(px, py, R, a1 + sweep, a1, Math.min(26, R * 0.32), sy);
    }
    c.restore();
  }
  drawEnemy(c: CanvasRenderingContext2D, e: Enemy, cam: number) {
    const d = e.d; let a = e.a; const x = e.x - cam, y = this.fy(e.z) - e.y; const f = e.face > 0;
    let i = d.idle, rot = 0;
    const isCop = e.type === 'cop' && a === A.cop;
    switch (e.st) {
      case 'enter': case 'walk': { const fast = e.sprint && e.temper === 'rush' ? 1.9 : 1; const wa = d.w?.(); if (wa && wa.frames.length >= 4 && !(e.type === 'cop' && a !== A.cop)) { a = wa; i = Math.floor(this.time * 7 * fast + e.slot * 3) % 4; } else i = d.walk[Math.floor(this.time * 6 * fast + e.slot * 3) % d.walk.length]; if (fast > 1) rot = e.face * 0.12; break; }
      case 'idle': i = e.tauntT > 0 && Math.floor(this.time * 6) % 2 ? d.wind_f : d.idle; break;
      case 'wind': i = e.type === 'brute' ? (e.pat === 'charge' ? 3 : 2) : e.type === 'knife' ? 0 : MIDS.has(e.type) ? 2 : d.idle;
        if (e.type === 'brute' && A.bruteX.frames.length >= 8 && (e.pat === 'grab' || e.pat === 'pound')) { a = A.bruteX; i = e.pat === 'grab' ? 6 : 7; }
        if (A.zombA.frames.length >= 8) { if (e.type === 'cop' && e.pat === 'smash' && isCop) { a = A.zombA; i = 5; } if (e.type === 'punk' && e.pat === 'bite') { a = A.zombA; i = 0; } }
        break;
      case 'hold': i = MIDS.has(e.type) ? (Math.floor(e.t * 8) % 2 ? 3 : 2) : d.atk; if (A.zombA.frames.length >= 8 && e.type === 'punk') { a = A.zombA; i = 1; } if (e.type === 'brute' && A.bruteX.frames.length >= 8) { a = A.bruteX; i = 6; } break;
      case 'atk': {
        i = e.type === 'brute' ? (e.pat === 'charge' ? 3 : 0) : d.atk;
        if (MIDS.has(e.type) && e.pat === 'combo3') i = e.t % 0.32 < 0.1 ? 2 : 3;
        const Z = A.zombA.frames.length >= 8 ? A.zombA : null;
        if (e.type === 'brute' && A.bruteX.frames.length >= 8 && (e.pat === 'grab' || e.pat === 'pound')) { a = A.bruteX; i = e.pat === 'grab' ? 6 : (e.t < 0.05 ? 7 : 3); if (e.pat === 'pound' && e.t >= 0.05) { a = e.a; i = 0; } }
        if (Z) {
          if (e.pat === 'frenzy' && Math.floor(e.t / 0.2) % 2 === 1) { if (e.type === 'punk') { a = Z; i = 2; } else if (e.type === 'knife') { a = Z; i = 4; } }
          if (e.type === 'punk' && e.pat === 'bite') { a = Z; i = 0; }
          if (e.type === 'knife' && e.pat === 'pounce') { a = Z; i = 3; }
          if (e.type === 'cop' && isCop && e.pat === 'smash') { a = Z; i = 6; }
          if (e.type === 'cop' && isCop && e.pat === 'charge') { a = Z; i = 7; }
        }
        break;
      }
      case 'aim': i = isCop ? (e.t > 0.45 ? 4 : 3) : e.type === 'spitter' ? (e.t > 0.4 ? d.atk : d.wind_f) : d.atk; break;
      case 'hurt': i = d.hurt; break;
      case 'held': i = this.hero.pile === e ? d.air : d.hurt; if (this.hero.pile === e) rot = Math.PI * 0.85; else if (this.hero.kneeT > 0.08) rot = -0.12 * e.face; break;
      case 'air': i = d.air; rot = e.rot * 0.15; if (e.jugg && Math.abs(e.vy) < 200) rot = Math.sin(e.rot) * 0.3; break;
      case 'wall': i = d.wall; break;
      case 'down': if (isCop && A.copDown.frames.length >= 2) { a = A.copDown; i = 0; } else { i = isCop ? d.air : d.down; if (isCop) rot = -1.3; } break; // v67 riot cops lie flat on their back (painted copDown), not a tipped-over falling pose
      case 'dying': if (e.type === 'boss' || e.type === 'rival' || FLY.has(e.type) || e.t < DIE_FALL) i = d.die; else if (isCop && A.copDown.frames.length >= 2) { a = A.copDown; i = 1; } else { i = isCop ? d.air : d.down; if (isCop) rot = -1.3; } break;
      case 'leap': i = 4; break; case 'land': i = 5; break; case 'summon': i = 3; break;
    }
    // the flyers: wings beat (or rotors hum) while they hover, wind up, fire; the hostess's neck bite
    if (FLY.has(e.type)) {
      const flap = Math.floor(this.time * (e.type === 'crow' ? 9 : 4) + e.slot * 3) % 2;
      if (e.st === 'walk' || e.st === 'idle' || e.st === 'enter' || e.st === 'getup') i = flap;
      else if (e.st === 'aim') i = e.mode > 0 ? 3 : 2;
      else if (e.st === 'atk') i = 7;
      if (e.type === 'drone' && e.st === 'walk') rot = Math.sin(this.time * 3 + e.slot) * 0.06;
    }
    if (e.type === 'hostess' && e.st === 'wind') i = e.pat === 'neck' ? d.wind_f : d.idle;
    if (e.type === 'hostess' && e.st === 'atk' && e.pat === 'neck' && A.hostessNeck.frames.length >= 2) { a = A.hostessNeck; i = e.t < 0.06 || e.t > 0.5 ? 0 : 1; }
    // elite brute: guard, dizzy and a spread of hurt poses (new sheet)
    const bx = A.bruteX; if (e.type === 'brute' && bx.frames.length >= 8) {
      if (e.st === 'guard') { a = bx; i = e.blockT > 0 ? 1 : 0; }
      else if (e.st === 'hurt') { a = e.hurtF === 2 && e.dizzy > 1.9 ? bx : e.hurtF === 0 ? bx : e.hurtF === 1 ? bx : e.a; i = e.dizzy > 1.9 ? 2 : e.hurtF === 0 ? 4 : e.hurtF === 1 ? 5 : d.hurt; }
      else if (e.dizzy > 0 && (e.st === 'idle' || e.st === 'walk')) { a = bx; i = 3; rot = Math.sin(this.time * 4) * 0.05; }
    }
    let finA = 1, ownWhite = false;
    if (e.st === 'fin' && this.fin) {
      // the golem's own exorcism sheet only for the golem; every other elite plays it out on its own sprite
      const own = e.type !== 'brute', t = this.fin.t, BF = !own && A.bruteFin.frames.length >= 8 ? A.bruteFin : null, X = !own && bx.frames.length >= 8 ? bx : e.a;
      // own-sprite stand-ins for the golem sheet: 0/1/3 writhing, 2/5 slumping, 4 on his back, 6 crumbling white, 7 gone
      const OWN = (fi: number) => { a = e.a; if (fi === 4) i = d.down; else if (fi === 6) { i = d.down; ownWhite = true; } else if (fi === 7) { i = d.down; finA = 0; } else if (fi === 2 || fi === 5) { i = d.hurt; rot = -e.face * 0.18; } else { i = d.hurt; rot = Math.sin(t * 46) * 0.05; } };
      const pick = (fi: number, oi: number) => { if (own) OWN(fi); else if (BF) { a = BF; i = fi; } else { a = X; i = oi; } };
      if (e.type === 'boss') { a = e.a; i = t < 1.3 ? 6 : 7; finA = t < 1.7 ? 1 : Math.max(0, 1 - (t - 1.7) / 0.8); }
      else if (e.type === 'spitter') { a = e.a; i = t < 0.9 ? d.hurt : t < 1.5 ? d.air : d.die; rot = t < 0.9 ? Math.sin(t * 40) * 0.04 : 0; finA = t < 1.6 ? 1 : Math.max(0, 1 - (t - 1.6) / 0.6); }
      else if (this.fin.kind === 0) { if (t < 0.95) { a = X; i = own ? d.hurt : t % 0.3 < 0.12 ? 3 : 2; if (own) rot = Math.sin(t * 40) * 0.05; } else if (t < 1.35) { a = X; i = own ? d.hurt : 2; } else if (t < 1.55) pick(5, 5); else { pick(6, 5); if (!BF) finA = 1 - (t - 1.55) / 0.6; } }
      else if (this.fin.kind === 1) { if (t < 0.45) { a = X; i = own ? d.hurt : 3; } else if (t < 1.2) pick(0, 5); else if (t < 1.45) pick(1, 2); else if (t < 1.75) pick(2, 2); else if (t < 2.2) { pick(6, 5); if (!BF) finA = 1 - (t - 1.75) / 0.45; } else { pick(7, 5); if (!BF) finA = 0; } }
      else { if (t < 0.62) { a = X; i = own ? d.hurt : 3; } else if (t < 1.3) pick(3, 2); else if (t < 1.7) pick(5, 5); else if (t < 2.2) { pick(6, 5); if (!BF) finA = 1 - (t - 1.7) / 0.5; } else { pick(7, 5); if (!BF) finA = 0; } }
    }
    if (e.type === 'boss') {
      if (bossSkin === 'conductor' && e.phase === 1 && A.boss2.frames.length >= 8) a = A.boss2; if (bossSkin === 'conductor' && e.phase === 2 && A.boss3.frames.length >= 8) a = A.boss3;
      // the first form walks with a heavy 6-frame stride and breathes when he stands (new sheet)
      const CW = A.condWalk; if (bossSkin === 'conductor' && e.phase === 0 && CW.frames.length >= 8) { if (e.st === 'walk') { a = CW; i = Math.floor(this.time * 7.5) % 6; } else if (e.st === 'idle') { a = CW; i = 6 + Math.floor(this.time * 1.4) % 2; } }
      if (e.st === 'wind' || e.st === 'lever' && bossSkin === 'conductor') i = 0; if (e.st === 'lever' && bossSkin !== 'conductor') i = e.t < 0.5 ? 3 : 5; if (e.st === 'atk' || e.st === 'dgrab' && e.t > 0.55 || e.st === 'hold') i = 2; if (e.st === 'hurt' || e.st === 'tired') i = 6; if (e.st === 'dying') i = 7; if (e.st === 'scream') i = 3; if (e.st === 'dgrab' && e.t <= 0.55) i = 3;
      if (e.st === 'atk' && e.pat === 'combo3') i = e.t % 0.32 < 0.1 ? 0 : 2;
      if (e.st === 'stuck') { i = 2; rot = Math.sin(this.time * 22) * 0.025; }
      // first form: real wind-up, strike and follow-through frames for every attack (new sheet)
      const CA = A.condAtk; if (bossSkin === 'conductor' && e.phase === 0 && CA.frames.length >= 8 && e.st !== 'fin') {
        if (e.st === 'wind') { a = CA; i = e.pat === 'lunge' ? 7 : e.t < 0.4 ? 7 : 0; }
        else if (e.st === 'atk' && e.pat === 'lunge') { a = CA; i = e.t < 0.5 ? 1 : 2; }
        else if (e.st === 'atk' && e.pat === 'combo3') { const ph = e.t % 0.32; a = CA; i = ph < 0.06 ? 0 : ph < 0.17 ? 1 : 2; }
        else if (e.st === 'scream' || e.st === 'summon') { a = CA; i = e.t < 0.2 ? 7 : 3; }
        else if (e.st === 'dgrab') { a = CA; i = e.t <= 0.55 ? 7 : 1; }
        else if (e.st === 'leap' && e.vy < -500) { a = CA; i = 6; }
        else if (e.st === 'land' && e.t < 0.35) { a = CA; i = 4; }
        else if (e.st === 'lever') { a = CA; i = e.t < 0.5 ? 5 : 4; }
        else if (e.st === 'stuck') { a = CA; i = 1; }
      }
      // first form: reactions (front / behind / guard / stun) and fighting on with a broken claw (new sheet)
      const CR = A.condReact; if (bossSkin === 'conductor' && e.phase === 0 && CR.frames.length >= 8 && e.st !== 'fin' && e.st !== 'dying') {
        if (e.clawOff > 0 && (e.st === 'idle' || e.st === 'walk' || e.st === 'tired')) { a = CR; i = 4; if (e.st === 'walk') rot = Math.sin(this.time * 9) * 0.03; }
        else if (e.clawOff > 0 && (e.st === 'wind' || e.st === 'atk')) { a = CR; i = 5; }
        else if (e.clawOff > 0 && (e.st === 'dgrab' || e.st === 'hold')) { a = CR; i = 6; }
        else if (e.st === 'hurt') { a = CR; i = e.dizzy > 0 ? 3 : e.hitFront ? 0 : 1; }
        else if (e.st === 'tired') { a = CR; i = 3; }
        else if (e.blockT > 0 && (e.st === 'idle' || e.st === 'walk')) { a = CR; i = 2; }
      }
      // v53 (Philip 6 Dec, more animation for every boss): breathing idle, hit from the front or behind, stun,
      // knocked flat at each phase change, getting up, and a taunt while a hero is down (each boss's own painted react sheet)
      const BX = bossSkin !== 'conductor' ? bossX() : null; if (BX && e.st !== 'fin' && e.st !== 'dying') {
        const heroDown = (this.coop ? this.heroes : [this.hero]).some((o) => o.st === 'down' || o.st === 'knock' || o.st === 'dead');
        if (e.st === 'idle' && (this.bossIntro > 0 || heroDown)) { a = BX; i = 7; }
        else if (e.st === 'idle') { a = BX; i = Math.floor(this.time * 1.3) % 2; }
        else if (e.st === 'hurt') { a = BX; i = e.dizzy > 0 ? 4 : e.hitFront ? 2 : 3; if (e.dizzy > 0) rot = Math.sin(this.time * 4) * 0.05; }
        else if (e.st === 'tired') { a = BX; i = Math.floor(this.time * 3.2) % 2; }
        else if (e.st === 'down') { a = BX; i = e.t < 0.35 ? 5 : 6; }
      }
      // v58 (Philip's boss animation list): each boss's own walk sheet: a 4-frame walk, a turn, the wind-up before a big hit,
      // the transformation pose (phase change / summoning), and a battered idle in the last phase
      const BW = bossSkin !== 'conductor' ? bossW() : null; if (BW && e.st !== 'fin' && e.st !== 'dying' && e.y < 5) {
        if (e.face !== e.lf) { if (e.lf) e.turnAt = this.time; e.lf = e.face; }
        if (e.lph < 0) e.lph = e.phase; if (e.phase !== e.lph) { e.lph = e.phase; e.xfPend = true; }
        if (e.xfPend && e.st !== 'down' && e.st !== 'hurt') { e.xfPend = false; e.xfAt = this.time; }
        const taunt = a === BX && i === 7;
        if (this.time - e.xfAt < 0.9 && (e.st === 'idle' || e.st === 'walk' || e.st === 'summon')) { a = BW; i = 6; }
        else if (e.st === 'summon') { a = BW; i = 6; }
        else if (e.st === 'walk') { a = BW; i = this.time - e.turnAt < 0.16 ? 4 : Math.floor(this.time * 6.5) % 4; }
        else if (e.st === 'wind') { a = BW; i = 5; }
        else if (e.st === 'idle' && e.phase >= 2 && !taunt) { a = BW; i = 7; }
      }
      if (e.st === 'xform' && A.condXform.frames.length >= 8) { a = A.condXform; i = (e.xf - 1) * 4 + Math.min(3, Math.floor(e.t / 0.27)); }
      if (e.st === 'dying' && bossSkin === 'conductor' && A.condDeath.frames.length >= 8) { a = A.condDeath; i = e.t < 0.9 ? 0 : e.t < 1.7 ? 1 : e.t < 2.6 ? 2 : e.t < 3.2 ? 3 : 7; }
      if (e.st === 'dying' && e.finF && bossSkin !== 'conductor' && bossF()) { a = bossF()!; i = 7; rot = 0; }
      if (e.st === 'dragc') i = 2;
      if (e.st === 'xleap' || e.st === 'xdive') i = 4; if (e.st === 'xwait') i = e.t > 1.0 && e.t < 1.5 ? 3 : 0;
      if (e.st === 'fin' && this.fin?.qte) { const q = this.fin.qte; a = e.phase === 2 && A.boss3.frames.length >= 8 ? A.boss3 : e.a; i = 2; finA = q.rt < 0 ? 1 : Math.max(0, 1 - (this.fin.t - q.rt - 1.0) / 0.7); if (q.rt < 0) rot = Math.sin(this.time * 50) * 0.02 * (0.3 + q.fill); 
        // v53: mounting damage frames while the button is mashed, then the boss's own finisher frames
        const FF = bossF(); if (FF && (bossSkin !== 'conductor' || q.rt < 0)) { const k = this.fin.t - q.rt; a = FF; i = q.rt < 0 ? Math.min(3, Math.floor(q.fill * 4)) : k < 0.6 ? 4 : k < 1.0 ? 5 : k < 1.3 ? 6 : 7; if (q.rt >= 0) { rot = 0; finA = 1; } } }
    }
    let tint: string | undefined, tA = 0;
    // shot: a hard fire-orange strobe (on/off ~14 times a second) while the bullets keep landing
    if (e.burnT > 0 && e.st !== 'dying') { if (Math.floor(this.time * 28) % 2 === 0) { tint = '#ff8a20'; tA = 0.9; } }
    else if (e.st === 'dying' && e.type !== 'rival') { const t = e.t; if (t >= DIE_WHITE) { tint = '#ffffff'; tA = 1; } else if (t >= DIE_FALL * 0.6) { tint = '#ffffff'; tA = Math.floor(t * (9 + t * 16)) % 2 ? 0.92 : 0.12; } }
    if (tint) { /* shot strobe or dying */ }
    // v48 (Philip 6 Dec): an armoured golem flashes yellow when hit; once the armour breaks it flashes white like everyone else
    else if (e.flash > 0 && e.burnT <= 0 && this.armoured(e)) { tint = '#ffcc20'; tA = 0.75 * Math.min(1, e.flash / 0.06); }
    else if (e.flash > 0 && e.burnT <= 0) { tint = '#fff4dc'; tA = 0.38 * Math.min(1, e.flash / 0.06); }
    else if (e.st === 'wind' && e.type === 'boss' && FIERCE.has(bossSkin)) { tint = '#ff2020'; tA = Math.min(0.5, e.t * 0.6) * (0.75 + 0.25 * Math.sin(this.time * 26)); }
    else if (e.st === 'wind') { tint = '#ff3030'; tA = Math.min(0.3, e.t * 0.9); }   // a steady red build-up, no strobing
    else { const l = this.litBy(e.x, this.fy(e.z) - 100); if (l) { tint = l[0]; tA = l[1]; } }
    if (ownWhite) { tint = '#ffffff'; tA = Math.floor(this.time * 20) % 2 ? 1 : 0.7; }
    const jit = e.hitT > 0 ? Math.sin(e.hitT * 90) * 4 * (e.hitT / 0.12) : 0;   // a quick shudder that dies away
    const cDie = e.st === 'dying' && a === A.condDeath; if (cDie) { tint = e.t > 3.2 ? '#ff5010' : undefined; tA = e.t > 3.2 ? Math.min(0.5, (e.t - 3.2) * 0.4) : 0; }
    const alpha = cDie ? (e.t < 4.2 ? 1 : Math.max(0, 1 - (e.t - 4.2) / 0.7)) : e.st === 'dying' ? (e.type === 'rival' ? Math.max(0, 1 - Math.max(0, e.t - 1.2) / 0.6) : Math.max(0, 1 - Math.max(0, e.t - DIE_ASH) / DIE_FADE)) : e.st === 'fin' ? Math.max(0, finA) : 1;
    if (e.type === 'boss' && !tint && e.phase > 0 && a === A.boss) { tint = e.phase === 2 ? '#ff2020' : '#b030ff'; tA = 0.18 + 0.08 * Math.sin(this.time * 6); }
    // across on the other train: smaller, further off, in its window light
    let esc = e.type === 'boss' && a === A.brute ? 1.4 : 1, ey = y;
    // v68 stomped while down: the painted crush + rebound (punk, salaryman, knife girl, riot cop), everyone else jolts and bounces
    { const st = this.time - e.stompAt; if (e.st === 'down' && st >= 0 && st < 0.5) {
      const base = STOMP_BASE[e.type], own = base !== undefined && (a === (A as unknown as Record<string, Atlas>)[e.type] || a === A.copDown);
      if (own && A.stompR.frames.length >= 8) { a = A.stompR; i = base + (st < 0.13 ? 0 : 1); rot = 0; }
      ey -= Math.max(0, Math.sin(clamp((st - 0.06) / 0.3, 0, 1) * Math.PI)) * 9; if (!own || A.stompR.frames.length < 8) rot += st < 0.08 ? 0.1 * (f ? 1 : -1) : 0; } }
    if (e.st === 'xleap') esc *= 1 - 0.3 * Math.min(1, e.t / 0.7); if (e.st === 'xdive') esc *= 0.7 + 0.3 * Math.min(1, e.t / 0.45);
    if (e.away) { esc *= 0.7; ey = RIVAL_Y + this.rivalBob(); if (!tint) { tint = '#1a0610'; tA = 0.35; } }
    if (e.doom) { tint = HERO.id === 'kyoko' ? '#ff2050' : '#b040ff'; tA = 0.55 + 0.35 * Math.sin(this.time * 30); }
    e.drawA = a; e.drawI = i; e.drawSc = esc;
    if (e.doom) { c.save(); c.globalCompositeOperation = 'lighter'; for (let k = 0; k < 4; k++) { const an = k * Math.PI / 2 + this.time * 3; this.sprite(c, a, i, x + jit + Math.cos(an) * 5, ey + Math.sin(an) * 4, f, { tint: HERO.id === 'kyoko' ? '#ff2050' : '#b040ff', tintA: 1, rot, alpha: 0.4, sc: esc * 1.03 }); } c.restore(); }
    // demon heat haze: the air round the possessed ripples red (the boss in his own colour)
    const haze = !e.away && e.st !== 'dying' && e.st !== 'fin' && x > -200 && x < W + 200;
    if (haze) { const boss = e.type === 'boss', hc = boss ? hexOf(BOSS_INFO[bossSkin].wave) : '#ff2a1a', w = this.time * 7 + e.slot * 5;
      c.save(); c.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 2; k++) this.sprite(c, a, i, x + jit + Math.sin(w + k * 2.1) * (boss ? 6 : 3.5), ey - 2 - Math.abs(Math.cos(w * 1.3 + k)) * (boss ? 7 : 4), f, { tint: hc, tintA: 1, rot, alpha: (boss ? 0.2 : 0.11) * (0.8 + 0.2 * Math.sin(w * 2.3 + k)), sc: esc * (1.02 + 0.016 * k) });
      c.restore(); }
    if (e.st === 'fin' && this.fin?.qte && this.fin.qte.rt >= 0 && (!bossF() || bossSkin === 'conductor')) this.drawArmless(c, e, a, i, x + jit, ey, finA);
    else if (e.st === 'fin' && e.cutT >= 0 && this.fin?.e === e) { const k = ease(clamp((this.fin.t - e.cutT) / 0.5, 0, 1)), cy = ey - 112 * esc, dir = -e.face;
      c.save(); c.beginPath(); c.rect(x - 400, cy, 800, 600); c.clip(); this.sprite(c, a, i, x + jit, ey, f, { tint, tintA: tA, rot, alpha, sc: esc }); c.restore();
      c.save(); c.beginPath(); c.rect(x - 400, cy - 600, 800, 600); c.clip(); c.translate(x + dir * 46 * k, cy + 26 * k); c.rotate(dir * 0.5 * k); c.translate(-x, -cy); this.sprite(c, a, i, x + jit, ey, f, { tint, tintA: tA, rot, alpha, sc: esc }); c.restore();
      if (k < 1) { c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = `rgba(255,240,240,${1 - k})`; c.fillRect(x - 120, cy - 2, 240, 4); c.restore(); } }
    else this.sprite(c, a, i, x + jit, ey, f, { tint, tintA: tA, rot, alpha, sc: esc });
    // the claw, on its own, dragging itself away from him and burning out
    if (cDie && e.t > 3.2 && e.t < 5.8) { const dir = -e.face, k = e.t < 5.0 ? 4 + (Math.floor(e.t * 8) % 2) : 6;
      this.sprite(c, A.condDeath, k, this.crawlX(e) - cam, ey, dir > 0, { alpha: e.t < 5.3 ? 1 : Math.max(0, 1 - (e.t - 5.3) / 0.5), sc: esc }); }
    // colour split on a hit: cyan and red ghosts tear apart for a moment
    if (haze && e.hitT > 0) { const k = Math.min(1, e.hitT / 0.12), o = 6 * k; c.save(); c.globalCompositeOperation = 'lighter';
      this.sprite(c, a, i, x + jit - o, ey, f, { tint: '#00d8ff', tintA: 1, rot, alpha: 0.32 * k, sc: esc }); this.sprite(c, a, i, x + jit + o, ey - 1, f, { tint: '#ff1040', tintA: 1, rot, alpha: 0.32 * k, sc: esc }); c.restore(); }
    // the tell: his eyes blaze red for a beat before every big move
    if (e.type === 'boss' && bossSkin === 'conductor' && (e.st === 'wind' || (e.st === 'scream' || e.st === 'summon') && e.t < 0.3 || e.st === 'dgrab' && e.t < 0.55 || e.st === 'leap' && e.vy < -500)) {
      const ex = x - e.face * 14, ey2 = ey - 262 * esc, k = 0.7 + 0.3 * Math.sin(this.time * 40); c.save(); c.globalCompositeOperation = 'lighter';
      const g = c.createRadialGradient(ex, ey2, 0, ex, ey2, 60); g.addColorStop(0, `rgba(255,230,220,${k})`); g.addColorStop(0.25, `rgba(255,40,40,${0.8 * k})`); g.addColorStop(1, 'rgba(255,0,0,0)'); c.fillStyle = g; c.fillRect(ex - 60, ey2 - 60, 120, 120);
      c.fillStyle = `rgba(255,60,50,${0.6 * k})`; c.fillRect(ex - 70, ey2 - 1.5, 140, 3); c.restore(); }
    // the Conductor's warning: a red '!' over his head for the whole wind-up (two for the lunge)
    if (e.type === 'boss' && FIERCE.has(bossSkin) && e.st === 'wind') { const k = Math.min(1, e.t * 5), bx = x + e.face * 78 * esc, by = ey - 236 * esc - 8 * Math.abs(Math.sin(this.time * 14));
      c.save(); c.globalAlpha = k; c.font = 'bold 44px monospace'; c.textAlign = 'center'; c.lineWidth = 6; c.strokeStyle = '#200000'; c.fillStyle = Math.floor(this.time * 12) % 2 ? '#ff3030' : '#ffe0a0';
      const txt = e.pat === 'lunge' ? '!!' : '!'; c.strokeText(txt, bx, by); c.fillText(txt, bx, by); c.restore(); }
    // the weak spot: a burning heart that shows in his chest after a big attack
    if (e.type === 'boss' && (e.st === 'tired' || e.st === 'stuck' || e.st === 'hurt' && e.dizzy > 0)) { const hx = x - e.face * 6, hy = y - 150, pu = 1 + 0.25 * Math.sin(this.time * 12);
      c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(hx, hy, 0, hx, hy, 34 * pu); g.addColorStop(0, 'rgba(255,240,180,0.95)'); g.addColorStop(0.35, 'rgba(255,90,40,0.7)'); g.addColorStop(1, 'rgba(255,0,40,0)'); c.fillStyle = g; c.fillRect(hx - 40, hy - 40, 80, 80); c.restore(); }
    // zombie swooshes: a dirty red streak on every claw, baton and lunge, ending on the hand
    if (e.st === 'atk' && e.type !== 'boss') {
      const pat = e.pat, ph = pat === 'frenzy' ? e.t % 0.2 : e.t, dur = pat === 'smash' ? 0.16 : 0.13;
      if (ph < dur + 0.08 && !['bite', 'grab', 'pound'].includes(pat)) {
        const arc = pat === 'smash' || pat === 'pounce' ? 'down' : pat === 'lunge' || pat === 'charge' ? 'thrust' : 'mid';
        const k = Math.min(1, ph / dur), fade = ph > dur ? 1 - (ph - dur) / 0.08 : 1;
        const tip = tipOf(a, i, arc === 'thrust' ? 'punch' : 'fwd');
        const col = e.type === 'cop' ? [120, 170, 255] : e.type === 'brute' ? [255, 120, 40] : [255, 40, 50];
        this.drawTrail(c, x + jit, y, e.face, arc, k, fade * 0.85, col, tip ? [tip[0], tip[1]] : null, false);
      }
    }
    // gun glint: armed cops
    if (e.st === 'wind' && e.t < 0.15) { c.fillStyle = '#ff3a3a'; c.globalAlpha = 0.7; c.beginPath(); c.arc(x + e.face * 20, y - 160, 5, 0, 7); c.fill(); c.globalAlpha = 1; }
  }
  drawProp(c: CanvasRenderingContext2D, p: Prop, cam: number) {
    const x = p.x - cam + (p.shake ? (Math.random() - 0.5) * 6 * p.shake : 0), y = this.fy(p.z);
    const pa = A.props; const idx = { crate: 0, boxes: 1, drum: 2 }[p.kind];
    if (pa.frames[idx]) { this.sprite(c, pa, idx, x, y, true); return; }
    c.lineWidth = 3; c.strokeStyle = '#0a0806';
    if (p.kind === 'crate') { c.fillStyle = '#8a6a3a'; c.fillRect(x - 36, y - 70, 72, 70); c.strokeRect(x - 36, y - 70, 72, 70); c.beginPath(); c.moveTo(x - 36, y - 70); c.lineTo(x + 36, y); c.moveTo(x + 36, y - 70); c.lineTo(x - 36, y); c.stroke(); }
    else if (p.kind === 'boxes') { c.fillStyle = '#b89060'; c.fillRect(x - 40, y - 44, 50, 44); c.strokeRect(x - 40, y - 44, 50, 44); c.fillRect(x - 20, y - 84, 44, 40); c.strokeRect(x - 20, y - 84, 44, 40); }
    else { c.fillStyle = '#4a5a74'; c.fillRect(x - 28, y - 84, 56, 84); c.strokeRect(x - 28, y - 84, 56, 84); c.fillStyle = '#c03020'; c.fillRect(x - 28, y - 60, 56, 10); }
  }
  drawItem(c: CanvasRenderingContext2D, it: Item, cam: number) {
    const x = it.x - cam, y = this.fy(it.z) - it.y;
    const idx = { rifle: 3, pistol: 4, bento: 5, coffee: 6 }[it.kind]; const pa = A.props;
    const glow = (it.kind === 'rifle' || it.kind === 'pistol') && it.y <= 0 ? 0.5 + 0.5 * Math.sin(this.time * 8) : 0;
    if (glow) { c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(x, y - 10, 0, x, y - 10, 46); g.addColorStop(0, `rgba(255,170,60,${0.35 * glow})`); g.addColorStop(1, 'rgba(255,170,60,0)'); c.fillStyle = g; c.fillRect(x - 50, y - 60, 100, 100); c.restore(); }
    if (pa.frames[idx]) { c.save(); c.translate(x, y - 8); if (it.y > 0) c.rotate(it.spin); this.sprite(c, pa, idx, 0, 8, true); c.restore(); return; }
    c.save(); c.translate(x, y - 8); if (it.y > 0) c.rotate(it.spin);
    c.fillStyle = it.kind === 'bento' ? '#c03020' : it.kind === 'coffee' ? '#d0a020' : '#202024'; c.strokeStyle = '#000'; c.lineWidth = 2;
    if (it.kind === 'rifle') { c.fillRect(-34, -6, 68, 10); c.fillRect(-6, 0, 8, 14); c.strokeRect(-34, -6, 68, 10); }
    else if (it.kind === 'pistol') { c.fillRect(-14, -6, 28, 9); c.fillRect(-12, 0, 8, 12); }
    else if (it.kind === 'bento') { c.fillRect(-18, -12, 36, 22); c.strokeRect(-18, -12, 36, 22); }
    else { c.fillRect(-8, -16, 16, 26); c.strokeRect(-8, -16, 16, 26); }
    c.restore();
  }
  // three black hooked talons with a red edge (the Conductor's claw, torn off)
  clawShape(c: CanvasRenderingContext2D, s: number) {
    c.scale(s, s);
    for (let k = -1; k <= 1; k++) { c.save(); c.rotate(k * 0.32); c.beginPath(); c.moveTo(-6, 0); c.quadraticCurveTo(10, -30, 34, -26 - k * 4); c.quadraticCurveTo(14, -18, 6, 4); c.closePath();
      c.fillStyle = '#2a0a12'; c.fill(); c.shadowColor = '#ff2030'; c.shadowBlur = 10; c.strokeStyle = '#ff5060'; c.lineWidth = 2.5; c.stroke(); c.restore(); }
    c.fillStyle = '#2a0810'; c.beginPath(); c.ellipse(-6, 4, 14, 10, 0, 0, 7); c.fill();
  }
  // after the rip: the reaching pose with the claw arm gone at the shoulder, ichor pumping out; then his own claw in his chest
  drawArmless(c: CanvasRenderingContext2D, e: Enemy, a: Atlas, i: number, x: number, y: number, alpha: number) {
    const fr = a.frames[i]; if (!fr) return; const t = this.tx, w = fr[2] + 4, hh = fr[3] + 4;
    if (this.tc.width < w) this.tc.width = w; if (this.tc.height < hh) this.tc.height = hh;
    t.clearRect(0, 0, this.tc.width, this.tc.height); t.globalCompositeOperation = 'source-over'; drawFrame(t, a, i, fr[4] + 2, fr[5] + 2, a.faceRight, 1, 0);
    // forward of the shoulder, above the knee: gone
    t.globalCompositeOperation = 'destination-out'; const fw = a.faceRight ? 1 : -1, ax = fr[4] + 2, ay = fr[5] + 2;
    if (fw > 0) t.fillRect(ax + 30, 0, w, ay - 140); else t.fillRect(0, 0, ax - 30, ay - 140);
    t.globalCompositeOperation = 'source-over';
    c.save(); c.globalAlpha = alpha; c.translate(x, y); if ((e.face > 0) !== a.faceRight) c.scale(-1, 1); c.drawImage(this.tc, 0, 0, w, hh, -ax, -ay, w, hh); c.restore();
    const q = this.fin!.qte!, k = this.fin!.t - q.rt, sx = x + e.face * 30, sy = y - 190;
    if (k < 1.2 && Math.random() < 0.8) this.gore(e.x + e.face * 30, sy, 2, e.face, 0.5, 0.5, this.fy(e.z));
    c.save(); c.globalAlpha = alpha; c.fillStyle = '#3a0610'; c.beginPath(); c.ellipse(sx, sy, 12, 18, 0, 0, 7); c.fill(); c.fillStyle = '#ff3040'; c.beginPath(); c.ellipse(sx + e.face * 3, sy, 5, 9, 0, 0, 7); c.fill(); c.restore();
    if (k > 0.7) { c.save(); c.globalAlpha = alpha; c.translate(x - e.face * 4, y - 140); c.rotate(e.face > 0 ? Math.PI : 0); this.clawShape(c, 1.8); c.restore(); }
  }
  // the uncoupled back of the cab: tunnel rushing by, the rest of the train falling behind, sparks off the rails
  drawGap(c: CanvasRenderingContext2D, cam: number) {
    const r = this.room, gx = this.gapX - cam, t = this.time; if (gx <= 0) return;
    c.save(); c.beginPath(); c.rect(0, 0, gx, H); c.clip();
    const GP = IMG['tr_gap'];
    if (GP?.naturalWidth) { // v51: the painted tunnel (ChatGPT) with the rest of the train in it, shrinking away as it falls back
      c.fillStyle = '#050204'; c.fillRect(0, 0, gx, H);
      const cb = this.carBack, sc = Math.max(0.35, 1.25 / (1 + cb * 0.3)), iw = GP.naturalWidth * sc * (H / GP.naturalHeight), ih = H * sc, cx = gx * 0.5, cy = H * 0.42;
      c.drawImage(GP, cx - iw * 0.494, cy - ih * 0.415, iw, ih);
      const vg = c.createRadialGradient(cx, cy, ih * 0.25, cx, cy, Math.max(gx, ih) * 0.8); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(5,2,4,0.85)'); c.fillStyle = vg; c.fillRect(0, 0, gx, H);
    } else {
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#07030a'); g.addColorStop(0.6, '#140810'); g.addColorStop(1, '#2a1208'); c.fillStyle = g; c.fillRect(0, 0, gx, H);
    // tunnel lamps whipping past
    for (let i = 0; i < 4; i++) { const lx = gx + 80 - ((t * 1400 + i * 140) % (gx + 200)); c.fillStyle = 'rgba(255,170,80,0.55)'; c.fillRect(lx, 70, 10, 140); }
    // the rest of the train, falling back into the dark
    const cb = this.carBack, ex = gx * 0.55 - cb * cb * 40; if (ex > -40) {
      const sc = 1 / (1 + cb * 0.25); c.save(); c.globalAlpha = Math.max(0, 1 - cb / 6); c.translate(ex, r.floorBot); c.scale(sc, sc);
      const bg2 = c.createLinearGradient(-400, 0, 0, 0); bg2.addColorStop(0, '#120c10'); bg2.addColorStop(1, '#4a3a40'); c.fillStyle = bg2; c.fillRect(-400, -440, 400, 440); c.fillStyle = '#6a5a60'; c.fillRect(-14, -440, 14, 440);
      // its end door: a lit window full of red veins, the open doorway Ren came through
      c.fillStyle = 'rgba(255,90,70,0.85)'; c.fillRect(-120, -340, 80, 120); c.fillStyle = '#2a0608'; for (let k = 0; k < 4; k++) c.fillRect(-120 + k * 22, -340, 3, 120);
      c.fillStyle = '#ff3040'; for (const ly of [-60, -400]) { c.beginPath(); c.arc(-30, ly, 9, 0, 7); c.fill(); }
      c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(255,60,50,0.35)'; c.beginPath(); c.arc(-30, -60, 30, 0, 7); c.fill(); c.globalCompositeOperation = 'source-over';
      c.fillStyle = '#3a3036'; c.fillRect(0, -80, 40 + Math.sin(t * 9) * 4, 16); c.restore(); }
    // rails and sleepers below the floor line
    c.fillStyle = '#0a0606'; c.fillRect(0, r.floorBot - 10, gx, H - r.floorBot + 10);
    for (let i = 0; i < 8; i++) { const sx = gx + 40 - ((t * 2200 + i * 60) % (gx + 80)); c.fillStyle = '#2a1c16'; c.fillRect(sx, r.floorBot + 2, 22, H - r.floorBot); }
    c.fillStyle = '#8a8a92'; c.fillRect(0, r.floorBot - 2, gx, 3); c.fillRect(0, H - 14, gx, 3);
    }
    c.restore();
    // the torn edge of the cab: jagged black metal glowing hot at the rim, cut cables swinging
    c.save(); c.fillStyle = '#0c0608'; c.beginPath(); c.moveTo(gx, -10);
    for (let yy = 0; yy <= r.floorBot + 20; yy += 26) c.lineTo(gx + 6 + ((yy * 37) % 22), yy);
    c.lineTo(gx + 30, r.floorBot + 20); c.lineTo(gx + 30, -10); c.closePath(); c.fill();
    c.strokeStyle = `rgba(255,${120 + 60 * Math.sin(t * 13)},40,0.8)`; c.lineWidth = 2; c.beginPath();
    for (let yy = 0; yy <= r.floorBot + 20; yy += 26) c.lineTo(gx + 6 + ((yy * 37) % 22), yy); c.stroke();
    c.strokeStyle = '#140a0c'; c.lineWidth = 3; for (let k = 0; k < 3; k++) { const by = 90 + k * 50, sw = Math.sin(t * 3 + k) * 14; c.beginPath(); c.moveTo(gx + 4, by); c.quadraticCurveTo(gx - 20 + sw, by + 40, gx - 30 + sw * 1.4, by + 80); c.stroke(); }
    c.restore();
  }
  rivalBob() { return Math.sin(this.time * 7) * 2 + (this.rival ? Math.sin(this.time * 1.3) * 3 : 0); }
  // a second train on the next track: it pulls level with the cab, rides alongside, then falls away
  drawRival(c: CanvasRenderingContext2D) {
    const rv = this.rival!, t = rv.t, life = rv.life, sp = this.room.split || 386;
    const inK = Math.min(1, t / 1.3), outK = Math.max(0, (t - (life - 1.3)) / 1.3);
    const off = (1 - inK) * (1 - inK) * (W + 300) - outK * outK * (W + 600) + Math.sin(t * 0.9) * 30;
    const top = RIVAL_Y + this.rivalBob(); c.save(); c.translate(off, 0);
    const RP = IMG['tr_rival'];
    if (RP?.naturalWidth) { // v51: the painted carriage (ChatGPT), repeated down the length of the train
      const tw = RP.naturalWidth, th = RP.naturalHeight; c.save(); c.beginPath(); c.rect(-300, top, W + 900, sp - top); c.clip();
      for (let x = -300; x < W + 600; x += tw) c.drawImage(RP, x, top - 6, tw, th); c.restore();
    } else {
    const g = c.createLinearGradient(0, top, 0, sp); g.addColorStop(0, '#3a3e48'); g.addColorStop(0.15, '#22252c'); g.addColorStop(1, '#101216'); c.fillStyle = g; c.fillRect(-300, top, W + 600, sp - top);
    c.fillStyle = '#4a505c'; c.fillRect(-300, top, W + 600, 6); c.fillStyle = '#7a2028'; c.fillRect(-300, top + 98, W + 600, 6);
    // lit windows with still, staring passengers
    for (let k = -2; k < 9; k++) { const wx = k * 150 + 20; const wg = c.createLinearGradient(0, top + 26, 0, top + 88); wg.addColorStop(0, '#f4fbff'); wg.addColorStop(1, '#a8c8ff'); c.fillStyle = wg; c.fillRect(wx, top + 26, 100, 62);
      if (hash(k + 3) < 0.6) { c.fillStyle = 'rgba(10,10,20,0.9)'; const px = wx + 30 + hash(k + 9) * 40; c.beginPath(); c.arc(px, top + 54, 10, 0, 7); c.fill(); c.fillRect(px - 16, top + 63, 32, 25); if (hash(k + 1) < 0.5) { c.fillStyle = '#ff2030'; c.fillRect(px - 5, top + 51, 3, 2); c.fillRect(px + 2, top + 51, 3, 2); } }
      c.fillStyle = '#0c0d10'; c.fillRect(wx + 112, top + 20, 26, sp - top - 20); }
    }
    c.restore();
    // window light spills across the gap between the trains
    c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = `rgba(150,190,255,${0.08 * Math.min(inK, 1 - outK)})`; c.fillRect(0, top, W, H - top); c.restore();
  }
  // lights out: only his eyes and the claw glow in the black
  drawDarkGlow(c: CanvasRenderingContext2D, cam: number) {
    const dk = Math.min(1, this.darkT * 5, (5 - this.darkT) * 8);
    c.save(); c.globalCompositeOperation = 'lighter';
    for (const e of this.enemies) { if (!e.alive && e.st !== 'dying' || !e.drawA) continue; const fr = e.drawA.frames[e.drawI]; if (!fr) continue;
      const boss = e.type === 'boss', sc = e.drawSc, hh = fr[5] * sc, x = e.x - cam, y = this.fy(e.z) - e.y;
      const ex = x + e.face * hh * (boss ? 0.07 : 0.05), ey = y - hh * (boss ? 0.86 : 0.88), fl = 0.8 + 0.2 * Math.sin(this.time * 9 + e.x);
      // two slits of red
      for (const s of [-1, 1]) { const g = c.createRadialGradient(ex + s * 7, ey, 0, ex + s * 7, ey, boss ? 22 : 12); g.addColorStop(0, `rgba(255,240,200,${dk * fl})`); g.addColorStop(0.3, `rgba(255,40,40,${0.8 * dk * fl})`); g.addColorStop(1, 'rgba(255,0,0,0)'); c.fillStyle = g; c.fillRect(ex + s * 7 - 24, ey - 24, 48, 48); }
      if (!boss) continue;
      const tp = tipOf(e.drawA, e.drawI, 'punch'); if (!tp) continue;
      const cx = x + e.face * tp[0] * sc, cy = y + tp[1] * sc, g = c.createRadialGradient(cx, cy, 0, cx, cy, 60); g.addColorStop(0, `rgba(255,120,90,${0.9 * dk})`); g.addColorStop(0.35, `rgba(255,30,40,${0.5 * dk})`); g.addColorStop(1, 'rgba(255,0,0,0)');
      c.fillStyle = g; c.fillRect(cx - 60, cy - 60, 120, 120);
      c.strokeStyle = `rgba(255,60,60,${0.9 * dk})`; c.lineWidth = 3; for (let k = -1; k <= 1; k++) { c.beginPath(); c.moveTo(cx - e.face * 30, cy + k * 12 - 10); c.quadraticCurveTo(cx, cy + k * 12 - 22, cx + e.face * 14, cy + k * 14); c.stroke(); }
    }
    c.restore();
  }
  // the mash meter under the close-up
  drawQte(c: CanvasRenderingContext2D, f: NonNullable<Game['fin']>) {
    const q = f.qte!, t = f.t; c.save(); c.textAlign = 'center';
    if (q.rt < 0 && t > 0.5) {
      const pu = 1 + 0.1 * Math.abs(Math.sin(this.time * 16)), bw = 360, bx = W / 2 - bw / 2, by = H - 96, left = Math.max(0, 3.4 - t);
      c.save(); c.translate(W / 2, by - 26); c.scale(pu, pu); c.font = 'italic 700 34px Oswald, sans-serif'; c.lineWidth = 7; c.strokeStyle = '#000'; c.fillStyle = '#ffd23a'; c.strokeText('MASH HIT!', 0, 0); c.fillText('MASH HIT!', 0, 0); c.restore();
      c.fillStyle = 'rgba(0,0,0,0.7)'; c.fillRect(bx - 4, by - 4, bw + 8, 26); c.fillStyle = '#3a0810'; c.fillRect(bx, by, bw, 18);
      const g = c.createLinearGradient(bx, 0, bx + bw, 0); g.addColorStop(0, '#ff3040'); g.addColorStop(1, '#ffd23a'); c.fillStyle = g; c.fillRect(bx, by, bw * Math.min(1, q.fill), 18);
      c.strokeStyle = '#ffd23a'; c.lineWidth = 2; c.strokeRect(bx - 4, by - 4, bw + 8, 26);
      c.fillStyle = '#ff9aa4'; c.fillRect(bx, by + 22, bw * (left / 2.9), 3);
      c.font = '700 13px Oswald, sans-serif'; c.fillStyle = '#ffffff'; c.fillText(bossSkin === 'conductor' ? 'RIP THE CLAW OFF HIS ARM' : SHE.has(bossSkin) ? 'TEAR OFF HER DEMON ARM' : 'TEAR OFF HIS DEMON ARM', W / 2, by + 40);
    }
    c.restore();
  }
  drawPart(c: CanvasRenderingContext2D, p: P, cam: number) {
    const x = p.x - cam, y = p.y, k = 1 - p.t / p.life;
    switch (p.kind) {
      case 'claw': { c.save(); c.translate(x, y); c.rotate(p.r); this.clawShape(c, 2.2); c.restore(); break; }
      case 'star': {
        c.save(); c.translate(x, y); c.rotate(p.r); c.fillStyle = p.col; c.strokeStyle = '#5a2a00'; c.lineWidth = 1.5; c.globalAlpha = Math.min(1, k * 2);
        c.beginPath(); for (let j = 0; j < 10; j++) { const rr = j % 2 ? p.s * 0.45 : p.s; const a = j * Math.PI / 5 - Math.PI / 2; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); c.fill(); c.stroke(); c.restore(); break;
      }
      case 'aura': { const tw = 0.55 + 0.45 * Math.sin(p.t * 30 + p.r * 7), sz = p.s * (0.6 + 0.4 * k); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(1, k * 1.6) * tw; c.fillStyle = p.col; c.fillRect(x - sz / 2, y - sz / 2, sz, sz); c.globalAlpha *= 0.35; c.fillRect(x - sz * 0.15, y - sz * 2.2, sz * 0.3, sz * 4.4); c.restore(); break; }
      case 'hspark': { const k2 = 1 - p.t / p.life, len = 0.03 + 0.03 * k2; c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
        c.strokeStyle = `rgba(160,200,255,${0.35 * k2})`; c.lineWidth = p.s * 2.6; c.beginPath(); c.moveTo(x, y); c.lineTo(x - p.vx * len, y - p.vy * len); c.stroke();
        c.strokeStyle = `rgba(255,255,255,${Math.min(1, k2 * 1.4)})`; c.lineWidth = p.s; c.beginPath(); c.moveTo(x, y); c.lineTo(x - p.vx * len, y - p.vy * len); c.stroke(); c.restore(); break; }
      case 'hburst': { const k2 = p.t / p.life, R = p.s * (0.6 + 0.6 * k2), a0 = p.r; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 1 - k2; c.fillStyle = '#ffffff'; c.beginPath();
        for (let q = 0; q < 16; q++) { const a = a0 + q * Math.PI / 8, rr = q % 2 ? R * 0.16 : R * (q % 4 ? 0.62 : 1); c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); c.fill(); c.restore(); break; }
      case 'spark': c.strokeStyle = p.col; c.globalAlpha = k; c.lineWidth = p.s; c.beginPath(); c.moveTo(x, y); c.lineTo(x - p.vx * 0.03, y - p.vy * 0.03); c.stroke(); c.globalAlpha = 1; break;
      case 'debris': case 'shell': case 'glass': c.save(); c.translate(x, y); c.rotate(p.r); c.globalAlpha = Math.min(1, k * 3); c.fillStyle = p.col; c.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); c.restore(); break;
      case 'dust': c.globalAlpha = k * 0.5; c.fillStyle = p.col; c.beginPath(); c.arc(x, y, p.s * (1.6 - k * 0.6), 0, 7); c.fill(); c.globalAlpha = 1; break;
      case 'steam': { const age = p.t / p.life, rr = p.s * (0.6 + age * 1.8); c.save(); c.globalAlpha = Math.sin(Math.PI * age) * 0.13; const g = c.createRadialGradient(x, y, 0, x, y, rr); g.addColorStop(0, p.col); g.addColorStop(1, 'rgba(150,160,180,0)'); c.fillStyle = g; c.fillRect(x - rr, y - rr, rr * 2, rr * 2); c.restore(); break; }
      case 'drop': c.save(); c.globalAlpha = k * 0.8; c.fillStyle = p.col; c.fillRect(x - 1, y - 1, p.s, p.s * 1.6); c.restore(); break;
      case 'ripple': { const age = p.t / p.life; c.save(); c.globalAlpha = (1 - age) * 0.55; c.strokeStyle = p.col; c.lineWidth = 1.2; c.beginPath(); c.ellipse(x, y, p.s * (0.3 + age), p.s * 0.22 * (0.3 + age), 0, 0, 7); c.stroke(); c.restore(); break; }
      case 'puff': c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = k * 0.8; c.fillStyle = p.col; c.beginPath(); c.arc(x, y, p.s * (1.4 - k * 0.5), 0, 7); c.fill(); c.restore(); break;
      case 'ash': c.globalAlpha = k; c.fillStyle = p.col; c.save(); c.translate(x, y); c.rotate(p.r); c.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * 0.6); c.restore(); c.globalAlpha = 1; break;
      case 'slashfx': { // a thin crimson blade cut across the body, sharp in the middle
        c.save(); c.translate(x, y); c.rotate(p.r); c.globalCompositeOperation = 'lighter'; const L = p.s * (0.6 + 0.4 * Math.min(1, p.t / 0.06));
        const g = c.createLinearGradient(-L / 2, 0, L / 2, 0); g.addColorStop(0, 'rgba(255,40,80,0)'); g.addColorStop(0.5, `rgba(255,230,235,${k})`); g.addColorStop(1, 'rgba(255,40,80,0)');
        c.fillStyle = g; c.beginPath(); c.moveTo(-L / 2, 0); c.quadraticCurveTo(0, -5 * k - 1, L / 2, 0); c.quadraticCurveTo(0, 5 * k + 1, -L / 2, 0); c.fill(); c.restore(); break; }
      case 'charmfly': { c.save(); c.translate(x, y); c.rotate(p.r); c.globalAlpha = Math.min(1, k * 2); c.fillStyle = '#f4e6c8'; c.fillRect(-5, -10, 10, 20); c.fillStyle = '#c0102a'; c.fillRect(-1.5, -6, 3, 12); c.restore(); break; }
      case 'charm': { // the paper charm stuck to his chest, glowing
        c.save(); c.translate(x, y); c.rotate(0.12); c.globalAlpha = 0.95; c.fillStyle = '#f4e6c8'; c.fillRect(-7, -16, 14, 32); c.fillStyle = '#c0102a'; c.fillRect(-4, -11, 8, 3); c.fillRect(-1.5, -6, 3, 16); c.fillRect(-5, 3, 10, 2);
        c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(255,60,90,0.35)'; c.beginPath(); c.arc(0, 0, 22 + Math.sin(this.time * 30) * 3, 0, 7); c.fill(); c.restore(); break; }
      case 'sealring': { // the sealing circle on the floor: two rings and ticks, closing in
        c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = p.col; c.lineWidth = 3; c.globalAlpha = 0.9;
        c.beginPath(); c.ellipse(x, y, p.s, p.s * 0.24, 0, 0, 7); c.stroke(); c.lineWidth = 1.5; c.beginPath(); c.ellipse(x, y, p.s * 0.8, p.s * 0.19, 0, 0, 7); c.stroke();
        for (let j = 0; j < 12; j++) { const a = j * Math.PI / 6 + p.r * 2; c.beginPath(); c.moveTo(x + Math.cos(a) * p.s * 0.8, y + Math.sin(a) * p.s * 0.19); c.lineTo(x + Math.cos(a) * p.s, y + Math.sin(a) * p.s * 0.24); c.stroke(); }
        const g = c.createLinearGradient(0, y - 220, 0, y); g.addColorStop(0, 'rgba(255,40,80,0)'); g.addColorStop(1, 'rgba(255,40,80,0.28)'); c.fillStyle = g; c.fillRect(x - p.s, y - 220, p.s * 2, 220); c.restore(); break; }
      case 'ring': c.save(); c.strokeStyle = p.col; c.globalAlpha = k; c.lineWidth = 6 * k + 1; c.beginPath(); c.ellipse(x, y, p.s * (1 - k * 0.8), p.s * 0.22 * (1 - k * 0.8), 0, 0, 7); c.stroke(); c.restore(); break;
      case 'tracer': { c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = p.col; c.globalAlpha = k; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y); c.lineTo(p.x2! - cam, p.y2!); c.stroke(); c.lineWidth = 1; c.strokeStyle = '#fff4c0'; c.stroke(); c.restore(); break; }
      case 'spike': { const g = Math.min(1, p.t / 0.07), hh = p.s * g; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = k; c.fillStyle = p.col; c.beginPath(); c.moveTo(x - 7, y); c.lineTo(x + p.vx * 0.05, y - hh); c.lineTo(x + 7, y); c.closePath(); c.fill(); c.fillStyle = '#ffe0ff'; c.globalAlpha = k * 0.6; c.beginPath(); c.moveTo(x - 2, y); c.lineTo(x + p.vx * 0.05, y - hh * 0.85); c.lineTo(x + 2, y); c.closePath(); c.fill(); c.restore(); break; }
      case 'gore': c.save(); c.globalAlpha = Math.min(1, k * 3); c.fillStyle = p.col; c.beginPath(); c.ellipse(x, y, p.s, p.s * 0.75, Math.atan2(p.vy, p.vx), 0, 7); c.fill(); c.restore(); break;
      case 'gib': c.save(); c.translate(x, y); c.rotate(p.r); c.globalAlpha = Math.min(1, k * 3); c.fillStyle = p.col; c.strokeStyle = '#120404'; c.lineWidth = 2; c.beginPath(); c.ellipse(0, 0, p.s, p.s * 0.6, 0, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#5a0a14'; c.beginPath(); c.ellipse(p.s * 0.2, 0, p.s * 0.5, p.s * 0.3, 0, 0, 7); c.fill(); c.restore(); break;
      case 'splat': c.save(); c.globalAlpha = Math.min(0.85, k * 2); c.fillStyle = p.col; c.beginPath(); c.ellipse(x, y, p.s, p.s * 0.28, 0, 0, 7); c.fill(); c.restore(); break;
      case 'crack': { c.save(); c.globalAlpha = Math.min(1, k * 4) * 0.8; c.strokeStyle = '#100808'; c.lineWidth = 2; c.translate(x, y); for (let j = 0; j < 7; j++) { const a = j * 0.9 + p.r; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * p.s * 0.5, Math.sin(a) * p.s * 0.5); c.lineTo(Math.cos(a + 0.3) * p.s, Math.sin(a + 0.3) * p.s); c.stroke(); } c.restore(); break; }
    }
    c.globalAlpha = 1;
  }
  drawLighting(c: CanvasRenderingContext2D, cam: number) {
    const r = this.room, L = this.lx; const t = this.time;
    L.globalCompositeOperation = 'source-over'; L.clearRect(0, 0, W, H);
    const [tr, tg, tb] = r.tint; const dk = this.darkT > 0 ? Math.min(1, this.darkT * 5, (5 - this.darkT) * 8) : 0; L.fillStyle = `rgba(${Math.round(tr * (1 - dk))},${Math.round(tg * (1 - dk))},${Math.round(tb * (1 - dk))},${r.dark + (0.93 - r.dark) * dk})`; L.fillRect(0, 0, W, H);
    L.globalCompositeOperation = 'destination-out';
    const lampOn0 = (l: { flick?: number; x: number }): number => !l.flick ? 1 : (Math.sin(t * 23 + l.x) + Math.sin(t * 7.3 + l.x * 0.3) > -2 + l.flick * 3.2 ? 1 : 0.15);
    const lampOn = (l: { flick?: number; x: number }): number => { const j = this.lampHit.get(l); return (j ? (Math.random() < 0.45 ? 0.08 : 1.25) : lampOn0(l)) * (1 - dk); };
    for (const l of r.lamps) {
      const x = l.x - cam; if (x < -l.r || x > W + l.r) continue; const on = lampOn(l);
      // pool on the floor + cone from the tube
      const g = L.createRadialGradient(x, l.y, 0, x, l.y, l.r); g.addColorStop(0, `rgba(0,0,0,${0.85 * on})`); g.addColorStop(1, 'rgba(0,0,0,0)'); L.fillStyle = g; L.beginPath(); L.arc(x, l.y, l.r, 0, 7); L.fill();
      if (l.pool) { L.save(); L.translate(x, r.floorBot - 50); L.scale(1, 0.35); const g2 = L.createRadialGradient(0, 0, 0, 0, 0, l.r * 0.9); g2.addColorStop(0, `rgba(0,0,0,${0.9 * on})`); g2.addColorStop(1, 'rgba(0,0,0,0)'); L.fillStyle = g2; L.beginPath(); L.arc(0, 0, l.r * 0.9, 0, 7); L.fill(); L.restore();
        L.beginPath(); L.moveTo(x - 30, l.y); L.lineTo(x + 30, l.y); L.lineTo(x + l.r * 0.7, r.floorBot); L.lineTo(x - l.r * 0.7, r.floorBot); L.closePath(); const g3 = L.createLinearGradient(0, l.y, 0, r.floorBot); g3.addColorStop(0, `rgba(0,0,0,${0.5 * on})`); g3.addColorStop(1, `rgba(0,0,0,${0.15 * on})`); L.fillStyle = g3; L.fill(); }
    }
    for (const l of this.lights) { const k = l.i * (1 - l.t / l.life); const g = L.createRadialGradient(l.x - cam, l.y, 0, l.x - cam, l.y, l.r); g.addColorStop(0, `rgba(0,0,0,${Math.min(1, k)})`); g.addColorStop(1, 'rgba(0,0,0,0)'); L.fillStyle = g; L.beginPath(); L.arc(l.x - cam, l.y, l.r, 0, 7); L.fill(); }
    // the hero always has a little light so you can read him
    const h = this.hero;
    // the gap's sparks light the back of the cab
    if (this.gapX) { const gx = this.gapX - cam - 40, gy = r.floorBot - 40; const g = L.createRadialGradient(gx, gy, 0, gx, gy, 260); g.addColorStop(0, `rgba(0,0,0,${0.6 + 0.2 * Math.random()})`); g.addColorStop(1, 'rgba(0,0,0,0)'); L.fillStyle = g; L.fillRect(gx - 260, gy - 260, 520, 520); }
    { const g = L.createRadialGradient(h.x - cam, this.fy(h.z) - 100, 0, h.x - cam, this.fy(h.z) - 100, 190); g.addColorStop(0, 'rgba(0,0,0,0.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); L.fillStyle = g; L.fillRect(h.x - cam - 200, this.fy(h.z) - 300, 400, 400); }
    // tunnel lights sweeping across everyone
    const wl = windowLight(this.tfx, r);
    if (wl.red > 0) { L.fillStyle = `rgba(0,0,0,${0.35 * wl.red})`; L.fillRect(0, 150, W, H - 150); }
    if (wl.strobe > 0) { L.fillStyle = `rgba(0,0,0,${0.7 * wl.strobe})`; L.fillRect(0, 0, W, H); }
    if (r.sweep && wl.sweep > 0.01) { const ph = (t % r.sweep.every) / r.sweep.every; const x = W * 1.3 - ph * W * 1.8; const g = L.createLinearGradient(x - 160, 0, x + 160, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, `rgba(0,0,0,${(r.blackout ? 0.7 : 0.45) * wl.sweep})`); g.addColorStop(1, 'rgba(0,0,0,0)'); L.fillStyle = g; L.fillRect(x - 160, 0, 320, H); }
    c.drawImage(this.lc, 0, 0);
    // coloured glow (additive)
    c.save(); c.globalCompositeOperation = 'lighter';
    for (const l of r.lamps) { const x = l.x - cam; if (x < -l.r || x > W + l.r) continue; const on = lampOn(l); const [R, G, B] = l.col;
      const g = c.createRadialGradient(x, l.y, 0, x, l.y, l.r * 0.8); g.addColorStop(0, `rgba(${R},${G},${B},${0.22 * on})`); g.addColorStop(1, `rgba(${R},${G},${B},0)`); c.fillStyle = g; c.beginPath(); c.arc(x, l.y, l.r * 0.8, 0, 7); c.fill();
      if (l.pool && on > 0.5) { c.fillStyle = `rgba(${R},${G},${B},0.85)`; c.fillRect(x - 46, l.y - 4, 92, 6); } }
    for (const l of this.lights) { const k = l.i * (1 - l.t / l.life); const [R, G, B] = l.col; const g = c.createRadialGradient(l.x - cam, l.y, 0, l.x - cam, l.y, l.r * 0.7); g.addColorStop(0, `rgba(${R},${G},${B},${Math.min(0.75, k * 0.6)})`); g.addColorStop(1, `rgba(${R},${G},${B},0)`); c.fillStyle = g; c.beginPath(); c.arc(l.x - cam, l.y, l.r * 0.7, 0, 7); c.fill();
      if (l.life < 0.1) { c.fillStyle = `rgba(255,240,180,${k})`; c.beginPath(); c.moveTo(l.x - cam, l.y - 14); c.lineTo(l.x - cam + 40 * Math.sign(l.x - h.x || 1), l.y); c.lineTo(l.x - cam, l.y + 14); c.lineTo(l.x - cam - 8 * Math.sign(l.x - h.x || 1), l.y); c.fill(); } }
    if (wl.red > 0) { const g = c.createLinearGradient(0, 160, 0, H); g.addColorStop(0, `rgba(255,50,40,${0.16 * wl.red})`); g.addColorStop(1, `rgba(160,30,90,${0.08 * wl.red})`); c.fillStyle = g; c.fillRect(0, 160, W, H - 160); }
    if (wl.strobe > 0) { c.fillStyle = `rgba(170,210,255,${0.14 * wl.strobe})`; c.fillRect(0, 0, W, H); }
    if (r.demon !== undefined) { const x = Math.max(0, r.demon - cam); const g = c.createLinearGradient(x, 0, W + 200, 0); g.addColorStop(0, 'rgba(255,20,30,0)'); g.addColorStop(1, `rgba(255,20,30,${(0.16 + 0.05 * Math.sin(t * 2)) * (1 - dk)})`); c.fillStyle = g; c.fillRect(x, 0, W - x, H); }
    c.restore();
  }
  drawForeground(c: CanvasRenderingContext2D, cam: number) {
    const r = this.room; const hx = this.hero.x - cam;
    for (const px of r.poles || []) {
      // a chrome grab pole close to the camera (parallax 1.25), fading when it would hide Ren
      const X = px * 1.25 - cam * 1.25; if (X < -40 || X > W + 40) continue;
      c.save(); c.globalAlpha = Math.abs(X - hx) < 70 ? 0.3 : 0.9;
      const g = c.createLinearGradient(X - 8, 0, X + 8, 0); g.addColorStop(0, '#0a0a10'); g.addColorStop(0.35, '#3a4250'); g.addColorStop(0.5, '#9aa8b8'); g.addColorStop(0.7, '#2a303a'); g.addColorStop(1, '#08080c');
      c.fillStyle = g; c.fillRect(X - 8, 0, 16, H); c.restore();
    }
    drawStraps(c, this.tfx, r);
  }
}
