// The four new enemies for stages 2 and 3.
// Three of them fly: the PAPER CROW (flings burning prayer charms, swoops), the LANTERN GHOST (spits fireballs, lunges to bite)
// and the FLESH DRONE (fires bursts of red bolts, rams). They hover above jab height, so they are knocked down with jump attacks,
// launchers, axe kicks and guns, then fight on the ground until they take off again.
// The LONG-NECK HOSTESS walks like the rest but bites from far away with her neck.
import type { Game, Enemy } from './game';
import { sfx } from './audio';
import { IMG } from './assets';

const W = 960;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export const FLY = new Set<string>(['crow', 'lantern', 'drone']);
export const HOVER: Record<string, number> = { crow: 215, lantern: 195, drone: 225 };
// how long each one winds up before it fires
const WIND: Record<string, number> = { crow: 0.55, lantern: 0.65, drone: 0.45 };

export type Shot = { kind: 'charm' | 'fire' | 'bolt' | 'mask' | 'water' | 'static' | 'seal' | 'train'; x: number; z: number; y: number; vx: number; vy: number; vz: number; t: number; r: number; gone?: boolean };

const attackers = (g: Game, e: Enemy) => g.enemies.filter((o) => o !== e && o.alive && (o.st === 'wind' || o.st === 'atk' || o.st === 'aim' || o.st === 'hold')).length;

// fire from e towards the hero's chest (or feet for the fireball)
function aimShot(g: Game, e: Enemy, kind: Shot['kind'], speed: number, spreadY = 0, spreadZ = 0) {
  const h = g.hero, sx = e.x + e.face * (kind === 'bolt' ? 46 : 40), sy = e.y + (kind === 'bolt' ? -20 : 0);
  const tx = h.x, ty = h.y + (kind === 'fire' ? 30 : 95), tz = h.z;
  const dx = tx - sx, dy = ty - sy, dz = tz - e.z, d = Math.hypot(dx, dy) || 1;
  g.shots.push({ kind, x: sx, z: e.z, y: sy, vx: (dx / d) * speed, vy: (dy / d) * speed + spreadY, vz: (dz / (d / speed)) * 0.9 + spreadZ, t: 0, r: rnd(0, 6) });
}

function fire(g: Game, e: Enemy, n: number) {
  const fy = g.fy(e.z) - e.y;
  if (e.type === 'crow') { for (const s of [-1, 0, 1]) aimShot(g, e, 'charm', 430, s * 70, s * 18); sfx('swing'); sfx('burn'); g.light(e.x + e.face * 40, fy, 200, [255, 150, 60], 1, 0.15); }
  else if (e.type === 'lantern') { aimShot(g, e, 'fire', 360); sfx('burn'); sfx('whoosh'); g.light(e.x + e.face * 40, fy, 260, [255, 130, 40], 1.4, 0.2); }
  else { aimShot(g, e, 'bolt', 780); sfx('pistolE'); g.light(e.x + e.face * 46, fy - 20, 200, [255, 40, 50], 1.2, 0.08); void n; }
}

// the Madam of a Hundred Masks flings a fan of masks on red threads; they fly straight and bite on contact
export function throwMasks(g: Game, e: Enemy, n = 3) {
  const h = g.hero, sx = e.x + e.face * 40, sy = 200;
  for (let k = 0; k < n; k++) {
    const sp = (k - (n - 1) / 2), dx = h.x - sx, dy = h.y + 110 - sy, d = Math.hypot(dx, dy) || 1, v = 400 + k * 30;
    g.shots.push({ kind: 'mask', x: sx, z: e.z, y: sy + sp * 20, vx: (dx / d) * v, vy: (dy / d) * v + sp * 60, vz: (h.z - e.z) / (d / v) * 0.8 + sp * 14, t: -k * 0.08, r: 0 });
  }
  sfx('swing'); sfx('seal'); g.light(sx, g.fy(e.z) - sy, 260, [255, 50, 70], 1.2, 0.2);
}
// the River Hag hurls lumps of black river water in high arcs; they burst into a splash where they land
export function throwWater(g: Game, e: Enemy, n = 2) {
  const h = g.hero, sx = e.x + e.face * 30, sy = 230;
  for (let k = 0; k < n; k++) {
    const tx = h.x + (k - (n - 1) / 2) * 110 + rnd(-30, 30), tt = 0.95 + k * 0.08, vy0 = (0 - sy + 0.5 * 900 * tt * tt) / tt;
    g.shots.push({ kind: 'water', x: sx, z: e.z, y: sy, vx: (tx - sx) / tt, vy: vy0, vz: (h.z - e.z) / tt, t: -k * 0.06, r: 0 });
  }
  sfx('whoosh'); sfx('swingH'); g.light(sx, g.fy(e.z) - sy, 260, [80, 200, 255], 1.2, 0.25);
}
// the Anchorman fires crackling bolts of TV static out of his microphone, straight along the floor at chest height
// the Director slams his great seal: red stamp circles burn onto the floor around Kyoko, then erupt a moment later
export function throwSeals(g: Game, e: Enemy, n = 2) {
  const h = g.hero;
  for (let k = 0; k < n; k++) {
    const x = k === 0 ? h.x : h.x + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 130 + rnd(-20, 20), z = clamp(h.z + rnd(-18, 18), 4, 96);
    g.shots.push({ kind: 'seal', x, z, y: 0, vx: 0, vy: 0, vz: 0, t: -k * 0.12, r: rnd(0, 6) });
  }
  sfx('slam'); sfx('seal'); g.shake = Math.max(g.shake, 6); g.light(e.x, g.fy(e.z) - 120, 260, [255, 60, 60], 1.2, 0.25);
}
// the Last Passenger calls the ghost trains: a lane across the floor flashes for a second, then a pale train tears through it
export const TRAIN_WARN = 1.0, TRAIN_LEN = 760, TRAIN_V = 1500;
export function throwTrains(g: Game, e: Enemy, n = 1) {
  const h = g.hero;
  for (let k = 0; k < n; k++) {
    const z = k === 0 ? h.z : clamp(h.z + (k % 2 ? 1 : -1) * (26 + rnd(0, 14)) * Math.ceil(k / 2), 4, 96), dir = Math.random() < 0.5 ? 1 : -1;
    g.shots.push({ kind: 'train', x: 0, z, y: 0, vx: dir * TRAIN_V, vy: 0, vz: 0, t: -k * 0.45, r: 0 });
  }
  sfx('whistle'); sfx('warn'); g.light(e.x, g.fy(e.z) - 140, 300, [140, 255, 200], 1.3, 0.3);
}
export function throwStatic(g: Game, e: Enemy, n = 1) {
  const h = g.hero, sx = e.x + e.face * 40, sy = 120;
  for (let k = 0; k < n; k++) {
    const dz = (k - (n - 1) / 2) * 16, dx = h.x - sx, tt = Math.max(0.4, Math.abs(dx) / 520);
    g.shots.push({ kind: 'static', x: sx, z: e.z, y: sy, vx: Math.sign(dx || e.face) * 520, vy: 0, vz: (h.z + dz - e.z) / tt * 0.9, t: -k * 0.22, r: 0 });
  }
  sfx('seal'); sfx('whoosh'); g.light(sx, g.fy(e.z) - sy, 280, [150, 190, 255], 1.3, 0.25);
}
export function flyAI(g: Game, e: Enemy, dt: number) {
  const h = g.hero, dx = h.x - e.x, k = e.type, hover = HOVER[k] ?? 240;
  e.face = dx > 0 ? 1 : -1; e.vx = 0; e.vy = 0;
  if (e.st === 'enter') { e.st = 'walk'; e.t = 0; }
  if (e.st === 'idle' || e.st === 'walk') {
    e.st = 'walk'; e.cool -= dt;
    const side = e.x < h.x ? -1 : 1;
    const idx = Math.max(0, g.enemies.filter((o) => FLY.has(o.type) && o.alive).indexOf(e));
    const wantX = h.x + side * ((k === 'lantern' ? 140 : 170) + (idx % 3) * 80) + Math.sin(g.time * 0.8 + e.slot * 3) * 40;
    const wantZ = clamp(h.z + Math.sin(g.time * 0.6 + e.slot * 2) * 26, 2, 98);
    const wantY = hover + (idx % 2) * 34 + Math.sin(g.time * 2.2 + e.slot) * 14;
    const sp = e.d.speed * (1 + 0.3 * g.fero);
    // they drift back slowly when Ren comes at them, so a jump kick can catch them
    const away = Math.sign(wantX - e.x) === -Math.sign(dx || 1), spx = away ? sp * 0.45 : sp;
    e.x += clamp(wantX - e.x, -spx * dt, spx * dt); e.z += clamp(wantZ - e.z, -sp * 0.5 * dt, sp * 0.5 * dt); e.y += clamp(wantY - e.y, -240 * dt, 240 * dt);
    if (e.dizzy > 0) return;
    if (e.cool <= 0 && attackers(g, e) < 3 && h.st !== 'dead' && e.y > hover - 70 && Math.abs(dx) < 640 && e.x > g.cam - 20 && e.x < g.cam + W + 20) {
      const r = Math.random();
      if ((k === 'crow' && r < 0.4 || k !== 'crow' && r < 0.28) && Math.abs(dx) < 440) { e.st = 'atk'; e.pat = 'swoop'; e.t = 0; e.atkHit = false; e.tx = h.x; e.diveZ = h.z; sfx(k === 'drone' ? 'warn' : 'growl'); }
      else { e.st = 'aim'; e.t = 0; e.mode = 0; sfx(k === 'drone' ? 'glint' : 'growl'); }
      e.cool = rnd(2.2, 3.4) * (1 - 0.3 * g.fero);
    }
    return;
  }
  if (e.st === 'aim') {
    e.y += clamp(hover - e.y, -200 * dt, 200 * dt);
    const w = WIND[k] * (1 - 0.25 * g.fero);
    // the drone fires three bolts, the others one volley
    const shots = k === 'drone' ? 3 : 1;
    while (e.mode < shots && e.t > w + e.mode * 0.14) { fire(g, e, e.mode); e.mode++; }
    if (e.t > w + shots * 0.14 + 0.25) { e.st = 'walk'; e.t = 0; }
    return;
  }
  if (e.st === 'atk') {
    // swoop: dive at where Ren stood, rake past at chest height, climb away
    const t = e.t, tx = e.tx + e.face * 60;
    if (t < 0.5) { e.x += clamp(tx - e.x, -720 * dt, 720 * dt); e.z += clamp(e.diveZ - e.z, -160 * dt, 160 * dt); e.y += clamp(55 - e.y, -620 * dt, 620 * dt); }
    else { e.x += e.face * 260 * dt; e.y += 300 * dt; }
    if (!e.atkHit && e.y < 120 && Math.abs(h.x - e.x) < 64 && Math.abs(h.z - e.z) < 22 && h.y < 90) { e.atkHit = true; g.hurtHero(k === 'drone' ? 13 : 11, e.face, k === 'drone'); sfx('hitH'); }
    if (t > 1.15 || e.y >= hover && t > 0.6) { e.st = 'walk'; e.t = 0; }
  }
}

// a flyer killed in the air drops to the floor
export function flyFall(e: Enemy, dt: number) { if (e.y > 0) { e.vy += 1600 * dt; e.y = Math.max(0, e.y - e.vy * dt); } }

export function updateShots(g: Game, dt: number) {
  const h = g.hero, m = h.move;
  const swat = h.st === 'atk' && m && h.t >= m.start - 0.02 && h.t <= m.start + m.act + 0.06;
  for (const s of g.shots) {
    if (s.kind === 'train') {
      // warning, then the train: x is its nose; it hits once, anywhere along its body, in its own lane
      const was = s.t; s.t += dt;
      if (was < TRAIN_WARN && s.t >= TRAIN_WARN) { s.x = s.vx > 0 ? g.cam - 60 : g.cam + W + 60; sfx('brake'); sfx('whoosh'); g.shake = Math.max(g.shake, 8); }
      if (s.t >= TRAIN_WARN) {
        s.x += s.vx * dt; const back = s.x - Math.sign(s.vx) * TRAIN_LEN, lo = Math.min(s.x, back), hi = Math.max(s.x, back);
        if (!s.vy && h.x > lo && h.x < hi && Math.abs(h.z - s.z) < 16 && h.y < 90 && h.inv <= 0 && h.st !== 'dead') { s.vy = 1; g.hurtHero(14, Math.sign(s.vx), true); }
        if (Math.random() < 0.6) g.parts.push({ x: back, y: g.fy(s.z) - rnd(20, 150), vx: -s.vx * 0.08, vy: rnd(-30, 30), t: 0, life: rnd(0.3, 0.6), kind: 'puff', col: Math.random() < 0.5 ? '#9affd8' : '#e0fff2', s: rnd(4, 9), r: 0, vr: 0 });
        if (s.vx > 0 ? back > g.cam + W + 80 : back < g.cam - 80) s.gone = true;
      }
      if (s.t > TRAIN_WARN + 3) s.gone = true;
      continue;
    }
    if (s.kind === 'seal') {
      // a stamp on the floor: it glows for 0.9 s (time to step out), then erupts in a column of red light
      const was = s.t; s.t += dt; s.r += dt * 2;
      if (was < 0.9 && s.t >= 0.9) {
        sfx('burn'); g.light(s.x, g.fy(s.z) - 60, 240, [255, 50, 40], 1.4, 0.3); g.shake = Math.max(g.shake, 5);
        for (let i = 0; i < 14; i++) g.parts.push({ x: s.x + rnd(-30, 30), y: g.fy(s.z) - rnd(0, 20), vx: rnd(-60, 60), vy: rnd(-420, -160), t: 0, life: rnd(0.4, 0.7), kind: 'spark', col: i % 2 ? '#ff4030' : '#ffd0a0', s: 3, r: 0, vr: 0 });
        if (Math.abs(h.x - s.x) < 58 && Math.abs(h.z - s.z) < 20 && h.y < 60 && h.inv <= 0 && h.st !== 'dead') g.hurtHero(11, Math.sign(h.x - s.x || 1), false);
      }
      if (s.t > 1.25) s.gone = true;
      continue;
    }
    s.t += dt; s.x += s.vx * dt; s.z = clamp(s.z + s.vz * dt, 0, 100); s.y += s.vy * dt; s.r += dt * 12;
    if (s.kind === 'fire') { s.vy -= 260 * dt; if (Math.random() < 0.8) g.parts.push({ x: s.x + rnd(-6, 6), y: g.fy(s.z) - s.y + rnd(-6, 6), vx: -s.vx * 0.1 + rnd(-30, 30), vy: rnd(-90, -30), t: 0, life: rnd(0.25, 0.45), kind: 'puff', col: Math.random() < 0.5 ? '#ff9030' : '#ffd060', s: rnd(5, 10), r: 0, vr: 0 }); }
    if (s.kind === 'water') { s.vy -= 900 * dt; if (Math.random() < 0.7) g.parts.push({ x: s.x + rnd(-6, 6), y: g.fy(s.z) - s.y + rnd(-6, 6), vx: -s.vx * 0.08, vy: rnd(-30, 30), t: 0, life: rnd(0.25, 0.45), kind: 'puff', col: Math.random() < 0.5 ? '#4aa8e0' : '#cfeeff', s: rnd(3, 7), r: 0, vr: 0 }); }
    if (s.kind === 'static' && Math.random() < 0.8) g.parts.push({ x: s.x + rnd(-14, 14), y: g.fy(s.z) - s.y + rnd(-14, 14), vx: -s.vx * 0.1, vy: rnd(-40, 40), t: 0, life: rnd(0.15, 0.3), kind: 'spark', col: Math.random() < 0.5 ? '#ffffff' : '#9ab8ff', s: 2, r: 0, vr: 0 });
    if (s.kind === 'mask') { s.r = Math.sin(s.t * 9) * 0.5; if (Math.random() < 0.6) g.parts.push({ x: s.x, y: g.fy(s.z) - s.y, vx: -s.vx * 0.1, vy: rnd(-20, 20), t: 0, life: 0.3, kind: 'puff', col: '#ff2040', s: rnd(2, 4), r: 0, vr: 0 }); }
    if (s.kind === 'charm' && Math.random() < 0.5) g.parts.push({ x: s.x, y: g.fy(s.z) - s.y, vx: rnd(-20, 20), vy: rnd(-60, -10), t: 0, life: 0.3, kind: 'puff', col: '#ff8030', s: rnd(2, 4), r: 0, vr: 0 });
    const near = Math.abs(s.x - h.x) < 36 && Math.abs(s.z - h.z) < 20 && s.y > h.y + 6 && s.y < h.y + 185;
    // Ren can knock them out of the air with a well-timed hit
    if (swat && Math.abs(s.z - h.z) < 26 && (s.x - h.x) * h.face > -10 && (s.x - h.x) * h.face < 130 && s.y < h.y + 200) {
      s.gone = true; g.sparks(s.x, g.fy(s.z) - s.y, 8, s.kind === 'bolt' ? '#ff4050' : '#ffb040'); sfx('clank'); g.addTag('SWATTED', 30); continue;
    }
    if (near && h.inv <= 0 && h.st !== 'dead') {
      s.gone = true; g.hurtHero(s.kind === 'fire' ? 12 : s.kind === 'water' ? 8 : s.kind === 'static' ? 9 : s.kind === 'charm' || s.kind === 'mask' ? 7 : 6, Math.sign(s.vx || 1), s.kind === 'fire');
      g.sparks(s.x, g.fy(s.z) - s.y, 6, s.kind === 'bolt' ? '#ff4050' : s.kind === 'water' ? '#9ad8ff' : '#ff9030'); if (s.kind === 'fire') burst(g, s); if (s.kind === 'water') splash(g, s);
      continue;
    }
    if (s.y <= 0) { s.gone = true; if (s.kind === 'fire') burst(g, s); else if (s.kind === 'water') splash(g, s); else g.sparks(s.x, g.fy(s.z) - 4, 4, s.kind === 'bolt' ? '#ff4050' : '#ff9030'); }
    if (s.t > 3 || s.x < g.cam - 200 || s.x > g.cam + W + 200) s.gone = true;
  }
  g.shots = g.shots.filter((s) => !s.gone);
}

// a lump of river water bursts: a ring of spray, and anyone standing in it is knocked about
function splash(g: Game, s: Shot) {
  const h = g.hero, y = g.fy(s.z) - Math.max(0, s.y);
  sfx('crumble'); g.light(s.x, y, 220, [90, 200, 255], 1.1, 0.3); g.shake = Math.max(g.shake, 5);
  for (let i = 0; i < 18; i++) g.parts.push({ x: s.x + rnd(-10, 10), y: y - rnd(0, 10), vx: rnd(-240, 240), vy: rnd(-380, -80), t: 0, life: rnd(0.4, 0.8), kind: 'puff', col: i % 3 ? '#5ab4e8' : '#e8f8ff', s: rnd(4, 9), r: 0, vr: 0 });
  if (s.y < 40 && Math.abs(h.x - s.x) < 75 && Math.abs(h.z - s.z) < 22 && h.y < 40 && h.inv <= 0) g.hurtHero(9, Math.sign(h.x - s.x || 1), false);
}
// the fireball splashes: anyone close to it on the floor gets burned
function burst(g: Game, s: Shot) {
  const h = g.hero, y = g.fy(s.z) - Math.max(0, s.y);
  sfx('burn'); g.light(s.x, y, 260, [255, 120, 30], 1.4, 0.35); g.shake = Math.max(g.shake, 5);
  for (let i = 0; i < 16; i++) g.parts.push({ x: s.x + rnd(-10, 10), y: y - rnd(0, 10), vx: rnd(-220, 220), vy: rnd(-300, -60), t: 0, life: rnd(0.4, 0.8), kind: 'puff', col: i % 2 ? '#ff8020' : '#ffd060', s: rnd(6, 12), r: 0, vr: 0 });
  if (s.y < 40 && Math.abs(h.x - s.x) < 70 && Math.abs(h.z - s.z) < 22 && h.y < 40 && h.inv <= 0) g.hurtHero(9, Math.sign(h.x - s.x || 1), false);
}

// v51: painted projectiles (ChatGPT, fx_shots.png): charm, mask, water, static. Drawn centred, longest side = size.
const SHOT_BOX: [number, number, number, number][] = [[0, 0, 90, 96], [94, 0, 78, 96], [176, 19, 96, 57], [276, 6, 96, 83]];
const SHOTS = () => { const im = IMG['fx_shots']; return im?.naturalWidth ? im : null; };
function shotPic(c: CanvasRenderingContext2D, k: number, size: number, dx = 0): boolean {
  const im = SHOTS(); if (!im) return false; const [sx, sy, sw, sh] = SHOT_BOX[k], f = size / Math.max(sw, sh);
  c.drawImage(im, sx, sy, sw, sh, -sw * f / 2 + dx, -sh * f / 2, sw * f, sh * f); return true;
}
export function drawShots(g: Game, c: CanvasRenderingContext2D, cam: number) {
  for (const s of g.shots) {
    const x = s.x - cam, y = g.fy(s.z) - s.y;
    c.save();
    if (s.kind === 'charm') {
      c.globalCompositeOperation = 'lighter'; const gl = c.createRadialGradient(x, y, 0, x, y, 26); gl.addColorStop(0, 'rgba(255,170,60,0.7)'); gl.addColorStop(1, 'rgba(255,60,0,0)'); c.fillStyle = gl; c.fillRect(x - 26, y - 26, 52, 52);
      c.globalCompositeOperation = 'source-over'; c.translate(x, y); c.rotate(s.r);
      if (shotPic(c, 0, 36)) { c.restore(); continue; }
      c.fillStyle = '#f2e2bc'; c.fillRect(-7, -13, 14, 26); c.strokeStyle = '#3a1a10'; c.lineWidth = 1.5; c.strokeRect(-7, -13, 14, 26);
      c.fillStyle = '#c0201a'; c.fillRect(-3, -9, 6, 3); c.fillRect(-1, -5, 2, 12); c.fillRect(-4, 2, 8, 2);
      c.fillStyle = 'rgba(255,120,30,0.85)'; c.fillRect(-7, 9, 14, 4);
    } else if (s.kind === 'mask') {
      // a little white noh mask with a red glow and a trailing thread
      c.globalCompositeOperation = 'lighter'; const gl = c.createRadialGradient(x, y, 0, x, y, 30); gl.addColorStop(0, 'rgba(255,60,90,0.6)'); gl.addColorStop(1, 'rgba(255,0,40,0)'); c.fillStyle = gl; c.fillRect(x - 30, y - 30, 60, 60);
      c.strokeStyle = 'rgba(255,40,70,0.7)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x - s.vx * 0.18, y + s.vy * 0.18 + Math.sin(s.t * 14) * 6); c.stroke();
      c.globalCompositeOperation = 'source-over'; c.translate(x, y); c.rotate(s.r); if (s.vx < 0) c.scale(-1, 1);
      if (shotPic(c, 1, 38)) { c.restore(); continue; }
      c.fillStyle = '#f4efe6'; c.beginPath(); c.ellipse(0, 0, 11, 15, 0, 0, 7); c.fill(); c.strokeStyle = '#2a1a18'; c.lineWidth = 1.5; c.stroke();
      c.fillStyle = '#1a0a0a'; c.fillRect(-7, -4, 5, 1.8); c.fillRect(2, -4, 5, 1.8); c.fillStyle = '#d0101c'; c.fillRect(-3, 6, 6, 2.4);
      c.fillStyle = '#1a0a0a'; c.fillRect(-5, -11, 3, 2); c.fillRect(2, -11, 3, 2);
    } else if (s.kind === 'train') {
      if (s.t < 0) { c.restore(); continue; }
      const fy = g.fy(s.z), dir = Math.sign(s.vx);
      c.globalCompositeOperation = 'lighter';
      if (s.t < TRAIN_WARN + 0.25) {
        // the lane lights up: a flickering green band across the whole floor at that depth, chevrons pointing the way it comes
        const a = (s.t < TRAIN_WARN ? 0.25 + 0.35 * (Math.floor(s.t * 12) % 2) : Math.max(0, 1 - (s.t - TRAIN_WARN) / 0.25) * 0.4);
        c.fillStyle = `rgba(120,255,190,${a * 0.5})`; c.fillRect(0, fy - 9, W, 18);
        c.strokeStyle = `rgba(200,255,230,${a})`; c.lineWidth = 2; c.beginPath(); c.moveTo(0, fy - 9); c.lineTo(W, fy - 9); c.moveTo(0, fy + 9); c.lineTo(W, fy + 9); c.stroke();
        c.fillStyle = `rgba(220,255,240,${a})`; const off = (s.t * 300 * dir) % 80;
        for (let xx = -80; xx < W + 80; xx += 80) { const cx = xx + off; c.beginPath(); c.moveTo(cx - dir * 10, fy - 6); c.lineTo(cx + dir * 6, fy); c.lineTo(cx - dir * 10, fy + 6); c.closePath(); c.fill(); }
      }
      if (s.t >= TRAIN_WARN) {
        // the ghost train: two pale carriages, lit windows, a headlight, all see-through
        const nx = s.x - cam, top = fy - 175, ht = 165, GT = IMG['fx_ghost'];
        if (GT?.naturalWidth) { // v51: the painted ghost train (ChatGPT), added as light, flickering
          const k = 1.333, w = GT.naturalWidth * k, h = GT.naturalHeight * k; c.save(); c.globalAlpha = 0.85 + 0.15 * Math.sin(s.t * 40);
          c.translate(nx, top - 64); if (dir < 0) c.scale(-1, 1); c.drawImage(GT, -627 * k, 0, w, h); c.restore();
        } else
        for (let car = 0; car < 2; car++) {
          const x1 = nx - dir * car * (TRAIN_LEN / 2 + 6), x0 = x1 - dir * (TRAIN_LEN / 2 - 6), L = Math.min(x0, x1), R = Math.max(x0, x1);
          const gr = c.createLinearGradient(0, top, 0, top + ht); gr.addColorStop(0, 'rgba(160,255,215,0.32)'); gr.addColorStop(1, 'rgba(40,140,110,0.18)');
          c.fillStyle = gr; c.fillRect(L, top, R - L, ht);
          c.strokeStyle = 'rgba(200,255,235,0.55)'; c.lineWidth = 2; c.strokeRect(L, top, R - L, ht);
          for (let w = L + 22; w < R - 40; w += 58) { c.fillStyle = 'rgba(230,255,240,0.45)'; c.fillRect(w, top + 26, 38, 44); c.fillStyle = 'rgba(80,200,160,0.35)'; c.beginPath(); c.arc(w + 19, top + 52, 9, 0, 7); c.fill(); }
          c.fillStyle = 'rgba(150,255,210,0.3)'; c.fillRect(L, top + ht - 16, R - L, 6);
        }
        const hl = c.createRadialGradient(nx, fy - 60, 0, nx, fy - 60, 160); hl.addColorStop(0, 'rgba(255,255,240,0.9)'); hl.addColorStop(1, 'rgba(150,255,210,0)'); c.fillStyle = hl; c.fillRect(nx - 160, fy - 220, 320, 320);
        for (let k = 0; k < 6; k++) { c.fillStyle = 'rgba(200,255,230,0.25)'; c.fillRect(nx - dir * (TRAIN_LEN + 40 + k * 50), top + 20 + k * 24, -dir * 90, 2); }
      }
    } else if (s.kind === 'seal') {
      // a red hanko seal burning onto the floor: a squashed ring with a square stamp, then a pillar of red light
      if (s.t < 0) { c.restore(); continue; }
      const p = Math.min(1, s.t / 0.9), sq = 0.32;
      c.translate(x, y); c.globalCompositeOperation = 'lighter';
      if (s.t < 0.9) {
        const a = 0.35 + 0.5 * p + 0.15 * Math.sin(s.t * 30);
        c.strokeStyle = `rgba(255,50,40,${a})`; c.lineWidth = 3; c.beginPath(); c.ellipse(0, 0, 58, 58 * sq, 0, 0, 7); c.stroke();
        c.lineWidth = 2; c.beginPath(); c.ellipse(0, 0, 58 * p, 58 * p * sq, 0, 0, 7); c.stroke();
        const SL = IMG['fx_seal'];
        if (SL?.naturalWidth) { c.save(); c.globalAlpha = Math.min(1, a + 0.2); c.scale(1, sq); c.rotate(s.r * 0.3 + s.t * 0.8); c.drawImage(SL, -72, -76, 144, 152); c.restore(); }
        else { c.save(); c.scale(1, sq); c.rotate(s.r); c.strokeStyle = `rgba(255,90,60,${a})`; c.strokeRect(-24, -24, 48, 48); c.fillStyle = `rgba(255,40,30,${0.15 + 0.25 * p})`; c.fillRect(-24, -24, 48, 48); c.restore(); }
      } else {
        const k = 1 - (s.t - 0.9) / 0.35, gl = c.createLinearGradient(0, -260, 0, 0); gl.addColorStop(0, 'rgba(255,40,30,0)'); gl.addColorStop(1, `rgba(255,80,50,${0.85 * k})`);
        c.fillStyle = gl; c.fillRect(-40 * k - 10, -260, 80 * k + 20, 260);
        c.fillStyle = `rgba(255,220,190,${0.8 * k})`; c.beginPath(); c.ellipse(0, 0, 60, 60 * sq, 0, 0, 7); c.fill();
      }
    } else if (s.kind === 'static') {
      // a crackling ball of TV snow: grey-white noise squares inside a blue glow, flickering
      c.globalCompositeOperation = 'lighter'; const gl = c.createRadialGradient(x, y, 0, x, y, 34); gl.addColorStop(0, 'rgba(200,220,255,0.6)'); gl.addColorStop(1, 'rgba(60,90,255,0)'); c.fillStyle = gl; c.fillRect(x - 34, y - 34, 68, 68);
      c.globalCompositeOperation = 'source-over';
      if (SHOTS()) { c.save(); c.translate(x, y); c.rotate(Math.floor(s.t * 20) * 1.7); shotPic(c, 3, 46 + Math.random() * 5); c.restore(); }
      else for (let i = 0; i < 26; i++) { const a = Math.random() * 6.28, r = Math.random() * 15, v = 120 + Math.floor(Math.random() * 135); c.fillStyle = `rgb(${v},${v},${Math.min(255, v + 30)})`; c.fillRect(x + Math.cos(a) * r - 2, y + Math.sin(a) * r * 0.8 - 2, 4, 3); }
      c.strokeStyle = 'rgba(220,235,255,0.9)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x - s.vx * 0.05, y); for (let i = 1; i < 6; i++) c.lineTo(x - s.vx * 0.05 * (1 + i * 0.4), y + rnd(-8, 8)); c.stroke();
    } else if (s.kind === 'water') {
      // a dark lump of river water with a pale rim, wobbling as it flies
      c.globalCompositeOperation = 'lighter'; const gl = c.createRadialGradient(x, y, 0, x, y, 30); gl.addColorStop(0, 'rgba(120,210,255,0.55)'); gl.addColorStop(1, 'rgba(0,80,160,0)'); c.fillStyle = gl; c.fillRect(x - 30, y - 30, 60, 60);
      c.globalCompositeOperation = 'source-over'; c.translate(x, y); c.rotate(Math.atan2(-s.vy, s.vx)); const wb = 1 + 0.15 * Math.sin(s.t * 26);
      if (SHOTS()) { c.rotate(0.45); c.scale(wb, 1 / wb); shotPic(c, 2, 54, -16); c.restore(); continue; }
      c.fillStyle = '#0a2a44'; c.beginPath(); c.ellipse(0, 0, 15 * wb, 11 / wb, 0, 0, 7); c.fill(); c.strokeStyle = '#9ad8ff'; c.lineWidth = 2; c.stroke();
      c.fillStyle = 'rgba(220,245,255,0.8)'; c.beginPath(); c.ellipse(4, -4, 4, 2.4, -0.4, 0, 7); c.fill();
    } else if (s.kind === 'fire') {
      c.globalCompositeOperation = 'lighter'; const r = 22 + Math.sin(s.t * 30) * 3, gl = c.createRadialGradient(x, y, 0, x, y, r * 1.8);
      gl.addColorStop(0, 'rgba(255,250,200,1)'); gl.addColorStop(0.3, 'rgba(255,190,60,0.95)'); gl.addColorStop(0.65, 'rgba(255,80,20,0.6)'); gl.addColorStop(1, 'rgba(200,20,0,0)'); c.fillStyle = gl; c.fillRect(x - r * 2, y - r * 2, r * 4, r * 4);
    } else {
      const a = Math.atan2(-s.vy, s.vx); c.translate(x, y); c.rotate(a); c.globalCompositeOperation = 'lighter';
      c.fillStyle = 'rgba(255,30,50,0.35)'; c.fillRect(-30, -6, 50, 12); c.fillStyle = '#ff2a3a'; c.fillRect(-26, -2.5, 44, 5); c.fillStyle = '#ff9aa0'; c.fillRect(4, -1.2, 14, 2.4);
    }
    c.restore();
  }
}

// ---------- the Long-Neck Hostess ----------
export const NECK_REACH = 390;
// her neck bite: called from the wind/atk states when e.pat === 'neck'
export function neckAtk(g: Game, e: Enemy) {
  const h = g.hero, dx = h.x - e.x, t = e.t;
  e.vx = 0;
  if (!e.atkHit && t > 0.06 && t < 0.42 && Math.sign(dx || 1) === e.face && Math.abs(dx) < NECK_REACH && Math.abs(h.z - e.z) < 18 && h.y < 90) {
    e.atkHit = true; g.hurtHero(13, e.face, true); g.addTag('BITTEN!', 0); sfx('hitH'); g.sparks(h.x, g.fy(h.z) - 150, 6, '#ff3040');
  }
  if (t > 0.66) { e.st = 'idle'; e.t = 0; e.cool = rnd(1.4, 2.2); }
}
// she uses it from range, when the way is clear
export function wantsNeck(g: Game, e: Enemy) {
  const h = g.hero, dx = Math.abs(h.x - e.x), dz = Math.abs(h.z - e.z);
  return e.type === 'hostess' && dx > 140 && dx < NECK_REACH - 20 && dz < 14 && Math.random() < 0.04 + 0.04 * g.fero;
}
