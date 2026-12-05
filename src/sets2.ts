// Stage 2 and 3 set pieces:
//  - Lucky Dragon Pachinko: the jackpot. Every machine on the back wall pays out at once and a flood of steel balls
//    rolls down the hall to the front. Jump it, or be swept off your feet. Throwing a body into the machines sets it off.
//  - Shuto Loop: the broken expressway gives way under the fight. Chunks of the near carriageway crack and drop
//    into the dark; anyone knocked into the gap is gone, and the holes stay.
//  - Command camp: a watchtower searchlight sweeps the yard. If it finds Kyoko, the sandbagged machine gun opens up
//    on the lit spot. Knock out the gunner and the gun is hers.
import type { Game, Enemy } from './game';
import type { Pad } from './input';
import { sfx } from './audio';
import { ringOut } from './sets';
import { A, IMG, drawFrame } from './assets';

const W = 960, H = 540;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const free = (e: Enemy) => e.alive && e.type !== 'boss' && e.st !== 'dying' && e.st !== 'fin' && e.st !== 'held' && !e.away;
export const MIDS = new Set(['inspector', 'collector', 'diver', 'major', 'gatekeeper', 'rival']);

// ---- the pachinko flood ----
const FLOOD_T = 1.25;                       // seconds for the front to roll from the machines to the front of the hall
interface Ball { sx: number; dz: number; ph: number; s: number }
// ---- the expressway ----
export const ROAD_Z = 44;                   // the near carriageway: the strip of road in front of this depth can fall away
interface Hole { x0: number; x1: number; t: number; seed: number }
interface Chunk { x: number; y: number; vx: number; vy: number; r: number; vr: number; w: number; h: number; c: string }
// ---- the camp ----
export const NEST_X = 1180, NEST_Z = 96, TOWER_X = 1083;
const GUN_AMMO = 9;

export interface Set2 {
  jT: number; jWarn: number; flood: number; front: number; balls: Ball[]; spill: { x: number; z: number; s: number }[]; spillT: number; jSeen: boolean;
  holes: Hole[]; crack: Hole | null; crackT: number; cWave: number; cNext: number; chunks: Chunk[];
  lt: number; lx: number; lz: number; spot: number; burst: number; burstCd: number; tick: number; aim: { x: number; z: number };
  gunner: boolean; man: boolean; ammo: number; manZ: number; manFace: number; fireT: number; recoil: number; tracers: { x0: number; y0: number; x1: number; y1: number; t: number }[]; hint: boolean;
  quakes: { x: number; z: number; dir: number; t: number; hit: boolean; dmg: number }[];
}
export const newSet2 = (): Set2 => ({
  jT: 8, jWarn: 0, flood: 0, front: 120, balls: [], spill: [], spillT: 0, jSeen: false,
  holes: [], crack: null, crackT: 0, cWave: -1, cNext: 0, chunks: [],
  lt: 0, lx: 480, lz: 50, spot: 0, burst: 0, burstCd: 2, tick: 0, aim: { x: 0, z: 0 },
  gunner: true, man: false, ammo: GUN_AMMO, manZ: 50, manFace: -1, fireT: 0, recoil: 0, tracers: [], hint: false,
  quakes: [],
});

export function updateSets2(g: Game, dt: number) {
  const s = g.sets.s2, id = g.room.id;
  // the pachinko jackpot flood was taken out at Philip's request (3 Dec); the code stays but nothing starts it
  void updateJackpot;
  if (id === 'r3_express') updateRoad(g, s, dt);
  if (id === 'k2_camp') updateCamp(g, s, dt);
  updateQuakes(g, s, dt);
  for (const c of s.chunks) { c.vy += 1400 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.r += c.vr * dt; }
  s.chunks = s.chunks.filter((c) => c.y < H + 120);
  for (const t of s.tracers) t.t += dt;
  s.tracers = s.tracers.filter((t) => t.t < 0.12);
}

// ================= the jackpot =================
export function startJackpot(g: Game, tilt: boolean) {
  const s = g.sets.s2;
  if (g.room.id !== 'r2_pachinko' || s.jWarn > 0 || s.flood > 0) return;
  s.jWarn = tilt ? 1.2 : 1.7; sfx('jackpot'); sfx('bell');
  g.addTag(tilt ? 'TILT! JACKPOT! JUMP!' : 'JACKPOT! JUMP!', 0);
}
function updateJackpot(g: Game, s: Set2, dt: number) {
  const h = g.hero;
  if (s.spillT > 0) {
    s.spillT -= dt;
    // the spilled balls are treacherous: anyone walking on them can go over
    for (const e of g.enemies) if (free(e) && e.st === 'walk' && !e.d.elite && Math.random() < dt * 0.5) { g.hitEnemy(e, 4, -e.face * 120, 200, true, 'slip'); g.addTag('SLIPPED!', 50); }
  }
  if (s.flood > 0) {
    const prev = s.front; s.flood -= dt; s.front = 110 - 135 * (1 - s.flood / FLOOD_T);
    if (Math.random() < dt * 14) sfx('balls');
    g.shake = Math.max(g.shake, 3);
    // whoever the front rolls over while standing is swept off their feet and carried toward the front
    if (h.y < 26 && h.z <= prev && h.z > s.front && h.st !== 'cine' && h.st !== 'dead') { g.hurtHero(9, h.face, true); h.vx = 0; g.addTag('SWEPT AWAY!', 0); }
    for (const e of g.enemies) if (free(e) && e.y < 26 && e.z <= prev && e.z > s.front && !(e.st === 'air' || e.st === 'down')) {
      if (MIDS.has(e.type)) { g.hitEnemy(e, 40, 0, 220, true, 'flood'); continue; }
      g.hitEnemy(e, 30, rnd(-120, 120), 260, true, 'flood'); e.vz = -120; g.addCombo(1); g.addTag('JACKPOT!', 300);
    }
    if (s.flood <= 0) {
      s.balls.length = 0; s.spillT = 5; s.spill = [];
      for (let i = 0; i < 140; i++) s.spill.push({ x: g.cam + rnd(-40, W + 40), z: rnd(0, 100), s: rnd(4.5, 7.5) });
      s.jT = rnd(14, 18);
    }
    return;
  }
  if (s.jWarn > 0) {
    s.jWarn -= dt;
    if (s.jWarn <= 0) {
      s.flood = FLOOD_T; s.front = 110; sfx('balls'); sfx('whoosh'); g.shake = 10;
      s.balls = []; for (let i = 0; i < 560; i++) s.balls.push({ sx: rnd(-20, W + 20), dz: Math.pow(Math.random(), 2) * 45, ph: rnd(0, 6.28), s: rnd(5, 8.5) });
    }
    return;
  }
  if (h.x < 300 && !g.locked) return;
  s.jT -= dt;
  if (s.jT <= 0) startJackpot(g, false);
}

// ================= the expressway =================
export const inHole = (g: Game, x: number, z: number) => g.room.id === 'r3_express' && z < ROAD_Z && g.sets.s2.holes.some((o) => x > o.x0 && x < o.x1);
function updateRoad(g: Game, s: Set2, dt: number) {
  const h = g.hero;
  // a new fight: the road starts to go a few seconds in, and again while it lasts (two goes per fight at most)
  if (g.locked && s.cWave !== g.wave) { s.cWave = g.wave; s.cNext = 2.6; }
  if (g.locked && s.cNext > 0 && !s.crack) {
    s.cNext -= dt;
    if (s.cNext <= 0) {
      const w = rnd(230, 300), lo = g.lockL + 40, hi = g.lockR - 40 - w;
      // break it near the fighting, but never on top of an old hole
      let x0 = clamp(h.x + rnd(-160, 60) - w / 2, lo, hi);
      for (let k = 0; k < 6 && s.holes.some((o) => x0 < o.x1 + 40 && x0 + w > o.x0 - 40); k++) x0 = rnd(lo, hi);
      if (!s.holes.some((o) => x0 < o.x1 + 40 && x0 + w > o.x0 - 40)) {
        s.crack = { x0, x1: x0 + w, t: 0, seed: Math.random() * 1000 }; s.crackT = 2.0; sfx('rumble'); g.addTag("THE ROAD'S GIVING WAY!", 0);
      }
      s.cNext = s.holes.length % 2 === 0 ? rnd(8, 11) : 0;
    }
  }
  if (s.crack) {
    s.crackT -= dt; s.crack.t += dt; g.shake = Math.max(g.shake, 2 + (2 - s.crackT) * 2);
    if (Math.random() < dt * 8) g.dust(rnd(s.crack.x0, s.crack.x1), rnd(2, ROAD_Z - 4), 1);
    if (s.crackT <= 0) collapse(g, s, s.crack);
  }
  for (const o of s.holes) o.t += dt;
  // the hole is an edge: walk up to it and stop; get knocked into it and fall
  if (h.y < 4 && inHole(g, h.x, h.z) && h.st !== 'cine' && h.st !== 'dead') {
    if (h.st === 'knock' || h.st === 'hurt' || h.st === 'down') heroFalls(g);
    else h.z = ROAD_Z;
  }
  for (const e of g.enemies) if (free(e) && e.y < 4 && inHole(g, e.x, e.z)) {
    if (e.st === 'idle' || e.st === 'walk' || e.st === 'enter' || e.st === 'wind' || e.st === 'guard') e.z = ROAD_Z + 1;
    else dropEnemy(g, e);
  }
}
function collapse(g: Game, s: Set2, o: Hole) {
  s.crack = null; s.holes.push(o); sfx('crumble'); sfx('boom'); g.shake = 16;
  const y0 = g.fy(ROAD_Z);
  g.boom((o.x0 + o.x1) / 2, y0 + 30, 1.4);
  for (let i = 0; i < 9; i++) { const x = rnd(o.x0, o.x1) - g.cam; s.chunks.push({ x, y: rnd(y0, H - 20), vx: rnd(-60, 60), vy: rnd(-200, 0), r: rnd(0, 6), vr: rnd(-4, 4), w: rnd(30, 80), h: rnd(16, 36), c: Math.random() < 0.5 ? '#4a4850' : '#5c5862' }); }
  for (let i = 0; i < 14; i++) g.dust(rnd(o.x0, o.x1), rnd(ROAD_Z, ROAD_Z + 8), 1);
  const h = g.hero;
  if (inHole(g, h.x, h.z) && h.y < 40 && h.st !== 'cine') heroFalls(g);
  for (const e of g.enemies) if (free(e) && e.y < 40 && inHole(g, e.x, e.z)) dropEnemy(g, e);
}
function heroFalls(g: Game) {
  const h = g.hero;
  // Ren/Kyoko catch the broken edge and haul themselves back up: it costs, but it isn't a life
  h.z = ROAD_Z + 14; h.y = 0; h.vx = 0; h.vy = 0; h.inv = 0; g.setH('idle');
  g.hurtHero(16, 1, true); g.addTag('CAUGHT THE EDGE!', 0); sfx('crumble');
}
export function dropEnemy(g: Game, e: Enemy) {
  // the mid-boss is too stubborn to fall: he hangs on and climbs back out, hurt
  if (MIDS.has(e.type) || e.type === 'boss') { e.z = ROAD_Z + 12; g.hitEnemy(e, 90, 0, 300, true, 'road'); g.addTag('HE CLIMBS BACK UP!', 500); return; }
  ringOut(g, e, 'OFF THE EXPRESSWAY!', 700, '#ffb070');
}

// ================= the camp =================
function updateCamp(g: Game, s: Set2, dt: number) {
  const h = g.hero;
  s.lt += dt; s.recoil = Math.max(0, s.recoil - dt);
  // the light: a slow sweep of the yard, or locked on whoever it caught
  const sweepX = g.cam + W / 2 + Math.sin(s.lt * 0.5) * W * 0.4, sweepZ = 50 + Math.sin(s.lt * 0.83) * 38;
  const near = Math.abs(h.x - NEST_X) < 1100;
  if (s.spot > 0) { s.lx += (h.x - s.lx) * Math.min(1, dt * 4); s.lz += (h.z - s.lz) * Math.min(1, dt * 4); }
  else if (s.burst <= 0) { s.lx += (sweepX - s.lx) * Math.min(1, dt * 1.5); s.lz += (sweepZ - s.lz) * Math.min(1, dt * 1.5); }
  if (!s.gunner || s.man) { s.spot = 0; s.burst = 0; }
  else if (near) {
    if (s.burst > 0) {
      s.burst -= dt; s.tick -= dt; s.fireT -= dt;
      if (s.fireT <= 0) {
        s.fireT = 0.07; sfx('mg');
        const tx = s.lx + rnd(-70, 70), tz = clamp(s.lz + rnd(-20, 20), 0, 100);
        s.tracers.push({ x0: NEST_X - 60 - g.cam, y0: g.fy(NEST_Z) - 84, x1: tx - g.cam, y1: g.fy(tz) - rnd(0, 20), t: 0 });
        g.dust(tx, tz, 1); if (Math.random() < 0.3) g.sparks(tx - g.cam + g.cam, g.fy(tz) - 4, 2, '#ffd080');
      }
      if (s.tick <= 0) {
        s.tick = 0.2;
        if (inLight(s, h.x, h.z) && h.y < 40 && h.st !== 'cine' && h.st !== 'dead' && h.inv <= 0) {
          if (!g.god) h.hp -= 3; h.flash = 0.1; sfx('hurt'); g.stars(h.x, g.fy(h.z) - 110, 1);
          if (h.hp <= 0) g.hurtHero(1, 1, true);
        }
        for (const e of g.enemies) if (free(e) && e.y < 40 && inLight(s, e.x, e.z)) { g.hitEnemy(e, 8, Math.sign(e.x - NEST_X) * 90, 0, false, 'mg'); g.addTag('CAUGHT IN THE CROSSFIRE', 100); }
      }
      if (s.burst <= 0) s.burstCd = 2.4;
    } else if (s.spot > 0) {
      s.spot -= dt; if (Math.floor(s.lt * 3) !== Math.floor((s.lt - dt) * 3)) sfx('alarm');
      if (s.spot <= 0) { s.burst = 1.5; s.fireT = 0; s.tick = 0.15; }
    } else {
      s.burstCd -= dt;
      if (s.burstCd <= 0 && inLight(s, h.x, h.z) && h.y < 40 && h.st !== 'cine') { s.spot = 1.1; sfx('alarm'); g.addTag('SPOTTED! GET OUT OF THE LIGHT!', 0); }
    }
  }
  // knock the gunner out from behind his sandbags, then the gun is yours
  if (s.gunner && h.st === 'atk' && Math.abs(h.x - NEST_X) < 110 && h.z > 74) {
    s.gunner = false; g.score += 500; g.addTag('GUNNER DOWN!', 500); sfx('hitH'); g.stars(NEST_X - g.cam + g.cam, g.fy(NEST_Z) - 90, 5); g.shake = 8;
  }
  if (!s.gunner && !s.man && s.ammo > 0 && Math.abs(h.x - NEST_X) < 160 && !s.hint) { s.hint = true; g.addTag('PRESS ATTACK AT THE GUN TO TAKE IT', 0); }
}
const inLight = (s: Set2, x: number, z: number) => ((x - s.lx) / 80) ** 2 + ((z - s.lz) / 18) ** 2 < 1;

// called from updateHero: true while Kyoko is on the gun (she does nothing else)
export function manGun(g: Game, dt: number, p: Pad): boolean {
  const s = g.sets.s2, h = g.hero;
  if (g.room.id !== 'k2_camp') return false;
  if (!s.man) {
    if (!s.gunner && s.ammo > 0 && p.attackP && h.y === 0 && Math.abs(h.x - NEST_X) < 90 && h.z > 70 && (h.st === 'idle' || h.st === 'walk' || h.st === 'run')) {
      s.man = true; s.manZ = 50; s.manFace = h.face; sfx('gunOut'); sfx('clank'); g.addTag('ON THE GUN! HOLD ATTACK', 0); h.vx = 0;
    } else return false;
  }
  // knocked off it, or jumped off
  if (h.st !== 'idle' || p.jumpP || s.ammo <= 0) {
    s.man = false; if (s.ammo <= 0) g.addTag('OUT OF BELTS', 0);
    if (p.jumpP && h.st === 'idle') { g.setH('jump'); h.vy = -640; }
    return false;
  }
  h.x = NEST_X + (s.manFace > 0 ? -34 : 34); h.z = NEST_Z - 6; h.vx = 0; h.face = s.manFace;
  if (p.x > 0.5) s.manFace = 1; else if (p.x < -0.5) s.manFace = -1;
  s.manZ = clamp(s.manZ - p.y * 110 * dt, 0, 100);
  s.fireT -= dt;
  if (p.attack && s.fireT <= 0) {
    s.fireT = 0.075; s.ammo -= 0.075; s.recoil = 0.05; sfx('mg'); g.shake = Math.max(g.shake, 2);
    const mx = NEST_X + s.manFace * 70, my = g.fy(NEST_Z) - 84;
    // the first one in the line of fire takes it
    let best: Enemy | null = null, bd = 1e9;
    for (const e of g.enemies) if (free(e) && Math.abs(e.z - s.manZ) < 20 && Math.sign(e.x - NEST_X) === s.manFace) { const d = Math.abs(e.x - NEST_X); if (d < bd && d < 980) { bd = d; best = e; } }
    const tx = best ? best.x : NEST_X + s.manFace * 900, tz = best ? best.z : s.manZ;
    s.tracers.push({ x0: mx - g.cam, y0: my, x1: tx - g.cam, y1: g.fy(tz) - (best ? 90 + best.y : rnd(0, 10)), t: 0 });
    if (best) { g.hitEnemy(best, MIDS.has(best.type) ? 5 : 9, s.manFace * 140, 0, false, 'mg'); g.addCombo(1); }
    else g.dust(tx, tz, 1);
  }
  return true;
}

// ================= mid-boss ground quakes =================
export function quake(g: Game, e: Enemy, dmg = 11) {
  const s = g.sets.s2; s.quakes.push({ x: e.x + e.face * 80, z: e.z, dir: e.face, t: 0, hit: false, dmg }); sfx('boom'); g.shake = Math.max(g.shake, 10);
}
function updateQuakes(g: Game, s: Set2, dt: number) {
  const h = g.hero;
  for (const q of s.quakes) {
    q.t += dt; q.x += q.dir * 560 * dt;
    if (Math.random() < dt * 40) g.dust(q.x, q.z, 1);
    if (!q.hit && Math.abs(h.x - q.x) < 44 && Math.abs(h.z - q.z) < 26 && h.y < 18 && h.st !== 'cine') { q.hit = true; g.hurtHero(q.dmg, q.dir, true); }
  }
  s.quakes = s.quakes.filter((q) => q.t < 1.2);
}

// ================= drawing =================
const ballG = new Map<number, HTMLCanvasElement>();
function ballSprite(r: number): HTMLCanvasElement {
  const k = Math.round(r * 2); let cv = ballG.get(k); if (cv) return cv;
  cv = document.createElement('canvas'); const R = k / 2; cv.width = cv.height = k + 2; const c = cv.getContext('2d')!;
  const gr = c.createRadialGradient(1 + R * 0.7, 1 + R * 0.6, 0, 1 + R, 1 + R, R); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.25, '#d8dce4'); gr.addColorStop(0.75, '#7c8290'); gr.addColorStop(1, '#2a2c34');
  c.fillStyle = gr; c.beginPath(); c.arc(1 + R, 1 + R, R, 0, 7); c.fill(); ballG.set(k, cv); return cv;
}
export function drawSets2Back(g: Game, c: CanvasRenderingContext2D, cam: number) {
  const s = g.sets.s2, id = g.room.id;
  if (id === 'r2_pachinko') {
    // the machines light up for the jackpot along the back wall
    if (s.jWarn > 0 || s.flood > 0) {
      c.save(); c.globalCompositeOperation = 'lighter';
      const on = Math.floor(g.time * 10) % 2;
      // a soft flashing glow over each bank of machines (warm and cool in turn), never a hard box
      for (let x = -(cam % 160) + 80; x < W + 80; x += 160) { const k = (Math.floor((x + cam) / 160) + on) % 3, col = ['255,60,170', '255,200,60', '60,210,255'][k], y = g.room.floorTop - 110;
        const gl = c.createRadialGradient(x, y, 0, x, y, 120); gl.addColorStop(0, `rgba(${col},0.34)`); gl.addColorStop(1, `rgba(${col},0)`); c.fillStyle = gl; c.fillRect(x - 120, y - 120, 240, 240); }
      c.restore();
    }
    for (const b of s.spill) { const x = b.x - cam; if (x < -10 || x > W + 10) continue; c.globalAlpha = Math.min(1, s.spillT / 1.5); const r = b.s * (0.75 + 0.25 * (1 - b.z / 100)); c.drawImage(ballSprite(r), x - r, g.fy(b.z) - r * 1.6); }
    c.globalAlpha = 1;
    if (s.flood > 0) {
      // the body of the flood: steel catching the neon, densest at the rolling front
      const yf = g.fy(clamp(s.front, -10, 104)), yb = g.fy(Math.min(104, s.front + 60));
      const sh = c.createLinearGradient(0, yb, 0, yf); sh.addColorStop(0, 'rgba(90,96,110,0)'); sh.addColorStop(1, 'rgba(110,116,132,0.35)');
      c.fillStyle = sh; c.fillRect(0, yb, W, yf - yb + 2);
    }
    if (s.flood > 0) for (const b of s.balls) {
      const z = s.front + b.dz; if (z > 104) continue;
      const r = b.s * (0.75 + 0.25 * (1 - z / 100)), lead = b.dz < 10 ? Math.abs(Math.sin(g.time * 18 + b.ph)) * 16 * (1 - b.dz / 10) : 0;
      c.drawImage(ballSprite(r), b.sx + Math.sin(g.time * 6 + b.ph) * 4 - r, g.fy(z) - r * 1.6 - lead);
    }
  }
  if (id === 'r3_express') {
    const y0 = g.fy(ROAD_Z);
    for (const o of s.holes) drawHole(c, o, y0, cam, g.time);
    if (s.crack) drawCrack(c, s.crack, y0, cam, 1 - s.crackT / 2.0);
  }
  if (id === 'k2_camp') drawNest(g, c, cam, s);
  // the Gatekeeper's fury: a burning red aura round him once he rages
  for (const e of g.enemies) if (e.type === 'gatekeeper' && e.phase && e.alive) {
    const x = e.x - cam, y = g.fy(e.z) - e.y - 120, k = 0.75 + 0.25 * Math.sin(g.time * 9);
    c.save(); c.globalCompositeOperation = 'lighter'; const gr = c.createRadialGradient(x, y, 10, x, y, 170); gr.addColorStop(0, `rgba(255,60,20,${0.35 * k})`); gr.addColorStop(1, 'rgba(255,0,0,0)'); c.fillStyle = gr; c.fillRect(x - 170, y - 170, 340, 340); c.restore();
  }
  for (const q of s.quakes) {
    const x = q.x - cam, y = g.fy(q.z);
    c.save(); c.globalCompositeOperation = 'lighter'; const gr = c.createRadialGradient(x, y, 0, x, y, 60); gr.addColorStop(0, 'rgba(255,120,40,0.55)'); gr.addColorStop(1, 'rgba(255,60,0,0)'); c.fillStyle = gr; c.fillRect(x - 60, y - 30, 120, 50); c.restore();
    c.strokeStyle = '#1a0c08'; c.lineWidth = 3; c.beginPath(); for (let k = 0; k < 5; k++) { const xx = x - q.dir * k * 22; c.moveTo(xx, y + rnd(-4, 4)); c.lineTo(xx - q.dir * 18, y + rnd(-6, 6)); } c.stroke();
  }
}
function jag(seed: number, i: number) { const v = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453; return v - Math.floor(v); }
function drawHole(c: CanvasRenderingContext2D, o: Hole, y0: number, cam: number, t: number) {
  const a = o.x0 - cam, b = o.x1 - cam; if (b < -40 || a > W + 40) return;
  c.save();
  c.beginPath(); c.moveTo(a, H);
  const n = 12; for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n, y = y0 + (jag(o.seed, i) - 0.5) * 14 + (i === 0 || i === n ? 30 : 0); c.lineTo(x, y); }
  c.lineTo(b, H); c.closePath(); c.save(); c.clip();
  // far below: the old road under the flyover, wet, with a few street lights
  const gr = c.createLinearGradient(0, y0, 0, H); gr.addColorStop(0, '#020208'); gr.addColorStop(1, '#0c0a18'); c.fillStyle = gr; c.fillRect(a - 10, y0 - 20, b - a + 20, H - y0 + 20);
  c.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 5; k++) { const x = a + (b - a) * jag(o.seed, k + 20), y = y0 + 40 + jag(o.seed, k + 40) * (H - y0 - 50); const gl = c.createRadialGradient(x, y, 0, x, y, 18); gl.addColorStop(0, 'rgba(255,170,80,0.55)'); gl.addColorStop(1, 'rgba(255,120,40,0)'); c.fillStyle = gl; c.fillRect(x - 18, y - 18, 36, 36); }
  c.restore();
  // the broken lip: concrete and bent rebar
  c.strokeStyle = '#6a6670'; c.lineWidth = 6; c.beginPath();
  for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n, y = y0 + (jag(o.seed, i) - 0.5) * 14 + (i === 0 || i === n ? 30 : 0); if (i) c.lineTo(x, y); else c.moveTo(x, y); }
  c.stroke(); c.strokeStyle = '#8a5a3a'; c.lineWidth = 2; c.beginPath();
  for (let i = 1; i < n; i += 2) { const x = a + (b - a) * i / n, y = y0 + (jag(o.seed, i) - 0.5) * 14; c.moveTo(x, y); c.lineTo(x + (jag(o.seed, i + 60) - 0.5) * 20, y + 14 + jag(o.seed, i + 80) * 16 + Math.sin(t * 3 + i) * 1); }
  c.stroke(); c.restore();
}
function drawCrack(c: CanvasRenderingContext2D, o: Hole, y0: number, cam: number, k: number) {
  const a = o.x0 - cam, b = o.x1 - cam;
  c.save(); c.strokeStyle = 'rgba(10,6,10,0.9)'; c.lineWidth = 2 + k * 2; c.beginPath();
  const n = 12; for (let i = 0; i <= n * k; i++) { const x = a + (b - a) * i / n, y = y0 + (jag(o.seed, i) - 0.5) * 14; if (i) c.lineTo(x, y); else c.moveTo(x, y); }
  for (let i = 1; i < n * k; i += 3) { const x = a + (b - a) * i / n, y = y0 + (jag(o.seed, i) - 0.5) * 14; c.moveTo(x, y); c.lineTo(x + (jag(o.seed, i + 5) - 0.5) * 40, y + 30 + jag(o.seed, i + 9) * 60); }
  c.stroke();
  // a warning glow in the cracks so you can see where not to stand
  if (Math.floor(k * 12) % 2 === 0) { c.fillStyle = 'rgba(255,140,40,0.16)'; c.fillRect(a, y0 - 6, b - a, H - y0); }
  c.restore();
}
function drawNest(g: Game, c: CanvasRenderingContext2D, cam: number, s: Set2) {
  const x = NEST_X - cam, y = g.fy(NEST_Z); if (x < -260 || x > W + 260) return;
  // the gunner, behind his sandbags (one of the troopers)
  const cop = A.cop;
  if (s.gunner && cop.frames.length) { c.save(); c.beginPath(); c.rect(x - 120, 0, 240, y - 40); c.clip(); drawFrame(c, cop, 0, x + 36, y + 6, false, 0.92); c.restore(); }
  const gun = IMG['prop_mg'];
  if (!s.man) drawGun(c, x, y, -1, gun, 0);
}
function drawGun(c: CanvasRenderingContext2D, x: number, y: number, face: number, img: HTMLImageElement | undefined, recoil: number) {
  const gy = y - 84;
  c.save(); c.translate(x - face * recoil * 60, gy); if (face > 0) c.scale(-1, 1);
  if (img && img.naturalWidth) { const w = 190, h = w * img.naturalHeight / img.naturalWidth; c.drawImage(img, -w * 0.62, -h * 0.55, w, h); }
  else {
    // drawn in code (dark gunmetal, black outline, a wet highlight): barrel pointing left at rest
    const ol = '#08090b'; c.lineJoin = 'round'; c.lineWidth = 2.5; c.strokeStyle = ol;
    // tripod
    c.lineWidth = 6; c.beginPath(); c.moveTo(4, 14); c.lineTo(-26, 78); c.moveTo(4, 14); c.lineTo(34, 78); c.moveTo(4, 14); c.lineTo(8, 80); c.stroke();
    c.lineWidth = 3; c.strokeStyle = '#3a3f46'; c.beginPath(); c.moveTo(4, 14); c.lineTo(-25, 76); c.moveTo(4, 14); c.lineTo(33, 76); c.stroke();
    c.strokeStyle = ol; c.lineWidth = 2.5;
    // barrel with its perforated cooling jacket
    c.fillStyle = '#2b2f35'; c.fillRect(-122, -9, 80, 14); c.strokeRect(-122, -9, 80, 14);
    c.fillStyle = '#111316'; for (let x = -116; x < -48; x += 9) c.fillRect(x, -5, 5, 6);
    c.fillStyle = '#23262b'; c.fillRect(-140, -5, 20, 7); c.strokeRect(-140, -5, 20, 7);
    c.fillStyle = '#3a3f46'; c.fillRect(-146, -8, 8, 13); c.strokeRect(-146, -8, 8, 13);
    // receiver, feed cover and spade grips
    c.fillStyle = '#30353c'; c.fillRect(-44, -18, 70, 30); c.strokeRect(-44, -18, 70, 30);
    c.fillStyle = '#41474f'; c.fillRect(-40, -24, 52, 8); c.strokeRect(-40, -24, 52, 8);
    c.fillStyle = '#1a1c20'; c.fillRect(26, -14, 8, 22); c.strokeRect(26, -14, 8, 22); c.fillRect(34, -20, 6, 10); c.fillRect(34, 4, 6, 10);
    // the shield plate
    c.fillStyle = '#4a5048'; c.beginPath(); c.moveTo(-60, -52); c.lineTo(-46, -56); c.lineTo(-46, 30); c.lineTo(-60, 26); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#5c6458'; c.fillRect(-58, -48, 4, 70);
    // ammo belt hanging off the right, brass rounds
    c.strokeStyle = '#2a2418'; c.lineWidth = 7; c.beginPath(); c.moveTo(20, 8); c.quadraticCurveTo(34, 40, 18, 62); c.stroke();
    c.fillStyle = '#c99a3a'; for (let k = 0; k < 6; k++) { const t = k / 5, bx = 20 + 14 * Math.sin(t * 2.6) - t * 4, by = 10 + t * 52; c.fillRect(bx - 5, by - 2, 10, 4); }
    // wet highlights
    c.strokeStyle = 'rgba(190,210,230,0.45)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-120, -8); c.lineTo(-44, -8); c.moveTo(-42, -17); c.lineTo(24, -17); c.stroke();
  }
  c.restore();
}
export function drawSets2Front(g: Game, c: CanvasRenderingContext2D) {
  const s = g.sets.s2, id = g.room.id, cam = g.cam;
  if (id === 'r2_pachinko' && s.jWarn > 0 && Math.floor(g.time * 5) % 2 === 0) bigText(c, 'JACKPOT!  JUMP ↑', 120, '#ffd23a');
  if (id === 'r3_express') {
    for (const ch of s.chunks) { c.save(); c.translate(ch.x, ch.y); c.rotate(ch.r); c.fillStyle = ch.c; c.strokeStyle = '#121014'; c.lineWidth = 2; c.fillRect(-ch.w / 2, -ch.h / 2, ch.w, ch.h); c.strokeRect(-ch.w / 2, -ch.h / 2, ch.w, ch.h); c.restore(); }
    if (s.crack && Math.floor(g.time * 5) % 2 === 0) bigText(c, 'THE ROAD IS GOING!  ↑', 120, '#ffb040');
  }
  if (id === 'k2_camp') {
    if (s.man) drawGun(c, NEST_X - cam, g.fy(NEST_Z), s.manFace, IMG['prop_mg'], s.recoil);
    // the searchlight: a soft cone from the tower above the yard to a pool of light on the ground
    // from the floodlight on the camp's tower (painted in the picture at the middle of the yard) down to the ground
    const lx = s.lx - cam, ly = g.fy(s.lz), sx = TOWER_X - cam, sy = 24;
    const red = s.spot > 0 || s.burst > 0, rgb = red ? '255,140,110' : '205,220,255';
    c.save(); c.globalCompositeOperation = 'lighter';
    // a soft beam: several cones, each wider and fainter, so it has no hard edge
    for (let k = 0; k < 4; k++) { const w0 = 6 + k * 5, w1 = 40 + k * 22;
      const cone = c.createLinearGradient(sx, sy, lx, ly); cone.addColorStop(0, `rgba(${rgb},${0.17 - k * 0.035})`); cone.addColorStop(1, `rgba(${rgb},${0.09 - k * 0.018})`);
      c.fillStyle = cone; c.beginPath(); c.moveTo(sx - w0, sy); c.lineTo(sx + w0, sy); c.lineTo(lx + w1, ly); c.lineTo(lx - w1, ly); c.closePath(); c.fill(); }
    const lamp = c.createRadialGradient(sx, sy, 0, sx, sy, 60); lamp.addColorStop(0, `rgba(${rgb},0.8)`); lamp.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = lamp; c.fillRect(sx - 60, sy - 60, 120, 120);
    const pool = c.createRadialGradient(lx, ly, 0, lx, ly, 92); pool.addColorStop(0, `rgba(${rgb},0.7)`); pool.addColorStop(0.6, `rgba(${rgb},0.3)`); pool.addColorStop(1, `rgba(${rgb},0)`);
    c.save(); c.translate(lx, ly); c.scale(1, 0.3); c.translate(-lx, -ly); c.fillStyle = pool; c.fillRect(lx - 95, ly - 95, 190, 190); c.restore();
    for (const t of s.tracers) { const k = t.t / 0.12, dx = t.x1 - t.x0, dy = t.y1 - t.y0, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, px = t.x0 + dx * k, py = t.y0 + dy * k;
      c.strokeStyle = 'rgba(255,170,60,0.95)'; c.lineWidth = 3; c.beginPath(); c.moveTo(px - ux * 34, py - uy * 34); c.lineTo(px, py); c.stroke(); }
    if (s.recoil > 0 || s.burst > 0) { const mx = s.man ? NEST_X - cam + s.manFace * 76 : NEST_X - cam - 76, my = g.fy(NEST_Z) - 84; const fl = c.createRadialGradient(mx, my, 0, mx, my, 30); fl.addColorStop(0, 'rgba(255,220,120,0.9)'); fl.addColorStop(1, 'rgba(255,120,0,0)'); c.fillStyle = fl; c.fillRect(mx - 30, my - 30, 60, 60); }
    c.restore();
    if (s.spot > 0 && Math.floor(g.time * 6) % 2 === 0) bigText(c, 'SPOTTED!  MOVE!', 120, '#ff5040');
    if (s.man) { c.save(); c.textAlign = 'center'; c.font = '700 15px Oswald, sans-serif'; c.lineWidth = 4; c.strokeStyle = '#000'; c.fillStyle = '#ffd23a'; const tx = `BELTS ${Math.ceil(s.ammo)}   ↑↓ AIM   JUMP: LET GO`; c.strokeText(tx, W / 2, H - 30); c.fillText(tx, W / 2, H - 30); c.restore();
      const ay = g.fy(s.manZ); c.fillStyle = 'rgba(255,80,60,0.5)'; c.fillRect(s.manFace > 0 ? NEST_X - cam + 90 : 0, ay - 2, s.manFace > 0 ? W : NEST_X - cam - 90, 3); }
  }
}
function bigText(c: CanvasRenderingContext2D, t: string, y: number, col: string) {
  c.save(); c.textAlign = 'center'; c.font = '40px Bangers, Impact'; c.lineWidth = 6; c.strokeStyle = '#000'; c.fillStyle = col; c.strokeText(t, W / 2, y); c.fillText(t, W / 2, y); c.restore();
}
