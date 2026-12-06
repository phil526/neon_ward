// v48 (Philip 6 Dec): a story map between stages. The city of Kurozaki drawn as a night-time route map; every stage is a
// painted node (its own background plate), and the fighter's marker travels on its own from the stage just cleared to the next one.
// Co-op uses the same map to pick whose path to take next (two lit destinations, left/right to choose).
import { IMG } from './assets';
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

export interface MapView {
  t: number;
  heroes: HK[];            // whose routes are lit (one in single player, both in co-op)
  cleared: Set<string>;    // stage keys already beaten
  from?: string; to?: string; // the marker travels from -> to
  faces: string[];         // portrait image keys for the markers (P1, P2)
  sub?: string;            // the next stage's one-line lore
  choice?: string[]; sel?: number; // co-op: the two destinations to pick from, and which one is highlighted
  prompt?: string;
}
export const MAP_TRAVEL = [1.0, 3.0];
const ease = (k: number) => k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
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
export function drawStoryMap(c: CanvasRenderingContext2D, v: MapView) {
  const t = v.t; c.drawImage(city(), 0, 0);
  const lit = (k: string) => v.heroes.includes(k.slice(0, 3) as HK);
  // the routes: dim dotted where you haven't been, solid where you have
  for (const h of ['ren', 'kyo'] as HK[]) {
    const r = route(h), col = HERO_COL[h], on = v.heroes.includes(h);
    c.save(); c.globalAlpha = on ? 0.55 : 0.18; c.strokeStyle = col; c.lineWidth = 2; c.setLineDash([3, 7]);
    for (let i = 0; i < r.length - 1; i++) { c.beginPath(); for (let q = 0; q <= 20; q++) { const p = arc(MAP_POS[r[i]], MAP_POS[r[i + 1]], q / 20); if (q) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); } c.stroke(); }
    c.setLineDash([]); c.globalAlpha = on ? 0.95 : 0.3; c.lineWidth = 4; c.shadowColor = col; c.shadowBlur = 10;
    for (let i = 0; i < r.length - 1; i++) if (v.cleared.has(r[i]) && v.cleared.has(r[i + 1])) { c.beginPath(); for (let q = 0; q <= 20; q++) { const p = arc(MAP_POS[r[i]], MAP_POS[r[i + 1]], q / 20); if (q) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); } c.stroke(); }
    c.restore();
  }
  // the trip being made right now draws itself in behind the marker
  const tk = v.from && v.to ? ease(Math.min(1, Math.max(0, (t - MAP_TRAVEL[0]) / (MAP_TRAVEL[1] - MAP_TRAVEL[0])))) : 0;
  if (v.from && v.to && tk > 0) {
    const col = HERO_COL[v.to.slice(0, 3) as HK]; c.save(); c.strokeStyle = col; c.lineWidth = 5; c.shadowColor = col; c.shadowBlur = 18; c.lineCap = 'round';
    c.beginPath(); for (let q = 0; q <= 30; q++) { const p = arc(MAP_POS[v.from], MAP_POS[v.to], tk * q / 30); if (q) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); } c.stroke(); c.restore();
  }
  // the stage nodes, each one a window onto that area
  const keys = [...route('ren').slice(0, 5), ...route('kyo').slice(0, 5), 'ren6'];
  for (const k of keys) {
    const [x, y] = MAP_POS[k], fin = k === 'ren6', r = fin ? 44 : 34, h = k.slice(0, 3) as HK;
    const done = v.cleared.has(k) || fin && v.cleared.has('kyo6'), next = k === v.to || (fin && v.to?.endsWith('6')) || !!v.choice?.includes(k) || (fin && !!v.choice?.some((q) => q.endsWith('6')));
    const on = fin ? true : lit(k), col = fin ? '#ff2a3a' : HERO_COL[h];
    const pick = v.choice && v.sel !== undefined && (v.choice[v.sel] === k || (fin && v.choice[v.sel]?.endsWith('6')));
    const pul = next ? 1 + 0.06 * Math.sin(t * 6) + (pick ? 0.08 : 0) : 1;
    c.save(); c.translate(x, y); c.scale(pul, pul); c.globalAlpha = on ? 1 : 0.32;
    if (next) { c.save(); c.strokeStyle = col; c.globalAlpha = 0.5 + 0.4 * Math.sin(t * 6); c.lineWidth = 2; c.beginPath(); c.arc(0, 0, r + 10 + 4 * Math.sin(t * 3), 0, 6.29); c.stroke(); c.restore(); }
    c.shadowColor = col; c.shadowBlur = next ? 22 : 8; c.fillStyle = '#05030a'; c.beginPath(); c.arc(0, 0, r + 3, 0, 6.29); c.fill(); c.shadowBlur = 0;
    c.save(); c.beginPath(); c.arc(0, 0, r, 0, 6.29); c.clip();
    const im = IMG[thumbOf(fin ? (v.heroes[0] ?? 'ren') + '6' : k)];
    if (im?.naturalWidth) { const s = (r * 2.6) / im.naturalHeight; c.drawImage(im, -im.naturalWidth * s / 2, -r * 1.5, im.naturalWidth * s, im.naturalHeight * s); } else { c.fillStyle = '#1a1424'; c.fillRect(-r, -r, r * 2, r * 2); }
    if (!done && !next) { c.fillStyle = 'rgba(6,4,14,0.62)'; c.fillRect(-r, -r, r * 2, r * 2); c.font = `${fin ? 34 : 28}px Bangers, Impact`; c.textAlign = 'center'; c.fillStyle = 'rgba(255,255,255,0.55)'; c.fillText('?', 0, 11); }
    if (done) { c.fillStyle = 'rgba(30,0,10,0.35)'; c.fillRect(-r, -r, r * 2, r * 2); }
    c.restore();
    c.strokeStyle = col; c.lineWidth = pick ? 5 : 3; c.beginPath(); c.arc(0, 0, r + 1.5, 0, 6.29); c.stroke();
    // a red CLEAR stamp lands on a beaten stage (the one just cleared slams in)
    if (done) {
      const slam = k === v.from ? Math.min(1, Math.max(0, (t - 0.45) / 0.25)) : 1;
      if (slam > 0) { const z = 1 + (1 - slam) * 1.6; c.save(); c.rotate(-0.22); c.scale(z, z); c.globalAlpha *= slam; c.strokeStyle = '#ff2030'; c.lineWidth = 3; c.strokeRect(-30, -11, 60, 22); c.font = '20px Bangers, Impact'; c.textAlign = 'center'; c.fillStyle = '#ff2030'; c.fillText('CLEAR', 0, 8); c.restore(); }
    }
    c.restore();
    // label
    c.save(); c.globalAlpha = on ? 1 : 0.35; c.textAlign = 'center'; const ly = y + r + 18;
    c.font = '700 10px Oswald, sans-serif'; c.fillStyle = fin ? '#ff6070' : col; c.fillText(fin ? 'FINALE' : `${h === 'ren' ? 'REN' : 'KYOKO'} ${k.slice(3)}`, x, ly);
    c.font = `${next ? 15 : 13}px Bangers, Impact`; c.lineWidth = 3; c.strokeStyle = '#05030a'; const nm = STAGE_NAME[fin ? 'ren6' : k] || ''; c.strokeText(nm, x, ly + 15); c.fillStyle = next ? '#ffd23a' : '#e8e4f4'; c.fillText(nm, x, ly + 15);
    c.restore();
  }
  // the marker(s): portraits riding the route
  if (v.from) {
    const a = MAP_POS[v.from], b = v.to ? MAP_POS[v.to] : a, p = arc(a, b, tk), bob = tk > 0 && tk < 1 ? Math.sin(t * 14) * 2 : 0;
    const my = p[1] - (tk >= 1 || tk <= 0 ? 62 : 34) + bob;
    v.faces.forEach((f, i) => { const fx = p[0] + (v.faces.length > 1 ? (i ? 22 : -22) : 0), col = i ? '#4ac8ff' : '#ffd23a';
      c.save(); c.fillStyle = col; c.beginPath(); c.moveTo(fx - 7, my + 16); c.lineTo(p[0], p[1] - 4 + (tk > 0 && tk < 1 ? 0 : -28)); c.lineTo(fx + 7, my + 16); c.closePath(); c.fill(); c.restore();
      face(c, f, fx, my, 20, col); });
    if (v.faces.length > 1) { c.save(); c.font = '700 11px Oswald, sans-serif'; c.textAlign = 'center'; c.fillStyle = '#ffd23a'; c.fillText('P1', p[0] - 22, my - 26); c.fillStyle = '#4ac8ff'; c.fillText('P2', p[0] + 22, my - 26); c.restore(); }
  }
  // header
  c.save(); c.font = '34px Bangers, Impact'; c.textAlign = 'left'; c.lineWidth = 6; c.strokeStyle = '#05030a'; c.strokeText('KUROZAKI CITY', 28, 46); c.fillStyle = '#fff'; c.fillText('KUROZAKI CITY', 28, 46);
  c.font = '700 12px Oswald, sans-serif'; c.fillStyle = '#ff5a6a'; c.fillText(v.choice ? 'CHOOSE YOUR PATH' : 'EN ROUTE', 30, 64); c.restore();
  // the destination banner once the marker has arrived (or the co-op prompt)
  const dest = v.choice ? (v.sel !== undefined ? v.choice[v.sel] : undefined) : v.to;
  const bk = v.choice ? 1 : Math.min(1, Math.max(0, (t - MAP_TRAVEL[1] + 0.1) / 0.35));
  if (dest && bk > 0) {
    const nm = STAGE_NAME[dest] || '', act = +dest.slice(3), who = dest.endsWith('6') ? 'FINALE' : (dest.startsWith('ren') ? "REN'S PATH" : "KYOKO'S PATH");
    c.save(); c.globalAlpha = bk; const by = 44 - (1 - bk) * 30;
    c.fillStyle = 'rgba(5,3,10,0.82)'; c.beginPath(); c.moveTo(W - 590, by - 36); c.lineTo(W, by - 36); c.lineTo(W, by + 40); c.lineTo(W - 560, by + 40); c.closePath(); c.fill();
    c.fillStyle = HERO_COL[dest.slice(0, 3) as HK]; c.fillRect(W - 560, by + 38, 560, 3);
    c.textAlign = 'right'; c.font = '700 12px Oswald, sans-serif'; c.fillStyle = '#ffd23a'; c.fillText(`${v.choice ? 'NEXT' : 'NEXT DESTINATION'}  ·  ${who}  ·  STAGE ${act}`, W - 24, by - 18);
    c.font = '32px Bangers, Impact'; c.fillStyle = '#fff'; c.fillText(nm, W - 24, by + 12);
    if (v.sub) { c.font = 'italic 600 12px Georgia, serif'; c.fillStyle = '#e8dccc'; c.fillText(v.sub, W - 24, by + 31); }
    c.restore();
  }
  if (v.prompt) { c.save(); c.font = '700 14px Oswald, sans-serif'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.globalAlpha = 0.6 + 0.3 * Math.sin(t * 5); c.fillText(v.prompt, W / 2, H - 14); c.restore(); }
  // film grain
  c.save(); c.globalAlpha = 0.05; for (let i = 0; i < 90; i++) { c.fillStyle = Math.random() < 0.5 ? '#fff' : '#000'; c.fillRect(Math.random() * W, Math.random() * H, 2, 2); } c.restore();
  const fi = Math.min(1, t / 0.4); if (fi < 1) { c.fillStyle = `rgba(0,0,0,${1 - fi})`; c.fillRect(0, 0, W, H); }
}
