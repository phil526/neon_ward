// Sprite atlases cut from the ChatGPT sheets (tools/cut.py) and the painted backgrounds / opening frames.
// Every png/jpg is turned into an inline WebP data URL by build.mjs.
import renMoveP from '../assets/sprites/ren_move.png'; import renMoveJ from '../assets/sprites/ren_move.json';
import renAtkP from '../assets/sprites/ren_atk.png'; import renAtkJ from '../assets/sprites/ren_atk.json';
import renHgP from '../assets/sprites/ren_hg.png'; import renHgJ from '../assets/sprites/ren_hg.json';
import punkP from '../assets/sprites/punk.png'; import punkJ from '../assets/sprites/punk.json';
import bruteP from '../assets/sprites/brute.png'; import bruteJ from '../assets/sprites/brute.json';
import knifeP from '../assets/sprites/knife.png'; import knifeJ from '../assets/sprites/knife.json';
import copP from '../assets/sprites/cop.png'; import copJ from '../assets/sprites/cop.json';
import bossP from '../assets/sprites/boss.png'; import bossJ from '../assets/sprites/boss.json';
import propsP from '../assets/sprites/props.png'; import propsJ from '../assets/sprites/props.json';
import renWalkP from '../assets/sprites/ren_walk.png'; import renWalkJ from '../assets/sprites/ren_walk.json';
import renRunP from '../assets/sprites/ren_run.png'; import renRunJ from '../assets/sprites/ren_run.json';
import renLightP from '../assets/sprites/ren_light.png'; import renLightJ from '../assets/sprites/ren_light.json';
import renMixP from '../assets/sprites/ren_mix.png'; import renMixJ from '../assets/sprites/ren_mix.json';
import renFinP from '../assets/sprites/ren_fin.png'; import renFinJ from '../assets/sprites/ren_fin.json';
import bruteXP from '../assets/sprites/brute_x.png'; import bruteXJ from '../assets/sprites/brute_x.json';
import bruteFinP from '../assets/sprites/brute_fin.png'; import bruteFinJ from '../assets/sprites/brute_fin.json';
import zombAP from '../assets/sprites/zomb_a.png'; import zombAJ from '../assets/sprites/zomb_a.json';
import zombBP from '../assets/sprites/zomb_b.png'; import zombBJ from '../assets/sprites/zomb_b.json';
import renHeavyP from '../assets/sprites/ren_heavy.png'; import renHeavyJ from '../assets/sprites/ren_heavy.json';
import renH4aP from '../assets/sprites/ren_h4a.png'; import renH4aJ from '../assets/sprites/ren_h4a.json';
import renH4bP from '../assets/sprites/ren_h4b.png'; import renH4bJ from '../assets/sprites/ren_h4b.json';
import renH5aP from '../assets/sprites/ren_h5a.png'; import renH5aJ from '../assets/sprites/ren_h5a.json';
import renH5bP from '../assets/sprites/ren_h5b.png'; import renH5bJ from '../assets/sprites/ren_h5b.json';
import renIdleP from '../assets/sprites/ren_idle.png'; import renIdleJ from '../assets/sprites/ren_idle.json';
import renGunP from '../assets/sprites/ren_gun.png'; import renGunJ from '../assets/sprites/ren_gun.json';
import punkWP from '../assets/sprites/punk_w.png'; import punkWJ from '../assets/sprites/punk_w.json';
import copWP from '../assets/sprites/cop_w.png'; import copWJ from '../assets/sprites/cop_w.json';
import knifeWP from '../assets/sprites/knife_w.png'; import knifeWJ from '../assets/sprites/knife_w.json';
import bruteWP from '../assets/sprites/brute_w.png'; import bruteWJ from '../assets/sprites/brute_w.json';
import BG from './bgs';

export type Frame = [number, number, number, number, number, number]; // x, y, w, h, anchor x, anchor y (feet)
import kyoWalkP from '../assets/sprites/kyo_walk.png'; import kyoWalkJ from '../assets/sprites/kyo_walk.json';
import kyoIdleP from '../assets/sprites/kyo_idle.png'; import kyoIdleJ from '../assets/sprites/kyo_idle.json';
import kyoRunP from '../assets/sprites/kyo_run.png'; import kyoRunJ from '../assets/sprites/kyo_run.json';
import kyoLightP from '../assets/sprites/kyo_light.png'; import kyoLightJ from '../assets/sprites/kyo_light.json';
import kyoHeavyP from '../assets/sprites/kyo_heavy.png'; import kyoHeavyJ from '../assets/sprites/kyo_heavy.json';
import kyoH4aP from '../assets/sprites/kyo_h4a.png'; import kyoH4aJ from '../assets/sprites/kyo_h4a.json';
import kyoH4bP from '../assets/sprites/kyo_h4b.png'; import kyoH4bJ from '../assets/sprites/kyo_h4b.json';
import kyoH5aP from '../assets/sprites/kyo_h5a.png'; import kyoH5aJ from '../assets/sprites/kyo_h5a.json';
import kyoH5bP from '../assets/sprites/kyo_h5b.png'; import kyoH5bJ from '../assets/sprites/kyo_h5b.json';
import kyoMixP from '../assets/sprites/kyo_mix.png'; import kyoMixJ from '../assets/sprites/kyo_mix.json';
import kyoFinP from '../assets/sprites/kyo_fin.png'; import kyoFinJ from '../assets/sprites/kyo_fin.json';
import kyoGunP from '../assets/sprites/kyo_gun.png'; import kyoGunJ from '../assets/sprites/kyo_gun.json';
import kyoHgP from '../assets/sprites/kyo_hg.png'; import kyoHgJ from '../assets/sprites/kyo_hg.json';
import crP from '../assets/sprites/cond_react.png'; import crJ from '../assets/sprites/cond_react.json';
import crowP from '../assets/sprites/crow.png'; import crowJ from '../assets/sprites/crow.json';
import lghP from '../assets/sprites/lghost.png'; import lghJ from '../assets/sprites/lghost.json';
import droneP from '../assets/sprites/drone.png'; import droneJ from '../assets/sprites/drone.json';
import nurseP from '../assets/sprites/nurse.png'; import nurseJ from '../assets/sprites/nurse.json';
import doctorP from '../assets/sprites/doctor.png'; import doctorJ from '../assets/sprites/doctor.json';
import soldierP from '../assets/sprites/soldier.png'; import soldierJ from '../assets/sprites/soldier.json';
import hostP from '../assets/sprites/hostess.png'; import hostJ from '../assets/sprites/hostess.json';
import neckP from '../assets/sprites/hostessNeck.png'; import neckJ from '../assets/sprites/hostessNeck.json';
import cxP from '../assets/sprites/condXform.png'; import cxJ from '../assets/sprites/condXform.json';
import cdP from '../assets/sprites/condDeath.png'; import cdJ from '../assets/sprites/condDeath.json';
import caP from '../assets/sprites/cond_atk.png'; import caJ from '../assets/sprites/cond_atk.json';
import cwP from '../assets/sprites/cond_walk.png'; import cwJ from '../assets/sprites/cond_walk.json';
import inspP from '../assets/sprites/inspector.png'; import inspJ from '../assets/sprites/inspector.json';
import colP from '../assets/sprites/collector.png'; import colJ from '../assets/sprites/collector.json';
import divP from '../assets/sprites/diver.png'; import divJ from '../assets/sprites/diver.json';
import majP from '../assets/sprites/major.png'; import majJ from '../assets/sprites/major.json';
import gkP from '../assets/sprites/gatekeeper.png'; import gkJ from '../assets/sprites/gatekeeper.json';
import salaryP from '../assets/sprites/salary.png'; import salaryJ from '../assets/sprites/salary.json';
import salaryWP from '../assets/sprites/salary_w.png'; import salaryWJ from '../assets/sprites/salary_w.json';
import spitterP from '../assets/sprites/spitter.png'; import spitterJ from '../assets/sprites/spitter.json';
import spitterWP from '../assets/sprites/spitter_w.png'; import spitterWJ from '../assets/sprites/spitter_w.json';
import boss2P from '../assets/sprites/boss2.png'; import boss2J from '../assets/sprites/boss2.json';
import boss3P from '../assets/sprites/boss3.png'; import boss3J from '../assets/sprites/boss3.json';
import matronP from '../assets/sprites/matron.png'; import matronJ from '../assets/sprites/matron.json';
import kyoFxP from '../assets/sprites/kyo_fx.png'; import kyoFxJ from '../assets/sprites/kyo_fx.json';
import baronP from '../assets/sprites/baron.png'; import baronJ from '../assets/sprites/baron.json';
import abbotP from '../assets/sprites/abbot.png'; import abbotJ from '../assets/sprites/abbot.json';
import kagamiP from '../assets/sprites/kagami.png'; import kagamiJ from '../assets/sprites/kagami.json';
import foxP from '../assets/sprites/fox.png'; import foxJ from '../assets/sprites/fox.json';
// stage packs (stages 4-6): fetched from ext/ next to the page instead of inlined
import madamP from '../assets/ext/sprites/madam.png'; import madamJ from '../assets/ext/sprites/madam.json';
import dancerP from '../assets/ext/sprites/dancer.png'; import dancerJ from '../assets/ext/sprites/dancer.json';
import taikoP from '../assets/ext/sprites/taiko.png'; import taikoJ from '../assets/ext/sprites/taiko.json';
import hagP from '../assets/ext/sprites/hag.png'; import hagJ from '../assets/ext/sprites/hag.json';
import drownedP from '../assets/ext/sprites/drowned.png'; import drownedJ from '../assets/ext/sprites/drowned.json';
import workerP from '../assets/ext/sprites/worker.png'; import workerJ from '../assets/ext/sprites/worker.json';
import anchorP from '../assets/ext/sprites/anchor.png'; import anchorJ from '../assets/ext/sprites/anchor.json';
import cameraP from '../assets/ext/sprites/camera.png'; import cameraJ from '../assets/ext/sprites/camera.json';
import boomP from '../assets/ext/sprites/boom.png'; import boomJ from '../assets/ext/sprites/boom.json';
import directorP from '../assets/ext/sprites/director.png'; import directorJ from '../assets/ext/sprites/director.json';
import agentP from '../assets/ext/sprites/agent.png'; import agentJ from '../assets/ext/sprites/agent.json';
import hazmatP from '../assets/ext/sprites/hazmat.png'; import hazmatJ from '../assets/ext/sprites/hazmat.json';
import lastpassP from '../assets/ext/sprites/lastpass.png'; import lastpassJ from '../assets/ext/sprites/lastpass.json';
import passengerP from '../assets/ext/sprites/passenger.png'; import passengerJ from '../assets/ext/sprites/passenger.json';
import porterP from '../assets/ext/sprites/porter.png'; import porterJ from '../assets/ext/sprites/porter.json';
import rivalRenP from '../assets/ext/sprites/rival_ren.png'; import rivalRenJ from '../assets/ext/sprites/rival_ren.json';
import rivalKyoP from '../assets/ext/sprites/rival_kyo.png'; import rivalKyoJ from '../assets/ext/sprites/rival_kyo.json';
import baronXP from '../assets/ext/sprites/baronX.png'; import baronXJ from '../assets/ext/sprites/baronX.json';
import matronXP from '../assets/ext/sprites/matronX.png'; import matronXJ from '../assets/ext/sprites/matronX.json';
import abbotXP from '../assets/ext/sprites/abbotX.png'; import abbotXJ from '../assets/ext/sprites/abbotX.json';
import kagamiXP from '../assets/ext/sprites/kagamiX.png'; import kagamiXJ from '../assets/ext/sprites/kagamiX.json';
import madamXP from '../assets/ext/sprites/madamX.png'; import madamXJ from '../assets/ext/sprites/madamX.json';
import hagXP from '../assets/ext/sprites/hagX.png'; import hagXJ from '../assets/ext/sprites/hagX.json';
import hagFP from '../assets/ext/sprites/hagF.png'; import hagFJ from '../assets/ext/sprites/hagF.json';
import anchorXP from '../assets/ext/sprites/anchorX.png'; import anchorXJ from '../assets/ext/sprites/anchorX.json';
import anchorFP from '../assets/ext/sprites/anchorF.png'; import anchorFJ from '../assets/ext/sprites/anchorF.json';
import directorXP from '../assets/ext/sprites/directorX.png'; import directorXJ from '../assets/ext/sprites/directorX.json';
import directorFP from '../assets/ext/sprites/directorF.png'; import directorFJ from '../assets/ext/sprites/directorF.json';
import lastpassXP from '../assets/ext/sprites/lastpassX.png'; import lastpassXJ from '../assets/ext/sprites/lastpassX.json';
import lastpassFP from '../assets/ext/sprites/lastpassF.png'; import lastpassFJ from '../assets/ext/sprites/lastpassF.json';
import foxXP from '../assets/ext/sprites/foxX.png'; import foxXJ from '../assets/ext/sprites/foxX.json';
import foxFP from '../assets/ext/sprites/foxF.png'; import foxFJ from '../assets/ext/sprites/foxF.json';
import baronFP from '../assets/ext/sprites/baronF.png'; import baronFJ from '../assets/ext/sprites/baronF.json';
import matronFP from '../assets/ext/sprites/matronF.png'; import matronFJ from '../assets/ext/sprites/matronF.json';
import abbotFP from '../assets/ext/sprites/abbotF.png'; import abbotFJ from '../assets/ext/sprites/abbotF.json';
import kagamiFP from '../assets/ext/sprites/kagamiF.png'; import kagamiFJ from '../assets/ext/sprites/kagamiF.json';
import madamFP from '../assets/ext/sprites/madamF.png'; import madamFJ from '../assets/ext/sprites/madamF.json';
import condFP from '../assets/ext/sprites/condF.png'; import condFJ from '../assets/ext/sprites/condF.json';
import matronWP from '../assets/ext/sprites/matronW.png'; import matronWJ from '../assets/ext/sprites/matronW.json';
import baronWP from '../assets/ext/sprites/baronW.png'; import baronWJ from '../assets/ext/sprites/baronW.json';
import abbotWP from '../assets/ext/sprites/abbotW.png'; import abbotWJ from '../assets/ext/sprites/abbotW.json';
import kagamiWP from '../assets/ext/sprites/kagamiW.png'; import kagamiWJ from '../assets/ext/sprites/kagamiW.json';
import madamWP from '../assets/ext/sprites/madamW.png'; import madamWJ from '../assets/ext/sprites/madamW.json';
import hagWP from '../assets/ext/sprites/hagW.png'; import hagWJ from '../assets/ext/sprites/hagW.json';
import lastpassWP from '../assets/ext/sprites/lastpassW.png'; import lastpassWJ from '../assets/ext/sprites/lastpassW.json';
import directorWP from '../assets/ext/sprites/directorW.png'; import directorWJ from '../assets/ext/sprites/directorW.json';
import anchorWP from '../assets/ext/sprites/anchorW.png'; import anchorWJ from '../assets/ext/sprites/anchorW.json';
import foxWP from '../assets/ext/sprites/foxW.png'; import foxWJ from '../assets/ext/sprites/foxW.json';
import renKillP from '../assets/ext/sprites/renKill.png'; import renKillJ from '../assets/ext/sprites/renKill.json';
import kyoKillP from '../assets/ext/sprites/kyoKill.png'; import kyoKillJ from '../assets/ext/sprites/kyoKill.json';
import copDownP from '../assets/ext/sprites/copDown.png'; import copDownJ from '../assets/ext/sprites/copDown.json';
import stompRP from '../assets/ext/sprites/stompR.png'; import stompRJ from '../assets/ext/sprites/stompR.json';
import renWinP from '../assets/ext/sprites/renWin.png'; import renWinJ from '../assets/ext/sprites/renWin.json';
import kyoWinP from '../assets/ext/sprites/kyoWin.png'; import kyoWinJ from '../assets/ext/sprites/kyoWin.json';
import renK6aP from '../assets/ext/sprites/ren_k6a.png'; import renK6aJ from '../assets/ext/sprites/ren_k6a.json';
import renK6bP from '../assets/ext/sprites/ren_k6b.png'; import renK6bJ from '../assets/ext/sprites/ren_k6b.json';
export interface Atlas { img: HTMLImageElement; frames: Frame[]; faceRight: boolean }

const img = (src: string) => { const i = new Image(); i.src = src; return i; };
const atlas = (p: string, j: { frames: number[][] }, faceRight: boolean): Atlas => ({ img: img(p), frames: j.frames as Frame[], faceRight });

export const A = {
  renK6b: atlas(renK6bP, renK6bJ, true),
  renK6a: atlas(renK6aP, renK6aJ, true),
  stompR: atlas(stompRP, stompRJ, false),
  kyoWin: atlas(kyoWinP, kyoWinJ, true),
  renWin: atlas(renWinP, renWinJ, true),
  copDown: atlas(copDownP, copDownJ, false),
  kyoKill: atlas(kyoKillP, kyoKillJ, true),
  renKill: atlas(renKillP, renKillJ, true),
  foxW: atlas(foxWP, foxWJ, true),
  anchorW: atlas(anchorWP, anchorWJ, true),
  directorW: atlas(directorWP, directorWJ, true),
  lastpassW: atlas(lastpassWP, lastpassWJ, true),
  hagW: atlas(hagWP, hagWJ, true),
  madamW: atlas(madamWP, madamWJ, true),
  kagamiW: atlas(kagamiWP, kagamiWJ, true),
  abbotW: atlas(abbotWP, abbotWJ, true),
  baronW: atlas(baronWP, baronWJ, true),
  matronW: atlas(matronWP, matronWJ, true),
  condF: atlas(condFP, condFJ, false),
  madamF: atlas(madamFP, madamFJ, true),
  kagamiF: atlas(kagamiFP, kagamiFJ, true),
  abbotF: atlas(abbotFP, abbotFJ, true),
  matronF: atlas(matronFP, matronFJ, true),
  baronF: atlas(baronFP, baronFJ, true),
  foxF: atlas(foxFP, foxFJ, true),
  foxX: atlas(foxXP, foxXJ, true),
  lastpassF: atlas(lastpassFP, lastpassFJ, true),
  lastpassX: atlas(lastpassXP, lastpassXJ, true),
  directorF: atlas(directorFP, directorFJ, true),
  directorX: atlas(directorXP, directorXJ, true),
  anchorF: atlas(anchorFP, anchorFJ, false),
  anchorX: atlas(anchorXP, anchorXJ, false),
  hagF: atlas(hagFP, hagFJ, true),
  hagX: atlas(hagXP, hagXJ, true),
  madamX: atlas(madamXP, madamXJ, true),
  kagamiX: atlas(kagamiXP, kagamiXJ, true),
  abbotX: atlas(abbotXP, abbotXJ, true),
  matronX: atlas(matronXP, matronXJ, true),
  baronX: atlas(baronXP, baronXJ, true),
  madam: atlas(madamP, madamJ, false),
  dancer: atlas(dancerP, dancerJ, false),
  taiko: atlas(taikoP, taikoJ, false),
  hag: atlas(hagP, hagJ, false),
  drowned: atlas(drownedP, drownedJ, false),
  worker: atlas(workerP, workerJ, false),
  anchor: atlas(anchorP, anchorJ, false),
  camera: atlas(cameraP, cameraJ, false),
  boom: atlas(boomP, boomJ, false),
  director: atlas(directorP, directorJ, false),
  agent: atlas(agentP, agentJ, false),
  hazmat: atlas(hazmatP, hazmatJ, false),
  lastpass: atlas(lastpassP, lastpassJ, false),
  passenger: atlas(passengerP, passengerJ, false),
  porter: atlas(porterP, porterJ, false),
  rivalRen: atlas(rivalRenP, rivalRenJ, true),
  rivalKyo: atlas(rivalKyoP, rivalKyoJ, true),
  fox: atlas(foxP, foxJ, false),
  kagami: atlas(kagamiP, kagamiJ, false),
  abbot: atlas(abbotP, abbotJ, false),
  baron: atlas(baronP, baronJ, false),
  kyoFx: atlas(kyoFxP, kyoFxJ, true),
  matron: atlas(matronP, matronJ, false),
  boss3: atlas(boss3P, boss3J, false),
  boss2: atlas(boss2P, boss2J, false),
  renMove: atlas(renMoveP, renMoveJ, true),
  renAtk: atlas(renAtkP, renAtkJ, true),
  renHg: atlas(renHgP, renHgJ, true),
  punk: atlas(punkP, punkJ, false),
  brute: atlas(bruteP, bruteJ, false),
  knife: atlas(knifeP, knifeJ, false),
  cop: atlas(copP, copJ, false),
  boss: atlas(bossP, bossJ, false),
  props: atlas(propsP, propsJ, true),
  renWalk: atlas(renWalkP, renWalkJ, true),
  renRun: atlas(renRunP, renRunJ, true),
  renLight: atlas(renLightP, renLightJ, true),
  renHeavy: atlas(renHeavyP, renHeavyJ, true),
  renH4a: atlas(renH4aP, renH4aJ, true),
  renH4b: atlas(renH4bP, renH4bJ, true),
  renH5a: atlas(renH5aP, renH5aJ, true),
  renH5b: atlas(renH5bP, renH5bJ, true),
  renMix: atlas(renMixP, renMixJ, true),
  renFin: atlas(renFinP, renFinJ, true),
  bruteX: atlas(bruteXP, bruteXJ, false),
  bruteFin: atlas(bruteFinP, bruteFinJ, false),
  zombA: atlas(zombAP, zombAJ, false),
  zombB: atlas(zombBP, zombBJ, false),
  renIdle: atlas(renIdleP, renIdleJ, true),
  renGun: atlas(renGunP, renGunJ, true),
  punkW: atlas(punkWP, punkWJ, false),
  copW: atlas(copWP, copWJ, false),
  knifeW: atlas(knifeWP, knifeWJ, false),
  bruteW: atlas(bruteWP, bruteWJ, false),
  inspector: atlas(inspP, inspJ, false), collector: atlas(colP, colJ, false), diver: atlas(divP, divJ, false), major: atlas(majP, majJ, false), gatekeeper: atlas(gkP, gkJ, false), condWalk: atlas(cwP, cwJ, false), condAtk: atlas(caP, caJ, false), condReact: atlas(crP, crJ, false), condXform: atlas(cxP, cxJ, false), crow: atlas(crowP, crowJ, false), lantern: atlas(lghP, lghJ, false), drone: atlas(droneP, droneJ, false), hostess: atlas(hostP, hostJ, false), nurse: atlas(nurseP, nurseJ, false), doctor: atlas(doctorP, doctorJ, false), soldier: atlas(soldierP, soldierJ, false), hostessNeck: atlas(neckP, neckJ, false), condDeath: atlas(cdP, cdJ, false), salary: atlas(salaryP, salaryJ, false), salaryW: atlas(salaryWP, salaryWJ, false), spitter: atlas(spitterP, spitterJ, false), spitterW: atlas(spitterWP, spitterWJ, false),
  kyoWalk: atlas(kyoWalkP, kyoWalkJ, true),
  kyoIdle: atlas(kyoIdleP, kyoIdleJ, true),
  kyoRun: atlas(kyoRunP, kyoRunJ, true),
  kyoLight: atlas(kyoLightP, kyoLightJ, true),
  kyoHeavy: atlas(kyoHeavyP, kyoHeavyJ, true),
  kyoH4a: atlas(kyoH4aP, kyoH4aJ, true),
  kyoH4b: atlas(kyoH4bP, kyoH4bJ, true),
  kyoH5a: atlas(kyoH5aP, kyoH5aJ, true),
  kyoH5b: atlas(kyoH5bP, kyoH5bJ, true),
  kyoMix: atlas(kyoMixP, kyoMixJ, true),
  kyoFin: atlas(kyoFinP, kyoFinJ, true),
  kyoGun: atlas(kyoGunP, kyoGunJ, true),
  kyoHg: atlas(kyoHgP, kyoHgJ, true),
};
export const PACK: Atlas[] = [A.madam, A.dancer, A.taiko, A.hag, A.drowned, A.worker, A.anchor, A.camera, A.boom, A.director, A.agent, A.hazmat, A.lastpass, A.passenger, A.porter, A.rivalRen, A.rivalKyo];
export const IMG: Record<string, HTMLImageElement> = {};
for (const [k, v] of Object.entries(BG as Record<string, string>)) IMG[k] = img(v);

export function ready(): Promise<void> {
  // stage-pack pictures (ext/, stages 4-6) keep loading in the background; the stage card waits for them (stageReady)
  const all = [...Object.values(A).map((a) => a.img), ...Object.values(IMG)].filter((i) => !/(^|\/)ext\//.test(i.getAttribute('src') || ''));
  return Promise.all(all.map((i) => (i.complete && i.naturalWidth ? Promise.resolve() : new Promise<void>((r) => { i.onload = () => r(); i.onerror = () => r(); })))).then(() => undefined);
}

// Draw one frame with its feet at (x, y). flip = mirror horizontally. sc = extra scale.
export function drawFrame(c: CanvasRenderingContext2D, a: Atlas, i: number, x: number, y: number, faceRight: boolean, sc = 1, rot = 0) {
  const f = a.frames[i]; if (!f) return;
  const flip = faceRight !== a.faceRight;
  c.save(); c.translate(x, y);
  if (rot) { c.translate(0, -f[5] * sc * 0.5); c.rotate(flip ? -rot : rot); c.translate(0, f[5] * sc * 0.5); }
  if (flip) c.scale(-1, 1);
  c.drawImage(a.img, f[0], f[1], f[2], f[3], -f[4] * sc, -f[5] * sc, f[2] * sc, f[3] * sc);
  c.restore();
}

// where a strike lands on a frame: the furthest-forward opaque pixel (the fist or the foot), relative to the feet anchor,
// with forward always +x. mode 'top' = the highest point in front of the body, 'low' = furthest forward near the floor.
const tipCache = new Map<string, [number, number] | null>();
let tipCv: HTMLCanvasElement | null = null;
export function tipOf(a: Atlas, i: number, mode: 'fwd' | 'top' | 'low' | 'punch' = 'fwd'): [number, number] | null {
  const f = a.frames[i]; if (!f || !a.img.complete || !a.img.naturalWidth) return null;
  const key = a.img.src.length + ':' + a.img.src.slice(-40) + ':' + i + ':' + mode; if (tipCache.has(key)) return tipCache.get(key)!;
  try {
    if (!tipCv) tipCv = document.createElement('canvas');
    tipCv.width = f[2]; tipCv.height = f[3]; const c = tipCv.getContext('2d', { willReadFrequently: true } as any) as CanvasRenderingContext2D;
    c.clearRect(0, 0, f[2], f[3]); c.drawImage(a.img, f[0], f[1], f[2], f[3], 0, 0, f[2], f[3]);
    const d = c.getImageData(0, 0, f[2], f[3]).data, w = f[2], h = f[3], fw = a.faceRight ? 1 : -1;
    let best = -1e9, bx = 0, by = 0;
    for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) {
      if (d[(y * w + x) * 4 + 3] < 140) continue;
      const fx = (x - f[4]) * fw, fy = y - f[5];
      let sc: number;
      if (mode === 'top') { if (fx < 6) continue; sc = -fy + fx * 0.25; }
      else if (mode === 'punch') { if (fy > -80) continue; sc = fx; }
      else if (mode === 'low') { if (fy < -h * 0.4) continue; sc = fx; }
      else { if (fy > -40) continue; sc = fx; }   // ignore the trailing foot on the floor
      if (sc > best) { best = sc; bx = fx; by = fy; }
    }
    const r: [number, number] | null = best > -1e9 ? [bx, by] : null; tipCache.set(key, r); return r;
  } catch { tipCache.set(key, null); return null; }
}

// true once every picture a room needs has arrived (stage packs stream in after boot)
export function imgsReady(names: string[], atlases: Atlas[] = []): boolean {
  return names.every((n) => !IMG[n] || IMG[n].complete) && atlases.every((a) => a.img.complete);
}
