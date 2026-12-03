// Stage 1 set pieces: the express through the platform, the station stop in Car 1 and the wind on the roof.
// Each one is tied to a room id and drawn in two layers: behind the fighters (scenery) and in front (the express, wind).
import type { Game, Enemy } from './game';
import { sfx } from './audio';
import { clipWindows } from './train';
import { Set2, newSet2, updateSets2, drawSets2Back, drawSets2Front, startJackpot, inHole, dropEnemy } from './sets2';

const W = 960, H = 540;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

// carriage doors: one in each 1083 px plate (x 474-614 in the picture), the second plate mirrored
export const DOORS = [544, 2166 - 544];
const DOOR_W = 140, DOOR_TOP = 148, DOOR_BOT = 384;
// the platform's edge: everything in front of this depth is on the yellow line, in the path of the express
const EDGE_Z = 16;

export interface SetState {
  // express: count down to the next one, warning, passing
  xT: number; xWarn: number; xPass: number; xHit: boolean; xBell: number; xDodge: boolean;
  // station stop (Car 1): 0 moving, 1 stopped; doors 0 shut, 1 open
  stop: 'run' | 'brake' | 'stopped' | 'go' | 'done'; stopK: number; doors: number; stopT: number;
  // roof wind: gust warning / gust time
  s2: Set2;
  gT: number; gWarn: number; gust: number; bits: { x: number; y: number; vx: number; vy: number; r: number; s: number; c: string }[];
}
export const newSets = (): SetState => ({ xT: 6, xWarn: 0, xPass: 0, xHit: false, xBell: 0, xDodge: true, stop: 'run', stopK: 0, doors: 0, stopT: 0, gT: 7, gWarn: 0, gust: 0, bits: [], s2: newSet2() });

const free = (e: Enemy) => e.alive && e.type !== 'boss' && e.st !== 'dying' && e.st !== 'fin' && e.st !== 'held' && !e.away;

// thrown out of the fight for good: off the platform, out of the door, off the roof
export function ringOut(g: Game, e: Enemy, tag: string, pts: number, col = '#ffd060') {
  if (e.st === 'dying') return;
  e.hp = 0; g.startDying(e); e.y = 0; g.score += pts; g.addCombo(2); g.addTag(tag, pts); g.shake = Math.max(g.shake, 10); sfx('clank'); sfx('burst');
  g.hero.spirit = Math.min(100, g.hero.spirit + 8);
  for (let i = 0; i < 18; i++) g.parts.push({ x: e.x + rnd(-30, 30), y: g.fy(e.z) - rnd(10, 120), vx: rnd(-300, 300), vy: -rnd(100, 480), t: 0, life: 0.6, kind: 'spark', col, s: 2, r: 0, vr: 0 });
}

// a body flying with depth speed (z-throws) or knocked near an edge: does it leave the fight?
export function edgeAir(g: Game, e: Enemy): boolean {
  const id = g.room.id, st = g.sets;
  if (id === 'platform' && e.z < 0) { ringOut(g, e, 'ONTO THE TRACKS!', 600); return true; }
  if (id === 'roof' && (e.z < 0 || e.z > 100)) { ringOut(g, e, 'OFF THE TRAIN!', 600, '#ffb040'); return true; }
  if (id === 'car1' && st.doors > 0.7 && e.z > 84) for (const dx of DOORS) if (Math.abs(e.x - dx) < DOOR_W * 0.5) { ringOut(g, e, 'OUT THE DOOR!', 600, '#b8e0ff'); return true; }
  if (id === 'r3_express' && e.y < 30 && inHole(g, e.x, e.z)) { dropEnemy(g, e); return true; }
  // a body thrown into the pachinko machines at the back sets them all off
  if (id === 'r2_pachinko' && e.z > 100) startJackpot(g, true);
  // a z-throw into a wall that isn't open just stops dead
  if (e.z < 0 || e.z > 100) { e.vz = 0; e.z = clamp(e.z, 0, 100); }
  return false;
}

export function updateSets(g: Game, dt: number) {
  const st = g.sets, id = g.room.id, h = g.hero;
  if (id === 'platform') updateExpress(g, st, dt);
  else { st.xWarn = 0; st.xPass = 0; }
  if (id === 'car1') updateStop(g, st, dt);
  if (id === 'roof') updateWind(g, st, dt);
  else st.bits.length = 0;
  updateSets2(g, dt);
  void h;
}

// ---------------- the express ----------------
function updateExpress(g: Game, st: SetState, dt: number) {
  const h = g.hero;
  if (h.x < 260 && !g.locked) return;   // only once Ren is out on the platform
  if (st.xPass > 0) {
    st.xPass -= dt; g.shake = Math.max(g.shake, 6);
    const p = 1 - st.xPass / 1.1;
    if (p > 0.08 && p < 0.92) {
      if (!st.xHit && h.z < EDGE_Z && h.y < 90 && h.st !== 'cine' && h.st !== 'dead') { st.xHit = true; g.hurtHero(24, -1, true); h.z = EDGE_Z + 8; g.addTag('TOO CLOSE TO THE EDGE!', 0); g.stars(h.x, g.fy(h.z) - 150, 6); }
      for (const e of g.enemies) if (free(e) && e.z < EDGE_Z && e.y < 90) {
        if (e.type === 'inspector' || e.d.elite) { g.hitEnemy(e, 60, -900, 400, true, 'train'); e.z = EDGE_Z + 6; }
        else ringOut(g, e, 'HIT BY THE EXPRESS!', 800, '#ffe8a0');
      }
    }
    if (st.xPass <= 0) { st.xT = rnd(12, 16); }
    return;
  }
  if (st.xWarn > 0) {
    st.xWarn -= dt; st.xBell -= dt; if (st.xBell <= 0) { st.xBell = 0.5; sfx('bell'); }
    // most of them see it coming and step back off the edge; the stunned and the floored can't
    if (st.xDodge) for (const e of g.enemies) if (free(e) && (e.st === 'idle' || e.st === 'walk') && e.z < EDGE_Z + 6) e.z += 70 * dt;
    if (st.xWarn <= 0) { st.xPass = 1.1; st.xHit = false; sfx('whoosh'); sfx('horn'); g.shake = 14; }
    return;
  }
  st.xT -= dt;
  if (st.xT <= 0) { st.xWarn = 2.4; st.xBell = 0; st.xDodge = Math.random() < 0.6; g.addTag('EXPRESS! STAND BACK!', 0); }
}

// ---------------- the station stop ----------------
function updateStop(g: Game, st: SetState, dt: number) {
  const h = g.hero;
  st.stopT += dt;
  if (st.stop === 'run' && g.locked && g.wave === 2) {
    st.stop = 'brake'; st.stopT = 0; sfx('brake'); g.shake = 16; g.addTag('NEXT STOP: KAMI-KUROZAKI', 0);
    // the wave holds back until the doors open, then pours in from the platform
    for (const p of g.pending) p.t += 2.2;
  }
  if (st.stop === 'brake') {
    st.stopK = Math.min(1, st.stopT / 1.6);
    // braking throws everyone forward
    if (st.stopT < 1.2) { if (h.st !== 'cine' && h.y === 0) h.x += 70 * dt * (1 - st.stopT / 1.2); for (const e of g.enemies) if (free(e) && e.y === 0) e.x += 60 * dt; }
    if (st.stopT > 1.7) { st.stop = 'stopped'; st.stopT = 0; sfx('chime'); sfx('door'); }
  }
  if (st.stop === 'stopped') {
    st.doors = Math.min(1, st.doors + dt * 2.2);
    if ((!g.locked && st.stopT > 3) || st.stopT > 22) { st.stop = 'go'; st.stopT = 0; sfx('chime'); sfx('door'); }
  }
  if (st.stop === 'go') {
    st.doors = Math.max(0, st.doors - dt * 2.2);
    if (st.doors <= 0) st.stopK = Math.max(0, st.stopK - dt / 1.6);
    if (st.stopK <= 0 && st.doors <= 0) st.stop = 'done';
  }
}
// spawns during the stop come in through an open door at the back of the carriage
export function doorSpawn(g: Game, e: Enemy) {
  if (g.room.id !== 'car1' || (g.sets.stop !== 'stopped' && g.sets.stop !== 'brake')) return;
  const vis = DOORS.filter((x) => x > g.cam + 60 && x < g.cam + W - 60);
  if (!vis.length) return;
  e.x = vis[Math.floor(Math.random() * vis.length)] + rnd(-30, 30); e.z = 96; e.st = 'idle'; e.cool = 0.8;
}

// ---------------- roof wind ----------------
function updateWind(g: Game, st: SetState, dt: number) {
  const h = g.hero;
  // the headwind: always a push back the way you came, stronger in a gust
  if (g.beamX < 0 && g.beamT <= 1.3 && g.beamT + dt > 1.3) sfx('warn');
  const push = st.gust > 0 ? 125 : 34;
  if ((h.st === 'idle' || h.st === 'walk' || h.st === 'run' || h.st === 'hurt' || h.st === 'skid') && h.y === 0) h.x -= push * dt;
  for (const e of g.enemies) if (free(e)) {
    if (e.st === 'air') { e.vx -= (st.gust > 0 ? 520 : 140) * dt; }
    else if (e.st === 'idle' || e.st === 'walk') e.x -= push * 0.7 * dt;
    // a gust takes anyone who is down or reeling near the edges clean off the roof
    if (st.gust > 0 && (e.st === 'down' || e.st === 'hurt' || e.st === 'air') && (e.z < 14 || e.z > 86)) ringOut(g, e, 'BLOWN OFF THE TRAIN!', 700, '#ffb040');
  }
  if (st.gust > 0) { st.gust -= dt; if (st.gust <= 0) st.gT = rnd(7, 11); }
  else if (st.gWarn > 0) { st.gWarn -= dt; if (st.gWarn <= 0) { st.gust = 1.8; sfx('whoosh'); g.shake = Math.max(g.shake, 8); } }
  else { st.gT -= dt; if (st.gT <= 0) { st.gWarn = 0.9; g.addTag('GUST!', 0); sfx('warn'); } }
  // litter and grit on the wind (dark scraps, never white streaks)
  const want = st.gust > 0 ? 40 : 12;
  while (st.bits.length < want) st.bits.push({ x: W + rnd(0, 200), y: rnd(60, H - 40), vx: -rnd(500, 1100) * (st.gust > 0 ? 1.6 : 1), vy: rnd(-40, 40), r: rnd(0, 6), s: rnd(2, 6), c: Math.random() < 0.5 ? '#9a8468' : '#5a4a58' });
  for (const b of st.bits) { b.x += b.vx * dt; b.y += b.vy * dt + Math.sin(b.x * 0.02) * 30 * dt; b.r += dt * 9; }
  st.bits = st.bits.filter((b) => b.x > -40);
}

// ---------------- drawing ----------------
// behind the fighters: the platform edge, the station beyond Car 1's windows and its open doors
export function drawSetsBack(g: Game, c: CanvasRenderingContext2D, cam: number) {
  const st = g.sets, id = g.room.id;
  drawSets2Back(g, c, cam);
  if (id === 'platform') {
    const y0 = g.fy(EDGE_Z), y1 = g.fy(EDGE_Z - 4), warn = st.xWarn > 0 ? 0.5 + 0.5 * Math.sin(g.time * 18) : 0;
    c.fillStyle = `rgba(${230 + 25 * warn},${190 + 40 * warn},40,${0.75 + 0.25 * warn})`; c.fillRect(0, y0, W, y1 - y0);
    c.fillStyle = 'rgba(40,30,10,0.6)'; for (let x = -(cam % 18); x < W; x += 18) c.fillRect(x, y0 + 1, 8, y1 - y0 - 2);
    const g2 = c.createLinearGradient(0, g.fy(6), 0, H); g2.addColorStop(0, 'rgba(0,0,0,0)'); g2.addColorStop(1, 'rgba(0,0,0,0.75)'); c.fillStyle = g2; c.fillRect(0, g.fy(6), W, H - g.fy(6));
    c.fillStyle = '#0b0a10'; c.fillRect(0, g.fy(0) + 4, W, H); c.fillStyle = '#5a5866'; c.fillRect(0, g.fy(0) + 2, W, 3);
  }
  if (id === 'car1' && (st.stopK > 0 || st.doors > 0)) {
    // through the windows: the lit station platform slides in and stops
    if (st.stopK > 0) { c.save(); clipWindows(c, cam, g.room.width, g.room.mirror); c.globalAlpha = st.stopK; stationView(c, cam, g.time, st.stopK); c.restore(); }
    for (const dx of DOORS) {
      const x = dx - cam; if (x < -100 || x > W + 100 || st.doors <= 0) continue;
      const half = DOOR_W / 2 * st.doors;
      c.save(); c.beginPath(); c.rect(x - half, DOOR_TOP, half * 2, DOOR_BOT - DOOR_TOP); c.clip(); stationView(c, cam, g.time, 1, true); c.restore();
      c.fillStyle = '#2a2c30'; c.fillRect(x - half - 4, DOOR_TOP, 4, DOOR_BOT - DOOR_TOP); c.fillRect(x + half, DOOR_TOP, 4, DOOR_BOT - DOOR_TOP);
    }
  }
}
function stationView(c: CanvasRenderingContext2D, cam: number, t: number, k: number, door = false) {
  const off = (1 - k) * 900;   // the station slides past as the train stops
  c.fillStyle = '#b9c4c8'; c.fillRect(0, 100, W, 300);
  c.strokeStyle = 'rgba(90,110,120,0.35)'; c.lineWidth = 1; c.beginPath();
  for (let y = 100; y < 400; y += 14) { c.moveTo(0, y); c.lineTo(W, y); }
  for (let x = -((cam * 0.6 + off) % 14); x < W; x += 14) { c.moveTo(x, 100); c.lineTo(x, 400); }
  c.stroke();
  c.fillStyle = '#2b5d8a'; c.fillRect(0, 214, W, 10);
  for (let x = -((cam * 0.6 + off) % 380); x < W; x += 380) { c.fillStyle = '#7a8890'; c.fillRect(x + 40, 100, 46, 300); c.fillStyle = '#20252c'; c.fillRect(x + 150, 176, 150, 32); c.fillStyle = '#f4f4f0'; c.font = '700 14px Oswald, sans-serif'; c.textAlign = 'left'; c.fillText('上黒崎  KAMI-KUROZAKI', x + 158, 198); }
  if (door) { c.fillStyle = '#8a8e90'; c.fillRect(0, 352, W, 40); c.fillStyle = '#e8c030'; c.fillRect(0, 360, W, 6); }
  void t;
}

// in front of the fighters: the express roaring past, the warning glow, the wind's litter
export function drawSetsFront(g: Game, c: CanvasRenderingContext2D) {
  const st = g.sets, id = g.room.id;
  drawSets2Front(g, c);
  if (id === 'platform') {
    if (st.xWarn > 0) {
      const k = 1 - st.xWarn / 2.4;
      c.save(); c.globalCompositeOperation = 'lighter';
      const gl = c.createRadialGradient(W + 40, H - 20, 0, W + 40, H - 20, 200 + 500 * k); gl.addColorStop(0, `rgba(255,240,190,${0.15 + 0.6 * k})`); gl.addColorStop(1, 'rgba(255,200,120,0)');
      c.fillStyle = gl; c.fillRect(0, 0, W, H); c.restore();
      if (Math.floor(g.time * 4) % 2 === 0) { c.save(); c.textAlign = 'center'; c.font = '38px Bangers, Impact'; c.lineWidth = 6; c.strokeStyle = '#000'; c.fillStyle = '#ffd23a'; c.strokeText('STAND BACK!  ↑', W / 2, H - 70); c.fillText('STAND BACK!  ↑', W / 2, H - 70); c.restore(); }
    }
    if (st.xPass > 0) {
      const p = 1 - st.xPass / 1.1, top = g.fy(EDGE_Z) - 54, bot = H + 4;
      const fade = Math.min(1, p * 12, (1 - p) * 12);
      c.save(); c.globalAlpha = fade;
      const gr = c.createLinearGradient(0, top, 0, bot); gr.addColorStop(0, '#5a6470'); gr.addColorStop(0.18, '#c8d0d6'); gr.addColorStop(0.3, '#6a7480'); gr.addColorStop(1, '#262a30');
      c.fillStyle = gr; c.fillRect(0, top, W, bot - top);
      // windows streaking past, lit from inside
      const sp = 4200, ofs = (g.time * sp) % 260;
      for (let x = -ofs; x < W + 260; x += 260) { c.fillStyle = 'rgba(255,230,170,0.85)'; c.fillRect(x, top + 16, 150, 22); c.fillStyle = '#1a1c22'; c.fillRect(x + 190, top + 8, 10, bot - top); }
      c.fillStyle = '#c0302a'; c.fillRect(0, top + 46, W, 5);
      c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(255,240,200,0.12)'; c.fillRect(0, 0, W, H);
      c.restore();
    }
  }
  if (id === 'roof') {
    for (const b of st.bits) { c.save(); c.translate(b.x, b.y); c.rotate(b.r); c.fillStyle = b.c; c.globalAlpha = 0.8; c.fillRect(-b.s, -b.s * 0.4, b.s * 2, b.s * 0.8); c.restore(); }
    if (st.gWarn > 0 && Math.floor(g.time * 6) % 2 === 0) { c.save(); c.textAlign = 'center'; c.font = '40px Bangers, Impact'; c.lineWidth = 6; c.strokeStyle = '#000'; c.fillStyle = '#ffb030'; c.strokeText('← GUST!', W / 2, 120); c.fillText('← GUST!', W / 2, 120); c.restore(); }
  }
}

// the roof beams: a flashing amber warning lamp on the tunnel wall before each one comes through
export function drawBeamWarning(g: Game, c: CanvasRenderingContext2D) {
  if (g.room.id !== 'roof' || g.beamX >= 0 || g.beamT > 1.3) return;
  const on = Math.floor(g.time * 8) % 2 === 0, x = W - 60, y = 140;
  c.save(); c.globalCompositeOperation = 'lighter';
  const gl = c.createRadialGradient(x, y, 0, x, y, on ? 160 : 60); gl.addColorStop(0, `rgba(255,170,40,${on ? 0.9 : 0.35})`); gl.addColorStop(1, 'rgba(255,120,0,0)'); c.fillStyle = gl; c.fillRect(x - 170, y - 170, 340, 340);
  c.restore();
  c.fillStyle = '#1a1010'; c.fillRect(x - 16, y - 16, 32, 32); c.fillStyle = on ? '#ffc040' : '#6a4010'; c.beginPath(); c.arc(x, y, 11, 0, 7); c.fill();
  if (on) { c.save(); c.textAlign = 'right'; c.font = '30px Bangers, Impact'; c.lineWidth = 5; c.strokeStyle = '#000'; c.fillStyle = '#ffc040'; c.strokeText('LOW BEAM - DUCK ↓', x - 30, y + 10); c.fillText('LOW BEAM - DUCK ↓', x - 30, y + 10); c.restore(); }
}
