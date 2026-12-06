// The moving train: see-through windows onto a rushing tunnel, bursting out into the burning ward,
// a train thundering past the other way, the carriage swaying, straps swinging and cans rolling about.
import { S } from './settings';
import { IMG } from './assets';
// v51: painted strips (ChatGPT) replace the code-drawn views where they have loaded
// tr_props.png boxes: two straps, a red can, a silver can
const PROP: [number, number, number, number][] = [[0, 0, 75, 180], [79, 0, 75, 180], [158, 0, 56, 32], [218, 0, 56, 31]];
const pic = (k: string) => { const im = IMG[k]; return im?.naturalWidth ? im : null; };

const W = 960, H = 540;
// glass in the 1083 px carriage plate (same layout in every carriage picture)
const WIN: [number, number, number, number][] = [[55, 166, 188, 271], [199, 166, 317, 271], [328, 166, 437, 271], [487, 168, 531, 271], [562, 168, 605, 271], [651, 166, 768, 271], [779, 166, 895, 271], [906, 166, 1029, 271]];
const PLATE = 1083;

export interface TrainFx { time: number; cam: number; ri: number; pass: number; passDir: number; nextPass: number; burst: number; wasOut: boolean; cans: Can[] }
export interface Can { x: number; z: number; vx: number; r: number; hit: number }

const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// the carriage sways: -1..1
export function sway(t: number) { return Math.sin(t * 0.85) * 0.65 + Math.sin(t * 2.3 + 1) * 0.25 + Math.sin(t * 5.1) * 0.1; }

// 0 = tunnel, 1 = out in the open over the ward. Each carriage room runs its own loop.
export function outside(t: number, room: { out?: [number, number, number] }) {
  const o = room.out; if (!o) return 0;
  const [tunnel, open, off] = o, cyc = tunnel + open, p = ((t + off) % cyc + cyc) % cyc;
  if (p < tunnel) return p > tunnel - 0.35 ? (p - (tunnel - 0.35)) / 0.35 : 0;
  const q = p - tunnel; return q > open - 0.5 ? 1 - (q - (open - 0.5)) / 0.5 : 1;
}

export function clipWindows(c: CanvasRenderingContext2D, cam: number, width: number, mirror: 'odd' | 'even' | undefined) {
  c.beginPath();
  for (let k = 0, x = 0; x < width + 10; k++, x += PLATE) {
    if (x + PLATE < cam || x > cam + W) continue;
    const flip = k % 2 === (mirror === 'even' ? 0 : 1);
    for (const [x0, y0, x1, y1] of WIN) {
      const a = flip ? x + PLATE - x1 : x + x0, b = flip ? x + PLATE - x0 : x + x1;
      const X = a - cam, Y = y0, w = b - a, h = y1 - y0, rr = 8;
      c.moveTo(X + rr, Y); c.arcTo(X + w, Y, X + w, Y + h, rr); c.arcTo(X + w, Y + h, X, Y + h, rr); c.arcTo(X, Y + h, X, Y, rr); c.arcTo(X, Y, X + w, Y, rr); c.closePath();
    }
  }
  c.clip();
}

// what's beyond the glass, drawn across the whole window band
function drawTunnel(c: CanvasRenderingContext2D, t: number, cam: number, sweepEvery: number, col: [number, number, number], dim: number) {
  const y0 = 160, y1 = 278;
  const T = pic('tr_tunnel');
  if (T) { // the painted tunnel wall streaming past, smeared by the speed (dimmed: the carriage light is brighter than out there)
    const tw = T.naturalWidth, th = T.naturalHeight, off = (t * 1500 + cam * 0.9) % tw; c.fillStyle = '#050406'; c.fillRect(0, y0, W, y1 - y0);
    const ba = c.globalAlpha; for (let q = 0; q < 5; q++) { c.globalAlpha = ba * (q === 0 ? 0.55 : 0.16); for (let x = -off - q * 22; x < W + 30; x += tw) c.drawImage(T, x, y0 - 10, tw, th); }
    c.globalAlpha = ba;
  } else {
  const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, '#07060a'); g.addColorStop(0.5, '#140e0c'); g.addColorStop(1, '#050406');
  c.fillStyle = g; c.fillRect(0, y0, W, y1 - y0);
  // cables along the wall (parallel to travel, so they hold still and only shimmer)
  for (let i = 0; i < 4; i++) { const y = 186 + i * 17; c.fillStyle = `rgba(${60 + i * 8},${48 + i * 4},${40},${0.5 + 0.2 * Math.sin(t * 40 + i)})`; c.fillRect(0, y, W, 2); }
  // wall ribs streaming past
  const sp = 2600, gap = 150, off = (t * sp + cam * 0.9) % gap;
  for (let x = -off - 40; x < W + 40; x += gap) {
    const gg = c.createLinearGradient(x - 30, 0, x + 30, 0); gg.addColorStop(0, 'rgba(0,0,0,0)'); gg.addColorStop(0.5, 'rgba(0,0,0,0.75)'); gg.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = gg; c.fillRect(x - 30, y0, 60, y1 - y0);
  }
  }
  // speed streaks
  c.save(); c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 14; i++) { const y = y0 + 8 + hash(i) * (y1 - y0 - 16), L = 80 + hash(i + 9) * 220, x = W + 300 - ((t * (3000 + hash(i + 3) * 1500) + hash(i + 5) * 2000) % (W + 700));
    c.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${0.06 + 0.08 * hash(i + 2)})`; c.fillRect(x, y, L, 1.5); }
  // the tunnel lamps, in step with the light sweeping through the carriage
  for (let k = 0; k < 2; k++) {
    const ph = ((t % sweepEvery) / sweepEvery + k * 0.5) % 1, x = W * 1.3 - ph * W * 1.8;
    const lg = c.createRadialGradient(x, 205, 0, x, 205, 120); lg.addColorStop(0, `rgba(${col[0]},${col[1]},${col[2]},${0.9 * dim})`); lg.addColorStop(0.25, `rgba(${col[0]},${col[1]},${col[2]},${0.35 * dim})`); lg.addColorStop(1, 'rgba(0,0,0,0)');
    c.save(); c.translate(x, 205); c.scale(2.6, 0.32); c.translate(-x, -205); c.fillStyle = lg; c.fillRect(x - 120, 85, 240, 240); c.restore();
  }
  c.restore();
}

function drawWard(c: CanvasRenderingContext2D, t: number, cam: number) {
  const y0 = 160, y1 = 278, hz = 262;
  const P = pic('tr_ward');
  if (P) { // the painted ward, sliding by slowly (it is far away), then the near rooftops a little faster
    const tw = P.naturalWidth, th = P.naturalHeight, off = (t * 70 + cam * 0.2) % tw;
    for (let x = -off; x < W; x += tw) c.drawImage(P, x, y0 - 40, tw, th);
  } else {
  const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, '#12040e'); g.addColorStop(0.55, '#4a0a1c'); g.addColorStop(0.8, '#a01a20'); g.addColorStop(1, '#2a0608');
  c.fillStyle = g; c.fillRect(0, y0, W, y1 - y0);
  // the gate: a slow red pulse low on the horizon, drifting by
  const gx = ((W * 0.75 - t * 25 - cam * 0.05) % (W * 1.6) + W * 1.6) % (W * 1.6) - W * 0.3;
  const rg = c.createRadialGradient(gx, hz, 0, gx, hz, 220); rg.addColorStop(0, `rgba(255,60,40,${0.75 + 0.15 * Math.sin(t * 3)})`); rg.addColorStop(1, 'rgba(255,20,30,0)');
  c.fillStyle = rg; c.fillRect(0, y0, W, y1 - y0);
  // a pale moon behind a crack of cloud
  c.fillStyle = 'rgba(255,220,200,0.55)'; c.beginPath(); c.arc(((W * 0.3 - t * 6) % W + W) % W, 182, 9, 0, 7); c.fill();
  // three layers of skyline, faster the nearer they are
  const layer = (speed: number, base: number, hmin: number, hmax: number, colr: string, lit: number, seed: number, neon: boolean) => {
    const bw = 46, off = t * speed + cam * 0.2, i0 = Math.floor(off / bw);
    for (let i = i0; i < i0 + W / bw + 3; i++) {
      const x = i * bw - off, w = bw * (0.7 + hash(i + seed) * 0.5), h = hmin + hash(i * 3 + seed) * (hmax - hmin);
      c.fillStyle = colr; c.fillRect(x, base - h, w, h + 30);
      if (lit) for (let r = 0; r < h / 9; r++) for (let q = 0; q < w / 9; q++) if (hash(i * 97 + r * 13 + q + seed) < lit) { c.fillStyle = hash(i + r + q) < 0.7 ? 'rgba(255,190,120,0.7)' : 'rgba(140,220,255,0.6)'; c.fillRect(x + 3 + q * 9, base - h + 4 + r * 9, 3, 3); }
      if (neon && hash(i * 7 + seed) < 0.35) { c.fillStyle = hash(i + 1) < 0.5 ? 'rgba(255,60,170,0.9)' : 'rgba(60,240,255,0.85)'; c.fillRect(x + 4, base - h + 6, 6, Math.min(40, h - 10)); }
    }
  };
  layer(90, hz, 16, 60, '#1c0612', 0.06, 11, false);
  layer(420, hz + 8, 20, 80, '#0e0308', 0.12, 31, true);
  }
  // fire glow at the street, under everything
  c.fillStyle = `rgba(255,90,30,${0.25 + 0.1 * Math.sin(t * 9)})`; c.fillRect(0, y1 - 10, W, 10);
  // elevated-track posts whipping by right at the glass
  const sp = 2400, gap = 260, off = (t * sp + cam) % gap;
  for (let x = -off; x < W + 60; x += gap) { c.fillStyle = '#050204'; c.fillRect(x, y0, 18, y1 - y0); c.fillStyle = 'rgba(255,80,60,0.25)'; c.fillRect(x + 16, y0, 2, y1 - y0); }
  c.fillStyle = '#050204'; c.fillRect(0, y1 - 14, W, 14);
}

// a train hurtling the other way, its lit windows strobing past
function drawPassing(c: CanvasRenderingContext2D, k: number, dir: number) {
  const y0 = 160, y1 = 278, len = 5200, sp = 4200 / 1.3;
  const head = dir > 0 ? k * (W + len) : W - k * (W + len);
  const x0 = dir > 0 ? head - len : head, x1 = dir > 0 ? head : head + len;
  const a = Math.max(0, x0), b = Math.min(W, x1); if (b <= a) return;
  const P = pic('tr_pass');
  if (P) { // the painted carriage side, repeated along the train and smeared by the speed
    const tw = P.naturalWidth, th = P.naturalHeight; c.save(); c.beginPath(); c.rect(a, y0, b - a, y1 - y0); c.clip();
    for (const [dx, al] of [[0, 1], [-26 * dir, 0.35], [-52 * dir, 0.18]] as [number, number][]) { c.globalAlpha = al; for (let x = x0 + dx; x < x1 + dx; x += tw) { if (x > W || x + tw < 0) continue; c.drawImage(P, x, y0 - 14, tw, th); } }
    c.restore(); return;
  }
  c.fillStyle = '#1a1c22'; c.fillRect(a, y0, b - a, y1 - y0);
  c.fillStyle = '#2c303a'; c.fillRect(a, y0 + 10, b - a, 3); c.fillRect(a, y1 - 22, b - a, 3);
  for (let x = x0 + 30; x < x1 - 60; x += 120) {
    if (x > W || x + 80 < 0) continue;
    const g = c.createLinearGradient(0, y0 + 26, 0, y0 + 80); g.addColorStop(0, '#f4fbff'); g.addColorStop(1, '#a8d0ff');
    c.fillStyle = g; c.fillRect(x, y0 + 26, 80, 54);
    // the passengers: still, staring, wrong
    const s = Math.floor((x - x0) / 120); if (hash(s) < 0.55) { c.fillStyle = 'rgba(10,10,20,0.9)'; const px = x + 20 + hash(s + 4) * 40; c.beginPath(); c.arc(px, y0 + 52, 9, 0, 7); c.fill(); c.fillRect(px - 15, y0 + 60, 30, 20); if (hash(s + 8) < 0.5) { c.fillStyle = '#ff2030'; c.fillRect(px - 5, y0 + 50, 3, 2); c.fillRect(px + 2, y0 + 50, 3, 2); } }
  }
  void sp;
}

export function drawWindows(c: CanvasRenderingContext2D, fx: TrainFx, room: any) {
  if (!room.train) return;
  const t = fx.time, cam = fx.cam, k = outside(t, room);
  const col: [number, number, number] = room.sweep ? room.sweep.col : [255, 150, 60];
  c.save(); clipWindows(c, cam, room.width, room.mirror);
  // in the infested car the veins grow over the glass, so the view only shows through between them
  const ga = room.demon !== undefined ? 0.62 : 1; c.globalAlpha = ga;
  if (k < 1) drawTunnel(c, t, cam, room.sweep ? room.sweep.every : 1.6, col, room.blackout ? 0.6 : 1);
  if (k > 0) { c.save(); c.globalAlpha = k * ga; drawWard(c, t, cam); c.restore(); }
  if (fx.pass > 0) drawPassing(c, 1 - fx.pass / 1.3, fx.passDir);
  // the burst out of the tunnel: the glass flares white
  c.globalAlpha = 1;
  if (fx.burst > 0) { c.fillStyle = `rgba(255,235,220,${fx.burst * 0.9})`; c.fillRect(0, 150, W, 140); }
  // dirty glass: a faint reflection band and the carriage's own tint
  const rg = c.createLinearGradient(0, 166, 0, 271); rg.addColorStop(0, 'rgba(180,220,210,0.10)'); rg.addColorStop(0.3, 'rgba(180,220,210,0.02)'); rg.addColorStop(1, 'rgba(0,0,0,0.25)');
  c.fillStyle = rg; c.fillRect(0, 160, W, 120);
  if (room.blackout) { c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(0, 160, W, 120); }
  if (room.demon !== undefined) { c.fillStyle = 'rgba(120,0,10,0.25)'; c.fillRect(0, 160, W, 120); }
  c.restore();
}

// light the carriage from outside: tunnel sweep fades out in the open, a red wash from the ward, the passing train strobes
export function windowLight(fx: TrainFx, room: any): { sweep: number; red: number; strobe: number } {
  if (!room.train) return { sweep: 1, red: 0, strobe: 0 };
  const k = outside(fx.time, room);
  let strobe = 0; if (fx.pass > 0) { const p = 1 - fx.pass / 1.3; strobe = Math.max(0, Math.sin(p * 70)) * Math.min(1, p * 6, (1 - p) * 6); }
  return { sweep: 1 - k, red: k, strobe };
}

export function updateTrain(fx: TrainFx, room: any, dt: number, ents: { x: number; z: number; y: number }[], sfx: (n: string) => void) {
  if (!room.train) { fx.pass = 0; return; }
  const out = outside(fx.time, room) > 0.5;
  if (out && !fx.wasOut) { fx.burst = 1; sfx('burst'); }
  if (!out && fx.wasOut) { fx.burst = 0.5; sfx('burst'); }
  fx.wasOut = out; fx.burst = Math.max(0, fx.burst - dt * 3);
  if (fx.pass > 0) fx.pass -= dt;
  else if (!out && outside(fx.time + 1.5, room) === 0) { fx.nextPass -= dt; if (fx.nextPass <= 0) { fx.pass = 1.3; fx.passDir = Math.random() < 0.5 ? 1 : -1; fx.nextPass = 14 + Math.random() * 12; sfx('whoosh'); } }
  // cans roll with the sway and get kicked about
  const sw = S.shake ? sway(fx.time) : 0;
  for (const cn of fx.cans) {
    cn.vx += sw * 160 * dt; cn.vx *= Math.pow(0.6, dt); cn.x += cn.vx * dt; cn.r += cn.vx * dt / 7; cn.hit -= dt;
    if (cn.x < 30) { cn.x = 30; cn.vx = Math.abs(cn.vx) * 0.5; } if (cn.x > room.width - 30) { cn.x = room.width - 30; cn.vx = -Math.abs(cn.vx) * 0.5; }
    for (const e of ents) if (e.y < 20 && Math.abs(e.x - cn.x) < 22 && Math.abs(e.z - cn.z) < 9 && cn.hit <= 0) { cn.vx = Math.sign(cn.x - e.x || 1) * (260 + Math.random() * 160); cn.hit = 0.3; sfx('can'); }
  }
}

export function newCans(room: any): Can[] {
  if (!room.train) return [];
  return [0, 1, 2].map((i) => ({ x: 300 + i * 620 + Math.random() * 200, z: 15 + Math.random() * 70, vx: 0, r: Math.random() * 6, hit: 0 }));
}

export function drawCans(c: CanvasRenderingContext2D, fx: TrainFx, fy: (z: number) => number) {
  for (const cn of fx.cans) {
    const x = cn.x - fx.cam, y = fy(cn.z) - 5; if (x < -20 || x > W + 20) continue;
    c.save(); c.translate(x, y);
    c.fillStyle = 'rgba(0,0,0,0.4)'; c.beginPath(); c.ellipse(0, 5, 10, 2.5, 0, 0, 7); c.fill();
    const Pp = pic('tr_props');
    if (Pp) { const [sx, sy, sw, sh] = PROP[2 + (fx.cans.indexOf(cn) % 2)], w = 24, h = w * sh / sw, wob = Math.sin(cn.r * 6.28) * 0.6; if (cn.vx < 0) c.scale(-1, 1); c.drawImage(Pp, sx, sy, sw, sh, -w / 2, 5 - h + wob, w, h); c.restore(); continue; }
    c.fillStyle = '#b01a22'; c.fillRect(-8, -5, 16, 10);
    const s = ((cn.r % 1) + 1) % 1; c.fillStyle = '#f0e0d0'; c.fillRect(-8, -5 + s * 8, 16, 2);
    c.fillStyle = '#c8c8d0'; c.beginPath(); c.ellipse(-8, 0, 2.2, 5, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(8, 0, 2.2, 5, 0, 0, 7); c.fill();
    c.restore();
  }
}

// grab straps close to the camera, swinging with the sway (parallax 1.25, top of the screen)
export function drawStraps(c: CanvasRenderingContext2D, fx: TrainFx, room: any) {
  if (!room.train) return;
  const sw = S.shake ? sway(fx.time - 0.35) : 0, cam = fx.cam;
  c.save();
  c.fillStyle = '#0a0b0e'; c.fillRect(0, 0, W, 9); c.fillStyle = '#3a4048'; c.fillRect(0, 6, W, 2);
  const gap = 118, off = (cam * 1.25) % gap;
  for (let x = -off; x < W + gap; x += gap) {
    const i = Math.round((x + cam * 1.25) / gap), a = -sw * 0.28 + Math.sin(fx.time * 3 + i) * 0.03;
    c.save(); c.translate(x, 8); c.rotate(a);
    const Pp = pic('tr_props'); if (Pp) { const [sx, sy, sw, sh] = PROP[((i % 2) + 2) % 2], h = 94, w = h * sw / sh; c.drawImage(Pp, sx, sy, sw, sh, -w / 2, -6, w, h); c.restore(); continue; }
    c.fillStyle = '#121418'; c.fillRect(-4, 0, 8, 58);
    c.strokeStyle = '#1a1d22'; c.lineWidth = 6; c.beginPath(); c.moveTo(0, 58); c.lineTo(-17, 88); c.lineTo(17, 88); c.closePath(); c.stroke();
    c.strokeStyle = 'rgba(160,180,190,0.35)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-15, 86); c.lineTo(15, 86); c.stroke();
    c.restore();
  }
  c.restore();
}
