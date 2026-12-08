// Two fighters share every move: picking Kyoko swaps Ren's sprite sheets for hers (same frame layout, frame for frame).
import { A, Atlas } from './assets';
const KEYS = ['renWalk', 'renRun', 'renLight', 'renHeavy', 'renMix', 'renFin', 'renIdle', 'renGun', 'renHg', 'renMove', 'renAtk', 'renH4a', 'renH4b', 'renH5a', 'renH5b', 'renK6a', 'renK6b'] as const;
const KYO: Partial<Record<typeof KEYS[number], keyof typeof A>> = { renWalk: 'kyoWalk', renRun: 'kyoRun', renLight: 'kyoLight', renHeavy: 'kyoHeavy', renMix: 'kyoMix', renFin: 'kyoFin', renIdle: 'kyoIdle', renGun: 'kyoGun', renHg: 'kyoHg', renMove: 'kyoIdle', renAtk: 'kyoHeavy', renH4a: 'kyoH4a', renH4b: 'kyoH4b', renH5a: 'kyoH5a', renH5b: 'kyoH5b' };
const REN: Record<string, Atlas> = {};
export const HERO = { id: 'ren' as 'ren' | 'kyoko', name: 'REN ASAGIRI', face: 'ui_ren_face' };
export function setHero(id: 'ren' | 'kyoko') {
  const a = A as unknown as Record<string, Atlas>;
  if (!REN.renWalk) for (const k of KEYS) REN[k] = a[k];
  for (const k of KEYS) a[k] = REN[k];
  HERO.id = id; HERO.name = id === 'kyoko' ? 'KYOKO SHIBA' : 'REN ASAGIRI'; HERO.face = id === 'kyoko' ? 'ui_kyo_face' : 'ui_ren_face';
  if (id === 'kyoko') for (const k of KEYS) { const src = a[KYO[k] as string]; if (src && src.frames.length >= 8) a[k] = src; }
}

// the fighter's own idle sheet whichever hero is active (character select draws both)
export function idleOf(id: 'ren' | 'kyoko'): Atlas { const a = A as unknown as Record<string, Atlas>; return id === 'kyoko' ? a.kyoIdle : (REN.renIdle || a.renIdle); }

// a fighter's own sheet whichever hero is active: Ren's finisher sheet, Kyoko's fx sheet (the select screen's pick poses)
export function pickSheet(id: 'ren' | 'kyoko'): Atlas { const a = A as unknown as Record<string, Atlas>; return id === 'kyoko' ? a.kyoFx : (REN.renFin || a.renFin); }
