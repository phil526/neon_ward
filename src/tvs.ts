// v49 (Philip 6 Dec): the TV wall in the Dead Air lobby comes alive. Screens cut out and flick back on, the static crawls,
// and Mio's face on the screens drifts and breathes (the painted face is lifted from the plate itself and moved a little).
import { IMG } from './assets';

const W = 960, H = 540;
type R = [number, number, number, number];
// screen rectangles in the 1083 x 540 lobby plate
const FACE: R[] = [[701, 191, 855, 288], [621, 151, 678, 194], [780, 125, 855, 168], [523, 198, 595, 242], [622, 254, 680, 296], [865, 230, 945, 288], [944, 162, 1005, 214]];
const STAT: R[] = [[529, 146, 598, 190], [693, 132, 765, 174], [868, 123, 930, 168], [949, 111, 1010, 155], [613, 202, 680, 245], [531, 254, 600, 295], [868, 179, 930, 218], [959, 223, 1015, 290], [529, 306, 598, 345], [607, 306, 675, 345], [691, 301, 762, 345], [775, 301, 842, 345], [857, 301, 935, 345], [951, 297, 1018, 345]];
interface Tv { r: R; face: boolean; on: boolean; t: number; next: number; seed: number; show: boolean }
let tvs: Tv[] | null = null;
const noise: HTMLCanvasElement[] = [];
function noiseFrames() {
  if (noise.length) return;
  for (let k = 0; k < 4; k++) { const cv = document.createElement('canvas'); cv.width = 72; cv.height = 48; const c = cv.getContext('2d')!; const d = c.createImageData(72, 48);
    for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() < 0.5 ? 40 + Math.random() * 60 : 150 + Math.random() * 105; d.data[i] = v * 0.92; d.data[i + 1] = v * 0.96; d.data[i + 2] = v; d.data[i + 3] = 255; }
    c.putImageData(d, 0, 0); noise.push(cv); }
}
function init(): Tv[] {
  if (tvs) return tvs;
  tvs = [...FACE.map((r) => ({ r, face: true })), ...STAT.map((r) => ({ r, face: false }))].map((o) => ({ ...o, on: true, t: 1, next: 2 + Math.random() * 6, seed: Math.random() * 100, show: false }));
  return tvs;
}
// each screen flicks off and back on in its own time; a static screen now and then shows her face instead
function step(dt: number) {
  for (const v of init()) {
    v.t += dt; v.next -= dt;
    if (v.next <= 0) {
      v.on = !v.on; v.t = 0;
      v.next = v.on ? (v.face ? 3 + Math.random() * 7 : 2 + Math.random() * 6) : 0.25 + Math.random() * (v.face ? 1.2 : 2);
      if (v.on && !v.face) v.show = Math.random() < 0.25;
    }
  }
}
let lastT = -1;
export function drawTvs(c: CanvasRenderingContext2D, time: number, cam: number, roomW: number, mirror: boolean) {
  const im = IMG['bg_r5_lobby']; if (!im?.naturalWidth) return;
  noiseFrames(); const dt = lastT < 0 ? 0 : Math.min(0.1, Math.max(0, time - lastT)); lastT = time; step(dt);
  const s = H / im.naturalHeight, pw = Math.ceil(im.naturalWidth * s);
  // the plate repeats across the room; with mirror the second copy is flipped
  for (let k = 0, x0 = 0; x0 < roomW + 10; k++, x0 += pw) {
    if (x0 + pw < cam || x0 > cam + W) continue;
    const flip = mirror && k % 2 === 1;
    c.save(); if (flip) { c.translate(x0 - cam + pw, 0); c.scale(-s, s); } else { c.translate(x0 - cam, 0); c.scale(s, s); }
    for (const v of init()) screen(c, im, v, time);
    c.restore();
  }
}
function screen(c: CanvasRenderingContext2D, im: HTMLImageElement, v: Tv, time: number) {
  const [x0, y0, x1, y1] = v.r, w = x1 - x0, h = y1 - y0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  c.save(); c.beginPath(); c.rect(x0, y0, w, h); c.clip();
  if (!v.on) {
    // switching off: the picture squeezes to a bright line, then a dot, then dark glass
    if (v.t < 0.18) { const k = v.t / 0.18; c.fillStyle = '#05060a'; c.fillRect(x0, y0, w, h); c.fillStyle = `rgba(230,240,255,${1 - k * 0.4})`; const lh = Math.max(1.5, h * (1 - k) * 0.4); c.fillRect(cx - w * (1 - k * 0.9) / 2, cy - lh / 2, w * (1 - k * 0.9), lh); }
    else { c.fillStyle = '#06070c'; c.fillRect(x0, y0, w, h); const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, 'rgba(120,140,190,0.16)'); g.addColorStop(0.45, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x0, y0, w, h); }
    c.restore(); return;
  }
  const warm = v.t < 0.25; // a burst of snow as it comes back on
  if (v.face || v.show) {
    // her face: lifted from the plate (the big screen for the static sets) and nudged so she seems to breathe and turn
    const src = v.face ? v.r : FACE[0], sw = src[2] - src[0], sh = src[3] - src[1];
    const z = 1.03 + 0.025 * Math.sin(time * 0.9 + v.seed), dx = Math.sin(time * 0.6 + v.seed) * w * 0.02, dy = Math.sin(time * 0.75 + v.seed * 2) * h * 0.015;
    c.fillStyle = '#0a0b10'; c.fillRect(x0, y0, w, h);
    c.save(); c.translate(cx + dx, cy + dy); c.rotate(Math.sin(time * 0.5 + v.seed) * 0.012); c.drawImage(im, src[0], src[1], sw, sh, -w * z / 2, -h * z / 2, w * z, h * z); c.restore();
    // a rolling bar and the odd tear
    const bar = ((time * 0.35 + v.seed) % 1) * (h + 30) - 15; c.fillStyle = 'rgba(255,255,255,0.08)'; c.fillRect(x0, y0 + bar, w, 10);
    if (Math.sin(time * 7 + v.seed * 3) > 0.985) { const ty = y0 + Math.random() * h; c.drawImage(im, src[0], src[1] + (ty - y0) * sh / h, sw, 4, x0 + 4, ty, w, 4); }
    c.globalAlpha = warm ? 0.85 * (1 - v.t / 0.25) : 0.12; c.drawImage(noise[Math.floor(time * 24) % 4], x0, y0, w, h); c.globalAlpha = 1;
  } else {
    c.imageSmoothingEnabled = false; c.drawImage(noise[Math.floor(time * 24 + v.seed) % 4], x0, y0, w, h); c.imageSmoothingEnabled = true;
    c.fillStyle = 'rgba(20,30,50,0.25)'; c.fillRect(x0, y0, w, h);
  }
  // scanlines and a soft glow
  c.fillStyle = 'rgba(0,0,0,0.18)'; for (let y = y0; y < y1; y += 2) c.fillRect(x0, y, w, 1);
  const g = c.createRadialGradient(cx, cy, 2, cx, cy, Math.max(w, h) * 0.7); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,10,0.35)'); c.fillStyle = g; c.fillRect(x0, y0, w, h);
  c.restore();
}
