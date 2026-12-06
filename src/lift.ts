// v49 (Philip 6 Dec): Dead Air, after the lobby: a freight lift up five floors. Every time the doors open on a floor,
// a crowd of the station's dead pours in; clear them and the doors close and the car climbs again. After the fifth stop
// the doors open onto the studio floor.
import type { Game } from './game';
import { ROOMS, type Spawn } from './level';
import { sfx, voice } from './audio';
import { IMG } from './assets';

const W = 960, H = 540;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
// v51: the door rect matches the painted plate (bg_r5_lift, ChatGPT): opening x 349-733, top 153
export const LIFT_DOOR_X = 541, LIFT_DOOR_W = 384, LIFT_DOOR_TOP = 153;
const plate = () => { const im = IMG['bg_r5_lift']; return im?.naturalWidth ? im : null; };
interface Floor { n: number; name: string; col: [number, number, number]; spawns: Spawn[] }
const FLOORS: Floor[] = [
  { n: 2, name: 'WARDROBE & MAKE-UP', col: [255, 120, 200], spawns: [{ type: 'salary', side: 'T', name: 'NIGHT SHIFT' }, { type: 'hostess', side: 'T', delay: 0.4, name: 'WEATHER GIRL' }, { type: 'punk', side: 'T', delay: 0.9, name: 'RUNNER' }, { type: 'salary', side: 'T', delay: 1.4, name: 'NIGHT SHIFT' }] },
  { n: 3, name: 'NEWSROOM', col: [120, 180, 255], spawns: [{ type: 'salary', side: 'T', name: 'NEWSREADER' }, { type: 'salary', side: 'T', delay: 0.3, name: 'NEWSREADER' }, { type: 'camera', side: 'T', delay: 0.8, name: 'CAMERAMAN' }, { type: 'punk', side: 'T', delay: 1.3, name: 'RUNNER' }, { type: 'salary', side: 'T', delay: 1.8, name: 'NEWSREADER' }] },
  { n: 4, name: 'SECURITY', col: [255, 70, 60], spawns: [{ type: 'cop', side: 'T', name: 'SECURITY' }, { type: 'cop', side: 'T', delay: 0.5, name: 'SECURITY', gun: true }, { type: 'brute', side: 'T', delay: 1.2, name: 'HEAD OF SECURITY' }, { type: 'punk', side: 'T', delay: 1.8, name: 'RUNNER' }] },
  { n: 5, name: 'EDITING SUITES', col: [120, 255, 170], spawns: [{ type: 'boom', side: 'T', name: 'BOOM OPERATOR' }, { type: 'camera', side: 'T', delay: 0.5, name: 'CAMERAMAN' }, { type: 'knife', side: 'T', delay: 1.0, name: 'EDITOR' }, { type: 'boom', side: 'T', delay: 1.5, name: 'BOOM OPERATOR' }, { type: 'salary', side: 'T', delay: 2.0, name: 'NIGHT SHIFT' }] },
  { n: 6, name: 'STUDIO FLOOR', col: [255, 200, 90], spawns: [{ type: 'camera', side: 'T', name: 'CAMERAMAN' }, { type: 'brute', side: 'T', delay: 0.6, name: 'FLOOR MANAGER' }, { type: 'boom', side: 'T', delay: 1.1, name: 'BOOM OPERATOR' }, { type: 'hostess', side: 'T', delay: 1.7, name: 'WEATHER GIRL' }, { type: 'punk', side: 'T', delay: 2.2, name: 'RUNNER' }, { type: 'punk', side: 'T', delay: 2.5, name: 'RUNNER' }] },
];
const RIDE = 2.8, DOOR_T = 0.7;
interface Lift { ri: number; i: number; ph: 'wait' | 'ride' | 'open' | 'fight' | 'close' | 'done'; t: number; door: number; shown: number }
const LS = new WeakMap<Game, Lift>();
const state = (g: Game): Lift => { let L = LS.get(g); if (!L || L.ri !== g.ri) { L = { ri: g.ri, i: 0, ph: 'wait', t: 0, door: 0, shown: 1 }; LS.set(g, L); } return L; };
export const liftFloor = (g: Game) => state(g).shown;

export function updateLift(g: Game, dt: number) {
  const L = state(g), h = g.hero, f = FLOORS[L.i];
  L.t += dt; g.lockL = 0; g.lockR = g.room.width;
  // the dead come in through the open doors
  for (const p of g.pending) { p.t -= dt; if (p.t <= 0) { g.spawn(p.s); const e = g.enemies[g.enemies.length - 1]; if (e) { e.x = LIFT_DOOR_X + rnd(-LIFT_DOOR_W * 0.38, LIFT_DOOR_W * 0.38); e.z = 92; e.st = 'walk'; e.cool = rnd(0.5, 1.1); e.face = Math.sign(h.x - e.x) || -1; } } }
  g.pending = g.pending.filter((p) => p.t > 0);
  switch (L.ph) {
    case 'wait': g.locked = true; if (g.started && h.st !== 'cine' && g.bannerT < 1.4) { L.ph = 'ride'; L.t = 0; sfx('engine'); } break;
    case 'ride':
      g.locked = true; if (L.t > 0.3 && L.t < RIDE - 0.3) g.shake = Math.max(g.shake, 1.2);
      // the number climbs a beat before the car settles
      if (L.t > RIDE * 0.6) L.shown = f.n;
      if (L.t >= RIDE) { L.ph = 'open'; L.t = 0; sfx('ding'); sfx('door'); g.shake = Math.max(g.shake, 5); g.banner = `${f.n}F  ·  ${f.name}`; g.bannerT = 2.0; }
      break;
    case 'open':
      L.door = Math.min(1, L.t / DOOR_T);
      if (L.t >= DOOR_T) { L.ph = 'fight'; L.t = 0; f.spawns.forEach((s) => g.pending.push({ s, t: s.delay || 0 })); voice('th', 'call', 0.6); sfx('growl'); }
      break;
    case 'fight':
      if (L.t > 1 && !g.pending.length && !g.enemies.some((e) => e.alive)) {
        if (L.i >= FLOORS.length - 1) { L.ph = 'done'; L.t = 0; g.locked = false; g.goT = 3; sfx('go'); g.addTag('THROUGH THE DOORS', 0); }
        else { L.ph = 'close'; L.t = 0; sfx('door'); }
      }
      break;
    case 'close':
      L.door = Math.max(0, 1 - L.t / DOOR_T);
      if (L.t >= DOOR_T + 0.4) { L.i++; L.ph = 'ride'; L.t = 0; sfx('engine'); }
      break;
    case 'done':
      g.locked = false;
      if (!g.fadeDir && g.ri < ROOMS.length - 1 && ((Math.abs(h.x - LIFT_DOOR_X) < LIFT_DOOR_W * 0.4 && h.z > 72) || h.x > g.room.width - 90)) { g.nextRoom = g.ri + 1; g.fadeDir = 1; sfx('door'); }
      break;
  }
}

let wallCv: HTMLCanvasElement | null = null;
// the car: brushed steel panels, a chrome rail, a hazard-striped door frame and a diamond-plate floor (drawn once)
let wallPl = false;
function walls(g: Game): HTMLCanvasElement {
  const pl = plate();
  if (wallCv && wallPl === !!pl) return wallCv;
  const r = g.room, w = r.width, ft = r.floorTop, cv = document.createElement('canvas'); cv.width = w; cv.height = H; const c = cv.getContext('2d')!;
  if (pl) { // the painted car; only the door opening is cut out (the doors and the floor beyond are drawn live)
    c.drawImage(pl, 0, 0, w, H); c.clearRect(LIFT_DOOR_X - LIFT_DOOR_W / 2, LIFT_DOOR_TOP, LIFT_DOOR_W, ft - LIFT_DOOR_TOP);
    wallCv = cv; wallPl = true; return cv;
  }
  // ceiling
  c.fillStyle = '#07080c'; c.fillRect(0, 0, w, 44); for (const x of [270, 541, 812]) { const lg = c.createLinearGradient(0, 18, 0, 34); lg.addColorStop(0, '#f4f8ff'); lg.addColorStop(1, '#9aa8c8'); c.fillStyle = lg; c.fillRect(x - 90, 20, 180, 10); }
  c.fillStyle = '#2a2e38'; c.fillRect(0, 40, w, 6);
  // back wall panels
  for (let x = 0; x < w; x += 118) { const g2 = c.createLinearGradient(x, 0, x + 118, 0); g2.addColorStop(0, '#2c313e'); g2.addColorStop(0.5, '#3d4352'); g2.addColorStop(1, '#262a35'); c.fillStyle = g2; c.fillRect(x, 46, 118, ft - 46);
    c.fillStyle = 'rgba(255,255,255,0.03)'; for (let y = 50; y < ft; y += 3) c.fillRect(x + 2, y, 114, 1);
    c.fillStyle = '#14161c'; c.fillRect(x, 46, 2, ft - 46); c.fillStyle = '#8a90a0'; for (const y of [60, ft - 60]) { c.beginPath(); c.arc(x + 10, y, 2.2, 0, 6.29); c.fill(); c.beginPath(); c.arc(x + 108, y, 2.2, 0, 6.29); c.fill(); } }
  // scuffs and a scrawl of old blood
  c.fillStyle = 'rgba(0,0,0,0.25)'; for (let i = 0; i < 40; i++) c.fillRect(Math.random() * w, 200 + Math.random() * (ft - 220), 10 + Math.random() * 40, 2);
  c.fillStyle = 'rgba(110,10,16,0.55)'; c.beginPath(); c.ellipse(190, 250, 34, 12, -0.4, 0, 6.29); c.fill(); for (let i = 0; i < 6; i++) c.fillRect(170 + i * 8, 252, 3, 30 + Math.random() * 50);
  // kick plate (diamond plate)
  c.fillStyle = '#1c1f27'; c.fillRect(0, ft - 46, w, 46); c.strokeStyle = 'rgba(160,170,190,0.12)'; c.lineWidth = 1; for (let x = 0; x < w; x += 14) for (let y = ft - 42; y < ft; y += 10) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + 6, y + 4); c.stroke(); }
  // chrome handrail
  const rg = c.createLinearGradient(0, ft - 118, 0, ft - 106); rg.addColorStop(0, '#f0f4ff'); rg.addColorStop(0.5, '#8a94a8'); rg.addColorStop(1, '#3a4050'); c.fillStyle = rg; c.fillRect(0, ft - 118, w, 10);
  for (let x = 40; x < w; x += 236) { c.fillStyle = '#5a6272'; c.fillRect(x, ft - 108, 6, 14); }
  // the door frame (hazard stripes) and the floor indicator above it; the opening itself stays empty (doors and the floor beyond are drawn live)
  const dl = LIFT_DOOR_X - LIFT_DOOR_W / 2;
  c.clearRect(dl, LIFT_DOOR_TOP, LIFT_DOOR_W, ft - LIFT_DOOR_TOP);
  c.save(); c.beginPath(); c.rect(dl - 24, LIFT_DOOR_TOP - 24, LIFT_DOOR_W + 48, ft - LIFT_DOOR_TOP + 24); c.rect(dl, LIFT_DOOR_TOP, LIFT_DOOR_W, ft - LIFT_DOOR_TOP); c.clip('evenodd');
  c.fillStyle = '#d8a818'; c.fillRect(dl - 24, LIFT_DOOR_TOP - 24, LIFT_DOOR_W + 48, ft); c.fillStyle = '#141414'; for (let k = -400; k < 800; k += 28) { c.beginPath(); c.moveTo(dl - 24 + k, LIFT_DOOR_TOP - 24); c.lineTo(dl - 10 + k, LIFT_DOOR_TOP - 24); c.lineTo(dl - 10 + k + 260, ft); c.lineTo(dl - 24 + k + 260, ft); c.fill(); } c.restore();
  c.strokeStyle = '#0a0a0c'; c.lineWidth = 3; c.strokeRect(dl - 24, LIFT_DOOR_TOP - 24, LIFT_DOOR_W + 48, ft - LIFT_DOOR_TOP + 24);
  c.fillStyle = '#08080a'; c.fillRect(LIFT_DOOR_X - 110, 58, 220, 46); c.strokeStyle = '#4a5060'; c.lineWidth = 2; c.strokeRect(LIFT_DOOR_X - 110, 58, 220, 46);
  // a stencil on the side wall
  c.font = '700 18px Oswald, sans-serif'; c.fillStyle = 'rgba(220,200,120,0.5)'; c.fillText('FREIGHT  ·  MAX 2000 KG', 735, 205); c.font = '700 12px Oswald, sans-serif'; c.fillText('DEAD AIR BROADCAST CENTRE', 735, 224);
  // floor
  const fg = c.createLinearGradient(0, ft, 0, H); fg.addColorStop(0, '#24262e'); fg.addColorStop(1, '#101116'); c.fillStyle = fg; c.fillRect(0, ft, w, H - ft);
  c.strokeStyle = 'rgba(170,180,200,0.08)'; for (let y = ft + 6; y < H; y += 12) for (let x = (y / 12 % 2) * 10; x < w; x += 20) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + 8, y + 5); c.stroke(); }
  c.fillStyle = '#d8a818'; c.fillRect(0, ft, w, 4); c.fillStyle = '#141414'; for (let x = 0; x < w; x += 24) c.fillRect(x, ft, 12, 4);
  wallCv = cv; wallPl = false; return cv;
}

export function drawLiftBg(g: Game, c: CanvasRenderingContext2D, cam: number) {
  const L = state(g), r = g.room, ft = r.floorTop, f = FLOORS[Math.min(L.i, FLOORS.length - 1)], t = g.time;
  const dl = LIFT_DOOR_X - LIFT_DOOR_W / 2 - cam;
  // through the doors: the floor beyond, in its own light
  if (L.door > 0) {
    c.save(); c.beginPath(); c.rect(dl, LIFT_DOOR_TOP, LIFT_DOOR_W, ft - LIFT_DOOR_TOP); c.clip();
    const [R, G, B] = f.col, bg = c.createLinearGradient(0, LIFT_DOOR_TOP, 0, ft); bg.addColorStop(0, `rgb(${R * 0.12},${G * 0.12},${B * 0.14})`); bg.addColorStop(1, `rgb(${R * 0.3},${G * 0.28},${B * 0.3})`); c.fillStyle = bg; c.fillRect(dl, LIFT_DOOR_TOP, LIFT_DOOR_W, ft);
    // a corridor running away: ceiling lights, a far door, and a flicker
    const cx = dl + LIFT_DOOR_W / 2; for (let k = 0; k < 5; k++) { const s = 1 - k * 0.17, y = LIFT_DOOR_TOP + 14 + k * 16, on = Math.sin(t * 13 + k * 3) > -0.8; c.fillStyle = on ? `rgba(${R},${G},${B},${0.6 * s})` : 'rgba(0,0,0,0)'; c.fillRect(cx - 110 * s, y, 220 * s, 4 * s); }
    c.fillStyle = 'rgba(0,0,0,0.55)'; c.fillRect(cx - 34, ft - 150, 68, 110); c.fillStyle = `rgba(${R},${G},${B},0.9)`; c.fillRect(cx - 24, ft - 172, 48, 10);
    c.strokeStyle = 'rgba(0,0,0,0.5)'; c.lineWidth = 2; c.beginPath(); c.moveTo(dl, ft); c.lineTo(cx - 40, ft - 40); c.moveTo(dl + LIFT_DOOR_W, ft); c.lineTo(cx + 40, ft - 40); c.stroke();
    c.font = '700 13px Oswald, sans-serif'; c.textAlign = 'center'; c.fillStyle = `rgba(${R},${G},${B},1)`; c.fillText(`${f.n}F  ${f.name}`, cx, LIFT_DOOR_TOP + 108); c.textAlign = 'left';
    c.restore();
  } else { c.fillStyle = '#050608'; c.fillRect(dl, LIFT_DOOR_TOP, LIFT_DOOR_W, ft - LIFT_DOOR_TOP); }
  c.drawImage(walls(g), -cam, 0);
  // the doors slide apart into the frame
  const pw = LIFT_DOOR_W / 2, off = L.door * pw;
  c.save(); c.beginPath(); c.rect(dl, LIFT_DOOR_TOP, LIFT_DOOR_W, ft - LIFT_DOOR_TOP); c.clip();
  const pl = plate();
  if (pl) {
    const k = pl.naturalWidth / r.width, sy = pl.naturalHeight / H, sx0 = (LIFT_DOOR_X - LIFT_DOOR_W / 2) * k;
    for (const side of [-1, 1]) { const x0 = side < 0 ? dl - off : dl + pw + off; c.drawImage(pl, sx0 + (side < 0 ? 0 : pw * k), LIFT_DOOR_TOP * sy, pw * k, (ft - LIFT_DOOR_TOP) * sy, x0, LIFT_DOOR_TOP, pw, ft - LIFT_DOOR_TOP);
      c.fillStyle = 'rgba(0,0,0,0.5)'; c.fillRect(side < 0 ? x0 + pw - 2 : x0, LIFT_DOOR_TOP, 2, ft - LIFT_DOOR_TOP); }
    // between floors, the shaft lights flash through the seam
    if (L.ph === 'ride' && L.door <= 0) { const q = ((t * 3.2) % 1) * (ft - LIFT_DOOR_TOP) + LIFT_DOOR_TOP; c.fillStyle = 'rgba(255,236,190,0.8)'; c.fillRect(dl + pw - 1.5, q - 30, 3, 60); }
    c.restore();
  } else {
  for (const side of [-1, 1]) {
    const x0 = side < 0 ? dl - off : dl + pw + off; const dg = c.createLinearGradient(x0, 0, x0 + pw, 0); dg.addColorStop(0, '#4a5060'); dg.addColorStop(0.5, '#6a7282'); dg.addColorStop(1, '#3a404e'); c.fillStyle = dg; c.fillRect(x0, LIFT_DOOR_TOP, pw, ft - LIFT_DOOR_TOP);
    c.fillStyle = 'rgba(255,255,255,0.04)'; for (let y = LIFT_DOOR_TOP; y < ft; y += 3) c.fillRect(x0 + 2, y, pw - 4, 1);
    c.fillStyle = '#1a1c22'; c.fillRect(side < 0 ? x0 + pw - 3 : x0, LIFT_DOOR_TOP, 3, ft - LIFT_DOOR_TOP);
    // a small wired window in each leaf; between floors, the shaft lights race down past it
    const wx = x0 + pw / 2 - 22, wy = LIFT_DOOR_TOP + 40; c.fillStyle = '#05060a'; c.fillRect(wx, wy, 44, 70);
    if (L.ph === 'ride') { const k = ((t * 3.2) % 1) * 140 - 40; c.fillStyle = 'rgba(255,240,200,0.75)'; c.fillRect(wx, wy + k, 44, 8); }
    c.strokeStyle = 'rgba(160,170,190,0.35)'; c.lineWidth = 1; for (let q = 0; q < 44; q += 8) { c.beginPath(); c.moveTo(wx + q, wy); c.lineTo(wx + q, wy + 70); c.stroke(); } c.strokeStyle = '#8a90a0'; c.lineWidth = 2; c.strokeRect(wx, wy, 44, 70);
  }
  c.restore();
  }
  // the indicator: red LED floor number, an arrow while climbing, six lamps
  const ix = LIFT_DOOR_X - cam, P = !!pl, ny = P ? 120 : 94, ay = P ? 0.7 : 1, ly = P ? 90 : 50; c.save(); c.textAlign = 'center';
  c.font = P ? '22px Bangers, Impact' : '30px Bangers, Impact'; c.shadowColor = '#ff2030'; c.shadowBlur = 10; c.fillStyle = '#ff3040'; c.fillText(String(L.shown), ix + (P ? 14 : 20), ny);
  if (L.ph === 'ride' && Math.floor(t * 4) % 2 === 0) { const a0 = P ? -26 : -34; c.beginPath(); c.moveTo(ix + a0, ny - 2); c.lineTo(ix + a0 + 14 * ay, ny - 2 - 22 * ay); c.lineTo(ix + a0 + 28 * ay, ny - 2); c.closePath(); c.fill(); }
  c.shadowBlur = 0; for (let k = 1; k <= 6; k++) { c.fillStyle = k === L.shown ? '#ffd23a' : '#2a2a30'; c.beginPath(); c.arc(ix - 80 + k * 23, ly, 4, 0, 6.29); c.fill(); }
  c.restore();
  // the car sways on the cables while it climbs
  if (L.ph === 'ride') { c.fillStyle = 'rgba(0,0,0,0.12)'; c.fillRect(0, 0, W, 8 + 4 * Math.sin(t * 9)); }
}
