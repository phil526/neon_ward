// NEON WARD (working title): the opening drive, then Stage 1 - LAST TRAIN TO KUROZAKI.
import { pollInput, initTouch, touch, blankPad, Pad, XBOX, applyDpad } from './input';
import { skinButtons } from './buttons';
import { Game, W, H, bossTheme, applyHeroMoves, ULTS, ULT_TIPS, STYLE_RANKS, STYLE_AT, STR_NAMES, STR_DESC } from './game';
import { Partner } from './bot';
import { ROOMS, KYO_START, heroOf, stageStart, STAGE_NAME } from './level';
import { ready, IMG, A, drawFrame, imgsReady, PACK } from './assets';
import { drawIntro, introLen, shotAt, setIntro, STAGE_CS, csLen, drawStageCs, preloadVids, stopVids } from './intro';
import { setHero, HERO, idleOf, pickSheet } from './hero';
import { sfx, music, stopMusic, unlock, recCount, musState, setVolumes, voice, mapAmb, audioOn, hasCsSound } from './audio';
import { S, saveSettings, DIFFS } from './settings';
import { drawStoryMap, MAP_TRAVEL, MAP_AUTO, MAP_ORDER, type MapRes } from './storymap';
// v48 story map between stages: the marker rides from the stage just cleared to the next one
let mapFrom = '', mapTo = '', mapT = 0, mapChoice: string[] | null = null, mapSel = 0, mapFocus = '';
// v54: each cleared stage's grade, time and best combo, shown on the story map (this run only)
const RES: Record<string, MapRes> = {};
const noteRes = () => { const r = game.room; RES[heroOf(r) + (r.act || 1)] = { g: rank(game), t: game.clock, c: game.comboBest }; };
// the cleared stages you can browse back through on the map, in route order, with the destination last
function mapBrowse(dir: number, done: Set<string>, dest: string) {
  const list = MAP_ORDER.filter((k) => done.has(k) || (k === 'ren6' && (done.has('ren6') || done.has('kyo6')))); if (!list.length) return;
  const all = [...list, '']; let i = all.indexOf(mapFocus); if (i < 0) i = all.length - 1; i = (i + dir + all.length) % all.length; mapFocus = all[i]; sfx('menuMove'); void dest;
}

const cv = document.getElementById('game') as HTMLCanvasElement; const c = cv.getContext('2d')!;
// v55 (Philip's iPad photo 6 Dec: stage 2 drawn as one giant tilted STYLE bar on black). A drawing step that stops part-way
// (Safari only) left a zoom/clip in place, so every later frame drew off screen. Every save is counted now, and whatever a
// frame leaves open is undone before the next one, so one bad step can't wreck the picture for good.
const BUILD = 'v76'; let ctxDepth = 0, leakNote = '';
// v56 diagnostics: add ?debug to the address (or it stays on once used) for a live readout of the game's state in the corner
// v57: the readout is on for everyone for now (iPad black-screen hunt); ?nodebug turns it off on that device
const DEBUG = /[?&#]debug/.test(location.search + location.hash); // v60: the iPad black screen is fixed, so the readout is off again (add ?debug to see it)
let dbgWorld = '', dbgLeak = '', dbgHud = '', ctxLost = 0, ctxBack = 0, fpsN = 0, fpsAt = 0, fps = 0;
cv.addEventListener('contextlost', () => { ctxLost++; }); cv.addEventListener('contextrestored', () => { ctxBack++; });
{ const sv = c.save.bind(c), rs = c.restore.bind(c); c.save = () => { ctxDepth++; sv(); }; c.restore = () => { if (ctxDepth > 0) { ctxDepth--; rs(); } }; }
function unwind(where: string) { if (ctxDepth > 0) { if (!leakNote) { leakNote = `${where}: ${ctxDepth} unclosed (${scene})`; console.warn('[NW] ' + leakNote); } while (ctxDepth > 0) c.restore(); } }
skinButtons(); initTouch(document.getElementById('touch')!);
const touchEl = document.getElementById('touch')!;
function fit() { const k = Math.min(innerWidth / W, innerHeight / H); cv.style.width = W * k + 'px'; cv.style.height = H * k + 'px'; }
addEventListener('resize', fit); fit();

type Scene = 'title' | 'select' | 'intro' | 'into' | 'play' | 'pause' | 'over' | 'clear' | 'card' | 'god' | 'moves' | 'cs' | 'options' | 'map';
let csKey = '';
// the story cutscene for the stage just loaded, then its title card
// v37 (Philip 6 Dec: "slow the pace of the game down around 10%"): the fight runs at 90% speed (animations, movement, timers alike)
const PACE = 0.9;
function toStage() { const r = game.room, k = heroOf(r) + (r.act || 1); if ((r.act || 1) === 6) preloadVids('end_' + heroOf(r)); if (STAGE_CS[k] && STAGE_CS[k].every((s) => !s.img || IMG[s.img])) { csKey = k; introT = 0; scene = 'cs'; st = 0; preloadVids(k); music(hasCsSound(k) ? 'cs_' + k : 'menu'); return; } scene = 'card'; cardNext = 'play'; st = 0; sfx('boom'); music('menu'); }
let cardNext: Scene = 'play';
// stage packs (stages 4-6) stream in after boot: the card holds until the room's pictures are here
const roomLoaded = () => imgsReady([...game.room.bg, ...ROOMS.filter((r) => heroOf(r) === heroOf(game.room) && (r.act || 1) === (game.room.act || 1)).flatMap((r) => r.bg)], PACK);
let scene: Scene = 'title'; let st = 0; let game = new Game(); let menuI = 0; let introT = 0;
const pad: Pad = blankPad(), pad1: Pad = blankPad(), pad2: Pad = blankPad();
const partner = new Partner();
// v50 co-op (Philip 6 Dec): P2 joins on a second device (another controller, or the numpad / arrow keys); P1 keeps every other device
const CO = { lastP1: '', on: false, p2: '', ids: ['ren', 'kyoko'] as ['ren' | 'kyoko', 'ren' | 'kyoko'], done: new Set<string>(), lastDev: '' };
function mergeInto(p: Pad, ds: { id: string; pad: Pad }[]) {
  p.x = 0; p.y = 0; for (const k of Object.keys(p) as (keyof Pad)[]) if (typeof p[k] === 'boolean') (p as any)[k] = false;
  for (const d of ds) { const q = d.pad; if (Math.abs(q.x) > Math.abs(p.x)) p.x = q.x; if (Math.abs(q.y) > Math.abs(p.y)) p.y = q.y;
    for (const k of Object.keys(q) as (keyof Pad)[]) if (typeof q[k] === 'boolean' && q[k]) (p as any)[k] = true; }
}
function readPad() {
  const ds = pollInput();
  mergeInto(pad, ds); mergeInto(pad1, ds.filter((d) => d.id !== CO.p2)); mergeInto(pad2, ds.filter((d) => d.id === CO.p2));
  for (const d of ds) if (d.pad.attackP || d.pad.startP || d.pad.jumpP) CO.lastDev = d.id;
  return ds;
}
const ok = () => pad.attackP || pad.jumpP || pad.startP;

function newGame(skipIntro: boolean) {
  setHero(S.hero); applyHeroMoves(S.hero);
  game = new Game(); applyGod(game); game.load(S.hero === 'kyoko' ? KYO_START : 0); setIntro(S.hero); for (const k in RES) delete RES[k];
  if (CO.on && CO.p2) { CO.ids = [S.hero, S.hero === 'kyoko' ? 'ren' : 'kyoko']; CO.done = new Set(); game.enableCoop(CO.ids); game.cpu = CO.p2 === 'cpu'; game.load(game.ri); }
  if (skipIntro) { scene = 'into'; st = 0; } else { scene = 'intro'; introT = 0; music('op'); sfx('engine'); }
}
// ---------------- God mode: its own menu (title or pause) ----------------
const G = { inv: false, spirit: false, gun: 0, power: false, stage: 0, room: 0 };
const godOn = () => G.inv || G.spirit || G.gun > 0 || G.power;
function applyGod(g: Game) { g.god = G.inv; g.godSpirit = G.spirit; g.godGun = (['', 'pistol', 'rifle'] as const)[G.gun]; g.godPower = G.power; }
const GOD_STAGES: ['ren' | 'kyo', number][] = ([['ren', 1], ['ren', 2], ['ren', 3], ['ren', 4], ['ren', 5], ['ren', 6], ['kyo', 1], ['kyo', 2], ['kyo', 3], ['kyo', 4], ['kyo', 5], ['kyo', 6]] as ['ren' | 'kyo', number][]).filter(([h, a]) => stageStart(h, a) >= 0);
const GUNS = ['OFF', '.44 MAGNUM', 'ASSAULT RIFLE'];
const godRooms = () => { const [hh, act] = GOD_STAGES[G.stage]; return ROOMS.map((r, i) => [r, i] as const).filter(([r]) => heroOf(r) === hh && (r.act || 1) === act); };
let godFrom: 'title' | 'pause' = 'title', godI = 0;
const GOD_ITEMS = () => {
  const [hh, act] = GOD_STAGES[G.stage], rooms = godRooms(), rm = rooms[Math.min(G.room, rooms.length - 1)];
  return [
    ['INVINCIBLE', G.inv ? 'ON' : 'OFF'], ['FULL SPIRIT (ULTIMATE ANY TIME)', G.spirit ? 'ON' : 'OFF'], ['WEAPON (ENDLESS AMMO)', GUNS[G.gun]], ['MEGA DAMAGE', G.power ? 'ON' : 'OFF'],
    ['STAGE SELECT', `${hh === 'ren' ? 'REN' : 'KYOKO'} ${act}: ${STAGE_NAME[hh + act] || ''}`], ['START IN', rm ? rm[0].title.replace(/^.* - /, '') : ''],
    ['GO TO STAGE', ''], [godFrom === 'pause' ? 'BACK TO THE GAME' : 'BACK', ''],
  ];
};
function godChange(i: number, d: number) {
  if (i === 0) G.inv = !G.inv; else if (i === 1) G.spirit = !G.spirit; else if (i === 2) G.gun = (G.gun + 3 + d) % 3; else if (i === 3) G.power = !G.power;
  else if (i === 4) { G.stage = (G.stage + GOD_STAGES.length + d) % GOD_STAGES.length; G.room = 0; }
  else if (i === 5) { const n = godRooms().length; G.room = (G.room + n + d) % n; }
  else return false;
  sfx('menuMove'); if (godFrom === 'pause') applyGod(game); return true;
}
function godGo() {
  const [hh] = GOD_STAGES[G.stage], rm = godRooms()[G.room]; if (!rm) return;
  unlock(); S.hero = hh === 'kyo' ? 'kyoko' : 'ren'; saveSettings(); setHero(S.hero); applyHeroMoves(S.hero);
  game = new Game(); applyGod(game); game.load(rm[1]); sfx('menuOk');
  if (G.room === 0) toStage(); else { scene = 'card'; cardNext = 'play'; st = 0; sfx('boom'); music('menu'); }
}
function godActivate(i: number) {
  if (i <= 5) { godChange(i, 1); return; }
  if (i === 6) { godGo(); return; }
  sfx('menuOk'); if (godFrom === 'pause') { applyGod(game); scene = 'pause'; menuI = 3; } else { scene = 'title'; menuI = 5; } st = 0;
}
function godUpdate() {
  const n = GOD_ITEMS().length;
  if (pad.upP) { godI = (godI + n - 1) % n; sfx('menuMove'); } if (pad.downP) { godI = (godI + 1) % n; sfx('menuMove'); }
  if (pad.leftP || pad.rightP) godChange(godI, pad.rightP ? 1 : -1);
  if (pad.specialP && !pad.attackP) { godActivate(7); return; }
  if (pad.attackP || pad.jumpP || pad.startP) godActivate(godI);
}
const GOD_Y = 128, GOD_ROW = 40;
function drawGod() {
  if (godFrom === 'pause') { game.draw(c); c.fillStyle = 'rgba(0,0,0,0.78)'; c.fillRect(0, 0, W, H); }
  else { drawTitle(); c.fillStyle = 'rgba(4,2,10,0.95)'; c.fillRect(0, 0, W, H); }
  c.textAlign = 'center'; c.font = '60px Bangers, Impact'; c.lineWidth = 8; c.strokeStyle = '#120410'; c.strokeText('GOD MODE', W / 2, 92);
  const tg = c.createLinearGradient(0, 40, 0, 92); tg.addColorStop(0, '#fff0a0'); tg.addColorStop(1, '#ffb020'); c.fillStyle = tg; c.fillText('GOD MODE', W / 2, 92); c.textAlign = 'left';
  GOD_ITEMS().forEach(([k, v], i) => {
    const y = GOD_Y + i * GOD_ROW + (i >= 6 ? 14 : i >= 4 ? 7 : 0), on = i === godI;
    if (on) { c.fillStyle = 'rgba(255,190,40,0.2)'; c.fillRect(120, y - 2, W - 240, GOD_ROW - 6); c.fillStyle = '#ffd23a'; c.font = '700 22px Oswald, sans-serif'; c.fillText('▶', 132, y + 26); }
    c.font = '700 22px Oswald, sans-serif'; c.fillStyle = i === 6 ? (on ? '#ffd23a' : '#e0b040') : on ? '#fff' : '#a898c0'; c.fillText(k, 160, y + 26);
    if (v) { c.textAlign = 'right'; c.fillStyle = v === 'OFF' ? '#706080' : on ? '#ffd23a' : '#e8d8a0'; c.fillText((on && i <= 5 ? '◀  ' : '') + v + (on && i <= 5 ? '  ▶' : ''), W - 140, y + 26); c.textAlign = 'left'; }
  });
  c.textAlign = 'center'; c.font = '700 14px Oswald, sans-serif'; c.fillStyle = 'rgba(255,255,255,0.6)';
  // v72: the light string the highlighted combo style gives (Philip 8 Dec, try them out in game)
  const ck = OPTS[optI]?.k; if (ck === 'REN COMBO' || ck === 'KYOKO COMBO') { const id = ck === 'REN COMBO' ? 'ren' : 'kyoko'; c.font = '700 16px Oswald, sans-serif'; c.fillStyle = '#ffd23a'; c.fillText('LIGHT STRING: ' + STR_DESC[id][(id === 'ren' ? S.strRen : S.strKyo) | 0].toUpperCase(), W / 2, H - 50); c.font = '700 14px Oswald, sans-serif'; c.fillStyle = 'rgba(255,255,255,0.6)'; }
  c.fillText(touch.active ? 'TAP A LINE TO CHANGE IT   •   TAP GO TO STAGE TO PLAY' : XBOX || ((globalThis as typeof globalThis & { TrocaderoPad?: { read(): ReturnType<Navigator['getGamepads']> } }).TrocaderoPad?.read() ?? navigator.getGamepads?.())[0] ? '▲▼ CHOOSE    ◀ ▶ CHANGE    A: SELECT    B: BACK' : '▲▼ CHOOSE    ◀ ▶ CHANGE    F: SELECT    H: BACK', W / 2, H - 20);
  c.textAlign = 'left';
}

// ---------------- HUD ----------------
// v50 co-op: P2's panel, top right: portrait, name, lives, health and spirit
function hudP2(g: Game) {
  const h = g.heroes[1]; if (!h) return; const kyo = g.hid[1] === 'kyoko', hc = kyo ? '#ff3a6a' : '#b45cff', x0 = W - 330, y0 = 38;
  c.save(); c.beginPath(); c.moveTo(x0 + 14, y0); c.lineTo(W - 10, y0); c.lineTo(W - 10, y0 + 54); c.lineTo(x0, y0 + 54); c.closePath(); c.fillStyle = 'rgba(8,4,16,0.62)'; c.fill(); c.strokeStyle = '#4ac8ff'; c.lineWidth = 2; c.stroke(); c.restore();
  const face = IMG[kyo ? 'ui_kyo_face' : 'ui_ren_face']; c.save(); c.fillStyle = '#0a0612'; c.fillRect(W - 60, y0 + 4, 46, 46); if (face?.naturalWidth) c.drawImage(face, W - 60, y0 + 4, 46, 46);
  if (h.st === 'dead') { c.fillStyle = 'rgba(0,0,0,0.65)'; c.fillRect(W - 60, y0 + 4, 46, 46); } c.strokeStyle = h.flash > 0 ? '#fff' : hc; c.lineWidth = 2; c.strokeRect(W - 60, y0 + 4, 46, 46); c.restore();
  c.textAlign = 'left'; c.font = '700 13px Oswald, sans-serif'; outline((game.cpu ? 'CPU  ' : 'P2  ') + (kyo ? 'KYOKO SHIBA' : 'REN ASAGIRI'), x0 + 20, y0 + 16, '#4ac8ff');
  outline(h.st === 'dead' ? 'DOWN' : '×' + h.lives, W - 110, y0 + 16, '#ffd23a');
  bar(x0 + 16, y0 + 22, 250, 10, Math.max(0, h.hp / 100), '#ff2a3a', '#5a0a10');
  for (let i = 0; i < 6; i++) { const f = Math.max(0, Math.min(1, (h.spirit - i * 16.67) / 16.67)); c.fillStyle = '#2a2006'; c.fillRect(x0 + 20 + i * 40, y0 + 38, 36, 7); c.fillStyle = f >= 0.99 ? '#ffd23a' : '#a08020'; c.fillRect(x0 + 20 + i * 40, y0 + 38, 36 * f, 7); }
}
const comboCol = (n: number) => (n < 10 ? '#ffffff' : n < 25 ? '#ffd23a' : n < 50 ? '#ff8a20' : '#ff2a2a');
let lastRank = 0, rankT = -9, rankG: unknown = null;
function hud(g: Game) {
  const h = g.hero, kyo = HERO.id === 'kyoko', hc = kyo ? '#ff4a6a' : '#8a5aff';
  // (5) an angled VHS-era panel behind the bars
  c.save(); c.beginPath(); c.moveTo(6, 4); c.lineTo(478, 4); c.lineTo(462, 78); c.lineTo(6, 78); c.closePath(); c.fillStyle = 'rgba(8,4,16,0.62)'; c.fill();
  c.clip(); c.fillStyle = 'rgba(255,255,255,0.035)'; for (let yy = 6; yy < 78; yy += 3) c.fillRect(6, yy, 472, 1); c.restore();
  c.save(); c.strokeStyle = hc; c.lineWidth = 2; c.beginPath(); c.moveTo(6, 78); c.lineTo(462, 78); c.lineTo(478, 4); c.stroke(); c.restore();
  // the portrait reacts: knocked about when hit, bruised red when low, burning with spirit when full
  const low = h.hp < 30, hit = h.flash > 0, full = h.spirit >= 100, jx = hit ? (Math.random() - 0.5) * 6 : low ? Math.sin(g.time * 30) * 1 : 0;
  c.save(); c.translate(jx, hit ? 2 : 0); c.fillStyle = '#0a0612'; c.strokeStyle = full ? hc : low ? '#ff3040' : '#e8e0ff'; c.lineWidth = 3; c.beginPath(); c.rect(14, 12, 68, 68); c.fill();
  const face = IMG[HERO.face]; if (face?.naturalWidth) c.drawImage(face, 14, 12, 68, 68);
  if (low) { c.fillStyle = `rgba(200,0,20,${0.25 + 0.15 * Math.sin(g.time * 6)})`; c.fillRect(14, 12, 68, 68); c.strokeStyle = 'rgba(40,0,0,0.7)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(24, 16); c.lineTo(34, 34); c.lineTo(30, 46); c.moveTo(70, 60); c.lineTo(62, 72); c.stroke(); }
  if (hit) { c.fillStyle = 'rgba(255,255,255,0.45)'; c.fillRect(14, 12, 68, 68); }
  if (full) { c.globalCompositeOperation = 'lighter'; c.fillStyle = kyo ? `rgba(255,60,100,${0.2 + 0.15 * Math.sin(g.time * 10)})` : `rgba(150,80,255,${0.2 + 0.15 * Math.sin(g.time * 10)})`; c.fillRect(14, 12, 68, 68); c.globalCompositeOperation = 'source-over'; c.shadowColor = hc; c.shadowBlur = 14; }
  c.lineWidth = 3; c.strokeRect(14, 12, 68, 68); c.restore();
  c.font = '700 20px Oswald, sans-serif'; c.fillStyle = '#fff'; c.textAlign = 'left'; outline(HERO.name, 92, 30);
  outline('×' + h.lives, 228, 30, '#ffd23a');
  c.font = '700 16px Oswald, sans-serif'; outline('SCORE', 280, 29, '#ffffff'); c.font = '700 20px Oswald, sans-serif'; outline(String(g.score).padStart(8, '0'), 332, 30, '#ffd23a');
  // health bar (slanted)
  bar(92, 38, 330, 14, h.hp / 100, '#ff2a3a', '#5a0a10', lagOf(h, Math.max(0, h.hp / 100), g.time));
  // spirit: six gold segments
  c.font = '700 12px Oswald, sans-serif'; outline('SPIRIT', 92, 66, '#ffd23a');
  for (let i = 0; i < 6; i++) { const f = Math.max(0, Math.min(1, (h.spirit - i * 16.67) / 16.67)); c.fillStyle = '#2a2006'; c.fillRect(140 + i * 34, 57, 30, 10); c.fillStyle = f >= 0.99 ? '#ffd23a' : '#a08020'; c.fillRect(140 + i * 34, 57, 30 * f, 10); }
  if (h.spirit >= 100) { const k = 0.6 + 0.4 * Math.sin(g.time * 10); c.save(); c.globalAlpha = k; c.font = '700 13px Oswald, sans-serif'; outline(touch.active ? 'ULTIMATE READY: ULT' : XBOX || ((globalThis as typeof globalThis & { TrocaderoPad?: { read(): ReturnType<Navigator['getGamepads']> } }).TrocaderoPad?.read() ?? navigator.getGamepads?.())[0] ? 'ULTIMATE READY: LT' : 'ULTIMATE READY: Q', 350, 67, '#ffd23a'); c.restore(); }
  else if (h.spirit >= 34 && Math.floor(g.time * 4) % 2) { c.font = '700 11px Oswald, sans-serif'; outline(XBOX ? 'B: SPIRIT SLAM' : 'SPIRIT SLAM READY', 350, 66, '#ffe680'); }
  // enemy name + bar
  const e = g.target; if (e) { const boss = e.type === 'boss';
    if (boss && !BOSS_SEEN.has(e)) { BOSS_SEEN.set(e, g.time); sfx('boom'); }
    const bt = boss ? g.time - (BOSS_SEEN.get(e) ?? -9) : 9, fill = Math.min(1, Math.max(0, (bt - 0.5) / 1.1));
    if (boss && bt < 1.7 && Math.floor(bt * 30) !== Math.floor((bt - 1 / 60) * 30) && bt > 0.5) sfx('menuMove');
    c.font = '700 14px Oswald, sans-serif'; outline(e.name, 92, 96, '#ff8080'); bar(92, 101, boss ? 420 : 220, 9, Math.max(0, e.hp / e.max) * (boss ? fill : 1), '#ff3050', '#300810', boss && fill < 1 ? 0 : lagOf(e, Math.max(0, e.hp / e.max), g.time));
    if (boss && bt < 2.6) bossDrop(e.name, bt); }
  // timer
  const m = Math.floor(g.clock / 60), s = Math.floor(g.clock % 60);
  // Philip 6 Dec: moved right of centre so it clears Ren's panel
  const TX = 536;
  c.save(); c.fillStyle = 'rgba(10,6,18,0.8)'; c.strokeStyle = '#ff5ab0'; c.lineWidth = 2; c.fillRect(TX - 52, 10, 104, 50); c.strokeRect(TX - 52, 10, 104, 50); c.restore();
  c.textAlign = 'center'; c.font = '700 13px Oswald, sans-serif'; outline('TIME', TX, 25, '#fff'); c.font = '700 28px Oswald, sans-serif'; outline(`${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`, TX, 54, '#ffd23a');
  if (godOn()) { c.font = '700 12px Oswald, sans-serif'; c.textAlign = 'center'; outline('GOD MODE', TX, 76, '#ffd23a'); c.textAlign = 'left'; }
  // stage + weapon
  c.textAlign = 'right'; c.font = '700 15px Oswald, sans-serif'; outline(stageTag(), W - (touch.active ? 70 : 16), 28, '#fff');
  c.save(); if (g.coop) c.translate(0, 58);
  if (h.gun) { c.save(); c.fillStyle = 'rgba(10,6,18,0.8)'; c.strokeStyle = '#ffd23a'; c.lineWidth = 2; c.fillRect(W - 196, 38, 180, 36); c.strokeRect(W - 196, 38, 180, 36); c.restore();
    const pa = A.props; const idx = h.gun.kind === 'rifle' ? 3 : 4; if (pa.frames[idx]) { c.save(); c.beginPath(); c.rect(W - 192, 40, 100, 32); c.clip(); drawFrame(c, pa, idx, W - 142, 70, true, 0.55); c.restore(); } else { c.font = '700 14px Oswald'; outline(h.gun.kind.toUpperCase(), W - 92, 62, '#fff'); }
    c.font = '700 24px Oswald, sans-serif'; outline(String(h.gun.ammo), W - 24, 66, h.gun.ammo < 10 ? '#ff5050' : '#ffd23a'); }
  c.restore(); if (g.coop) hudP2(g);
  // combo counter
  if (g.combo >= 2) {
    const k = Math.min(1, (2.4 - g.comboT) * 12); const pop = 1 + Math.max(0, 0.25 - (2.4 - g.comboT)) * 1.6;
    const shk = Math.min(5, g.combo / 10) * (g.comboT > 2.0 ? 1 : 0.35); c.save(); c.translate(26 + (Math.random() - 0.5) * shk, 170 + (Math.random() - 0.5) * shk); c.rotate(-0.06); c.scale(pop, pop); c.textAlign = 'left';
    if (g.combo >= 25) { c.shadowColor = comboCol(g.combo); c.shadowBlur = 16; }
    c.font = '78px Bangers, Impact, sans-serif'; c.lineWidth = 8; c.strokeStyle = '#120808'; c.strokeText(String(g.combo), 0, 0); c.fillStyle = comboCol(g.combo); c.fillText(String(g.combo), 0, 0);
    const w = c.measureText(String(g.combo)).width; c.font = '38px Bangers, Impact, sans-serif'; c.strokeText('HITS!', w + 6, 0); c.fillStyle = '#fff'; c.fillText('HITS!', w + 6, 0);
    c.restore(); void k;
  }
  if (DEBUG) { const m = c.getTransform(); if (m.a !== 1 || m.b || m.c || m.d !== 1 || m.e || m.f) dbgHud = `m[${[m.a, m.b, m.c, m.d, m.e, m.f].map((v) => +v.toFixed(2)).join(',')}] d${ctxDepth} @${g.room?.id} t${g.time.toFixed(1)}`; }
  // style rank (v21): D C B A S, with a bar to the next letter
  // v60 (Philip's iPad photo 6 Dec 18:13, the black screen at the start of each stage): each stage starts a new Game whose clock
  // starts at 0, but rankT still held the previous stage's rank-up time, so t went negative and the rank pop scaled a "D" by
  // thousands. Safari draws that giant letter over the whole screen until the new clock catches up; Chrome skips it.
  if (rankG !== g) { rankG = g; rankT = -9; lastRank = g.styleRank; }
  if (g.styleRank > lastRank && g.styleRank > 0) { rankT = g.time; sfx('slam'); } lastRank = g.styleRank;
  if (g.time - rankT >= 0 && g.time - rankT < 0.7) { const t = g.time - rankT, r = g.styleRank, k = Math.min(1, t / 0.14), sc = 3.2 - 2.2 * k, col = ['#9a90b0', '#60c0ff', '#60ff90', '#ffd23a', '#ff3050'][r];
    c.save(); c.globalAlpha = Math.min(1, (0.7 - t) * 4); c.translate(W - 150, g.coop ? 250 : 200); c.rotate(-0.12); c.scale(sc, sc); c.textAlign = 'center'; c.font = '90px Bangers, Impact, sans-serif'; c.lineWidth = 8; c.strokeStyle = '#0a0410'; c.strokeText(STYLE_RANKS[r], 0, 30); c.fillStyle = col; c.fillText(STYLE_RANKS[r], 0, 30);
    c.font = '22px Bangers, Impact'; c.lineWidth = 5; c.strokeText(['', 'COOL', 'BRUTAL', 'AWESOME', 'SAVAGE!'][r] || '', 0, 58); c.fillStyle = '#fff'; c.fillText(['', 'COOL', 'BRUTAL', 'AWESOME', 'SAVAGE!'][r] || '', 0, 58); c.restore(); }
  if (g.style > 1 || g.styleRank > 0) {
    const r = g.styleRank, lo = STYLE_AT[r], hi = STYLE_AT[r + 1] ?? 700, k = Math.min(1, (g.style - lo) / (hi - lo)), x = W - 28, y = (h.gun ? 128 : 100) + (g.coop ? 60 : 0);
    const col = ['#9a90b0', '#60c0ff', '#60ff90', '#ffd23a', '#ff3050'][r];
    c.save(); c.textAlign = 'right'; c.font = '700 12px Oswald, sans-serif'; outline('STYLE', x - 44, y - 22, '#fff');
    const pu = 1 + 0.06 * Math.sin(g.time * (r >= 4 ? 16 : 6)); c.translate(x, y); c.scale(pu, pu); c.font = '52px Bangers, Impact, sans-serif'; c.lineWidth = 6; c.strokeStyle = '#0a0410'; c.strokeText(STYLE_RANKS[r], 0, 0); c.fillStyle = col; c.fillText(STYLE_RANKS[r], 0, 0); c.restore();
    c.fillStyle = 'rgba(10,4,16,0.8)'; c.fillRect(x - 96, y - 14, 52, 7); c.fillStyle = col; c.fillRect(x - 95, y - 13, 50 * k, 5);
  }
  let ty = 206; c.textAlign = 'left';
  // Philip 6 Dec: a finish is only ever the red FINISH! over the enemy, never a yellow tag or button prompt
  for (const t of g.tags) { if (t.text === 'FINISH!') continue; c.globalAlpha = Math.min(1, t.t * 3); c.save(); c.fillStyle = 'rgba(20,10,0,0.75)'; c.strokeStyle = '#ffd23a'; c.lineWidth = 2; c.font = '22px Bangers, Impact, sans-serif';
    const bs = TAG_BTN[t.text], txt = bs ? '' : t.text; let w = c.measureText(txt).width; if (bs) { c.font = '18px Bangers, Impact, sans-serif'; w = bs.reduce((s2, [a2, l2]) => s2 + btnW(a2) + 6 + c.measureText(l2).width + 14, -14); }
    c.fillRect(24, ty - 20, w + 20, 28); c.strokeRect(24, ty - 20, w + 20, 28); c.fillStyle = '#ffd23a';
    if (bs) { let bx = 34; for (const [a2, l2] of bs) { btn(a2, bx, ty - 6); bx += btnW(a2) + 6; c.font = '18px Bangers, Impact, sans-serif'; c.fillStyle = '#ffd23a'; c.fillText(l2, bx, ty); bx += c.measureText(l2).width + 14; } } else c.fillText(t.text, 34, ty + 1);
    c.restore(); ty += 34; c.globalAlpha = 1; }
  // prompts over the fighters: FINISH over a reeling elite, PARRY over a boss winding up close by
  for (const en of g.enemies) { if (!en.alive || en.away) continue; const ex = en.x - g.cam, ey = g.fy(en.z) - en.y - (en.type === 'boss' ? 330 : 250);
    const fin = false, par = en.type === 'boss' && en.st === 'wind' && Math.abs(en.x - h.x) < 520;
    if (!fin && !par) continue; const lbl = fin ? 'FINISH' : 'PARRY', bob = Math.sin(g.time * 10) * 3; c.save(); c.globalAlpha = fin ? 1 : 0.85; c.font = '20px Bangers, Impact'; const tw = btnW('taunt') + 6 + c.measureText(lbl).width;
    c.fillStyle = 'rgba(10,4,16,0.75)'; c.fillRect(ex - tw / 2 - 8, ey - 16 + bob, tw + 16, 30); btn('taunt', ex - tw / 2, ey - 1 + bob); c.fillStyle = fin ? '#ffd23a' : '#ff6070'; c.fillText(lbl, ex - tw / 2 + btnW('taunt') + 6, ey + 7 + bob); c.restore(); }
  // GO arrow
  if (g.goT > 0 && Math.floor(g.time * 4) % 2 === 0 || (!g.locked && g.wave >= g.room.waves.length && g.room.exit.kind !== 'boss' && Math.floor(g.time * 3) % 2 === 0)) {
    c.save(); c.translate(W - 150, 250); c.rotate(-0.08); c.font = '64px Bangers, Impact'; c.lineWidth = 7; c.strokeStyle = '#1a0800'; c.textAlign = 'center'; c.strokeText('GO!', 0, 0); c.fillStyle = '#ff9a20'; c.fillText('GO!', 0, 0);
    c.fillStyle = '#ff9a20'; c.strokeStyle = '#1a0800'; c.lineWidth = 4; c.beginPath(); c.moveTo(-60, 20); c.lineTo(40, 20); c.lineTo(40, 8); c.lineTo(80, 30); c.lineTo(40, 52); c.lineTo(40, 40); c.lineTo(-60, 40); c.closePath(); c.stroke(); c.fill(); c.restore();
    if (g.wave >= g.room.waves.length && !g.locked) { c.textAlign = 'right'; c.font = '700 16px Oswald'; outline(g.room.exit.label, W - 30, 320, '#ffe0a0'); }
  }
  // room banner (red slanted)
  // Philip 6 Dec: in a boss room the big black-and-red name drop (bossDrop) is the boss card; the room banner would sit on top of it
  const bossRoom = g.room.waves.some((w) => w.spawns.some((q) => q.type === 'boss'));
  if (g.bannerT > 0 && !bossRoom) { const a = Math.min(1, g.bannerT * 2, (2.2 - g.bannerT) * 4); c.save(); c.globalAlpha = a; c.translate(W / 2 + 60, 236); c.rotate(-0.04); c.fillStyle = '#c0101a'; c.beginPath(); c.moveTo(-300, -30); c.lineTo(320, -30); c.lineTo(300, 30); c.lineTo(-320, 30); c.closePath(); c.fill(); c.strokeStyle = '#ffd23a'; c.lineWidth = 3; c.stroke(); c.font = '44px Bangers, Impact'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText(g.room.title, 0, 16); c.restore(); }
}
// (6) the boss name slams onto the screen on a red slash with a kanji seal, like an OVA title drop
const BOSS_SEEN = new WeakMap<object, number>();
function bossDrop(name: string, t: number) {
  const a = Math.min(1, t * 6, (2.6 - t) * 3), sw = Math.min(1, t / 0.18), sl = (1 - Math.min(1, t / 0.22)) * 400;
  c.save(); c.globalAlpha = Math.max(0, a); c.translate(W / 2, H / 2 - 40); c.rotate(-0.07);
  c.fillStyle = '#000'; c.fillRect(-W * 0.6, -54, W * 1.2 * sw, 108); c.fillStyle = '#b8101e'; c.fillRect(-W * 0.6, -46, W * 1.2 * sw, 92);
  c.fillStyle = '#f2e6cc'; c.beginPath(); c.arc(-260 + sl, 0, 40, 0, 7); c.fill(); c.fillStyle = '#b8101e'; c.font = 'bold 50px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('鬼', -260 + sl, 3);
  c.textBaseline = 'alphabetic'; let fs = 70; c.font = `${fs}px Bangers, Impact`; while (c.measureText(name).width > 560 && fs > 34) { fs -= 4; c.font = `${fs}px Bangers, Impact`; }
  c.textAlign = 'left'; c.lineWidth = 8; c.strokeStyle = '#140206'; c.strokeText(name, -200 - sl, 24); c.fillStyle = '#fff'; c.fillText(name, -200 - sl, 24); c.restore();
  if (t < 0.12) { c.fillStyle = `rgba(255,255,255,${0.5 - t * 4})`; c.fillRect(0, 0, W, H); }
}
function outline(t: string, x: number, y: number, col = '#fff') { c.lineWidth = 4; c.strokeStyle = '#0a0410'; c.strokeText(t, x, y); c.fillStyle = col; c.fillText(t, x, y); }
// delayed damage: a pale strip shows what the last hits took, holds a moment, then drains down to the real bar
const LAG = new WeakMap<object, { v: number; hold: number; at: number }>();
function lagOf(key: object, f: number, t: number) {
  let L = LAG.get(key); if (!L) { L = { v: f, hold: 0, at: t }; LAG.set(key, L); }
  const dt = Math.min(0.1, Math.max(0, t - L.at)); L.at = t;
  if (f >= L.v) { L.v = f; L.hold = 0; } else { if (!L.hold) L.hold = t + 0.45; if (t > L.hold) L.v = Math.max(f, L.v - 0.7 * dt); }
  return L.v;
}
function bar(x: number, y: number, w: number, h: number, f: number, col: string, bg: string, lag = 0) {
  c.save(); c.transform(1, 0, -0.25, 1, 0, 0); const X = x + y * 0.25; c.fillStyle = '#0a0410'; c.fillRect(X - 3, y - 3, w + 6, h + 6); c.fillStyle = bg; c.fillRect(X, y, w, h); if (lag > f) { c.fillStyle = '#fff2d0'; c.fillRect(X, y, w * Math.min(1, lag), h); } c.fillStyle = col; c.fillRect(X, y, w * Math.max(0, f), h); c.fillStyle = 'rgba(255,255,255,0.3)'; c.fillRect(X, y, w * Math.max(0, f), h * 0.35); c.restore();
}

// ---------------- title ----------------
const TOUCH_LBL = () => 'TOUCH CONTROLS: ' + (S.dpad ? 'D-PAD' : 'JOYSTICK');
// Philip 6 Dec: hit stars can be switched off (off by default)
const STARS_LBL = () => 'HIT STARS: ' + (S.hitStars ? 'ON' : 'OFF');
function toggleStars() { S.hitStars = !S.hitStars; saveSettings(); sfx('menuMove'); }
// Played from the Trocadero Arcade website (phil526.github.io): the title and pause menus then offer
// BACK TO ARCADE, which opens the arcade's home page. Hidden on the Claude link and elsewhere (?arcade shows it anywhere).
const ARCADE = /^(phil526\.github\.io|(www\.)?trocaderoarcade\.com)$/.test(location.hostname) || new URLSearchParams(location.search).has('arcade');
const goToArcade = () => { setTimeout(() => { location.href = (/trocaderoarcade\.com$/.test(location.hostname) ? location.origin + '/' : 'https://www.trocaderoarcade.com/'); }, 200); };
const MENU = () => ['NEW GAME', 'NEW GAME (SKIP THE OPENING)', 'CO-OP  (2 PLAYERS)', 'CO-OP  (WITH COMPUTER)', 'OPTIONS  ▸', 'GOD MODE' + (godOn() ? ' (ON)' : '') + '  ▸', ...(ARCADE ? ['BACK TO ARCADE'] : [])];
const TY0 = ARCADE ? 276 : 284, TDY = ARCADE ? 31 : 36;   // title menu rows
// ---- UI pass (Philip 6 Dec, all 10 ideas) ----
// (2) one OPTIONS screen for every setting
const onOff = (b: boolean) => (b ? 'ON' : 'OFF'), pct = (v: number) => Math.round(v * 100) + '%';
const OPTS: { k: string; v: () => string; ch: (d: number) => void }[] = [
  { k: 'DIFFICULTY', v: () => DIFFS[S.diff], ch: (d) => { S.diff = (S.diff + 3 + d) % 3; } },
  { k: 'MUSIC VOLUME', v: () => pct(S.music), ch: (d) => { S.music = Math.round(Math.max(0, Math.min(1, S.music + d * 0.1)) * 10) / 10; } },
  { k: 'SOUND VOLUME', v: () => pct(S.sfx), ch: (d) => { S.sfx = Math.round(Math.max(0, Math.min(1, S.sfx + d * 0.1)) * 10) / 10; } },
  { k: 'SCREEN SHAKE', v: () => onOff(S.shake), ch: () => { S.shake = !S.shake; } },
  { k: 'HIT STARS', v: () => onOff(S.hitStars), ch: () => { S.hitStars = !S.hitStars; } },
  { k: 'HIT AURA', v: () => onOff(S.aura), ch: () => { S.aura = !S.aura; } },
  { k: 'SWING SPARKS', v: () => onOff(S.swingSparks), ch: () => { S.swingSparks = !S.swingSparks; } },
  { k: 'REN COMBO', v: () => STR_NAMES.ren[S.strRen] ?? 'CLASSIC', ch: (d) => { S.strRen = ((S.strRen | 0) + 3 + d) % 3; } },
  { k: 'KYOKO COMBO', v: () => STR_NAMES.kyoko[S.strKyo] ?? 'CLASSIC', ch: (d) => { S.strKyo = ((S.strKyo | 0) + 3 + d) % 3; } },
  { k: 'TOUCH CONTROLS', v: () => (S.dpad ? 'D-PAD' : 'JOYSTICK'), ch: () => { S.dpad = !S.dpad; applyDpad(); } },
  { k: 'BACK', v: () => '', ch: () => 0 },
];
let optI = 0, optFrom: 'title' | 'pause' = 'title';
// the settings' defaults (sound 0.8, music 0.7) map onto the mix the game always had (0.85 / 0.5)
const applyVol = () => setVolumes(Math.min(1, S.sfx * 0.85 / 0.8), S.music * 0.5 / 0.7);
function optChange(i: number, d: number) { if (i >= OPTS.length - 1) return; OPTS[i].ch(d); saveSettings(); applyVol(); sfx('menuMove'); }
function optBack() { sfx('menuMove'); scene = optFrom; menuI = optFrom === 'title' ? 4 : 2; st = 0; }
function optionsUpdate() {
  const n = OPTS.length;
  if (pad.upP) { optI = (optI + n - 1) % n; sfx('menuMove'); } if (pad.downP) { optI = (optI + 1) % n; sfx('menuMove'); }
  if (pad.leftP || pad.rightP) optChange(optI, pad.rightP ? 1 : -1);
  if ((pad.specialP && !pad.attackP) || pad.startP) { optBack(); return; }
  if (pad.attackP || pad.jumpP) { if (optI === n - 1) { optBack(); return; } optChange(optI, 1); okFx(); }
}
const OPT_Y = 108, OPT_ROW = 32;
function drawOptions() {
  if (optFrom === 'pause') { game.draw(c); c.fillStyle = 'rgba(0,0,0,0.8)'; c.fillRect(0, 0, W, H); }
  else { drawTitle(true); c.fillStyle = 'rgba(4,2,10,0.9)'; c.fillRect(0, 0, W, H); }
  c.textAlign = 'center'; c.font = '60px Bangers, Impact'; c.lineWidth = 8; c.strokeStyle = '#120410'; c.strokeText('OPTIONS', W / 2, 86);
  const tg = c.createLinearGradient(0, 36, 0, 86); tg.addColorStop(0, '#ffe680'); tg.addColorStop(1, '#ff5ab0'); c.fillStyle = tg; c.fillText('OPTIONS', W / 2, 86); c.textAlign = 'left';
  OPTS.forEach((o, i) => {
    const y = OPT_Y + i * OPT_ROW + (i === OPTS.length - 1 ? 10 : 0), on = i === optI;
    if (on) { c.fillStyle = 'rgba(255,90,176,0.2)'; c.fillRect(150, y - 2, W - 300, OPT_ROW - 6); cursor(170, y + 17); }
    c.font = '700 22px Oswald, sans-serif'; c.fillStyle = on ? '#fff' : '#a898c0'; c.fillText(o.k, 200, y + 26);
    const v = o.v(); if (v) { c.textAlign = 'right'; c.fillStyle = v === 'OFF' ? '#706080' : on ? '#ffd23a' : '#e8d8a0'; c.fillText((on ? '◀  ' : '') + v + (on ? '  ▶' : ''), W - 170, y + 26); c.textAlign = 'left';
      if (o.k.endsWith('VOLUME')) { const f = o.k.startsWith('MUSIC') ? S.music : S.sfx; c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(W - 420, y + 14, 140, 6); c.fillStyle = on ? '#ffd23a' : '#a08850'; c.fillRect(W - 420, y + 14, 140 * f, 6); } }
  });
  c.textAlign = 'center'; c.font = '700 14px Oswald, sans-serif'; c.fillStyle = 'rgba(255,255,255,0.6)';
  // v72: the light string the highlighted combo style gives (Philip 8 Dec, try them out in game)
  const ck = OPTS[optI]?.k; if (ck === 'REN COMBO' || ck === 'KYOKO COMBO') { const id = ck === 'REN COMBO' ? 'ren' : 'kyoko'; c.font = '700 16px Oswald, sans-serif'; c.fillStyle = '#ffd23a'; c.fillText('LIGHT STRING: ' + STR_DESC[id][(id === 'ren' ? S.strRen : S.strKyo) | 0].toUpperCase(), W / 2, H - 50); c.font = '700 14px Oswald, sans-serif'; c.fillStyle = 'rgba(255,255,255,0.6)'; }
  c.fillText(touch.active ? 'TAP A LINE TO CHANGE IT' : XBOX || ((globalThis as typeof globalThis & { TrocaderoPad?: { read(): ReturnType<Navigator['getGamepads']> } }).TrocaderoPad?.read() ?? navigator.getGamepads?.())[0] ? '▲▼ CHOOSE    ◀ ▶ CHANGE    B: BACK' : '▲▼ CHOOSE    ◀ ▶ CHANGE    H: BACK', W / 2, H - 22);
  c.textAlign = 'left'; drawMenuFx();
}
// (3) the menu cursor: a red ofuda talisman with a claw slash; picking something bursts hit sparks off it
let curX = 0, curY = 0; const mfx: { x: number; y: number; vx: number; vy: number; t: number; life: number }[] = [];
function cursor(x: number, y: number) {
  curX = x; curY = y; const b = Math.sin(st * 6) * 2;
  c.save(); c.translate(x + b, y); c.rotate(-0.18 + Math.sin(st * 3) * 0.05);
  c.fillStyle = 'rgba(255,60,90,0.25)'; c.fillRect(-12, -17, 24, 34);
  c.fillStyle = '#f2e6cc'; c.fillRect(-8, -14, 16, 28); c.strokeStyle = '#b8101e'; c.lineWidth = 2; c.strokeRect(-6, -12, 12, 24);
  c.fillStyle = '#b8101e'; c.font = 'bold 13px serif'; c.textAlign = 'center'; c.fillText('封', 0, 5); c.restore();
  c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = `rgba(255,80,120,${0.5 + 0.3 * Math.sin(st * 8)})`; c.lineWidth = 2; c.lineCap = 'round';
  for (let q = 0; q < 3; q++) { c.beginPath(); c.moveTo(x + 14 + q * 3, y - 12 + q * 8); c.lineTo(x + 26 + q * 3, y - 16 + q * 8); c.stroke(); } c.restore(); c.textAlign = 'left';
}
function okFx() { for (let q = 0; q < 14; q++) { const a = Math.random() * Math.PI * 2, sp = 140 + Math.random() * 380; mfx.push({ x: curX, y: curY, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: 0, life: 0.18 + Math.random() * 0.2 }); } }
function drawMenuFx() {
  const dt = 1 / 60; c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
  for (const p of mfx) { p.t += dt; p.vx *= 0.9; p.vy = p.vy * 0.9 + 14; p.x += p.vx * dt; p.y += p.vy * dt; const k = 1 - p.t / p.life; c.strokeStyle = `rgba(255,255,255,${Math.max(0, k)})`; c.lineWidth = 2; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * 0.04, p.y - p.vy * 0.04); c.stroke(); }
  c.restore(); for (let i = mfx.length - 1; i >= 0; i--) if (mfx[i].t >= mfx[i].life) mfx.splice(i, 1);
}
// (10) the real buttons on prompts: Xbox face buttons, keyboard keys, or the touch button names
type Act = 'attack' | 'taunt' | 'jump' | 'special';
const XB: Record<Act, [string, string]> = { attack: ['X', '#2a7cff'], taunt: ['Y', '#f0c020'], jump: ['A', '#30c040'], special: ['B', '#e03030'] };
const TB: Record<Act, string> = { attack: 'HIT', taunt: 'HEAVY', jump: 'JUMP', special: 'SPIRIT' };
function btnW(a: Act) { if (touch.active) { c.font = '700 13px Oswald, sans-serif'; return c.measureText(TB[a]).width + 14; } return XBOX || ((globalThis as typeof globalThis & { TrocaderoPad?: { read(): ReturnType<Navigator['getGamepads']> } }).TrocaderoPad?.read() ?? navigator.getGamepads?.())[0] ? 24 : 26; }
function btn(a: Act, x: number, y: number) {
  c.save(); c.textAlign = 'center'; c.textBaseline = 'middle';
  if (touch.active) { const w = btnW(a); c.fillStyle = 'rgba(20,10,30,0.9)'; c.strokeStyle = '#ffd23a'; c.lineWidth = 2; c.beginPath(); c.roundRect?.(x, y - 11, w, 22, 11); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.font = '700 13px Oswald, sans-serif'; c.fillText(TB[a], x + w / 2, y + 1); }
  else if (XBOX || ((globalThis as typeof globalThis & { TrocaderoPad?: { read(): ReturnType<Navigator['getGamepads']> } }).TrocaderoPad?.read() ?? navigator.getGamepads?.())[0]) { const [l, col] = XB[a]; c.fillStyle = '#101010'; c.beginPath(); c.arc(x + 12, y, 12, 0, 7); c.fill(); c.strokeStyle = col; c.lineWidth = 2.5; c.stroke(); c.fillStyle = col; c.font = 'bold 14px Oswald, sans-serif'; c.fillText(l, x + 12, y + 1); }
  else { const code = S.kb.kbA[a] || ''; const k = code.replace(/^Key|^Digit/, '').replace('ShiftLeft', 'SH').slice(0, 3); c.fillStyle = '#e8e0f0'; c.fillRect(x, y - 12, 24, 24); c.fillStyle = '#7a7088'; c.fillRect(x, y + 8, 24, 4); c.fillStyle = '#14081c'; c.font = 'bold 14px Oswald, sans-serif'; c.fillText(k, x + 12, y); }
  c.restore();
}
const TAG_BTN: Record<string, [Act, string][]> = { 'GRABBED!': [['attack', 'MASH']], 'MASH TO BREAK FREE!': [['attack', 'MASH']], 'FWD+L THROW / H KICK': [['attack', '→ + THROW'], ['taunt', 'KICK']] };
function toggleDpad() { S.dpad = !S.dpad; saveSettings(); applyDpad(); sfx('menuMove'); }
function drawTitle(bgOnly = false) {
  const bg = IMG['op_face'] || IMG['op_skyline']; c.fillStyle = '#05030a'; c.fillRect(0, 0, W, H);
  if (bg?.naturalWidth) { const sc = Math.max(W / bg.naturalWidth, H / bg.naturalHeight) * 1.05; c.globalAlpha = 0.75; c.drawImage(bg, W / 2 - bg.naturalWidth * sc / 2 + Math.sin(st * 0.2) * 10, H / 2 - bg.naturalHeight * sc / 2, bg.naturalWidth * sc, bg.naturalHeight * sc); c.globalAlpha = 1; }
  const g = c.createLinearGradient(0, 0, W, 0); g.addColorStop(0, 'rgba(5,3,10,0.95)'); g.addColorStop(0.55, 'rgba(5,3,10,0.6)'); g.addColorStop(1, 'rgba(5,3,10,0.1)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  // light bar sliding across, like a passing street lamp
  c.save(); c.globalCompositeOperation = 'lighter'; const x = W * 1.4 - ((st * 0.35) % 1) * W * 1.8; const lg = c.createLinearGradient(x - 160, 0, x + 160, 0); lg.addColorStop(0, 'rgba(120,170,255,0)'); lg.addColorStop(0.5, 'rgba(120,170,255,0.16)'); lg.addColorStop(1, 'rgba(120,170,255,0)'); c.fillStyle = lg; c.fillRect(x - 160, 0, 320, H); c.restore();
  // (1) Ren and Kyoko back to back in the rain, neon flicker behind them
  { const ra = idleOf('ren'), ka = idleOf('kyoko'), fl = Math.random() < 0.04 ? 0.3 : 1, by = H - 66, br = 1 + 0.006 * Math.sin(st * 2.2);
    c.save(); c.globalCompositeOperation = 'lighter'; const ng = c.createRadialGradient(W - 230, by - 230, 10, W - 230, by - 230, 260); ng.addColorStop(0, `rgba(255,60,150,${0.28 * fl})`); ng.addColorStop(1, 'rgba(255,60,150,0)'); c.fillStyle = ng; c.fillRect(W - 500, by - 500, 540, 540); c.restore();
    c.save(); c.fillStyle = 'rgba(0,0,0,0.45)'; c.beginPath(); c.ellipse(W - 230, by, 130, 14, 0, 0, 7); c.fill(); c.restore();
    if (ka?.frames?.[7]) { c.save(); c.translate(W - 196, by); c.scale(1, br); drawFrame(c, ka, 7, 0, 0, true, 0.86); c.restore(); }
    if (ra?.frames?.[7]) { c.save(); c.translate(W - 258, by); c.scale(1, 1 + 0.006 * Math.sin(st * 2.2 + 1)); drawFrame(c, ra, 7, 0, 0, false, 0.86); c.restore(); }
    c.save(); c.strokeStyle = 'rgba(180,200,255,0.35)'; c.lineWidth = 1; for (let q = 0; q < 90; q++) { const rx = ((q * 137.3 + st * 900 * (0.8 + (q % 5) * 0.08)) % (W + 200)) - 100, ry = ((q * 59.7 + st * 1400 * (0.9 + (q % 3) * 0.1)) % (H + 60)) - 30; c.beginPath(); c.moveTo(rx, ry); c.lineTo(rx - 6, ry + 22); c.stroke(); } c.restore(); }
  if (bgOnly) return;
  const slam = Math.max(0, 1 - st / 0.35), ls = 1 + slam * slam * 1.8;
  c.save(); c.translate(60 + (slam > 0 ? (Math.random() - 0.5) * 10 * slam : 0), 170); c.rotate(-0.05); c.scale(ls, ls);
  c.font = '112px Bangers, Impact'; c.lineWidth = 10; c.strokeStyle = '#120410'; c.strokeText('NEON WARD', 0, 0);
  const tg = c.createLinearGradient(0, -90, 0, 0); tg.addColorStop(0, '#ffe680'); tg.addColorStop(0.5, '#ff5ab0'); tg.addColorStop(1, '#8a2aff'); c.fillStyle = tg; c.fillText('NEON WARD', 0, 0);
  c.font = '700 20px Oswald, sans-serif'; c.fillStyle = '#ffd23a'; c.fillText('TOKYO, 1999  •  THE WARD IS FALLING', 6, 40); c.restore();
  if (st < 0.5) { c.fillStyle = `rgba(255,255,255,${Math.max(0, 0.7 - Math.abs(st - 0.35) * 5)})`; c.fillRect(0, 0, W, H); }
  c.font = '700 13px Oswald, sans-serif'; c.fillStyle = 'rgba(255,255,255,0.45)'; c.fillText('WORKING TITLE  •  VERTICAL SLICE  •  ' + BUILD.toUpperCase(), 66, 236);
  const items = MENU(); c.font = '700 26px Oswald, sans-serif';
  items.forEach((t, i) => { const y = TY0 + i * TDY; const on = i === menuI; const sx = Math.max(0, 1 - (st - 0.3 - i * 0.07) / 0.25) * -300; c.save(); c.translate(sx, 0); if (on) { c.fillStyle = 'rgba(255,90,176,0.25)'; c.fillRect(56, y - 26, 380, 34); cursor(76, y - 9); c.font = '700 26px Oswald, sans-serif'; } c.fillStyle = on ? '#fff' : '#a898c0'; c.fillText(t, 104, y); c.restore(); });
  drawMenuFx();
  c.font = '700 14px Oswald, sans-serif'; c.fillStyle = 'rgba(255,255,255,0.6)';
  c.fillText(touch.active ? 'HIT: combo   HEAVY: launch / finisher   SPIRIT: slam   DASH: run / air dash   ULT: ultimate' : XBOX || ((globalThis as typeof globalThis & { TrocaderoPad?: { read(): ReturnType<Navigator['getGamepads']> } }).TrocaderoPad?.read() ?? navigator.getGamepads?.())[0] ? 'X: hit   Y: heavy   A: jump   B: spirit slam (forward + B: demon bolt)   LB: run / air dash   LT: ultimate   Menu: pause' : 'WASD move   F hit   R heavy   G jump   H spirit (forward + H: demon bolt)   U run / air dash   Q ultimate   P pause', 60, H - 52);
  c.fillStyle = 'rgba(255,210,58,0.55)'; c.fillText('Walk into a dazed enemy: GRAB    Heavy just before a hit: PARRY    Full spirit: ULTIMATE hits everyone on screen', 60, H - 30);
}
// v75 Philip 18 Dec: the Seedance anime opening plays on NEW GAME (then the fighter pick), and on the title after 30 s idle
let opNext: Scene = 'title', idleT = 0;
function playOp(next: Scene) { if (!STAGE_CS.op) return; opNext = next; preloadVids('op'); csKey = 'op'; introT = 0; scene = 'cs'; st = 0; music('op'); }
function titleGo(i: number) {
  CO.on = i === 2 || i === 3; CO.p2 = i === 3 ? 'cpu' : ''; CO.lastP1 = CO.lastDev || 'kbA'; partner.reset();
  if (i <= 3) { skipOpen = i >= 1; selI = S.hero === 'kyoko' ? 1 : 0; scene = 'select'; st = 0; if (i === 0) playOp('select'); }
  else if (i === 4) { optFrom = 'title'; optI = 0; scene = 'options'; st = 0; } else if (i === 6) goToArcade(); else { godFrom = 'title'; godI = 0; scene = 'god'; st = 0; }
}
function titleUpdate() {
  const n = MENU().length;
  if (pad.upP) { menuI = (menuI + n - 1) % n; sfx('menuMove'); } if (pad.downP) { menuI = (menuI + 1) % n; sfx('menuMove'); }
  if (ok()) {
    unlock(); sfx('menuOk'); okFx(); applyVol();
    titleGo(menuI);
  }
}

// ---------------- character select (after NEW GAME) ----------------
let selI = 0, skipOpen = false, selPick = -1;
const FIGHTERS = [
  { id: 'ren' as const, name: 'REN ASAGIRI', role: 'PRIVATE EYE  •  DEMON ARM', stage: 'LAST TRAIN TO KUROZAKI', art: 'op_face', crop: [0.18, 0.0, 0.52, 1], col: '#5ab0ff', lines: ['Burned-out detective with a demon in his right arm.', 'Brawler: heavy fists, demon bolt, three ultimates.'], stats: [['POWER', 5], ['SPEED', 3], ['REACH', 4]] as [string, number][] },
  { id: 'kyoko' as const, name: 'KYOKO SHIBA', role: 'MINISTRY EXORCIST  •  TANTO & CHARMS', stage: 'QUARANTINE LINE', art: 'op_k_face', crop: [0.16, 0.0, 0.5, 1], col: '#ff4a6a', lines: ['Government exorcist sent past the quarantine line.', 'Fast blade and sealing charms, three ultimates.'], stats: [['POWER', 3], ['SPEED', 5], ['REACH', 4]] as [string, number][] },
];
const panelX = (k: number) => 40 + k * 450;
function drawSelect() {
  c.fillStyle = '#05030a'; c.fillRect(0, 0, W, H);
  c.save(); c.globalCompositeOperation = 'lighter'; for (let k = 0; k < 12; k++) { const yy = (k * 47 + st * 60) % H; c.fillStyle = 'rgba(120,40,200,0.06)'; c.fillRect(0, yy, W, 2); } c.restore();
  c.textAlign = 'center'; c.font = '54px Bangers, Impact'; c.lineWidth = 8; c.strokeStyle = '#120410'; c.strokeText('SELECT YOUR FIGHTER', W / 2, 62);
  const tg = c.createLinearGradient(0, 20, 0, 62); tg.addColorStop(0, '#ffe680'); tg.addColorStop(1, '#ff5ab0'); c.fillStyle = tg; c.fillText('SELECT YOUR FIGHTER', W / 2, 62); c.textAlign = 'left';
  FIGHTERS.forEach((f, k) => {
    const on = k === selI, chosen = selPick === k, ein = Math.min(1, st / 0.45), x = panelX(k) + (1 - ein) * (1 - ein) * (k ? 520 : -520), y = 86, w = 430, h = 360, sk = 26;
    const pulse = on ? 0.5 + 0.5 * Math.sin(st * 6) : 0;
    c.save(); c.beginPath(); c.moveTo(x + sk, y); c.lineTo(x + w, y); c.lineTo(x + w - sk, y + h); c.lineTo(x, y + h); c.closePath(); c.save(); c.clip();
    c.fillStyle = '#120818'; c.fillRect(x, y, w, h);
    const im = IMG[f.art]; if (im?.naturalWidth) { const sw = im.naturalWidth * f.crop[2], sh = im.naturalHeight, sx = im.naturalWidth * f.crop[0]; const sc = Math.max(w / sw, h / sh); c.globalAlpha = on ? 0.9 : 0.35; c.drawImage(im, sx, 0, sw, sh, x + w / 2 - sw * sc / 2, y, sw * sc, sh * sc); c.globalAlpha = 1; }
    const g = c.createLinearGradient(0, y + h * 0.45, 0, y + h); g.addColorStop(0, 'rgba(5,3,10,0)'); g.addColorStop(1, 'rgba(5,3,10,0.95)'); c.fillStyle = g; c.fillRect(x, y, w, h);
    if (!on) { c.fillStyle = 'rgba(5,3,10,0.45)'; c.fillRect(x, y, w, h); }
    // the fighter in her / his idle stance, bottom corner of the panel
    // relaxed: the upright stance (idle frame 7) with a slow breath; picked: Ren's demon arm flares then he beckons, Kyoko draws, cuts and sheathes
    const ia = idleOf(f.id), pa = pickSheet(f.id), pt = st - selT; let A2 = ia, fi = 7, br = 1 + 0.006 * Math.sin(st * 2.2 + k);
    if (chosen && pa?.frames?.length >= 8) { br = 1; A2 = pa; fi = f.id === 'ren' ? (pt < 0.45 ? 1 : 7) : (pt < 0.22 ? 0 : pt < 0.5 ? 1 : 7); }
    if (A2?.frames?.[fi]) { c.save(); c.globalAlpha = on ? 1 : 0.55; c.translate(x + w - 90, y + h - 8); c.scale(1, br); drawFrame(c, A2, fi, 0, 0, true, 0.92); c.restore(); }
    c.font = '700 30px Oswald, sans-serif'; c.lineWidth = 6; c.strokeStyle = '#000'; c.strokeText(f.name, x + 22, y + h - 92); c.fillStyle = on ? '#fff' : '#9a8aa8'; c.fillText(f.name, x + 22, y + h - 92);
    c.font = '700 13px Oswald, sans-serif'; c.fillStyle = on ? f.col : '#6a5a78'; c.fillText(f.role, x + 22, y + h - 70);
    c.font = '13px Oswald, sans-serif'; c.fillStyle = on ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.4)'; f.lines.forEach((l, li) => c.fillText(l, x + 20, y + h - 48 + li * 17));
    // stat bars: power, speed, reach (five pips each), filling up as the panel slides in
    f.stats.forEach(([nm, v], si) => { const sy = y + 84 + si * 22; c.font = '700 12px Oswald, sans-serif'; c.fillStyle = on ? '#fff' : '#8a7a98'; c.fillText(nm, x + 36, sy + 10);
      for (let q = 0; q < 5; q++) { const lit = q < v * Math.min(1, Math.max(0, (st - 0.3 - si * 0.1) * 3)); c.fillStyle = lit ? (on ? f.col : '#5a4a68') : 'rgba(255,255,255,0.1)'; c.beginPath(); c.moveTo(x + 96 + q * 26, sy); c.lineTo(x + 118 + q * 26, sy); c.lineTo(x + 114 + q * 26, sy + 12); c.lineTo(x + 92 + q * 26, sy + 12); c.closePath(); c.fill(); } });
    c.restore();
    c.lineWidth = on ? 4 : 2; c.strokeStyle = chosen ? '#ffffff' : on ? `rgba(255,210,58,${0.7 + 0.3 * pulse})` : 'rgba(150,120,190,0.4)'; c.stroke(); c.restore();
    // stage name tag
    c.save(); c.font = '700 14px Oswald, sans-serif'; const tag = 'STAGE 1  •  ' + f.stage; const tw = c.measureText(tag).width + 24;
    c.fillStyle = on ? '#ffd23a' : 'rgba(80,60,100,0.8)'; c.fillRect(x + 30, y + h + 10, tw, 24); c.fillStyle = on ? '#14060c' : '#b0a0c0'; c.fillText(tag, x + 42, y + h + 27); c.restore();
    // the ultimate this fighter takes in (up / down, or tap the band, to change it)
    { const ui = S.ult[f.id] ?? 0, nm = ULTS[f.id][ui]; c.save(); c.beginPath(); c.moveTo(x + sk + 6, y + 8); c.lineTo(x + w - 8, y + 8); c.lineTo(x + w - 12, y + 62); c.lineTo(x + sk + 2, y + 62); c.closePath();
      c.fillStyle = on ? 'rgba(20,8,4,0.82)' : 'rgba(10,6,14,0.7)'; c.fill(); c.strokeStyle = on ? 'rgba(255,210,58,0.8)' : 'rgba(150,120,190,0.35)'; c.lineWidth = 1.5; c.stroke();
      c.font = '700 11px Oswald, sans-serif'; c.fillStyle = on ? '#ffd23a' : '#7a6a88'; c.fillText(`ULTIMATE  ${ui + 1} / 3` + (on ? (touch.active ? '   (TAP TO CHANGE)' : '   ▲▼ CHANGE') : ''), x + sk + 18, y + 24);
      c.font = 'italic 700 20px Oswald, sans-serif'; c.fillStyle = on ? '#ff5a70' : '#8a7090'; c.fillText(nm, x + sk + 18, y + 46);
      c.font = '11px Oswald, sans-serif'; c.fillStyle = on ? 'rgba(255,255,255,0.75)' : 'rgba(255,255,255,0.35)'; c.fillText(ULT_TIPS[f.id][ui], x + sk + 18, y + 59); c.restore(); }
  });
  c.textAlign = 'center'; c.font = '700 15px Oswald, sans-serif'; c.fillStyle = 'rgba(255,255,255,0.6)';
  c.fillText(touch.active ? 'TAP A FIGHTER, TAP AGAIN TO START  •  TAP THE ULTIMATE TO CHANGE' : XBOX || ((globalThis as typeof globalThis & { TrocaderoPad?: { read(): ReturnType<Navigator['getGamepads']> } }).TrocaderoPad?.read() ?? navigator.getGamepads?.())[0] ? '◀ ▶ CHOOSE    ▲ ▼ ULTIMATE    A: START    B: BACK' : '◀ ▶ (A / D) CHOOSE    ▲ ▼ (W / S) ULTIMATE    F: START    H: BACK', W / 2, H - 22);
  c.textAlign = 'left';
  if (CO.on) {
    // co-op: who is P1 and P2, and how P2 joins
    const p2k = 1 - selI; c.save(); c.textAlign = 'center'; c.font = '20px Bangers, Impact';
    for (const [k, lab, col] of [[selI, 'P1', '#ffd23a'], [p2k, CO.p2 === 'cpu' ? 'CPU' : CO.p2 ? 'P2' : 'P2 ?', '#4ac8ff']] as [number, string, string][]) { const x = panelX(k) + 215; c.fillStyle = col; c.beginPath(); c.moveTo(x - 30, 58); c.lineTo(x + 30, 58); c.lineTo(x + 22, 84); c.lineTo(x - 22, 84); c.closePath(); c.fill(); c.fillStyle = '#05030a'; c.fillText(lab, x, 79); }
    c.font = '700 15px Oswald, sans-serif'; c.fillStyle = CO.p2 ? '#4ac8ff' : `rgba(74,200,255,${0.6 + 0.4 * Math.sin(st * 5)})`;
    c.fillText(CO.p2 === 'cpu' ? 'CO-OP WITH COMPUTER  •  PICK A FIGHTER, THE COMPUTER TAKES THE OTHER' : CO.p2 ? 'P2 JOINED  •  P1 PICKS A FIGHTER, P2 TAKES THE OTHER' : 'P2: PRESS HIT ON A SECOND CONTROLLER (OR NUMPAD 1) TO JOIN', W / 2, 503); c.restore();
  }
  if (selPick >= 0) { c.fillStyle = `rgba(255,255,255,${Math.max(0, 0.5 - (st - selT) * 2)})`; c.fillRect(0, 0, W, H); }
}
let selT = 0, selTap = -1, selUlt = -1;
let lastDevs: { id: string; pad: Pad }[] = [];
function selectUpdate() {
  const pd = CO.on && CO.p2 ? pad1 : pad;
  if (selPick >= 0) { if (st - selT > 1.3) { S.hero = FIGHTERS[selPick].id; saveSettings(); selPick = -1; newGame(skipOpen); } return; }
  if (CO.on && !CO.p2) for (const d of lastDevs) if (d.pad.attackP || d.pad.startP) { if (d.id !== CO.lastP1 && !(CO.lastP1 === 'kbA' && d.id === 'touch')) { CO.p2 = d.id; sfx('menuOk'); voice(selI === 1 ? 'ren' : 'kyo', 'big'); return; } }
  if (CO.on && !CO.p2 && (pd.attackP || pd.jumpP || pd.startP)) { sfx('menuMove'); return; }
  if (pd.leftP || pd.rightP) { selI = 1 - selI; sfx('menuMove'); }
  if (pd.upP || pd.downP || selUlt >= 0) { const id = FIGHTERS[selUlt >= 0 ? selUlt : selI].id; if (selUlt >= 0) selI = selUlt; S.ult[id] = ((S.ult[id] ?? 0) + (pd.upP ? 2 : 1)) % 3; saveSettings(); sfx('menuMove'); selUlt = -1; return; }
  if (selTap >= 0) { if (selTap === selI) { pickFighter(); } else { selI = selTap; sfx('menuMove'); } selTap = -1; return; }
  if (pd.specialP && !pd.attackP) { scene = 'title'; menuI = 0; sfx('menuMove'); return; }
  if (pd.attackP || pd.jumpP || pd.startP) pickFighter();
}
function pickFighter() { unlock(); applyVol(); selPick = selI; selT = st; sfx('menuOk'); sfx(selI === 1 ? 'blade' : 'hitH'); setTimeout(() => voice(selI === 1 ? 'kyo' : 'ren', 'big'), 120); }
cv.addEventListener('pointerdown', (ev) => {
  const r = cv.getBoundingClientRect(); const px = (ev.clientX - r.left) / r.width * W, py = (ev.clientY - r.top) / r.height * H;
  if (scene === 'god') { const n = GOD_ITEMS().length; for (let i = 0; i < n; i++) { const y = GOD_Y + i * GOD_ROW + (i >= 6 ? 14 : i >= 4 ? 7 : 0); if (py >= y - 2 && py < y + GOD_ROW - 6 && px > 100 && px < W - 100) { godI = i; godActivate(i); return; } } return; }
  if (scene === 'title') { const n = MENU().length; for (let i = 0; i < n; i++) { const y = TY0 + i * TDY; if (py >= y - 26 && py < y + 10 && px > 50 && px < 440) { menuI = i; unlock(); sfx('menuOk'); okFx(); applyVol(); titleGo(i); return; } } return; }
  if (scene === 'options') { for (let i = 0; i < OPTS.length; i++) { const y = OPT_Y + i * OPT_ROW + (i === OPTS.length - 1 ? 10 : 0); if (py >= y - 2 && py < y + OPT_ROW - 6 && px > 150 && px < W - 150) { optI = i; if (i === OPTS.length - 1) optBack(); else optChange(i, 1); return; } } return; }
  if (scene === 'pause') { for (let i = 0; i < PAUSE_N; i++) { const y = PAUSE_Y + i * PAUSE_DY; if (py >= y - 30 && py < y + 12 && px > PAUSE_X - 30 && px < PAUSE_X + 330) { pausePick = i; return; } } return; }
  if (scene === 'moves') { pausePick = 0; return; }
  if (scene !== 'select') return;
  if (py >= 90 && py < 150) { selUlt = px < W / 2 ? 0 : 1; return; }
  if (py < 80 || py > 470) return; selTap = px < W / 2 ? 0 : 1;
});

// ---------------- the step into the stage (opening -> fight) ----------------
function drawInto(t: number) {
  // the arrival shot pushes in and dissolves into the street, where Ren steps away from his car
  game.hero.st = 'cine'; game.update(1 / 60, blankPad()); game.draw(c);
  const im = IMG['op_arrive'];
  const a = Math.max(0, 1 - t / 1.1);
  if (a > 0 && im?.naturalWidth) { const z = 1.2 + t * 0.5; c.globalAlpha = a; c.save(); c.translate(W / 2, H / 2); c.scale(z, z); const sc = Math.max(W / im.naturalWidth, H / im.naturalHeight); c.drawImage(im, -im.naturalWidth * sc / 2, -im.naturalHeight * sc / 2, im.naturalWidth * sc, im.naturalHeight * sc); c.restore(); c.globalAlpha = 1; }
  // letterbox opens up
  const lb = Math.max(0, 1 - t / 1.4); c.fillStyle = '#000'; c.fillRect(0, 0, W, 52 * lb); c.fillRect(0, H - 62 * lb, W, 62 * lb);
  if (t > 1.2) { c.globalAlpha = Math.min(1, (t - 1.2) * 3); hud(game); c.globalAlpha = 1; }
}

// ---------------- loop ----------------
let lastT = performance.now(), acc = 0;
function frame(now: number) {
  requestAnimationFrame(frame); if ((window as any).__nwPause) return;
  acc += Math.min(0.1, (now - lastT) / 1000); lastT = now;
  // v53 (Philip 6 Dec, black screen starting stage 2 on his browser): a frame that throws no longer blanks the game for good.
  // The canvas state is reset every frame, and any error is shown in a red line at the bottom so it can be reported.
  try { while (acc >= 1 / 60) { acc -= 1 / 60; step(1 / 60); } } catch (err) { acc = 0; noteErr('update', err); }
  try { mapAmb(scene === 'map'); } catch { /* */ }
  unwind('start'); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.shadowBlur = 0; c.shadowOffsetX = c.shadowOffsetY = 0; c.shadowColor = 'transparent'; c.setLineDash([]); c.lineDashOffset = 0; c.imageSmoothingEnabled = true; if ('filter' in c) c.filter = 'none';
  try { render(); } catch (err) { noteErr('draw', err); }
  unwind('draw'); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.shadowBlur = 0;
  if (DEBUG) { fpsN++; const pn = performance.now(); if (pn - fpsAt > 1000) { fps = Math.round(fpsN * 1000 / (pn - fpsAt)); fpsN = 0; fpsAt = pn; } }
  if (DEBUG) { const g = game, h = g.hero as any, im = g.room ? g.room.bg.map((k: string) => (IMG[k]?.naturalWidth ? 1 : 0)).join('') : '';
    const L = [`${BUILD} ${scene} st${st.toFixed(1)} room ${g.room?.id} bg${im} fade${(g.fade ?? 0).toFixed(2)} started${g.started ? 1 : 0} intro${(g.bossIntro ?? 0).toFixed(1)}`,
      `hero ${Math.round(h?.x ?? 0)},${Math.round(h?.y ?? 0)} ${h?.st} cam${Math.round((g as any).cam ?? 0)} foes${g.enemies?.length} time${(g.time ?? 0).toFixed(1)} css${cv.clientWidth}x${cv.clientHeight}`,
      `world ${dbgWorld}`, `leak ${dbgLeak || '-'} ${leakNote || ''}`, `hud ${dbgHud || '-'} lost${ctxLost}/${ctxBack} fps${fps} dpr${devicePixelRatio} bk${cv.width}x${cv.height}`, `err ${errMsg ? errMsg.slice(0, 110) : '-'}`];
    c.font = '11px monospace'; c.textAlign = 'left'; c.fillStyle = 'rgba(0,0,0,0.75)'; c.fillRect(0, 84, 560, L.length * 14 + 6); c.fillStyle = '#7fff9f'; L.forEach((l, i) => c.fillText(l.slice(0, 92), 4, 97 + i * 14)); }
  // the error line stays up for a minute after the last error (with the build, so a photo of it says which version)
  if (errMsg && performance.now() - errAt < 60000) { c.fillStyle = 'rgba(80,0,0,0.85)'; c.fillRect(0, H - 22, W, 22); c.fillStyle = '#fff'; c.font = '12px monospace'; c.textAlign = 'left'; c.fillText((BUILD + ' ' + errMsg).slice(0, 150), 6, H - 7); }
}
let errMsg = '', errAt = 0;
function noteErr(where: string, err: unknown) { const e = err as Error; const fr = (e?.stack || '').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith(e?.name || 'Error')).slice(0, 2).map((l) => l.replace(/\(?(https?|file|blob|data):\S*?(:\d+:\d+)\)?$/, '$2')).join(' < '); const m = `${where} ${scene} ${game?.room?.id || ''}: ${e?.message || err} @ ${fr}`; if (m !== errMsg) console.error(m); errMsg = m; errAt = performance.now(); }
let ultEl: HTMLElement | null = null;
function step(dt: number) {
  lastDevs = readPad(); st += dt;
  touchEl.classList.toggle('inplay', scene === 'play');
  ultEl ||= document.querySelector<HTMLElement>('#touch [data-btn="ult"]'); if (ultEl) ultEl.classList.toggle('ready', scene === 'play' && game.hero.spirit >= 100);
  switch (scene) {
    case 'title': titleUpdate(); if (scene === 'title') { music('menu'); idleT = pad.upP || pad.downP || pad.leftP || pad.rightP || ok() ? 0 : idleT + dt; if (idleT > 30 && audioOn()) { idleT = 0; playOp('title'); } } break;
    case 'select': selectUpdate(); music('menu'); break;
    case 'god': godUpdate(); if (godFrom === 'title') music('menu'); break;
    case 'options': optionsUpdate(); if (optFrom === 'title') music('menu'); break;
    case 'cs': introT += dt; if (introT >= csLen(csKey) || (st > 0.4 && (pad.startP || pad.attackP))) { stopVids(); if (csKey.startsWith('end_')) { scene = 'title'; menuI = 0; st = 0; music('menu'); break; } if (csKey === 'op') { scene = opNext; st = 0; if (opNext === 'title') music('menu'); break; } if (hasCsSound(csKey)) music('menu'); scene = 'card'; cardNext = 'play'; st = 0; sfx('boom'); } break;
    case 'intro': { const was = shotAt(introT); introT += dt; const now = shotAt(introT); if (now !== was && now.fx === 'title') sfx('boom'); if (now !== was && (now.img === 'op_arrive' || now.img === 'op_k_gate')) sfx('engine'); } if (introT >= introLen() || pad.startP || pad.attackP) { scene = 'card'; cardNext = 'into'; st = 0; sfx('boom'); } break;
    case 'into': if (st > 1.8 || (st > 0.4 && ok())) { scene = 'play'; game.hero.st = 'idle'; music('fight'); game.started = true; } break;
    case 'play': {
      if (pad.startP) { scene = 'pause'; menuI = 0; sfx('menuMove'); break; }
      game.update(dt * PACE, game.coop ? pad1 : pad, game.coop ? (CO.p2 === 'cpu' ? partner.pad(game, dt * PACE) : pad2) : undefined);
      const im = game.introMusic(); if (im === 'hush') stopMusic(); else if (im === 'boss') music(bossTheme());
      else if (game.room.exit.kind === 'boss' && game.enemies.some((e) => e.type === 'boss')) music(bossTheme());
      if (game.over) { scene = 'over'; st = 0; }
      if (game.cleared) { scene = 'clear'; st = 0; music('menu'); }
      break;
    }
    case 'pause': {
      if (pad.upP) { menuI = (menuI + PAUSE_N - 1) % PAUSE_N; sfx('menuMove'); } if (pad.downP) { menuI = (menuI + 1) % PAUSE_N; sfx('menuMove'); }
      if (pausePick >= 0) { menuI = pausePick; pausePick = -1; if (menuI === 0) { scene = 'play'; sfx('menuOk'); break; } pauseGo(); break; }
      if (pad.startP || (ok() && menuI === 0)) { scene = 'play'; sfx('menuOk'); }
      else if (ok()) pauseGo();
      break;
    }
    case 'moves': if (st > 0.2 && (ok() || pad.specialP || pausePick >= 0)) { pausePick = -1; scene = 'pause'; sfx('menuMove'); } break;
    case 'over': if (st > 1.5 && ok()) { // continue from this room
      const ri = game.ri, sc = game.score, wasCo = game.coop; game = new Game(); applyGod(game); if (wasCo) game.enableCoop(CO.ids); game.load(ri); game.score = sc; scene = 'play'; music('fight'); } break;
    case 'map': { const mdone = game.coop ? CO.done : mapDone();
      if (mapChoice) { if (pad.leftP || pad.rightP) { mapSel = (mapSel + 1) % mapChoice.length; mapFocus = ''; sfx('menuMove'); } if (pad.upP || pad.downP) mapBrowse(pad.upP ? -1 : 1, mdone, mapChoice[mapSel]); if (st > 0.6 && ok()) coopGo(mapChoice[mapSel]); break; }
      const was = mapT; mapT += dt; if (was < MAP_TRAVEL[0] && mapT >= MAP_TRAVEL[0]) sfx('engine'); if (was < MAP_TRAVEL[1] && mapT >= MAP_TRAVEL[1]) sfx('menuOk'); if (was < 0.45 && mapT >= 0.45) sfx('stamp'); if (was < 0.8 && mapT >= 0.8) sfx('pen');
      if (mapT > MAP_TRAVEL[0] && mapT < MAP_TRAVEL[1] && Math.floor(mapT * 12) !== Math.floor(was * 12)) sfx('pen');   // the pen nib inking the route
      if (mapT > MAP_TRAVEL[1] && (pad.leftP || pad.rightP || pad.upP || pad.downP)) mapBrowse(pad.leftP || pad.upP ? -1 : 1, mdone, mapTo);
      if ((mapT > MAP_AUTO && !mapFocus) || (mapT > 0.8 && ok())) { mapFocus = ''; toStage(); } break; }
    case 'clear': if (st > 3.4 && ok()) { if (!nextStage()) { const k = 'end_' + heroOf(game.room); if ((game.room.act || 1) === 6 && STAGE_CS[k] && STAGE_CS[k].every((s) => !s.img || IMG[s.img])) { preloadVids(k); csKey = k; introT = 0; scene = 'cs'; st = 0; music('ova'); } else { scene = 'title'; menuI = 0; } } } break;
    case 'card': { if ((st > 3.4 || (st > 0.8 && ok())) && (roomLoaded() || st > 7)) {   // v53: never wait on a slow picture for more than a few seconds
      scene = cardNext; st = 0; if (cardNext === 'play') { game.started = true; music('fight'); } } break; }
  }
}
const rank = (g: Game) => { const s = g.comboBest * 2 + g.kills * 3 - g.damageTaken * 0.4 - g.clock * 0.15; return s > 260 ? 'S' : s > 170 ? 'A' : s > 100 ? 'B' : s > 40 ? 'C' : 'D'; };
let pausePick = -1;
function pauseGo() {
  okFx();
  if (menuI === 1) { scene = 'moves'; st = 0; sfx('menuOk'); }
  else if (menuI === 2) { optFrom = 'pause'; optI = 0; scene = 'options'; st = 0; sfx('menuOk'); }
  else if (menuI === 3) { godFrom = 'pause'; godI = 0; scene = 'god'; st = 0; sfx('menuOk'); }
  else if (menuI === 4) { scene = 'title'; menuI = 0; st = 0; sfx('menuOk'); }
  else if (menuI === 5) { sfx('menuOk'); goToArcade(); }
}
// (7) the pause screen: a painted hero pose, the menu, and a map of the stage with the current room marked
const PAUSE_X = 560, PAUSE_Y = 214, PAUSE_N = ARCADE ? 6 : 5, PAUSE_DY = ARCADE ? 40 : 44;
function drawPause() {
  c.fillStyle = 'rgba(4,2,10,0.72)'; c.fillRect(0, 0, W, H);
  const kyo = HERO.id === 'kyoko', im = IMG[kyo ? 'ult_end_kyo' : 'ult_end_ren'] || IMG[kyo ? 'op_k_face' : 'op_face'];
  if (im?.naturalWidth) { const sc = H / im.naturalHeight, w = im.naturalWidth * sc, sl = Math.max(0, 1 - st / 0.3) * -120; c.save(); c.beginPath(); c.moveTo(0, 0); c.lineTo(520, 0); c.lineTo(440, H); c.lineTo(0, H); c.clip(); c.globalAlpha = Math.min(1, st * 4); c.drawImage(im, sl + 260 - w / 2, 0, w, H);
    const g = c.createLinearGradient(260, 0, 520, 0); g.addColorStop(0, 'rgba(4,2,10,0)'); g.addColorStop(1, 'rgba(4,2,10,0.95)'); c.fillStyle = g; c.fillRect(0, 0, 520, H); c.restore();
    c.save(); c.strokeStyle = kyo ? '#ff4a6a' : '#8a5aff'; c.lineWidth = 4; c.beginPath(); c.moveTo(520, 0); c.lineTo(440, H); c.stroke(); c.restore(); }
  c.textAlign = 'left'; c.font = '72px Bangers, Impact'; c.lineWidth = 8; c.strokeStyle = '#120410'; c.strokeText('PAUSED', PAUSE_X, 150); c.fillStyle = '#ffd23a'; c.fillText('PAUSED', PAUSE_X, 150);
  c.font = '700 26px Oswald, sans-serif'; ['RESUME', 'MOVE LIST', 'OPTIONS  ▸', 'GOD MODE' + (godOn() ? ' (ON)' : '') + '  ▸', 'QUIT TO TITLE', 'BACK TO ARCADE'].slice(0, PAUSE_N).forEach((t, i) => { const y = PAUSE_Y + i * PAUSE_DY, on = i === menuI; if (on) { c.fillStyle = 'rgba(255,90,176,0.2)'; c.fillRect(PAUSE_X - 20, y - 30, 340, 40); cursor(PAUSE_X - 2, y - 10); } c.fillStyle = on ? '#fff' : '#9080b0'; c.fillText(t, PAUSE_X + 26, y); });
  // the stage map: one node per room, current one pulsing
  const r = game.room, hh = heroOf(r), act = r.act || 1, rooms = ROOMS.filter((q) => heroOf(q) === hh && (q.act || 1) === act), cur = rooms.indexOf(r), n = rooms.length;
  if (n > 0) { const x0 = PAUSE_X, x1 = W - 40, y = H - 62, dx = n > 1 ? (x1 - x0) / (n - 1) : 0;
    c.font = '700 13px Oswald, sans-serif'; c.fillStyle = '#ffd23a'; c.fillText(stageTag(), x0, y - 30);
    c.strokeStyle = 'rgba(200,180,255,0.35)'; c.lineWidth = 3; c.beginPath(); c.moveTo(x0, y); c.lineTo(x0 + dx * (n - 1), y); c.stroke();
    c.strokeStyle = '#ff5ab0'; c.beginPath(); c.moveTo(x0, y); c.lineTo(x0 + dx * Math.max(0, cur), y); c.stroke();
    rooms.forEach((q, i) => { const x = x0 + dx * i, on = i === cur, done = i < cur, boss = q.exit.kind === 'boss' || !!q.boss; const R = on ? 9 + Math.sin(st * 8) * 2 : boss ? 8 : 6;
      c.fillStyle = on ? '#ff5ab0' : done ? '#c080ff' : '#3a2a4a'; c.strokeStyle = boss ? '#ff3040' : '#e8e0ff'; c.lineWidth = 2; c.beginPath(); if (boss) { c.moveTo(x, y - R - 2); c.lineTo(x + R + 2, y); c.lineTo(x, y + R + 2); c.lineTo(x - R - 2, y); c.closePath(); } else c.arc(x, y, R, 0, 7); c.fill(); c.stroke();
      if (on) { c.font = '700 11px Oswald, sans-serif'; c.textAlign = i === n - 1 ? 'right' : i === 0 ? 'left' : 'center'; c.fillStyle = '#fff'; c.fillText(q.title.replace(/^.* - /, '').slice(0, 30), x, y + 26); c.textAlign = 'left'; } });
  }
  drawMenuFx();
}
// the move list (pause menu, v21): every string, the enders and the advanced tricks for the fighter in play
function drawMoves() {
  const kyo = S.hero === 'kyoko';
  const pad0 = XBOX || ((globalThis as typeof globalThis & { TrocaderoPad?: { read(): ReturnType<Navigator['getGamepads']> } }).TrocaderoPad?.read() ?? navigator.getGamepads?.())[0];
  const L = touch.active ? 'HIT' : pad0 ? 'X' : 'F', Hv = touch.active ? 'HEAVY' : pad0 ? 'Y' : 'R', J = touch.active ? 'JUMP' : pad0 ? 'A' : 'G', D = touch.active ? 'DASH' : pad0 ? 'LB' : 'U', Sp = touch.active ? 'SPIRIT' : pad0 ? 'B' : 'H';
  const k = (q: string) => q.split(' ').map((t) => (t === 'L' ? L : t === 'H' ? Hv : t)).join(' ');
  const strings: [string, string][] = kyo ? [
    [k('H H H H'), 'CRIMSON DANCE: charm palm, spinning hook kick, rising knee, crescent axe kick'],
    [k(S.strKyo ? STR_DESC.kyoko[S.strKyo].split(',').map(() => 'L').join(' ') : 'L L L L L'), STR_DESC.kyoko[S.strKyo | 0] + (S.strKyo ? ' (' + STR_NAMES.kyoko[S.strKyo] + ')' : '')],
    [k('L L H'), 'OFUDA TOSS (charm throw)'],
    [k('L L L') + ' →+' + Hv, 'CRIMSON ASCENT (rising uppercut)'],
    [k('L H L H L H'), 'SEVERING LINE'],
    [k('L L L L L H'), 'CHARM STORM'],
    [k('H H L H'), 'IAIDO (tanto draw)'],
    [k('L L H L H'), 'CRANE CYCLONE'],
  ] : [
    [k('H H H H'), 'HELLFIRE BARRAGE: demon hook, gut knee, flame backfist, hammer-fist slam'],
    [k(STR_DESC.ren[S.strRen | 0].split(',').map(() => 'L').join(' ')), S.strRen ? STR_DESC.ren[S.strRen] + ' (' + STR_NAMES.ren[S.strRen] + ')' : 'six-hit chain, ends in a roundhouse'],
    [k('L L L') + ' →+' + Hv, 'RISING DEMON (rising uppercut)'],
    [k('L H L H L H'), 'HAMMER OF HELL'],
    [k('L L H H H H'), 'DEMON CYCLONE'],
    [k('L L L H L H'), 'FREIGHT TRAIN'],
    [k('L L H L H'), 'CYCLONE KICK'],
    [k('H H L H'), 'GRAVE DIGGER'],
    [k('H L L L H'), 'COFFIN NAIL'],
  ];
  const tricks: [string, string][] = [
    ['↓+' + Hv, 'end any string with a leg sweep'],
    ['←+' + Hv, 'end any string with a reversal throw'],
    ['→+' + Hv + ' / ↑+' + Hv, 'end any string with a launcher'],
    ['launcher, ' + J, 'chase them up: ' + L + ' ' + L + ' ' + Hv + ' spikes them, hit the bounce'],
    [D + ' mid-string', 'dash cancel (twice a string, hits kept)'],
    [Sp + ' mid-string', 'spirit cancel: →+' + Sp + (kyo ? ' spirit round, ' : ' demon bolt, ') + Sp + (kyo ? ' charm storm' : ' spirit slam') + ' (costs less)'],
    ['hold ' + Hv, 'charged ender: harder, breaks guards'],
    ['into the edge', 'wall splat: hit them while pinned (4 max)'],
    ['STYLE D-S', 'mix your moves; repeats and hits taken drop it. Higher = more spirit and score'],
  ];
  c.fillStyle = 'rgba(6,2,12,0.95)'; c.fillRect(0, 0, W, H);
  c.textAlign = 'center'; c.font = '46px Bangers, Impact'; c.fillStyle = '#ffd23a'; c.fillText((kyo ? 'KYOKO SHIBA' : 'REN ASAGIRI') + ' - MOVE LIST', W / 2, 54);
  c.textAlign = 'left';
  const col = (title: string, rows: [string, string][], x: number, w1: number) => {
    c.font = '700 15px Oswald, sans-serif'; c.fillStyle = '#ff5a90'; c.fillText(title, x, 94);
    rows.forEach(([a, b], i) => { const y = 124 + i * 40; c.font = '700 15px Oswald, sans-serif'; c.fillStyle = '#ffd23a'; c.fillText(a, x, y); c.font = '14px Oswald, sans-serif'; c.fillStyle = '#e8e0f0'; wrap(b, x + w1, y, 470 - w1 - 20); });
  };
  const wrap = (t: string, x: number, y: number, mw: number) => { const ws = t.split(' '); let line = '', yy = y; for (const w of ws) { const tt = line ? line + ' ' + w : w; if (c.measureText(tt).width > mw && line) { c.fillText(line, x, yy); line = w; yy += 17; } else line = tt; } c.fillText(line, x, yy); };
  col('STRINGS', strings, 30, 170); col('ENDERS AND TRICKS', tricks, 500, 150);
  c.textAlign = 'center'; c.font = '700 13px Oswald, sans-serif'; c.fillStyle = '#9080b0'; c.fillText(touch.active ? 'TAP TO GO BACK' : 'PRESS ' + L + ' OR ' + Sp + ' TO GO BACK', W / 2, H - 16); c.textAlign = 'left';
}
function render() {
  c.setTransform(1, 0, 0, 1, 0, 0);
  switch (scene) {
    case 'title': (window as any).FSB?.menu(); drawTitle(); break; // FSB: full screen button, top right, on the title menu
    case 'select': drawSelect(); break;
    case 'god': drawGod(); break;
    case 'options': drawOptions(); break;
    case 'intro': drawIntro(c, introT); break;
    case 'cs': drawStageCs(c, csKey, introT); break;
    case 'card': drawCard(st); break;
    case 'map': {
      if (game.coop) { const dest = mapChoice ? mapChoice[mapSel] : mapTo; drawStoryMap(c, { t: mapChoice ? st + 0.5 : mapT, heroes: ['ren', 'kyo'], cleared: CO.done, from: mapFrom, to: mapChoice ? undefined : mapTo, faces: CO.ids.map((i) => i === 'kyoko' ? 'ui_kyo_face' : 'ui_ren_face'), sub: STAGE_SUB[dest], choice: mapChoice || undefined, sel: mapSel, res: RES, lore: STAGE_SUB, focus: mapFocus || undefined, prompt: mapChoice ? (mapChoice.length > 1 ? '◀ ▶ CHOOSE WHOSE PATH   ▲ ▼ CASE FILES   HIT TO GO' : '▲ ▼ CASE FILES   HIT TO GO') : mapT > 0.8 ? 'HIT TO SKIP' : undefined }); break; }
      const h = mapTo.slice(0, 3) as 'ren' | 'kyo';
      drawStoryMap(c, { t: mapT, heroes: [h], cleared: mapDone(), from: mapFrom, to: mapTo, faces: [HERO.face], sub: STAGE_SUB[mapTo], res: RES, lore: STAGE_SUB, focus: mapFocus || undefined, prompt: mapFocus ? '◀ ▶ CASE FILES   HIT TO GO' : mapT > MAP_TRAVEL[1] ? '◀ ▶ CASE FILES   HIT TO GO' : mapT > 0.8 ? 'HIT TO SKIP' : undefined }); break; }
    case 'into': drawInto(st); break;
    case 'play': case 'pause': case 'over': case 'clear': case 'moves': {
      // v55: the world and the HUD draw separately, so a step that fails in one can't take the other down with it
      try { game.draw(c); } catch (err) { noteErr('world', err); } if (DEBUG) { const m = c.getTransform(); dbgWorld = `d${ctxDepth} m[${[m.a, m.b, m.c, m.d, m.e, m.f].map((v) => +v.toFixed(2)).join(',')}] a${c.globalAlpha.toFixed(2)} ${c.globalCompositeOperation}`; if (ctxDepth || m.a !== 1 || m.d !== 1 || m.e || m.f) dbgLeak = dbgWorld + ' @' + (game.room?.id || '') + ' t' + game.time.toFixed(1); } unwind('world'); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
      try { if (!game.introMusic()) hud(game); game.drawOrbs(c); } catch (err) { noteErr('hud', err); } unwind('hud'); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
      if (game.fade > 0) { c.fillStyle = `rgba(0,0,0,${game.fade})`; c.fillRect(0, 0, W, H); }
      if (scene === 'pause') drawPause();
      if (scene === 'moves') drawMoves();
      if (scene === 'over') { c.fillStyle = 'rgba(40,0,0,0.6)'; c.fillRect(0, 0, W, H); c.textAlign = 'center'; c.font = '90px Bangers, Impact'; c.fillStyle = '#ff3040'; c.fillText('GAME OVER', W / 2, 240); c.font = '700 22px Oswald'; c.fillStyle = '#fff'; if (st > 1.5) c.fillText('PRESS HIT TO CONTINUE FROM ' + ROOMS[game.ri].title, W / 2, 300); c.textAlign = 'left'; }
      if (scene === 'clear') drawClear();
      break;
    }
  }
}
// v50 co-op: after each stage the two players pick whose path to take next: the next stage on Ren's route or on Kyoko's.
// A route with five stages done offers the shared finale instead.
function coopNext(): boolean {
  const r = game.room, k = heroOf(r) + (r.act || 1); CO.done.add(k); noteRes(); if ((r.act || 1) >= 6) return false;
  const nx = (h: 'ren' | 'kyo') => { let a = 1; while (a < 6 && CO.done.has(h + a)) a++; const ri = stageStart(h, a); return ri >= 0 && IMG[ROOMS[ri].bg[0]] ? h + a : ''; };
  let opts = [nx('ren'), nx('kyo')].filter(Boolean);
  if (opts.length === 2 && opts.every((o) => o.endsWith('6'))) opts = [CO.ids[0] === 'kyoko' ? 'kyo6' : 'ren6'];
  if (!opts.length) return false;
  mapFrom = k; mapChoice = opts; mapSel = 0; mapTo = ''; mapT = 0.5; mapFocus = ''; scene = 'map'; st = 0; music('menu'); return true;
}
function coopGo(k: string) {
  const h = k.slice(0, 3) as 'ren' | 'kyo', ri = stageStart(h, +k.slice(3)); const o = game;
  game = new Game(); applyGod(game); game.enableCoop(CO.ids); game.load(ri); game.score = o.score;
  game.heroes.forEach((q, i) => { const p = o.heroes[i]; if (!p) return; q.lives = p.st === 'dead' ? 2 : p.lives; q.spirit = p.spirit; });
  mapTo = k; mapChoice = null; mapFocus = ''; mapT = MAP_TRAVEL[0]; sfx('menuOk');
}
// after a stage clear: on to the fighter's next stage, keeping score, lives and spirit
function nextStage(): boolean {
  if (game.coop) return coopNext();
  noteRes();
  const r = game.room, act = (r.act || 1) + 1, ri = stageStart(heroOf(r), act); if (ri < 0) return false;
  // a stage whose painted plates aren't in yet stays locked (the clear screen goes back to the title)
  if (!IMG[ROOMS[ri].bg[0]]) return false;
  const o = game; game = new Game(); applyGod(game); game.load(ri); game.score = o.score; game.hero.lives = o.hero.lives; game.hero.spirit = o.hero.spirit;
  mapFrom = heroOf(r) + (r.act || 1); mapTo = heroOf(r) + act; mapT = 0; mapFocus = ''; scene = 'map'; st = 0; music('menu'); return true;
}
function mapDone() { const h = mapTo.slice(0, 3), act = +mapTo.slice(3), d = new Set<string>(); for (let a = 1; a < act; a++) d.add(h + a); return d; }
const stageTag = () => { const r = game.room, k = heroOf(r) + (r.act || 1); return `STAGE ${r.act || 1}: ${STAGE_NAME[k] || ''}`; };
const STAGE_SUB: Record<string, string> = {
  ren1: 'Kurozaki Line. The last train never reached the depot.', ren2: 'The shotengai burns. The Baron is collecting souls.', ren3: 'The sky has split open. Mio is on the other side.', ren4: 'The dancers took Mio. The Row never sleeps.', ren5: 'Every screen in the city is showing her face.',
  kyo1: 'Shinsen Ward is under quarantine. Something walks the wards.', kyo2: 'The Ministry knew. Their gate lab is still running.', kyo3: 'A thousand gates. One seal left to hold.', kyo4: 'The stone held. The water didn\'t.', kyo5: 'The Ministry is still open for business. Nobody inside is alive.',
  ren6: 'Every line ends here. So does the last train.', kyo6: 'One train left. One passenger. One girl inside it.',
};
const STAGE_END: Record<string, string> = {
  ren1: '"Mio\'s further in. The ward\'s only getting started."  - TO BE CONTINUED', ren2: '"The serpent spoke of a rift. That\'s where she is."  - NEXT: THE RIFT',
  ren3: '"I told you I\'d come for you, Mio." But the rift is still open.  - NEXT: RED LANTERN ROW',
  ren4: '"The last mask whispered a channel number. Somebody is broadcasting her."  - NEXT: DEAD AIR', ren5: '"He was only the mouthpiece. The signal is coming from the Last Stop."  - NEXT: THE LAST STOP', kyo1: '"The Matron was a symptom. The Ministry is the disease."  - NEXT: MINISTRY DOWN',
  kyo2: '"Kagami opened the gates. Only the shrine can close them."  - NEXT: THOUSAND GATES', kyo3: '"The seal holds. But something is leaking out of it."  - NEXT: THE FLOODWORKS', kyo4: '"She was only the river. Every pipe down here runs to the Ministry Tower."  - NEXT: MINISTRY TOWER', kyo5: '"The girl in the file is the key. And the lock is at the Last Stop."  - NEXT: THE LAST STOP',
  ren6: '"Come on, Mio. Your dad is waiting."  - THE END', kyo6: '"Case closed. For real this time."  - THE END',
};
// the OVA episode card: the stage's own painted plate behind a red slash, big brush lettering
function drawCard(t: number) {
  const r = game.room, k = heroOf(r) + (r.act || 1), im = IMG[r.bg[0]];
  c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
  if (im?.naturalWidth) { const z = 1.08 + t * 0.03, sc = Math.max(W / im.naturalWidth, H / im.naturalHeight) * z; c.save(); c.globalAlpha = Math.min(1, t * 2) * 0.55; c.drawImage(im, (W - im.naturalWidth * sc) / 2 - t * 14, (H - im.naturalHeight * sc) / 2, im.naturalWidth * sc, im.naturalHeight * sc); c.restore(); }
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(60,0,10,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0.85)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  // a red brush band sweeps in
  const sw = Math.min(1, t / 0.35); c.save(); c.translate(W / 2, H / 2 - 10); c.rotate(-0.06); c.fillStyle = '#b8101e';
  c.beginPath(); c.moveTo(-W * 0.6, -58); for (let x = -W * 0.6; x <= -W * 0.6 + W * 1.2 * sw; x += 24) c.lineTo(x, -58 + Math.sin(x * 0.07) * 5 + ((x * 13) % 7)); c.lineTo(-W * 0.6 + W * 1.2 * sw, 62); for (let x = -W * 0.6 + W * 1.2 * sw; x >= -W * 0.6; x -= 24) c.lineTo(x, 62 + Math.cos(x * 0.05) * 6 - ((x * 7) % 5)); c.closePath(); c.fill(); c.restore();
  const a = Math.min(1, Math.max(0, (t - 0.25) * 3)); c.save(); c.globalAlpha = a; c.textAlign = 'center';
  c.font = '700 22px Oswald, sans-serif'; c.fillStyle = '#ffd23a'; c.fillText(`STAGE ${r.act || 1}`, W / 2, H / 2 - 78);
  const name = STAGE_NAME[k] || r.title; let fs = 96; c.font = `${fs}px Bangers, Impact`; while (c.measureText(name).width > W - 120 && fs > 40) { fs -= 4; c.font = `${fs}px Bangers, Impact`; }
  const sl = (1 - Math.min(1, (t - 0.25) * 4)) * 60; c.translate(sl, 0);
  c.lineWidth = 10; c.strokeStyle = '#120408'; c.strokeText(name, W / 2, H / 2 + 26); c.fillStyle = '#fff'; c.fillText(name, W / 2, H / 2 + 26);
  c.translate(-sl, 0); c.font = 'italic 600 19px Georgia, serif'; c.fillStyle = '#f4e8d8'; c.globalAlpha = a * Math.min(1, Math.max(0, (t - 0.8) * 2)); c.fillText(STAGE_SUB[k] || '', W / 2, H / 2 + 96);
  c.restore();
  // film grain and gate flicker
  c.save(); c.globalAlpha = 0.07 + 0.04 * Math.random(); for (let i = 0; i < 140; i++) { c.fillStyle = Math.random() < 0.5 ? '#fff' : '#000'; c.fillRect(Math.random() * W, Math.random() * H, 2, 2); } c.restore();
  const fo = st > 3.0 ? Math.min(1, (st - 3.0) / 0.4) : 0; if (fo > 0) { c.fillStyle = `rgba(0,0,0,${fo})`; c.fillRect(0, 0, W, H); }
  if (st > 3.4 && !roomLoaded()) { c.save(); c.textAlign = 'right'; c.font = '700 18px Oswald, sans-serif'; c.fillStyle = '#ffd23a'; c.globalAlpha = 0.55 + 0.45 * Math.sin(t * 6); c.fillText('LOADING' + '.'.repeat(1 + (Math.floor(t * 3) % 3)), W - 40, H - 34); c.restore(); }
}
// (9) the stage-clear results: the hero's painted victory pose, a ranked tally, and a letter grade that slams in
let gradeHit = false;
function drawClear() {
  const g = game, kyo = HERO.id === 'kyoko'; c.fillStyle = `rgba(0,0,0,${Math.min(0.78, st)})`; c.fillRect(0, 0, W, H);
  const im = IMG[kyo ? 'ult_end_kyo' : 'ult_end_ren'];
  if (im?.naturalWidth && st > 0.3) { const sc = H / im.naturalHeight, w = im.naturalWidth * sc, a = Math.min(1, (st - 0.3) * 2.5), sl = (1 - a) * -80; c.save(); c.beginPath(); c.moveTo(0, 0); c.lineTo(380, 0); c.lineTo(300, H); c.lineTo(0, H); c.clip(); c.globalAlpha = a; c.drawImage(im, sl + 190 - w / 2, 0, w, H);
    const gg = c.createLinearGradient(160, 0, 380, 0); gg.addColorStop(0, 'rgba(0,0,0,0)'); gg.addColorStop(1, 'rgba(0,0,0,0.9)'); c.fillStyle = gg; c.fillRect(0, 0, 380, H); c.restore(); }
  c.save(); c.translate(W / 2 + 120, 104); c.rotate(-0.05); c.fillStyle = '#c0101a'; c.beginPath(); c.moveTo(-320, -46); c.lineTo(340, -46); c.lineTo(320, 36); c.lineTo(-340, 36); c.closePath(); c.fill(); c.strokeStyle = '#ffd23a'; c.lineWidth = 4; c.stroke();
  c.font = '76px Bangers, Impact'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText('STAGE CLEAR', 0, 20); c.restore();
  const rows: [string, string][] = [['TIME', `${Math.floor(g.clock / 60)}:${String(Math.floor(g.clock % 60)).padStart(2, '0')}`], ['MAX COMBO', g.comboBest + ' HITS'], ['DEMONS BANISHED', String(g.kills)], ['FINISHERS', String(g.finishers)], ['DAMAGE TAKEN', String(Math.round(g.damageTaken))], ['SCORE', String(g.score)]];
  const X0 = 390, X1 = 690; c.font = '700 24px Oswald'; rows.forEach(([k, v], i) => { const t0 = 0.6 + i * 0.25; if (st < t0) return; const y = 186 + i * 40, sl = Math.max(0, 1 - (st - t0) / 0.15) * 40;
    c.textAlign = 'left'; c.fillStyle = 'rgba(255,255,255,0.06)'; c.fillRect(X0 - 10, y - 26, X1 - X0 + 20, 34); c.fillStyle = '#c8b8e8'; c.fillText(k, X0 + sl, y); c.textAlign = 'right'; c.fillStyle = '#ffd23a'; c.fillText(v, X1 + sl, y); });
  const gt = 0.6 + rows.length * 0.25 + 0.3;
  if (st > gt) { const t = st - gt, k = Math.min(1, t / 0.16), sc = 3.4 - 2.4 * k, R = rank(g), col = R === 'S' ? '#ff3050' : R === 'A' ? '#ffd23a' : R === 'B' ? '#60ff90' : R === 'C' ? '#60c0ff' : '#9a90b0';
    if (k >= 1 && !gradeHit) { gradeHit = true; sfx('slam'); sfx('boom'); }
    const sh = k >= 1 && t < 0.4 ? (Math.random() - 0.5) * 10 * (0.4 - t) / 0.4 : 0;
    c.save(); c.translate(820 + sh, 330 + sh); c.rotate(-0.1); c.scale(sc, sc); c.textAlign = 'center'; c.font = '150px Bangers, Impact'; c.lineWidth = 10; c.strokeStyle = '#120410'; c.strokeText(R, 0, 50); c.fillStyle = col; c.fillText(R, 0, 50); c.restore();
    c.textAlign = 'center'; c.font = '700 18px Oswald'; c.fillStyle = '#fff'; c.fillText('RANK', 820, 200);
    if (t < 0.12 && k >= 1) { c.fillStyle = 'rgba(255,255,255,0.4)'; c.fillRect(0, 0, W, H); } }
  else gradeHit = false;
  if (st > gt + 0.6) { c.textAlign = 'center'; c.font = 'italic 600 18px Georgia, serif'; c.fillStyle = '#f4f0e0'; { const r = game.room; c.fillText(STAGE_END[heroOf(r) + (r.act || 1)] || '', W / 2 + 120, H - 34); } }
  c.textAlign = 'left';
}

// test hooks (Playwright)
(window as any).__nw = { get game() { return game; }, CO, coopStart: (room: number, ids: ['ren' | 'kyoko', 'ren' | 'kyoko']) => { CO.on = true; CO.p2 = 'test'; CO.ids = ids; CO.done = new Set(); S.hero = ids[0]; setHero(ids[0]); applyHeroMoves(ids[0]); game = new Game(); game.enableCoop(ids); game.load(room); scene = 'play'; game.started = true; }, get mapChoice() { return mapChoice; }, render: () => render(), mus: () => musState(), get S() { return S; }, get selI() { return selI; }, get scene() { return scene; }, next: () => nextStage(), recs: () => recCount(), god: () => G, ult: (h: 'ren' | 'kyoko', k: number) => { S.ult[h] = k; }, godGo: () => godGo(), setScene2: (s: Scene) => { scene = s; }, start: (room = 0, hero?: 'ren' | 'kyoko') => { G.inv = false; if (hero) { S.hero = hero; } setHero(S.hero); applyHeroMoves(S.hero); game = new Game(); game.load(room); scene = 'play'; game.started = true; }, setScene: (s: Scene) => { scene = s; st = 0; }, ROOMS, intro: (hero?: 'ren' | 'kyoko') => { if (hero) S.hero = hero; newGame(false); }, KYO_START, music: (s: string) => music(s), introAt: (t: number) => { introT = t; }, cs: (k: string) => { csKey = k; introT = 0; scene = 'cs'; st = 0; }, map: (from: string, to: string, t = 0, focus = '') => { mapFrom = from; mapTo = to; mapT = t; mapFocus = focus; mapChoice = null; scene = 'map'; st = 0; }, RES };
applyVol();
ready().then(() => { document.fonts?.ready.then(() => 0); requestAnimationFrame(frame); });
