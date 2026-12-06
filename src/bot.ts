// v64 (Philip 6 Dec 18:39: "Add a 2-player with computer option"): the computer plays the second fighter in co-op.
// It reads the game each frame and presses buttons like a player would: walks up to the nearest enemy, strings
// light combos with a heavy at the end, takes finishers when FINISH shows, backs off from big wind-ups,
// fires its Ultimate when a crowd is on screen, mashes out of grabs, and keeps up with P1 between fights.
import { blankPad, Pad } from './input';

const W = 960;
type Foe = { x: number; z: number; st: string; alive: boolean; away?: boolean; face: number; type: string; y: number };

export class Partner {
  private t = 0; private nextAtk = 0; private string = 0; private restT = 0; private tgt: Foe | null = null; private tgtT = 0;
  private backT = 0; private backDir = 0; private lastX = 0; private stuckT = 0; private ultCd = 0; private mash = 0;
  reset() { this.t = 0; this.nextAtk = 0; this.string = 0; this.restT = 0; this.tgt = null; this.tgtT = 0; this.backT = 0; this.ultCd = 0; }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  pad(g: any, dt: number): Pad {
    const p = blankPad(); this.t += dt; this.tgtT -= dt; this.restT -= dt; this.backT -= dt; this.ultCd -= dt;
    const q = g.heroes?.[1], p1 = g.heroes?.[0]; if (!q || q.st === 'dead') return p;
    if (g.fin || g.sup || g.bossIntro > 0 || g.midIntro > 0 || g.drag) return p;
    // caught: mash out
    if (q.st === 'grabbed') { this.mash++; if (this.mash % 4 === 0) p.attackP = true; else if (this.mash % 4 === 2) p.jumpP = true; p.x = this.mash % 8 < 4 ? 1 : -1; return p; }
    const cam = g.cam as number;
    const foes = (g.enemies as Foe[]).filter((e) => e.alive && !e.away && e.st !== 'dying' && e.st !== 'fin' && e.x > cam - 60 && e.x < cam + W + 60);
    // the Ultimate when a crowd is on screen (or a boss is in reach)
    if (q.spirit >= 100 && this.ultCd <= 0 && (foes.length >= 3 || foes.some((e) => e.type === 'boss' && Math.abs(e.x - q.x) < 400))) { this.ultCd = 3; p.ultP = true; p.ult = true; return p; }
    // a finisher the moment one is offered nearby
    const fin = foes.find((e) => g.finishable?.(e) && Math.abs(e.x - q.x) < 140 && Math.abs(e.z - q.z) < 26);
    if (fin) { p.x = Math.sign(fin.x - q.x) || 1; if (q.face === Math.sign(fin.x - q.x)) p.tauntP = true; return p; }
    // back away from a big wind-up aimed this way
    const wind = foes.find((e) => (e.st === 'wind' || e.st === 'lunge') && Math.abs(e.x - q.x) < 170 && Math.abs(e.z - q.z) < 30 && e.face === Math.sign(q.x - e.x));
    if (wind && this.backT <= 0 && Math.random() < 0.6) { this.backT = 0.35; this.backDir = Math.sign(q.x - wind.x) || 1; }
    if (this.backT > 0) { p.x = this.backDir; p.y = q.z < 50 ? -0.8 : 0.8; return p; }
    if (!foes.length) { this.tgt = null; return this.follow(p, q, p1); }
    // pick (and now and then re-pick) the nearest enemy
    if (!this.tgt || this.tgtT <= 0 || !foes.includes(this.tgt)) { this.tgtT = 1.4; this.tgt = foes.reduce((b, e) => (Math.abs(e.x - q.x) + 3 * Math.abs(e.z - q.z) < Math.abs(b.x - q.x) + 3 * Math.abs(b.z - q.z) ? e : b)); }
    const e = this.tgt, dx = e.x - q.x, dz = e.z - q.z, side = Math.sign(-dx) || 1;
    const inReach = Math.abs(dx) < 108 && Math.abs(dz) < 18 && e.y < 60;
    if (!inReach) {
      const want = e.x + side * 82; if (Math.abs(want - q.x) > 12) p.x = Math.sign(want - q.x);
      if (Math.abs(dz) > 6) p.y = dz > 0 ? -1 : 1;
      if (Math.abs(dx) > 360) p.dash = true;
      // stuck against something: hop
      if (Math.abs(q.x - this.lastX) < 0.5 && p.x) { this.stuckT += dt; if (this.stuckT > 0.8) { p.jumpP = true; this.stuckT = 0; } } else this.stuckT = 0;
      this.lastX = q.x; return p;
    }
    this.lastX = q.x;
    if (q.face !== Math.sign(dx)) { p.x = Math.sign(dx); return p; }
    if (this.restT > 0) return p;
    // a light string, a heavy to finish it, then a short breather
    if (this.t >= this.nextAtk) {
      this.string++; this.nextAtk = this.t + 0.2 + Math.random() * 0.06;
      if (this.string >= 4 + Math.floor(Math.random() * 3)) { p.tauntP = true; this.string = 0; this.restT = 0.45 + Math.random() * 0.3; }
      else p.attackP = true;
    }
    return p;
  }
  // between fights: stay close to P1, a step behind
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private follow(p: Pad, q: any, p1: any): Pad {
    if (!p1 || p1.st === 'dead') return p;
    const want = p1.x - 110 * (p1.face || 1); if (Math.abs(want - q.x) > 40) p.x = Math.sign(want - q.x);
    if (Math.abs(p1.x - q.x) > 420) p.dash = true;
    const wz = p1.z + (p1.z > 50 ? -26 : 26); if (Math.abs(wz - q.z) > 10) p.y = wz > q.z ? -1 : 1;
    return p;
  }
}
