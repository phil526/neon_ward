// v48 (Philip 6 Dec): a story map between stages. The city of Kurozaki drawn as a night-time route map; every stage is a
// painted node (its own background plate), and the fighter's marker travels on its own from the stage just cleared to the next one.
// Co-op uses the same map to pick whose path to take next (two lit destinations, left/right to choose).
import { IMG, A, type Atlas } from './assets';
import { sfx } from './audio';
import { ROOMS, stageStart, STAGE_NAME } from './level';

type HK = 'ren' | 'kyo';
const W = 960, H = 540;
// where each stage sits on the city map; both routes meet at the crater in the middle (the Last Stop)
export const MAP_POS: Record<string, [number, number]> = {
  ren1: [112, 438], ren2: [250, 326], ren3: [128, 214], ren4: [286, 132], ren5: [398, 228],
  kyo1: [848, 438], kyo2: [710, 326], kyo3: [832, 214], kyo4: [674, 132], kyo5: [562, 228],
  ren6: [480, 392], kyo6: [480, 392],
};
// what each node shows: the stage's first painted plate (the finale uses its crater plate)
const thumbOf = (k: string) => { const h = k.slice(0, 3) as HK, act = +k.slice(3), ri = stageStart(h, act); return ri >= 0 ? ROOMS[ri].bg[0] : ''; };
const route = (h: HK) => [1, 2, 3, 4, 5, 6].map((a) => h + a);
export const HERO_COL: Record<HK, string> = { ren: '#b45cff', kyo: '#ff3a6a' };

let base: HTMLCanvasElement | null = null, basePainted = false;
function names(c: CanvasRenderingContext2D) {
  // district names, faint
  c.font = '700 11px Oswald, sans-serif'; c.fillStyle = 'rgba(200,210,255,0.22)'; c.textAlign = 'center';
  for (const [t, x, y] of [['KUROZAKI', 60, 350], ['NEON SPRAWL', 340, 400], ['SHINSEN WARD', 900, 350], ['KURO RIVER', 640, 440], ['OLD SHRINE HILL', 890, 160], ['CENTRAL', 470, 140]] as [string, number, number][]) c.fillText(t, x, y);
}
function vignette(c: CanvasRenderingContext2D) {
  // vignette
  const v = c.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, W * 0.7); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.7)'); c.fillStyle = v; c.fillRect(0, 0, W, H);
}
// the city itself: drawn once into a canvas (blocks, river, rail line, the crater) so each frame only adds the live parts
function city(): HTMLCanvasElement {
  const P = IMG['map_city'], painted = !!P?.naturalWidth;
  if (base && basePainted === painted) return base;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d')!;
  if (painted) { // v51: the painted city (ChatGPT), dimmed so the stage nodes read on top; then the faint names and vignette
    c.fillStyle = '#05040c'; c.fillRect(0, 0, W, H); c.drawImage(P, -52, -84, P.naturalWidth, P.naturalHeight); c.fillStyle = 'rgba(4,4,14,0.32)'; c.fillRect(0, 0, W, H);
    names(c); vignette(c); base = cv; basePainted = true; return cv;
  }
  let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#0b0d1e'); g.addColorStop(0.55, '#0e0a1a'); g.addColorStop(1, '#170812'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  // blueprint grid
  c.strokeStyle = 'rgba(90,130,200,0.07)'; c.lineWidth = 1; for (let x = 0; x < W; x += 24) { c.beginPath(); c.moveTo(x + 0.5, 0); c.lineTo(x + 0.5, H); c.stroke(); } for (let y = 0; y < H; y += 24) { c.beginPath(); c.moveTo(0, y + 0.5); c.lineTo(W, y + 0.5); c.stroke(); }
  // city blocks, a few lit windows
  for (let i = 0; i < 260; i++) { const x = rnd() * W, y = 60 + rnd() * (H - 60), w = 14 + rnd() * 40, h = 10 + rnd() * 28; c.fillStyle = `rgba(${40 + rnd() * 30},${44 + rnd() * 30},${80 + rnd() * 40},${0.18 + rnd() * 0.2})`; c.fillRect(x, y, w, h); if (rnd() < 0.35) { c.fillStyle = rnd() < 0.5 ? 'rgba(255,210,120,0.35)' : 'rgba(255,80,140,0.3)'; c.fillRect(x + rnd() * w, y + rnd() * h, 2, 2); } }
  // main roads
  c.strokeStyle = 'rgba(160,170,210,0.14)'; c.lineWidth = 5; for (const [a, b, d, e] of [[0, 270, W, 250], [0, 140, W, 170], [480, 50, 470, H], [180, 50, 260, H], [760, 50, 690, H]]) { c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke(); }
  // the Kuro river winds through the east side and under the Floodworks
  c.strokeStyle = 'rgba(40,110,190,0.55)'; c.lineWidth = 22; c.lineCap = 'round'; c.beginPath(); c.moveTo(W + 20, 60); c.bezierCurveTo(760, 60, 690, 170, 620, 270); c.bezierCurveTo(560, 360, 650, 470, 600, H + 20); c.stroke();
  c.strokeStyle = 'rgba(120,190,255,0.25)'; c.lineWidth = 2; c.stroke();
  // the Kurozaki line: sleepers along the rail from the depot to the Last Stop
  c.strokeStyle = 'rgba(230,230,240,0.32)'; c.lineWidth = 2; c.setLineDash([10, 6]); c.beginPath(); c.moveTo(-10, 470); c.quadraticCurveTo(250, 440, 480, 352); c.quadraticCurveTo(700, 270, W + 10, 300); c.stroke(); c.setLineDash([]);
  // the crater where every gate meets
  const cx = MAP_POS.ren6[0], cy = MAP_POS.ren6[1]; const rg = c.createRadialGradient(cx, cy, 10, cx, cy, 120); rg.addColorStop(0, 'rgba(255,40,60,0.45)'); rg.addColorStop(0.5, 'rgba(120,0,30,0.25)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = rg; c.fillRect(cx - 130, cy - 130, 260, 260);
  names(c); vignette(c);
  base = cv; return cv;
}

export interface MapRes { g: string; t: number; c: number }
export interface MapView {
  t: number;
  heroes: HK[];            // whose routes are lit (one in single player, both in co-op)
  cleared: Set<string>;    // stage keys already beaten
  from?: string; to?: string; // the marker travels from -> to
  faces: string[];         // portrait image keys for the markers (P1, P2)
  sub?: string;            // the next stage's one-line lore
  choice?: string[]; sel?: number; // co-op: the two destinations to pick from, and which one is highlighted
  prompt?: string;
  res?: Record<string, MapRes>; // v54: grade, time and best combo of each cleared stage
  lore?: Record<string, string>; // v54: every stage's one-line lore (for browsing back through the case files)
  focus?: string;          // v54: a stage being browsed (camera and card go to it)
}
// v54 timeline (Philip 6 Dec "add all 10 of the map ideas"): zoomed on the stage just cleared while its stamp lands, pull back over
// the whole city, the car drives the route as it inks itself in, then push in on the destination and open its case file.
export const MAP_TRAVEL = [1.6, 3.4];
export const MAP_AUTO = 8.0;      // seconds before the map moves on by itself (HIT skips at any time)
const CARD_AT = 3.5, CHAT_AT = 3.9;
const ease = (k: number) => k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
const cl = (k: number) => Math.max(0, Math.min(1, k));
// the path between two nodes on the map: a gentle arc
function arc(a: [number, number], b: [number, number], k: number): [number, number] {
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 - Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.18;
  const u = 1 - k; return [u * u * a[0] + 2 * u * k * mx + k * k * b[0], u * u * a[1] + 2 * u * k * my + k * k * b[1]];
}
function face(c: CanvasRenderingContext2D, img: string, x: number, y: number, r: number, col: string) {
  c.save(); c.shadowColor = col; c.shadowBlur = 16; c.fillStyle = '#0a0612'; c.beginPath(); c.arc(x, y, r + 3, 0, 6.29); c.fill(); c.shadowBlur = 0;
  c.beginPath(); c.arc(x, y, r, 0, 6.29); c.clip(); const im = IMG[img]; if (im?.naturalWidth) c.drawImage(im, x - r, y - r, r * 2, r * 2); c.restore();
  c.save(); c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); c.arc(x, y, r + 1.5, 0, 6.29); c.stroke(); c.restore();
}
const ORDER = [...route('ren').slice(0, 5), ...route('kyo').slice(0, 5), 'ren6'];
export const MAP_ORDER = ORDER;
const isFin = (k: string) => k.endsWith('6');
const nodeKey = (k: string) => isFin(k) ? 'ren6' : k;

// ---- who waits at the end of each stage (wanted posters, the destination card's silhouette) ----
const BOSS: Record<string, [string, string, string]> = { // atlas, face painting, name
  ren1: ['boss', 'boss_face', 'THE CONDUCTOR'], ren2: ['baron', 'face_baron', 'BARON SHIROGANE'], ren3: ['abbot', 'face_abbot', 'THE ABBOT'], ren4: ['madam', 'face_madam', 'THE MADAM'], ren5: ['anchor', 'face_anchor', 'THE ANCHORMAN'],
  kyo1: ['matron', 'matron_face', 'THE MATRON'], kyo2: ['kagami', 'face_kagami', 'DR. KAGAMI'], kyo3: ['fox', 'face_fox', 'THE FOX PRIESTESS'], kyo4: ['hag', 'face_hag', 'THE RIVER HAG'], kyo5: ['director', 'face_director', 'THE DIRECTOR'],
  ren6: ['lastpass', 'face_lastpass', 'THE LAST PASSENGER'], kyo6: ['lastpass', 'face_lastpass', 'THE LAST PASSENGER'],
};
// what Ren or Kyoko says about the place they're heading to (case-file chatter)
const CHAT: Record<string, string> = {
  ren2: "The Baron's men run every arcade on the Sprawl. If anyone's seen Mio, somebody there is going to talk.",
  ren3: "The sky's torn open over the terminal. Mio's on the other side, so that's where I'm going.",
  ren4: 'Lanterns, masks and music all night. Every show on the Row ends with somebody missing.',
  ren5: "Every screen in the city is showing her face. Time to pull the plug on that station.",
  ren6: "Last stop. Whatever's waiting down in that crater gets off here with me.",
  kyo2: 'The Ministry sealed the ward and walked away. Their gate lab is still humming.',
  kyo3: 'A thousand torii up the hill, and one old seal holding the rest of them shut.',
  kyo4: "The shrine held. The river didn't. Something is swimming up through the sluices.",
  kyo5: "The Director signed every order. Forty floors up, he's still sitting at his desk.",
  kyo6: "One train left in this city. I'm not letting it leave with her on board.",
  ren1: 'The last train never made it to the depot. Somebody has to walk the line.', kyo1: 'Shinsen Ward is under quarantine, and something is walking the wards.',
};
const GRADE_COL: Record<string, string> = { S: '#ff3050', A: '#ffd23a', B: '#60ff90', C: '#60c0ff', D: '#9a90b0' };
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

// ---- the living city: fires, the river, the elevated line and its train, searchlights (all on the painted map) ----
const FIRES: [number, number, number][] = [[262, 100, 1], [378, 232, 1], [228, 378, 0.9], [735, 152, 1], [790, 402, 0.9], [430, 12, 0.7], [548, 432, 0.8], [418, 440, 0.7], [600, 452, 0.6]];
const RIVER: [number, number][] = [[548, -5], [548, 40], [575, 95], [610, 140], [630, 200], [622, 260], [615, 300], [628, 350], [655, 400], [690, 445], [705, 500], [708, 545]];
const RAIL: [number, number][] = [[-60, 270], [120, 274], [240, 291], [360, 273], [480, 266], [600, 271], [720, 287], [840, 300], [1020, 316]];
const LIGHTS: [number, number, number][] = [[880, 336, -2.2], [96, 330, -0.9], [700, 30, 1.9]];
const CRATER: [number, number] = [480, 400];
function along(pts: [number, number][], d: number): [number, number, number] {
  for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d <= l || i === pts.length - 2) { const k = Math.min(1, d / l); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, Math.atan2(b[1] - a[1], b[0] - a[0])]; } d -= l; }
  return [pts[0][0], pts[0][1], 0];
}
const RAIL_LEN = RAIL.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - RAIL[i][0], p[1] - RAIL[i][1]), 0);
function living(c: CanvasRenderingContext2D, t: number, p: number) {
  c.save();
  // the river: light glinting on the water as it flows south
  c.lineCap = 'round'; c.lineJoin = 'round';
  for (const [w, dash, gap, sp, a] of [[3, 7, 26, 26, 0.32], [1.5, 4, 17, 40, 0.42]] as number[][]) {
    c.strokeStyle = `rgba(170,215,255,${a})`; c.lineWidth = w; c.setLineDash([dash, gap]); c.lineDashOffset = -t * sp;
    c.beginPath(); RIVER.forEach(([x, y], i) => i ? c.lineTo(x + 4 * Math.sin(y * 0.05 + w), y) : c.moveTo(x, y)); c.stroke();
  }
  c.setLineDash([]);
  c.globalCompositeOperation = 'lighter';
  // fires: flickering glows with embers rising off them
  FIRES.forEach(([x, y, s], i) => {
    const f = 0.65 + 0.35 * Math.sin(t * 11 + i * 2.1) * Math.sin(t * 6.7 + i), r = (20 + 6 * f) * s;
    const g = c.createRadialGradient(x, y, 1, x, y, r); g.addColorStop(0, `rgba(255,190,90,${0.55 * f})`); g.addColorStop(0.45, `rgba(255,90,20,${0.3 * f})`); g.addColorStop(1, 'rgba(255,40,0,0)');
    c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
    for (let e = 0; e < 3; e++) { const k = (t * 0.6 + e / 3 + i * 0.37) % 1; c.fillStyle = `rgba(255,170,70,${(1 - k) * 0.8})`; c.fillRect(x + Math.sin(k * 6 + e + i) * 6, y - k * 26 * s, 1.6, 1.6); }
  });
  // the crater breathes, harder as the outbreak spreads
  { const [x, y] = CRATER, k = 0.5 + 0.5 * Math.sin(t * 2.3), r = 52 + 18 * k + 30 * p; const g = c.createRadialGradient(x, y, 4, x, y, r); g.addColorStop(0, `rgba(255,60,70,${0.32 + 0.25 * p + 0.15 * k})`); g.addColorStop(1, 'rgba(255,0,30,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
  // searchlights sweeping the streets
  LIGHTS.forEach(([x, y, a0], i) => {
    const a = a0 + Math.sin(t * 0.45 + i * 2.3) * 0.65, L = 250, w = 0.11;
    const g = c.createLinearGradient(x, y, x + Math.cos(a) * L, y + Math.sin(a) * L); g.addColorStop(0, 'rgba(210,225,255,0.2)'); g.addColorStop(1, 'rgba(210,225,255,0)');
    c.fillStyle = g; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a - w) * L, y + Math.sin(a - w) * L); c.lineTo(x + Math.cos(a + w) * L, y + Math.sin(a + w) * L); c.closePath(); c.fill();
    c.fillStyle = 'rgba(230,240,255,0.7)'; c.beginPath(); c.arc(x, y, 2.5, 0, 6.29); c.fill();
  });
  c.globalCompositeOperation = 'source-over';
  // a train runs the elevated Kurozaki line
  const head = ((t * 70) % (RAIL_LEN + 300)) - 120;
  for (let k = 0; k < 5; k++) {
    const d = head - k * 25; if (d < 0 || d > RAIL_LEN) continue; const [x, y, a] = along(RAIL, d);
    c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = '#1a1826'; c.strokeStyle = 'rgba(200,200,230,0.6)'; c.lineWidth = 1; c.fillRect(-11, -3.2, 22, 6.4); c.strokeRect(-11, -3.2, 22, 6.4);
    c.fillStyle = 'rgba(255,220,140,0.9)'; for (let w = -8; w <= 6; w += 4.5) c.fillRect(w, -1.5, 2.6, 3); c.restore();
  }
  { const [x, y, a] = along(RAIL, Math.max(0, Math.min(RAIL_LEN, head + 12))); if (head > -10 && head < RAIL_LEN) { c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(x, y, 0, x, y, 22); g.addColorStop(0, 'rgba(255,240,190,0.5)'); g.addColorStop(1, 'rgba(255,240,190,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(x, y); c.arc(x, y, 26, a - 0.35, a + 0.35); c.closePath(); c.fill(); } }
  c.restore();
}
// ---- the outbreak: a red zone round the crater that grows with every stage cleared ----
let specks: [number, number, number][] = [];
function outbreak(c: CanvasRenderingContext2D, t: number, p: number) {
  const [x, y] = CRATER, R = 110 + 250 * p;
  if (!specks.length) { let s = 3; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 60; i++) specks.push([rnd() * 6.283, Math.sqrt(rnd()), rnd() * 6]); }
  c.save();
  const g = c.createRadialGradient(x, y, 20, x, y, R); g.addColorStop(0, `rgba(255,20,50,${0.2 + 0.14 * p})`); g.addColorStop(0.72, `rgba(190,0,40,${0.11 + 0.1 * p})`); g.addColorStop(1, 'rgba(120,0,20,0)');
  c.fillStyle = g; c.beginPath(); c.arc(x, y, R, 0, 6.29); c.fill();
  c.strokeStyle = `rgba(255,40,60,${0.4 + 0.2 * Math.sin(t * 3)})`; c.lineWidth = 2; c.setLineDash([12, 8]); c.lineDashOffset = t * 18; c.beginPath(); c.arc(x, y, R * 0.9, 0, 6.29); c.stroke(); c.setLineDash([]);
  for (const [a, r, ph] of specks) { const k = 0.5 + 0.5 * Math.sin(t * 4 + ph); c.fillStyle = `rgba(255,60,80,${0.5 * k})`; c.fillRect(x + Math.cos(a) * r * R * 0.88, y + Math.sin(a) * r * R * 0.6, 2, 2); }
  c.restore();
}
// ---- fog over districts nobody has reached yet ----
let fogImg: HTMLCanvasElement | null = null;
function fogSprite(): HTMLCanvasElement {
  if (fogImg) return fogImg; const cv = document.createElement('canvas'); cv.width = 240; cv.height = 190; const c = cv.getContext('2d')!;
  let s = 11; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 34; i++) { const x = 40 + rnd() * 160, y = 35 + rnd() * 120, r = 26 + rnd() * 42; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${62 + rnd() * 24},${58 + rnd() * 20},${78 + rnd() * 24},0.24)`); g.addColorStop(1, 'rgba(40,36,56,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
  return (fogImg = cv);
}
// ---- the car that drives the route (Ren's white coupe, Kyoko's black sedan) ----
function car(c: CanvasRenderingContext2D, x: number, y: number, a: number, h: HK, lit: boolean) {
  c.save(); c.translate(x, y); c.rotate(a);
  if (lit) { c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createLinearGradient(12, 0, 64, 0); g.addColorStop(0, 'rgba(255,240,180,0.5)'); g.addColorStop(1, 'rgba(255,240,180,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(12, -4); c.lineTo(64, -16); c.lineTo(64, 16); c.lineTo(12, 4); c.closePath(); c.fill(); c.restore(); }
  c.shadowColor = 'rgba(0,0,0,0.8)'; c.shadowBlur = 6; c.shadowOffsetY = 2;
  c.fillStyle = h === 'ren' ? '#f2f0ec' : '#1c1a22'; c.strokeStyle = HERO_COL[h]; c.lineWidth = 1.5;
  c.beginPath(); c.moveTo(-13, -6); c.lineTo(9, -6); c.quadraticCurveTo(14, -6, 14, 0); c.quadraticCurveTo(14, 6, 9, 6); c.lineTo(-13, 6); c.closePath(); c.fill(); c.shadowColor = 'transparent'; c.stroke();
  c.fillStyle = '#20283a'; c.fillRect(2, -4.6, 5, 9.2); c.fillRect(-10, -4.2, 3.5, 8.4);   // windscreen, rear window
  c.fillStyle = h === 'ren' ? '#d8d4cc' : HERO_COL.kyo; c.fillRect(-6, -4.6, 7.5, 9.2);   // roof
  c.fillStyle = '#ff2030'; c.fillRect(-13.5, -5, 1.5, 2.5); c.fillRect(-13.5, 2.5, 1.5, 2.5);
  c.fillStyle = '#fff6c0'; c.fillRect(12.5, -4.5, 1.5, 2); c.fillRect(12.5, 2.5, 1.5, 2);
  c.restore();
}
// ---- boss silhouettes for the destination card (cut from each boss's sprite sheet) ----
const silCache: Record<string, HTMLCanvasElement> = {};
function silhouette(key: string): HTMLCanvasElement | null {
  if (silCache[key]) return silCache[key]; const a = (A as unknown as Record<string, Atlas>)[key];
  if (!a || !a.frames.length || !a.img.complete || !a.img.naturalWidth) return null; const f = a.frames[0];
  const cv = document.createElement('canvas'); cv.width = f[2]; cv.height = f[3]; const c = cv.getContext('2d')!;
  if (a.faceRight) { c.translate(f[2], 0); c.scale(-1, 1); } // every silhouette faces left, towards the painting
  c.drawImage(a.img, f[0], f[1], f[2], f[3], 0, 0, f[2], f[3]); c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = 'source-in'; c.fillStyle = '#07040c'; c.fillRect(0, 0, f[2], f[3]);
  return (silCache[key] = cv);
}
function cover(c: CanvasRenderingContext2D, im: HTMLImageElement, x: number, y: number, w: number, h: number, fx = 0.5, fy = 0.5) {
  const s = Math.max(w / im.naturalWidth, h / im.naturalHeight), sw = w / s, sh = h / s; c.drawImage(im, (im.naturalWidth - sw) * fx, (im.naturalHeight - sh) * fy, sw, sh, x, y, w, h);
}
function skull(c: CanvasRenderingContext2D, x: number, y: number, on: boolean) {
  c.save(); c.fillStyle = on ? '#ff3a4a' : 'rgba(255,255,255,0.16)'; if (on) { c.shadowColor = '#ff2030'; c.shadowBlur = 6; }
  c.beginPath(); c.arc(x, y - 1, 5.5, 0, 6.29); c.fill(); c.fillRect(x - 3.5, y + 2, 7, 4.5); c.shadowBlur = 0;
  c.fillStyle = '#0a0610'; c.beginPath(); c.arc(x - 2.1, y - 1, 1.6, 0, 6.29); c.arc(x + 2.1, y - 1, 1.6, 0, 6.29); c.fill(); c.fillRect(x - 0.6, y + 2.6, 1.2, 3); c.restore();
}
function wrap(c: CanvasRenderingContext2D, s: string, w: number): string[] {
  const out: string[] = []; let line = ''; for (const word of s.split(' ')) { const tst = line ? line + ' ' + word : word; if (c.measureText(tst).width > w && line) { out.push(line); line = word; } else line = tst; } if (line) out.push(line); return out;
}
// the destination card: the place, its boss in silhouette, how dangerous it is (or, for a cleared stage, how you did)
function card(c: CanvasRenderingContext2D, v: MapView, k: string, x: number, y: number, a: number) {
  const CW = 340, done = v.cleared.has(k) || (isFin(k) && (v.cleared.has('ren6') || v.cleared.has('kyo6'))), h = k.slice(0, 3) as HK, act = +k.slice(3), col = isFin(k) ? '#ff2a3a' : HERO_COL[h];
  c.save(); c.globalAlpha = a; c.translate(x, y + (1 - a) * -24);
  c.fillStyle = 'rgba(6,4,12,0.9)'; c.beginPath(); c.moveTo(0, 0); c.lineTo(CW, 0); c.lineTo(CW, 262); c.lineTo(18, 262); c.lineTo(0, 244); c.closePath(); c.fill();
  c.strokeStyle = col; c.lineWidth = 2; c.stroke();
  c.textAlign = 'left'; c.font = '700 11px Oswald, sans-serif'; c.fillStyle = '#ffd23a';
  const who = isFin(k) ? 'FINALE' : h === 'ren' ? "REN'S PATH" : "KYOKO'S PATH"; c.fillText(`${done ? 'CASE CLOSED' : v.focus === k || !v.to && !v.choice ? 'CASE FILE' : 'NEXT DESTINATION'}  ·  ${who}  ·  STAGE ${act}`, 12, 17);
  // the painting
  const px = 10, py = 24, pw = CW - 20, ph = 140; c.save(); c.beginPath(); c.rect(px, py, pw, ph); c.clip();
  const im = IMG[thumbOf(k)]; if (im?.naturalWidth) cover(c, im, px, py, pw, ph, 0.5, 0.45); else { c.fillStyle = '#1a1424'; c.fillRect(px, py, pw, ph); }
  const gg = c.createLinearGradient(0, py + ph * 0.45, 0, py + ph); gg.addColorStop(0, 'rgba(0,0,0,0)'); gg.addColorStop(1, 'rgba(0,0,0,0.75)'); c.fillStyle = gg; c.fillRect(px, py, pw, ph);
  // the boss: a black silhouette with a red rim, waiting at the right of the picture
  const b = BOSS[k], sil = b && silhouette(b[0]);
  if (sil) { const sh = ph * 0.98, sw = sil.width * sh / sil.height, bx = px + pw - sw - 4, by = py + ph - sh + 6;
    c.save(); c.shadowColor = done ? 'rgba(120,120,140,0.6)' : '#ff1030'; c.shadowBlur = 14 + (done ? 0 : 6 * Math.sin(v.t * 4)); c.globalAlpha *= done ? 0.55 : 1; c.drawImage(sil, bx, by, sw, sh); c.drawImage(sil, bx, by, sw, sh); c.restore();
    if (!done) { c.fillStyle = `rgba(255,40,50,${0.7 + 0.3 * Math.sin(v.t * 5)})`; const ex = bx + sw * 0.4, ey = by + sh * 0.12; c.fillRect(ex, ey, 3, 2); c.fillRect(ex + 7, ey, 3, 2); } }
  if (done) { c.save(); c.translate(px + pw - 70, py + 40); c.rotate(-0.2); c.strokeStyle = '#ff2030'; c.lineWidth = 3; c.strokeRect(-58, -15, 116, 30); c.font = '24px Bangers, Impact'; c.textAlign = 'center'; c.fillStyle = '#ff2030'; c.fillText('DEFEATED', 0, 9); c.restore(); }
  c.restore(); c.strokeStyle = 'rgba(255,255,255,0.25)'; c.lineWidth = 1; c.strokeRect(px + 0.5, py + 0.5, pw - 1, ph - 1);
  // name, boss, danger or results, lore
  c.font = '28px Bangers, Impact'; c.fillStyle = '#fff'; c.fillText(STAGE_NAME[k] || '', 12, py + ph + 30);
  c.font = '700 10px Oswald, sans-serif'; c.fillStyle = '#ff8a96'; c.textAlign = 'right'; if (b) c.fillText('BOSS: ' + b[2], CW - 12, py + ph + 30); c.textAlign = 'left';
  const ry = py + ph + 50, r = v.res?.[k];
  if (done && r) { c.font = '700 12px Oswald, sans-serif'; c.fillStyle = '#c8b8e8'; c.fillText('GRADE', 12, ry); c.font = '22px Bangers, Impact'; c.fillStyle = GRADE_COL[r.g] || '#fff'; c.fillText(r.g, 56, ry + 2);
    c.font = '700 12px Oswald, sans-serif'; c.fillStyle = '#c8b8e8'; c.fillText(`TIME ${mmss(r.t)}   ·   BEST COMBO ${r.c} HITS`, 84, ry); }
  else if (!done) { c.font = '700 12px Oswald, sans-serif'; c.fillStyle = '#c8b8e8'; c.fillText('DANGER', 12, ry); const n = isFin(k) ? 5 : Math.min(5, act); for (let i = 0; i < 5; i++) skull(c, 70 + i * 17, ry - 4, i < n); if (isFin(k)) { c.fillStyle = '#ff3a4a'; c.fillText('EXTREME', 160, ry); } }
  else { c.font = '700 12px Oswald, sans-serif'; c.fillStyle = '#c8b8e8'; c.fillText('CLEARED', 12, ry); }
  const lore = v.lore?.[k] || (k === v.to || v.choice ? v.sub : '') || '';
  if (lore) { c.font = 'italic 600 12px Georgia, serif'; c.fillStyle = '#e8dccc'; wrap(c, lore, CW - 24).slice(0, 2).forEach((l, i) => c.fillText(l, 12, ry + 20 + i * 15)); }
  c.restore();
}
// ---- case-file chatter: a typed line from whoever's path it is ----
let chatKey = '', chatStart = 0, chatN = 0;
function chatter(c: CanvasRenderingContext2D, k: string, t: number, at: number) {
  if (chatKey !== k || t < chatStart) { chatKey = k; chatStart = Math.max(t, at); chatN = 0; }
  const line = CHAT[k]; if (!line || t < chatStart) return;
  const who = isFin(k) ? (k.startsWith('kyo') ? 'kyo' : 'ren') : k.slice(0, 3) as HK, n = Math.min(line.length, Math.floor((t - chatStart) * 42));
  if (n > chatN) { if (Math.floor(n / 2) > Math.floor(chatN / 2) && line[n - 1] !== ' ') sfx('type'); chatN = n; }
  const a = cl((t - chatStart) / 0.25), x = 22, y = H - 98, w = 560;
  c.save(); c.globalAlpha = a; c.fillStyle = 'rgba(6,4,12,0.88)'; c.beginPath(); c.moveTo(x + 40, y); c.lineTo(x + w, y); c.lineTo(x + w - 14, y + 64); c.lineTo(x + 40, y + 64); c.closePath(); c.fill();
  c.fillStyle = HERO_COL[who]; c.fillRect(x + 40, y + 62, w - 54, 2);
  face(c, who === 'ren' ? 'ui_ren_face' : 'ui_kyo_face', x + 34, y + 32, 28, HERO_COL[who]);
  c.textAlign = 'left'; c.font = '700 11px Oswald, sans-serif'; c.fillStyle = HERO_COL[who]; c.fillText(who === 'ren' ? 'REN ASAGIRI' : 'KYOKO SHIBA', x + 72, y + 16);
  c.font = '600 14px Georgia, serif'; c.fillStyle = '#f2ecf8'; const ls = wrap(c, line, w - 100); let left = n;
  ls.slice(0, 2).forEach((l, i) => { if (left <= 0 && i) return; const s = l.slice(0, Math.max(0, left)); left -= l.length + 1; c.fillText(s + (n < line.length && left < 0 && Math.floor(t * 4) % 2 ? '_' : ''), x + 72, y + 36 + i * 18); });
  c.restore();
}
// ---- wanted posters pinned by every stage; a red cross once its boss is beaten ----
function poster(c: CanvasRenderingContext2D, k: string, x: number, y: number, rot: number, beaten: boolean, crossK: number, alpha: number, big: boolean) {
  const b = BOSS[k]; if (!b) return; const w = big ? 34 : 30, h = big ? 42 : 38;
  c.save(); c.globalAlpha = alpha; c.translate(x, y); c.rotate(rot);
  c.shadowColor = 'rgba(0,0,0,0.7)'; c.shadowBlur = 5; c.shadowOffsetY = 2; c.fillStyle = '#e6dcc2'; c.fillRect(-w / 2, -h / 2, w, h); c.shadowColor = 'transparent';
  c.strokeStyle = 'rgba(120,90,50,0.6)'; c.lineWidth = 1; c.strokeRect(-w / 2 + 2, -h / 2 + 2, w - 4, h - 4);
  c.font = `${big ? 9 : 8}px Bangers, Impact`; c.textAlign = 'center'; c.fillStyle = '#a01018'; c.fillText('WANTED', 0, -h / 2 + 10);
  const im = IMG[b[1]], fw = w - 8, fh = h - 17; if (im?.naturalWidth) { const s = im.naturalHeight * 0.78; c.save(); c.filter = 'sepia(0.5) contrast(1.15)'; c.drawImage(im, im.naturalWidth * 0.56 - s / 2, im.naturalHeight * 0.1, s, s * fh / fw, -fw / 2, -h / 2 + 12, fw, fh); c.restore(); }
  else { c.fillStyle = '#2a2026'; c.fillRect(-fw / 2, -h / 2 + 12, fw, fh); }
  c.fillStyle = '#d01828'; c.beginPath(); c.arc(0, -h / 2 + 1, 2.6, 0, 6.29); c.fill(); c.fillStyle = 'rgba(255,255,255,0.6)'; c.fillRect(-1, -h / 2, 1, 1);
  if (beaten && crossK > 0) { c.strokeStyle = '#e8101e'; c.lineWidth = 3.5; c.lineCap = 'round'; c.shadowColor = '#ff2030'; c.shadowBlur = 4; const e = w / 2 + 3, f = h / 2 + 2, k1 = cl(crossK * 2), k2 = cl(crossK * 2 - 1);
    c.beginPath(); c.moveTo(-e, -f); c.lineTo(-e + 2 * e * k1, -f + 2 * f * k1); c.stroke(); if (k2 > 0) { c.beginPath(); c.moveTo(e, -f); c.lineTo(e - 2 * e * k2, -f + 2 * f * k2); c.stroke(); } }
  c.restore();
}
// ---- the camera: smooth, clamped to the map ----
const cam = { x: W / 2, y: H / 2, z: 1, t: -1 };
function camTarget(v: MapView): [number, number, number] {
  const C: [number, number, number] = [W / 2, H / 2, 1], t = v.t;
  if (v.focus) { const p = MAP_POS[nodeKey(v.focus)]; return [p[0], p[1], 1.5]; }
  if (v.choice || !v.from || !v.to) return C;
  const a = MAP_POS[v.from], b = MAP_POS[v.to];
  if (t < 0.9) return [a[0], a[1], 1.7];
  if (t < MAP_TRAVEL[0]) { const k = ease((t - 0.9) / (MAP_TRAVEL[0] - 0.9)); return [a[0] + (C[0] - a[0]) * k, a[1] + (C[1] - a[1]) * k, 1.7 - 0.7 * k]; }
  if (t < MAP_TRAVEL[1]) return C;
  const k = ease(cl((t - MAP_TRAVEL[1]) / 0.6)); return [C[0] + (b[0] - C[0]) * k, C[1] + (b[1] - C[1]) * k, 1 + 0.4 * k];
}
function camera(v: MapView) {
  const [tx, ty, tz] = camTarget(v), dt = v.t - cam.t;
  if (cam.t < 0 || dt < 0 || dt > 0.5 || v.t < 0.05) { cam.x = tx; cam.y = ty; cam.z = tz; } else { const k = 1 - Math.exp(-dt * 7); cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k; cam.z += (tz - cam.z) * k; }
  cam.t = v.t; const hw = W / (2 * cam.z), hh = H / (2 * cam.z); cam.x = Math.max(hw, Math.min(W - hw, cam.x)); cam.y = Math.max(hh, Math.min(H - hh, cam.y));
}
const toScreen = (p: [number, number]): [number, number] => [(p[0] - cam.x) * cam.z + W / 2, (p[1] - cam.y) * cam.z + H / 2];
// ---- rain over everything ----
const DROPS: [number, number, number][] = []; { let s = 5; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 130; i++) DROPS.push([rnd(), rnd(), 0.7 + rnd() * 0.6]); }
function rain(c: CanvasRenderingContext2D, t: number) {
  c.save(); c.strokeStyle = 'rgba(190,205,255,0.2)'; c.lineWidth = 1; c.beginPath();
  for (const [a, b, sp] of DROPS) { const y = ((b * (H + 40) + t * 560 * sp) % (H + 40)) - 20, x = ((a * (W + 120) - y * 0.22) % (W + 120) + W + 120) % (W + 120) - 60; c.moveTo(x, y); c.lineTo(x - 3, y + 13 * sp); }
  c.stroke(); c.restore();
}

export function drawStoryMap(c: CanvasRenderingContext2D, v: MapView) {
  const t = v.t; camera(v);
  const lit = (k: string) => v.heroes.includes(k.slice(0, 3) as HK);
  const total = v.heroes.length * 5 + 1, n = v.cleared.size, p1 = Math.min(1, n / total), p0 = Math.min(1, Math.max(0, n - 1) / total), p = p0 + (p1 - p0) * ease(cl((t - 0.6) / 1.6));
  const tk = v.from && v.to ? ease(cl((t - MAP_TRAVEL[0]) / (MAP_TRAVEL[1] - MAP_TRAVEL[0]))) : 0;
  c.fillStyle = '#05040c'; c.fillRect(0, 0, W, H);
  c.save(); c.translate(W / 2, H / 2); c.scale(cam.z, cam.z); c.translate(-cam.x, -cam.y);
  c.drawImage(city(), 0, 0);
  living(c, t, p);
  outbreak(c, t, p);
  // the routes: dim dotted where you haven't been, solid where you have
  for (const h of ['ren', 'kyo'] as HK[]) {
    const r = route(h), col = HERO_COL[h], on = v.heroes.includes(h);
    c.save(); c.globalAlpha = on ? 0.55 : 0.18; c.strokeStyle = col; c.lineWidth = 2; c.setLineDash([3, 7]);
    for (let i = 0; i < r.length - 1; i++) { c.beginPath(); for (let q = 0; q <= 20; q++) { const pp = arc(MAP_POS[r[i]], MAP_POS[r[i + 1]], q / 20); if (q) c.lineTo(pp[0], pp[1]); else c.moveTo(pp[0], pp[1]); } c.stroke(); }
    c.setLineDash([]); c.globalAlpha = on ? 0.95 : 0.3; c.lineWidth = 4; c.shadowColor = col; c.shadowBlur = 10;
    for (let i = 0; i < r.length - 1; i++) if (v.cleared.has(r[i]) && v.cleared.has(r[i + 1])) { c.beginPath(); for (let q = 0; q <= 20; q++) { const pp = arc(MAP_POS[r[i]], MAP_POS[r[i + 1]], q / 20); if (q) c.lineTo(pp[0], pp[1]); else c.moveTo(pp[0], pp[1]); } c.stroke(); }
    c.restore();
  }
  // the trip being made right now inks itself in behind the car
  if (v.from && v.to && tk > 0) {
    const col = HERO_COL[v.to.slice(0, 3) as HK], A0 = MAP_POS[v.from], B0 = MAP_POS[v.to];
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); for (let q = 0; q <= 40; q++) { const pp = arc(A0, B0, tk * q / 40); if (q) c.lineTo(pp[0], pp[1]); else c.moveTo(pp[0], pp[1]); }
    c.strokeStyle = 'rgba(5,3,10,0.85)'; c.lineWidth = 8; c.stroke(); c.strokeStyle = col; c.lineWidth = 3.5; c.shadowColor = col; c.shadowBlur = 12; c.setLineDash([10, 7]); c.stroke(); c.restore();
  }
  // the stage nodes, each one a window onto that area
  for (const k of ORDER) {
    const [x, y] = MAP_POS[k], fin = k === 'ren6', r = fin ? 44 : 34, h = k.slice(0, 3) as HK;
    const done = v.cleared.has(k) || fin && v.cleared.has('kyo6'), next = k === v.to || (fin && !!v.to?.endsWith('6')) || !!v.choice?.includes(k) || (fin && !!v.choice?.some((q) => q.endsWith('6')));
    const on = fin ? true : lit(k), col = fin ? '#ff2a3a' : HERO_COL[h];
    const pick = v.choice && v.sel !== undefined && (v.choice[v.sel] === k || (fin && v.choice[v.sel]?.endsWith('6')));
    const browsed = !!v.focus && nodeKey(v.focus) === k;
    const pul = next || browsed ? 1 + 0.06 * Math.sin(t * 6) + (pick || browsed ? 0.08 : 0) : 1;
    c.save(); c.translate(x, y); c.scale(pul, pul); c.globalAlpha = on ? 1 : 0.32;
    if (next || browsed) { c.save(); c.strokeStyle = browsed ? '#ffd23a' : col; c.globalAlpha = 0.5 + 0.4 * Math.sin(t * 6); c.lineWidth = 2; c.beginPath(); c.arc(0, 0, r + 10 + 4 * Math.sin(t * 3), 0, 6.29); c.stroke(); c.restore(); }
    c.shadowColor = col; c.shadowBlur = next ? 22 : 8; c.fillStyle = '#05030a'; c.beginPath(); c.arc(0, 0, r + 3, 0, 6.29); c.fill(); c.shadowBlur = 0;
    c.save(); c.beginPath(); c.arc(0, 0, r, 0, 6.29); c.clip();
    const im = IMG[thumbOf(fin ? (v.heroes[0] ?? 'ren') + '6' : k)];
    if (im?.naturalWidth) { const s = (r * 2.6) / im.naturalHeight; c.drawImage(im, -im.naturalWidth * s / 2, -r * 1.5, im.naturalWidth * s, im.naturalHeight * s); } else { c.fillStyle = '#1a1424'; c.fillRect(-r, -r, r * 2, r * 2); }
    if (!done && !next) { c.fillStyle = 'rgba(6,4,14,0.62)'; c.fillRect(-r, -r, r * 2, r * 2); c.font = `${fin ? 34 : 28}px Bangers, Impact`; c.textAlign = 'center'; c.fillStyle = 'rgba(255,255,255,0.55)'; c.fillText('?', 0, 11); }
    if (done) { c.fillStyle = 'rgba(30,0,10,0.35)'; c.fillRect(-r, -r, r * 2, r * 2); }
    c.restore();
    c.strokeStyle = col; c.lineWidth = pick ? 5 : 3; c.beginPath(); c.arc(0, 0, r + 1.5, 0, 6.29); c.stroke();
    // a beaten stage is stamped with its grade (the one just cleared slams in)
    if (done) {
      const slam = k === nodeKey(v.from || '') ? cl((t - 0.45) / 0.25) : 1, res = v.res?.[fin ? (v.cleared.has('ren6') ? 'ren6' : 'kyo6') : k];
      if (slam > 0) { const z = 1 + (1 - slam) * 1.6; c.save(); c.rotate(-0.22); c.scale(z, z); c.globalAlpha *= slam;
        if (res) { c.strokeStyle = '#ff2030'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 19, 0, 6.29); c.stroke(); c.lineWidth = 1.2; c.beginPath(); c.arc(0, 0, 15, 0, 6.29); c.stroke(); c.font = '26px Bangers, Impact'; c.textAlign = 'center'; c.fillStyle = GRADE_COL[res.g] || '#ff2030'; c.lineWidth = 3; c.strokeStyle = '#1a0006'; c.strokeText(res.g, 0, 9); c.fillText(res.g, 0, 9); }
        else { c.strokeStyle = '#ff2030'; c.lineWidth = 3; c.strokeRect(-30, -11, 60, 22); c.font = '20px Bangers, Impact'; c.textAlign = 'center'; c.fillStyle = '#ff2030'; c.fillText('CLEAR', 0, 8); }
        c.restore(); }
    }
    c.restore();
    // label (and, once cleared, its time and best combo)
    c.save(); c.globalAlpha = on ? 1 : 0.35; c.textAlign = 'center'; const ly = y + r + 18;
    c.font = '700 10px Oswald, sans-serif'; c.fillStyle = fin ? '#ff6070' : col; c.fillText(fin ? 'FINALE' : `${h === 'ren' ? 'REN' : 'KYOKO'} ${k.slice(3)}`, x, ly);
    c.font = `${next ? 15 : 13}px Bangers, Impact`; c.lineWidth = 3; c.strokeStyle = '#05030a'; const nm = STAGE_NAME[fin ? 'ren6' : k] || ''; c.strokeText(nm, x, ly + 15); c.fillStyle = next ? '#ffd23a' : '#e8e4f4'; c.fillText(nm, x, ly + 15);
    const res = v.res?.[k]; if (done && res) { c.font = '700 9px Oswald, sans-serif'; c.fillStyle = '#c8b8e8'; c.strokeText(`${mmss(res.t)} · ${res.c} HITS`, x, ly + 28); c.fillText(`${mmss(res.t)} · ${res.c} HITS`, x, ly + 28); }
    c.restore();
  }
  // fog over every district nobody has reached yet (the destination's fog lifts as the car arrives)
  const fs = fogSprite();
  for (const k of ORDER) {
    const fin = k === 'ren6', done = v.cleared.has(k) || fin && v.cleared.has('kyo6'); if (done) continue;
    const next = k === v.to || (fin && !!v.to?.endsWith('6')), ch = !!v.choice?.includes(k) || (fin && !!v.choice?.some((q) => q.endsWith('6')));
    const fa = ch ? 0.25 : next ? 1 - cl((t - MAP_TRAVEL[0] - 0.6) / 1.4) : 1; if (fa <= 0.01) continue;
    const [x, y] = MAP_POS[k], i = ORDER.indexOf(k);
    c.save(); c.globalAlpha = 0.85 * fa; for (let q = 0; q < 2; q++) { const dx = Math.sin(t * 0.25 + i + q * 2) * 14, dy = Math.cos(t * 0.2 + i * 1.3 + q) * 8, s = fin ? 1.15 : 0.9; c.drawImage(fs, x - 120 * s + dx, y - 95 * s + dy + 8, 240 * s, 190 * s); } c.restore();
  }
  // wanted posters pinned to each stage
  ORDER.forEach((k, i) => {
    const [x, y] = MAP_POS[k], fin = k === 'ren6', r = fin ? 44 : 34, done = v.cleared.has(k) || fin && v.cleared.has('kyo6');
    const crossK = k === nodeKey(v.from || '') ? cl((t - 0.75) / 0.35) : 1; 
    poster(c, fin && v.heroes.length === 1 ? v.heroes[0] + '6' : k, x + r * 0.95, y - r * 0.82, i % 2 ? 0.12 : -0.1, done, crossK, fin || lit(k) ? 1 : 0.35, fin);
  });
  // the car on the road, the fighters' portraits once it has parked (or while choosing in co-op)
  if (v.from) {
    const A0 = MAP_POS[v.from], B0 = v.to ? MAP_POS[v.to] : A0, L = Math.max(1, Math.hypot(B0[0] - A0[0], B0[1] - A0[1]));
    const k0 = Math.min(0.4, 50 / L), kk = k0 + (1 - 2 * k0) * tk, pp = arc(A0, B0, kk), pq = arc(A0, B0, Math.min(1, kk + 0.01)), ang = Math.atan2(pq[1] - pp[1], pq[0] - pp[0]);
    if (v.to && !v.choice) car(c, pp[0], pp[1] + 3, ang, (v.to.slice(0, 3) as HK), tk > 0 && tk < 1);
    if (!v.to || tk <= 0 || tk >= 1) {
      const at = tk >= 1 ? B0 : A0, my = at[1] - (isFin(tk >= 1 && v.to ? v.to : v.from) ? 72 : 62);
      v.faces.forEach((f, i) => { const fx = at[0] + (v.faces.length > 1 ? (i ? 22 : -22) : 0), col = i ? '#4ac8ff' : '#ffd23a';
        c.save(); c.fillStyle = col; c.beginPath(); c.moveTo(fx - 7, my + 16); c.lineTo(at[0], my + 34); c.lineTo(fx + 7, my + 16); c.closePath(); c.fill(); c.restore();
        face(c, f, fx, my, 20, col); });
      if (v.faces.length > 1) { c.save(); c.font = '700 11px Oswald, sans-serif'; c.textAlign = 'center'; c.fillStyle = '#ffd23a'; c.fillText('P1', at[0] - 22, my - 26); c.fillStyle = '#4ac8ff'; c.fillText('P2', at[0] + 22, my - 26); c.restore(); }
    }
  }
  c.restore(); // end of the camera
  rain(c, t);
  // header: the city, what's happening, how far the outbreak has spread
  { const g = c.createLinearGradient(0, 0, 0, 100); g.addColorStop(0, 'rgba(4,3,10,0.75)'); g.addColorStop(1, 'rgba(4,3,10,0)'); c.fillStyle = g; c.fillRect(0, 0, W, 100); const g2 = c.createLinearGradient(0, H - 40, 0, H); g2.addColorStop(0, 'rgba(4,3,10,0)'); g2.addColorStop(1, 'rgba(4,3,10,0.8)'); c.fillStyle = g2; c.fillRect(0, H - 40, W, 40); }
  c.save(); c.font = '34px Bangers, Impact'; c.textAlign = 'left'; c.lineWidth = 6; c.strokeStyle = '#05030a'; c.strokeText('KUROZAKI CITY', 28, 46); c.fillStyle = '#fff'; c.fillText('KUROZAKI CITY', 28, 46);
  c.font = '700 12px Oswald, sans-serif'; c.fillStyle = '#ff5a6a'; c.fillText(v.choice ? 'CHOOSE YOUR PATH' : v.focus ? 'CASE FILES' : 'EN ROUTE', 30, 64);
  c.fillStyle = `rgba(255,60,80,${0.75 + 0.25 * Math.sin(t * 4)})`; c.fillText(`OUTBREAK ${Math.round(20 + 80 * p)}%`, 30, 80); c.restore();
  // the destination card (on the side away from where the camera is looking) and the case-file chatter
  const dest = v.focus || (v.choice ? (v.sel !== undefined ? v.choice[v.sel] : undefined) : v.to);
  const ca = v.focus || v.choice ? 1 : cl((t - CARD_AT) / 0.35);
  if (dest && ca > 0) { const sx = toScreen(MAP_POS[nodeKey(dest)])[0]; card(c, v, dest, sx > W / 2 ? 24 : W - 364, 96, ca); }
  if (dest && !v.focus) chatter(c, dest, t, v.choice ? 0.9 : CHAT_AT);
  if (v.prompt) { c.save(); c.font = '700 13px Oswald, sans-serif'; c.textAlign = 'right'; c.fillStyle = '#fff'; c.globalAlpha = 0.6 + 0.3 * Math.sin(t * 5); c.fillText(v.prompt, W - 22, H - 14); c.restore(); }
  // film grain
  c.save(); c.globalAlpha = 0.05; for (let i = 0; i < 90; i++) { c.fillStyle = Math.random() < 0.5 ? '#fff' : '#000'; c.fillRect(Math.random() * W, Math.random() * H, 2, 2); } c.restore();
  const fi = Math.min(1, t / 0.4); if (fi < 1 && !v.choice) { c.fillStyle = `rgba(0,0,0,${1 - fi})`; c.fillRect(0, 0, W, H); }
}
