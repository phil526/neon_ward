// Stage 1: LAST TRAIN TO KUROZAKI. Rooms run left to right only; every exit is ahead of the player.
export type EType = 'punk' | 'brute' | 'knife' | 'cop' | 'boss' | 'salary' | 'spitter' | 'inspector' | 'collector' | 'diver' | 'major' | 'gatekeeper' | 'crow' | 'lantern' | 'drone' | 'hostess' | 'nurse' | 'doctor' | 'soldier' | 'dancer' | 'taiko' | 'drowned' | 'worker' | 'camera' | 'boom' | 'agent' | 'hazmat' | 'passenger' | 'porter' | 'rival';
export interface Spawn { type: EType; side: 'L' | 'R' | 'T'; z?: number; delay?: number; name?: string; gun?: boolean }
export interface Wave { at: number; spawns: Spawn[] }
export interface PropDef { kind: 'crate' | 'boxes' | 'drum'; x: number; z: number; item?: 'rifle' | 'pistol' | 'bento' | 'coffee' }
export interface Lamp { x: number; y: number; r: number; col: [number, number, number]; flick?: number; pool?: boolean }
export interface Room {
  id: string; title: string; bg: string[]; bgFallback: [string, string];
  width: number; floorTop: number; floorBot: number;
  dark: number;                       // 0..1 how dark the room is outside the lights
  tint: [number, number, number];     // colour of the darkness
  lamps: Lamp[];
  sweep?: { y0: number; y1: number; col: [number, number, number]; every: number };   // tunnel lights rushing past the windows
  blackout?: boolean; roof?: boolean; demon?: number;   // demon = x where the red glow starts
  poles?: number[];
  mirror?: 'odd' | 'even';
  split?: number;                     // roof: screen y where the moving tunnel ends and the train roof starts            // which repeats of the picture are drawn mirrored                   // foreground poles (world x)
  waves: Wave[]; props: PropDef[];
  exit: { kind: 'stairs' | 'door' | 'ladder' | 'hatch' | 'boss'; label: string };
  ceiling?: number;                   // highest a launched body can fly (px above the floor)
  shake?: number;                     // the train rocking
  train?: boolean;                    // carriage: see-through windows, straps, rolling cans, passing trains
  out?: [number, number, number];     // seconds in the tunnel, seconds out over the ward, phase
  stage?: 'ren' | 'kyo';              // which fighter's stage this room belongs to (default Ren's)
  stageName?: string;
  act?: number;                       // stage number for that fighter (1 when left out)
  boss?: string;                      // which boss fights in this room (skin key in game.ts)
  rain?: boolean;                     // outdoors: rain streaks in front, ripples on the floor
  wet?: boolean;                      // splashes under running feet
  steam?: number[];                   // world x of vents / grates that breathe steam
  lift?: boolean;                     // v49 Dead Air freight lift: waves come in at each floor (src/lift.ts)
}

const tube = (x: number, flick = 0): Lamp => ({ x, y: 120, r: 230, col: [190, 255, 225], flick, pool: true });
// the carriage plate: tubes at these x in one 1083 px picture; the second picture is mirrored
const CAR_T = [188, 514, 769, 957];
const carTubes = (f: Record<number, number> = {}, col?: [number, number, number]): Lamp[] => CAR_T.flatMap((x, i) => [x, 2166 - x].map((X) => ({ x: X, y: 62, r: 230, col: col || [190, 255, 225] as [number, number, number], flick: f[i] || 0, pool: true })));
// the same lamp in both copies of a mirrored 2166 px room
const both = (xs: number[], y: number, r: number, col: [number, number, number], flick = 0): Lamp[] => xs.flatMap((x) => [x, 2166 - x].map((X) => ({ x: X, y, r, col, flick })));
const red = (x: number, y = 140, r = 260): Lamp => ({ x, y, r, col: [255, 40, 50] });

export const ROOMS: Room[] = [
  {
    id: 'street', title: 'KUROZAKI LINE ENTRANCE', bg: ['bg_street'], bgFallback: ['#1a1030', '#3a1a30'], rain: true, wet: true, steam: [150, 700],
    width: 1083, floorTop: 372, floorBot: 530, dark: 0.32, tint: [12, 6, 28],
    lamps: [{ x: 343, y: 30, r: 330, col: [255, 170, 80] }, { x: 281, y: 281, r: 150, col: [220, 230, 255] },
      red(570, 257, 150), red(664, 231, 150), red(744, 228, 150), { x: 933, y: 178, r: 280, col: [120, 255, 160], flick: 0.15 }],
    demon: 980,
    waves: [
      { at: 0, spawns: [{ type: 'punk', side: 'R', name: 'SPIKE' }, { type: 'punk', side: 'R', delay: 0.7, name: 'RAZOR' }, { type: 'cop', side: 'R', delay: 1.6, name: 'WARDEN', gun: true }] },
      { at: 300, spawns: [{ type: 'punk', side: 'R', name: 'JINX' }, { type: 'cop', side: 'R', delay: 0.5, name: 'WARDEN' }, { type: 'punk', side: 'L', delay: 1.4, name: 'SKAB' }, { type: 'punk', side: 'R', delay: 2.2, name: 'VEX' }] },
    ],
    props: [{ kind: 'boxes', x: 520, z: 75, item: 'coffee' }, { kind: 'crate', x: 860, z: 35, item: 'bento' }],
    exit: { kind: 'stairs', label: 'DOWN TO THE PLATFORM' },
  },
  {
    id: 'platform', title: 'KUROZAKI PLATFORM', bg: ['bg_platform'], bgFallback: ['#101828', '#2a1020'], steam: [500, 1650],
    width: 2166, floorTop: 384, floorBot: 532, dark: 0.4, tint: [6, 10, 22], mirror: 'even',
    // tile 1 is the picture mirrored (x = 1083 - px), tile 2 as drawn (x = 1083 + px)
    lamps: [{ ...tube(943), y: 74 }, { ...tube(373, 0.5), y: 74 }, { ...tube(1223), y: 74 }, { ...tube(1793, 0.6), y: 74 }, red(122, 194, 240), red(2044, 194, 240),
      { x: 345, y: 261, r: 160, col: [80, 170, 255] }, { x: 1821, y: 261, r: 160, col: [80, 170, 255] }],
    poles: [1083],
    waves: [
      { at: 250, spawns: [{ type: 'cop', side: 'R', name: 'WARDEN' }, { type: 'cop', side: 'R', delay: 0.4, name: 'WARDEN', gun: true }, { type: 'punk', side: 'L', delay: 1, name: 'GRIT' }] },
      { at: 900, spawns: [{ type: 'punk', side: 'R', name: 'RAZOR' }, { type: 'punk', side: 'R', delay: 0.3, name: 'JINX' }, { type: 'brute', side: 'R', delay: 1.2, name: 'GOLEM' }, { type: 'punk', side: 'L', delay: 2, name: 'SKAB' }] },
      { at: 1500, spawns: [{ type: 'knife', side: 'R', name: 'HOLLOW' }, { type: 'cop', side: 'R', delay: 0.6, name: 'WARDEN', gun: true }, { type: 'punk', side: 'L', delay: 1, name: 'VEX' }, { type: 'punk', side: 'R', delay: 1.8, name: 'SPIKE' }, { type: 'salary', side: 'R', delay: 2.4, name: 'SALARYMAN' }, { type: 'salary', side: 'R', delay: 2.7, name: 'SALARYMAN' }] },
    ],
    props: [{ kind: 'drum', x: 700, z: 80 }, { kind: 'crate', x: 1240, z: 30, item: 'pistol' }, { kind: 'boxes', x: 1760, z: 60, item: 'bento' }],
    exit: { kind: 'door', label: 'BOARD THE LAST TRAIN' },
  },
  {
    id: 'car1', title: 'CAR 1', bg: ['bg_car', 'bg_car'], bgFallback: ['#1a0e10', '#3a1818'],
    width: 2166, floorTop: 392, floorBot: 532, dark: 0.36, tint: [14, 6, 8], shake: 1, ceiling: 300, train: true, out: [15, 9, 3],
    lamps: carTubes({ 2: 0.6 }),
    sweep: { y0: 190, y1: 300, col: [255, 150, 60], every: 1.6 },
    poles: [540, 1626],
    waves: [
      { at: 200, spawns: [{ type: 'punk', side: 'R', name: 'SPIKE' }, { type: 'punk', side: 'R', delay: 0.2, name: 'RAZOR' }, { type: 'punk', side: 'L', delay: 0.6, name: 'GRIT' }, { type: 'punk', side: 'R', delay: 1.4, name: 'JINX' }, { type: 'salary', side: 'R', delay: 1.8, name: 'SALARYMAN' }, { type: 'salary', side: 'L', delay: 2.0, name: 'SALARYMAN' }, { type: 'salary', side: 'R', delay: 2.3, name: 'SALARYMAN' }] },
      { at: 900, spawns: [{ type: 'brute', side: 'R', name: 'GOLEM' }, { type: 'punk', side: 'R', delay: 0.5, name: 'SKAB' }, { type: 'knife', side: 'L', delay: 1.2, name: 'HOLLOW' }, { type: 'punk', side: 'R', delay: 2.4, name: 'VEX' }] },
      { at: 1500, spawns: [{ type: 'punk', side: 'R', name: 'RAZOR' }, { type: 'punk', side: 'R', delay: 0.3, name: 'SPIKE' }, { type: 'cop', side: 'R', delay: 0.8, name: 'WARDEN', gun: true }, { type: 'punk', side: 'L', delay: 1.2, name: 'GRIT' }, { type: 'brute', side: 'R', delay: 2.6, name: 'BULWARK' }, { type: 'spitter', side: 'R', delay: 1.6, name: 'BLOATER' }] },
    ],
    props: [{ kind: 'crate', x: 620, z: 40, item: 'pistol' }, { kind: 'drum', x: 1120, z: 70 }, { kind: 'boxes', x: 1380, z: 20, item: 'coffee' }, { kind: 'boxes', x: 1960, z: 75, item: 'bento' }],
    exit: { kind: 'door', label: 'KICK THROUGH TO CAR 2' },
  },
  {
    id: 'car2', title: 'CAR 2 - BLACKOUT', bg: ['bg_car2', 'bg_car2'], bgFallback: ['#080610', '#200810'],
    width: 2166, floorTop: 392, floorBot: 532, dark: 0.72, tint: [4, 2, 10], blackout: true, shake: 1, ceiling: 300, train: true,
    lamps: [...[490, 586, 1580, 1676].map((x) => ({ x, y: 114, r: 210, col: [255, 50, 50] as [number, number, number], flick: 0.08 })), { ...carTubes()[2], flick: 0.93 }, { ...carTubes()[5], flick: 0.93 }],
    sweep: { y0: 190, y1: 300, col: [255, 160, 80], every: 2.2 },
    poles: [540, 1626],
    waves: [
      { at: 250, spawns: [{ type: 'knife', side: 'R', name: 'HOLLOW' }, { type: 'knife', side: 'L', delay: 0.6, name: 'WISP' }, { type: 'punk', side: 'R', delay: 1, name: 'VEX' }] },
      { at: 1000, spawns: [{ type: 'cop', side: 'R', name: 'WARDEN', gun: true }, { type: 'cop', side: 'R', delay: 0.4, name: 'WARDEN', gun: true }, { type: 'punk', side: 'L', delay: 0.8, name: 'GRIT' }, { type: 'brute', side: 'R', delay: 1.8, name: 'GOLEM' }, { type: 'spitter', side: 'L', delay: 2.6, name: 'BLOATER' }] },
      // the mid-boss: the possessed ticket inspector walks the length of the dark car, then his passengers join in
      { at: 1600, spawns: [{ type: 'inspector', side: 'R', name: 'THE INSPECTOR' }, { type: 'punk', side: 'L', delay: 5, name: 'JINX' }, { type: 'knife', side: 'R', delay: 9, name: 'WISP' }, { type: 'punk', side: 'L', delay: 13, name: 'RAZOR' }] },
    ],
    props: [{ kind: 'crate', x: 860, z: 40, item: 'pistol' }, { kind: 'drum', x: 1300, z: 70 }, { kind: 'crate', x: 1820, z: 60, item: 'pistol' }],
    exit: { kind: 'ladder', label: 'UP THE LADDER TO THE ROOF' },
  },
  {
    id: 'roof', title: 'THE ROOF', bg: ['bg_roof'], bgFallback: ['#06040a', '#1a0a14'],
    width: 2400, floorTop: 400, floorBot: 494, dark: 0.45, tint: [6, 4, 12], roof: true, shake: 2, split: 386,
    lamps: [],
    sweep: { y0: 0, y1: 540, col: [255, 160, 70], every: 0.9 },
    waves: [
      { at: 200, spawns: [{ type: 'punk', side: 'R', name: 'CROWBAIT' }, { type: 'punk', side: 'L', delay: 1, name: 'SKAB' }] },
      { at: 1000, spawns: [{ type: 'knife', side: 'R', name: 'WISP' }, { type: 'punk', side: 'R', delay: 0.5, name: 'JINX' }, { type: 'brute', side: 'L', delay: 1.4, name: 'BULWARK' }, { type: 'salary', side: 'R', delay: 2.0, name: 'SALARYMAN' }, { type: 'salary', side: 'R', delay: 2.2, name: 'SALARYMAN' }] },
      { at: 1700, spawns: [{ type: 'punk', side: 'R', name: 'RAZOR' }, { type: 'punk', side: 'R', delay: 0.4, name: 'SPIKE' }, { type: 'cop', side: 'L', delay: 0.9, name: 'WARDEN', gun: true }] },
    ],
    props: [{ kind: 'boxes', x: 1400, z: 50, item: 'coffee' }],
    exit: { kind: 'hatch', label: 'DROP THROUGH THE HATCH' },
  },
  {
    id: 'car4', title: 'CAR 4 - THE NEST', bg: ['bg_car4', 'bg_car4'], bgFallback: ['#200608', '#400a10'],
    width: 2166, floorTop: 392, floorBot: 532, dark: 0.5, tint: [22, 2, 6], shake: 1, ceiling: 300, demon: 0, train: true, out: [10, 10, 0],
    lamps: [{ x: 518, y: 62, r: 230, col: [200, 255, 220], flick: 0.4, pool: true }, { x: 1648, y: 62, r: 230, col: [200, 255, 220], flick: 0.5, pool: true },
      ...[490, 586, 1580, 1676].map((x) => ({ x, y: 114, r: 200, col: [255, 40, 40] as [number, number, number] })), red(270, 260, 220), red(1896, 260, 220)],
    sweep: { y0: 190, y1: 300, col: [255, 90, 50], every: 1.8 },
    poles: [540, 1626],
    waves: [
      { at: 200, spawns: [{ type: 'brute', side: 'R', name: 'GOLEM' }, { type: 'knife', side: 'R', delay: 0.4, name: 'HOLLOW' }, { type: 'punk', side: 'L', delay: 1, name: 'GRIT' }] },
      { at: 900, spawns: [{ type: 'knife', side: 'R', name: 'WISP' }, { type: 'knife', side: 'L', delay: 0.4, name: 'HOLLOW' }, { type: 'cop', side: 'R', delay: 1, name: 'WARDEN', gun: true }, { type: 'punk', side: 'R', delay: 1.6, name: 'VEX' }, { type: 'spitter', side: 'R', delay: 2.0, name: 'BLOATER' }, { type: 'spitter', side: 'L', delay: 3.0, name: 'BLOATER' }] },
      { at: 1550, spawns: [{ type: 'brute', side: 'R', name: 'BULWARK' }, { type: 'brute', side: 'L', delay: 1, name: 'GOLEM' }, { type: 'punk', side: 'R', delay: 1.6, name: 'SPIKE' }, { type: 'punk', side: 'R', delay: 2.2, name: 'RAZOR' }] },
    ],
    props: [{ kind: 'crate', x: 520, z: 50, item: 'pistol' }, { kind: 'boxes', x: 1250, z: 70, item: 'bento' }, { kind: 'drum', x: 1450, z: 30 }, { kind: 'crate', x: 1900, z: 40, item: 'pistol' }],
    exit: { kind: 'door', label: 'THE DRIVER\'S CAB' },
  },
  {
    id: 'cab', title: 'THE CONDUCTOR', bg: ['bg_cab'], bgFallback: ['#200408', '#500a10'],
    width: 1083, floorTop: 382, floorBot: 532, dark: 0.4, tint: [26, 2, 6], shake: 2, ceiling: 300, demon: 0,
    lamps: [{ x: 367, y: 64, r: 230, col: [200, 255, 220], flick: 0.3, pool: true }, red(100, 114, 200), red(658, 106, 200), red(805, 102, 200), red(941, 78, 220),
      { x: 873, y: 213, r: 260, col: [255, 240, 200] }, { x: 650, y: 190, r: 120, col: [255, 170, 60], flick: 0.6 }],
    sweep: { y0: 190, y1: 300, col: [255, 60, 60], every: 1.4 },
    poles: [],
    waves: [{ at: 0, spawns: [{ type: 'boss', side: 'R', name: 'THE CONDUCTOR' }] }],
    props: [{ kind: 'drum', x: 200, z: 75 }, { kind: 'boxes', x: 880, z: 70, item: 'bento' }],
    exit: { kind: 'boss', label: '' },
  },
  // ---------------- Kyoko's stage: QUARANTINE LINE (the overrun Shinsen side of the ward) ----------------
  {
    id: 'k_check', stage: 'kyo', title: 'QUARANTINE LINE - SHINSEN GATE', bg: ['bg_k_check'], bgFallback: ['#101420', '#2a1a20'], rain: true, wet: true, steam: [400, 1500],
    width: 2166, floorTop: 380, floorBot: 532, dark: 0.34, tint: [10, 8, 20], mirror: 'odd',
    lamps: [{ x: 300, y: 60, r: 340, col: [230, 240, 255], flick: 0.05 }, { x: 1300, y: 60, r: 340, col: [230, 240, 255] }, red(820, 300, 220), red(1700, 300, 220), { x: 1950, y: 330, r: 260, col: [255, 140, 50], flick: 0.3 }],
    demon: 1900,
    waves: [
      { at: 150, spawns: [{ type: 'cop', side: 'R', name: 'SOLDIER', gun: true }, { type: 'punk', side: 'R', delay: 0.5, name: 'RIOTER' }, { type: 'punk', side: 'L', delay: 1.2, name: 'RIOTER' }] },
      { at: 800, spawns: [{ type: 'salary', side: 'R', name: 'COMMUTER' }, { type: 'salary', side: 'R', delay: 0.3, name: 'COMMUTER' }, { type: 'salary', side: 'L', delay: 0.6, name: 'COMMUTER' }, { type: 'cop', side: 'R', delay: 1.4, name: 'SOLDIER' }, { type: 'knife', side: 'R', delay: 2.2, name: 'LOOTER' }] },
      { at: 1450, spawns: [{ type: 'brute', side: 'R', name: 'RIOT GIANT' }, { type: 'punk', side: 'R', delay: 0.6, name: 'RIOTER' }, { type: 'spitter', side: 'L', delay: 1.4, name: 'BLOATER' }, { type: 'cop', side: 'R', delay: 2, name: 'SOLDIER', gun: true }] },
    ],
    props: [{ kind: 'drum', x: 600, z: 70 }, { kind: 'crate', x: 1100, z: 35, item: 'pistol' }, { kind: 'boxes', x: 1600, z: 70, item: 'coffee' }],
    exit: { kind: 'door', label: 'INTO THE MARKET' },
  },
  {
    id: 'k_market', stage: 'kyo', title: 'SHINSEN COVERED MARKET', bg: ['bg_k_market'], bgFallback: ['#1a0c10', '#3a1820'],
    width: 2166, floorTop: 398, floorBot: 532, dark: 0.38, tint: [16, 6, 10], mirror: 'odd',
    lamps: [{ x: 198, y: 190, r: 180, col: [255, 70, 50], flick: 0.2 }, { x: 1968, y: 190, r: 180, col: [255, 70, 50], flick: 0.2 }, { x: 333, y: 190, r: 180, col: [255, 200, 120] }, { x: 1833, y: 190, r: 180, col: [255, 200, 120] }, { x: 705, y: 190, r: 180, col: [255, 70, 50] }, { x: 1461, y: 190, r: 180, col: [255, 70, 50] }, { x: 871, y: 190, r: 180, col: [255, 200, 120], flick: 0.5 }, { x: 1295, y: 190, r: 180, col: [255, 200, 120], flick: 0.5 }, { x: 1053, y: 190, r: 180, col: [255, 70, 50] }, { x: 1113, y: 190, r: 180, col: [255, 70, 50] }],
    waves: [
      { at: 200, spawns: [{ type: 'punk', side: 'R', name: 'STALLHAND' }, { type: 'punk', side: 'L', delay: 0.4, name: 'STALLHAND' }, { type: 'knife', side: 'R', delay: 1, name: 'FISHMONGER' }, { type: 'salary', side: 'R', delay: 1.8, name: 'SHOPPER' }, { type: 'salary', side: 'R', delay: 2.0, name: 'SHOPPER' }] },
      { at: 900, spawns: [{ type: 'spitter', side: 'R', name: 'BLOATER' }, { type: 'knife', side: 'L', delay: 0.5, name: 'FISHMONGER' }, { type: 'brute', side: 'R', delay: 1.2, name: 'BUTCHER' }, { type: 'punk', side: 'R', delay: 2, name: 'STALLHAND' }] },
      { at: 1550, spawns: [{ type: 'salary', side: 'R', name: 'SHOPPER' }, { type: 'salary', side: 'L', delay: 0.2, name: 'SHOPPER' }, { type: 'salary', side: 'R', delay: 0.4, name: 'SHOPPER' }, { type: 'salary', side: 'L', delay: 0.6, name: 'SHOPPER' }, { type: 'cop', side: 'R', delay: 1.2, name: 'SOLDIER', gun: true }, { type: 'knife', side: 'R', delay: 2, name: 'FISHMONGER' }] },
    ],
    props: [{ kind: 'boxes', x: 500, z: 75, item: 'bento' }, { kind: 'crate', x: 1000, z: 30, item: 'pistol' }, { kind: 'drum', x: 1350, z: 75 }, { kind: 'boxes', x: 1850, z: 40, item: 'coffee' }],
    exit: { kind: 'door', label: 'SHINSEN GENERAL HOSPITAL' },
  },
  {
    id: 'k_lobby', stage: 'kyo', title: 'SHINSEN GENERAL - LOBBY', bg: ['bg_k_lobby'], bgFallback: ['#0c1416', '#1a2a2a'],
    width: 2166, floorTop: 374, floorBot: 532, dark: 0.4, tint: [6, 12, 14], mirror: 'odd',
    lamps: [{ x: 463, y: 44, r: 220, col: [170, 255, 200], flick: 0.6, pool: true }, { x: 1703, y: 44, r: 220, col: [170, 255, 200], flick: 0.6, pool: true }, { x: 681, y: 44, r: 220, col: [170, 255, 200], pool: true }, { x: 1485, y: 44, r: 220, col: [170, 255, 200], pool: true }, { x: 926, y: 44, r: 220, col: [170, 255, 200], flick: 0.8, pool: true }, { x: 1240, y: 44, r: 220, col: [170, 255, 200], flick: 0.8, pool: true }, red(1045, 190, 230), red(1121, 190, 230)],
    waves: [
      { at: 200, spawns: [{ type: 'cop', side: 'R', name: 'GUARD' }, { type: 'salary', side: 'R', delay: 0.4, name: 'PATIENT' }, { type: 'nurse', side: 'L', delay: 0.8, name: 'NURSE' }, { type: 'nurse', side: 'R', delay: 1.4, name: 'NURSE' }] },
      { at: 950, spawns: [{ type: 'spitter', side: 'R', name: 'BLOATER' }, { type: 'spitter', side: 'L', delay: 1.0, name: 'BLOATER' }, { type: 'doctor', side: 'R', delay: 0.6, name: 'SURGEON' }, { type: 'punk', side: 'R', delay: 1.6, name: 'VISITOR' }] },
      { at: 1600, spawns: [{ type: 'brute', side: 'R', name: 'ORDERLY' }, { type: 'brute', side: 'L', delay: 1.4, name: 'ORDERLY' }, { type: 'salary', side: 'R', delay: 0.6, name: 'PATIENT' }, { type: 'nurse', side: 'R', delay: 0.8, name: 'NURSE' }, { type: 'doctor', side: 'L', delay: 2.2, name: 'SURGEON' }] },
    ],
    props: [{ kind: 'crate', x: 700, z: 40, item: 'pistol' }, { kind: 'boxes', x: 1300, z: 70, item: 'bento' }, { kind: 'drum', x: 1800, z: 30 }],
    exit: { kind: 'stairs', label: 'UP TO WARD 4' },
  },
  {
    id: 'k_ward', stage: 'kyo', title: 'WARD 4 - ISOLATION', bg: ['bg_k_ward'], bgFallback: ['#160608', '#300a10'],
    width: 2166, floorTop: 390, floorBot: 532, dark: 0.45, tint: [18, 4, 6], mirror: 'odd', demon: 600,
    lamps: [red(269, 126, 220), red(1897, 126, 220), red(815, 126, 220), red(1351, 126, 220), { x: 582, y: 48, r: 210, col: [170, 210, 255], flick: 0.7, pool: true }, { x: 1584, y: 48, r: 210, col: [170, 210, 255], flick: 0.9, pool: true }],
    waves: [
      { at: 200, spawns: [{ type: 'doctor', side: 'R', name: 'SURGEON' }, { type: 'nurse', side: 'L', delay: 0.5, name: 'NURSE' }, { type: 'nurse', side: 'R', delay: 1, name: 'NURSE' }, { type: 'salary', side: 'R', delay: 1.2, name: 'PATIENT' }] },
      { at: 900, spawns: [{ type: 'brute', side: 'R', name: 'ORDERLY' }, { type: 'spitter', side: 'R', delay: 0.8, name: 'BLOATER' }, { type: 'nurse', side: 'L', delay: 1.2, name: 'NURSE' }, { type: 'cop', side: 'R', delay: 2, name: 'GUARD', gun: true }] },
      { at: 1550, spawns: [{ type: 'doctor', side: 'R', name: 'SURGEON' }, { type: 'doctor', side: 'L', delay: 2.6, name: 'SURGEON' }, { type: 'brute', side: 'L', delay: 0.6, name: 'ORDERLY' }, { type: 'spitter', side: 'R', delay: 1.2, name: 'BLOATER' }, { type: 'salary', side: 'R', delay: 1.8, name: 'PATIENT' }, { type: 'salary', side: 'L', delay: 2.0, name: 'PATIENT' }] },
    ],
    props: [{ kind: 'boxes', x: 600, z: 70, item: 'coffee' }, { kind: 'crate', x: 1250, z: 40, item: 'pistol' }, { kind: 'boxes', x: 1900, z: 60, item: 'bento' }],
    exit: { kind: 'door', label: 'THE OPERATING THEATRE' },
  },
  {
    id: 'k_theatre', stage: 'kyo', title: 'THE MATRON', bg: ['bg_k_theatre'], bgFallback: ['#200408', '#401016'],
    width: 1083, floorTop: 382, floorBot: 532, dark: 0.4, tint: [24, 4, 8], demon: 0,
    lamps: [{ x: 586, y: 122, r: 300, col: [190, 235, 255], flick: 0.15, pool: true }, red(107, 134, 200), red(1021, 134, 200)],
    waves: [{ at: 0, spawns: [{ type: 'boss', side: 'R', name: 'THE MATRON' }] }],
    props: [{ kind: 'drum', x: 200, z: 75 }, { kind: 'boxes', x: 880, z: 70, item: 'bento' }],
    exit: { kind: 'boss', label: '' },
  },
  // ================= STAGE 2 / 3 =================
  // ---------------- Ren stage 2: NEON SPRAWL (the burning shotengai, a pachinko hall, the Baron's club) ----------------
  {
    id: 'r2_arcade', stage: 'ren', act: 2, title: 'NEON SPRAWL - KAGEROU ARCADE', bg: ['bg_r2_arcade'], bgFallback: ['#140c24', '#3a1430'], wet: true, steam: [75, 728, 1438, 2091],
    width: 2166, floorTop: 388, floorBot: 532, dark: 0.34, tint: [14, 6, 22], mirror: 'odd',
    lamps: [...both([19, 170, 265, 364, 463, 646, 748, 911, 989], 82, 150, [255, 120, 110], 0.1), ...both([75, 728], 290, 170, [255, 140, 50], 0.4), ...both([350, 590], 210, 200, [255, 60, 200]), ...both([1035], 220, 200, [80, 220, 255])],
    waves: [
      { at: 150, spawns: [{ type: 'punk', side: 'R', name: 'CHINPIRA' }, { type: 'punk', side: 'R', delay: 0.5, name: 'CHINPIRA' }, { type: 'knife', side: 'L', delay: 1.2, name: 'TANTO BOY' }, { type: 'salary', side: 'R', delay: 1.8, name: 'SHOPKEEPER' }, { type: 'salary', side: 'R', delay: 2.1, name: 'SHOPKEEPER' }] },
      { at: 850, spawns: [{ type: 'hostess', side: 'R', delay: 1.8, name: 'LONG-NECK HOSTESS' }, { type: 'brute', side: 'R', name: 'SUMO BOUNCER' }, { type: 'cop', side: 'R', delay: 0.6, name: 'HITMAN', gun: true }, { type: 'punk', side: 'L', delay: 1.2, name: 'CHINPIRA' }, { type: 'spitter', side: 'R', delay: 2.2, name: 'BLOATER' }] },
      { at: 1500, spawns: [{ type: 'hostess', side: 'L', delay: 2.5, name: 'LONG-NECK HOSTESS' }, { type: 'lantern', side: 'R', delay: 1.5, name: 'LANTERN GHOST' }, { type: 'knife', side: 'R', name: 'TANTO BOY' }, { type: 'knife', side: 'L', delay: 0.4, name: 'TANTO BOY' }, { type: 'cop', side: 'R', delay: 1, name: 'HITMAN', gun: true }, { type: 'punk', side: 'R', delay: 1.6, name: 'CHINPIRA' }, { type: 'brute', side: 'L', delay: 2.4, name: 'SUMO BOUNCER' }] },
      // the stage's mid-boss: the debt collector comes for Ren at the end of the arcade, his runners behind him
      { at: 1650, spawns: [{ type: 'collector', side: 'R', name: 'DAIGO THE COLLECTOR' }, { type: 'punk', side: 'L', delay: 6, name: 'CHINPIRA' }, { type: 'knife', side: 'R', delay: 11, name: 'TANTO BOY' }, { type: 'punk', side: 'L', delay: 16, name: 'CHINPIRA' }] },
    ],
    props: [{ kind: 'boxes', x: 500, z: 70, item: 'coffee' }, { kind: 'crate', x: 1050, z: 35, item: 'rifle' }, { kind: 'drum', x: 1400, z: 75 }, { kind: 'boxes', x: 1900, z: 50, item: 'bento' }],
    exit: { kind: 'door', label: 'INTO THE PACHINKO HALL' },
  },
  {
    id: 'r2_pachinko', stage: 'ren', act: 2, title: 'NEON SPRAWL - LUCKY DRAGON PACHINKO', bg: ['bg_r2_pachinko'], bgFallback: ['#1a0c20', '#401838'], steam: [327, 773, 1393, 1839],
    width: 2166, floorTop: 374, floorBot: 532, dark: 0.36, tint: [16, 6, 20], mirror: 'odd', demon: 1700,
    lamps: [...both([113, 546, 976], 54, 240, [255, 210, 140], 0.15), ...both([150, 950], 237, 170, [255, 70, 200]), ...both([327, 773], 317, 160, [255, 140, 50], 0.4), red(1300, 250, 220)],
    waves: [
      { at: 200, spawns: [{ type: 'lantern', side: 'R', delay: 1.6, name: 'LANTERN GHOST' }, { type: 'salary', side: 'R', name: 'GAMBLER' }, { type: 'salary', side: 'L', delay: 0.3, name: 'GAMBLER' }, { type: 'salary', side: 'R', delay: 0.6, name: 'GAMBLER' }, { type: 'punk', side: 'R', delay: 1.2, name: 'CHINPIRA' }, { type: 'cop', side: 'R', delay: 1.8, name: 'HITMAN', gun: true }] },
      { at: 900, spawns: [{ type: 'hostess', side: 'L', delay: 2.0, name: 'LONG-NECK HOSTESS' }, { type: 'brute', side: 'R', name: 'SUMO BOUNCER' }, { type: 'knife', side: 'L', delay: 0.6, name: 'TANTO BOY' }, { type: 'spitter', side: 'R', delay: 1.4, name: 'BLOATER' }, { type: 'punk', side: 'R', delay: 2, name: 'CHINPIRA' }] },
      { at: 1550, spawns: [{ type: 'lantern', side: 'L', delay: 2.0, name: 'LANTERN GHOST' }, { type: 'hostess', side: 'R', delay: 3.0, name: 'LONG-NECK HOSTESS' }, { type: 'cop', side: 'R', name: 'HITMAN', gun: true }, { type: 'cop', side: 'L', delay: 0.5, name: 'HITMAN', gun: true }, { type: 'knife', side: 'R', delay: 1, name: 'TANTO BOY' }, { type: 'brute', side: 'R', delay: 1.8, name: 'SUMO BOUNCER' }, { type: 'spitter', side: 'L', delay: 2.6, name: 'BLOATER' }] },
    ],
    props: [{ kind: 'crate', x: 600, z: 40, item: 'pistol' }, { kind: 'boxes', x: 1150, z: 70, item: 'bento' }, { kind: 'crate', x: 1650, z: 35, item: 'rifle' }],
    exit: { kind: 'stairs', label: 'UP TO THE VELVET SERPENT' },
  },
  {
    id: 'r2_club', stage: 'ren', act: 2, boss: 'baron', title: 'BARON SHIROGANE', bg: ['bg_r2_club'], bgFallback: ['#100408', '#3a0a14'],
    width: 1083, floorTop: 382, floorBot: 532, dark: 0.4, tint: [16, 4, 8], demon: 0,
    lamps: [{ x: 540, y: 60, r: 300, col: [255, 220, 240], flick: 0.1 }, red(120, 140, 200), red(960, 140, 200), { x: 540, y: 200, r: 260, col: [90, 255, 120] }],
    waves: [{ at: 0, spawns: [{ type: 'boss', side: 'R', name: 'BARON SHIROGANE' }] }],
    props: [{ kind: 'drum', x: 200, z: 75 }, { kind: 'boxes', x: 880, z: 70, item: 'bento' }],
    exit: { kind: 'boss', label: '' },
  },
  // ---------------- Ren stage 3: THE RIFT (the broken expressway, the drowned terminal, the rift chamber) ----------------
  {
    id: 'r3_express', stage: 'ren', act: 3, title: 'THE RIFT - SHUTO LOOP, BROKEN', bg: ['bg_r3_express'], bgFallback: ['#0a0a1c', '#2a1022'], rain: true, wet: true, steam: [600, 1600],
    width: 2166, floorTop: 388, floorBot: 532, dark: 0.36, tint: [8, 6, 20], mirror: 'odd', demon: 1600,
    lamps: [...both([145, 1008], 80, 240, [255, 190, 110], 0.1), ...both([10, 990], 282, 150, [255, 60, 40]), red(1083, 160, 340), ...both([540], 140, 300, [255, 40, 40])],
    waves: [
      { at: 150, spawns: [{ type: 'drone', side: 'R', delay: 2.0, name: 'FLESH DRONE' }, { type: 'punk', side: 'R', name: 'DRIFTER' }, { type: 'punk', side: 'R', delay: 0.4, name: 'DRIFTER' }, { type: 'brute', side: 'L', delay: 1.2, name: 'GOLEM' }, { type: 'cop', side: 'R', delay: 1.8, name: 'HIGHWAY COP', gun: true }] },
      { at: 850, spawns: [{ type: 'crow', side: 'R', delay: 1.5, name: 'PAPER CROW' }, { type: 'crow', side: 'L', delay: 2.5, name: 'PAPER CROW' }, { type: 'knife', side: 'R', name: 'HOLLOW' }, { type: 'knife', side: 'L', delay: 0.5, name: 'WISP' }, { type: 'spitter', side: 'R', delay: 1.2, name: 'BLOATER' }, { type: 'salary', side: 'R', delay: 1.8, name: 'COMMUTER' }, { type: 'salary', side: 'R', delay: 2.0, name: 'COMMUTER' }, { type: 'salary', side: 'L', delay: 2.3, name: 'COMMUTER' }] },
      { at: 1500, spawns: [{ type: 'drone', side: 'L', delay: 2.2, name: 'FLESH DRONE' }, { type: 'brute', side: 'R', name: 'BULWARK' }, { type: 'brute', side: 'L', delay: 1, name: 'GOLEM' }, { type: 'cop', side: 'R', delay: 1.5, name: 'HIGHWAY COP', gun: true }, { type: 'punk', side: 'R', delay: 2.2, name: 'DRIFTER' }] },
    ],
    props: [{ kind: 'drum', x: 550, z: 70 }, { kind: 'crate', x: 1000, z: 40, item: 'rifle' }, { kind: 'boxes', x: 1500, z: 70, item: 'coffee' }, { kind: 'crate', x: 1950, z: 35, item: 'pistol' }],
    exit: { kind: 'stairs', label: 'DOWN INTO THE TERMINAL' },
  },
  {
    id: 'r3_terminal', stage: 'ren', act: 3, title: 'THE RIFT - SUNKEN TERMINAL', bg: ['bg_r3_terminal'], bgFallback: ['#061018', '#142a30'], wet: true, steam: [300, 1200, 1900],
    width: 2166, floorTop: 384, floorBot: 532, dark: 0.45, tint: [4, 10, 16], mirror: 'odd', demon: 0,
    lamps: [...both([339, 860, 988], 126, 200, [120, 255, 190], 0.4), ...both([626], 78, 220, [255, 50, 50], 0.3), ...both([21, 760], 166, 240, [255, 40, 40])],
    waves: [
      { at: 200, spawns: [{ type: 'lantern', side: 'L', delay: 1.6, name: 'LANTERN GHOST' }, { type: 'salary', side: 'R', name: 'DROWNED' }, { type: 'salary', side: 'L', delay: 0.3, name: 'DROWNED' }, { type: 'salary', side: 'R', delay: 0.6, name: 'DROWNED' }, { type: 'knife', side: 'R', delay: 1.2, name: 'WISP' }, { type: 'spitter', side: 'R', delay: 2, name: 'BLOATER' }] },
      { at: 900, spawns: [{ type: 'hostess', side: 'R', delay: 1.8, name: 'LONG-NECK HOSTESS' }, { type: 'brute', side: 'R', name: 'GOLEM' }, { type: 'punk', side: 'L', delay: 0.6, name: 'THRALL' }, { type: 'cop', side: 'R', delay: 1.2, name: 'WARDEN', gun: true }, { type: 'knife', side: 'R', delay: 2, name: 'HOLLOW' }] },
      { at: 1550, spawns: [{ type: 'crow', side: 'R', delay: 1.4, name: 'PAPER CROW' }, { type: 'lantern', side: 'L', delay: 2.6, name: 'LANTERN GHOST' }, { type: 'spitter', side: 'R', name: 'BLOATER' }, { type: 'spitter', side: 'L', delay: 1, name: 'BLOATER' }, { type: 'brute', side: 'R', delay: 0.6, name: 'BULWARK' }, { type: 'knife', side: 'L', delay: 1.6, name: 'WISP' }, { type: 'punk', side: 'R', delay: 2.2, name: 'THRALL' }] },
      // the stage's mid-boss: the drowned diver wades out of the flooded platforms
      { at: 1650, spawns: [{ type: 'diver', side: 'R', name: 'THE DROWNED DIVER' }, { type: 'salary', side: 'L', delay: 6, name: 'DROWNED' }, { type: 'salary', side: 'R', delay: 10, name: 'DROWNED' }, { type: 'knife', side: 'L', delay: 15, name: 'WISP' }] },
    ],
    props: [{ kind: 'boxes', x: 600, z: 70, item: 'bento' }, { kind: 'crate', x: 1200, z: 40, item: 'rifle' }, { kind: 'drum', x: 1800, z: 70 }],
    exit: { kind: 'door', label: 'THE RIFT CHAMBER' },
  },
  {
    id: 'r3_rift', stage: 'ren', act: 3, boss: 'abbot', title: 'THE ABBOT', bg: ['bg_r3_rift'], bgFallback: ['#140818', '#40142a'],
    width: 1083, floorTop: 382, floorBot: 532, dark: 0.42, tint: [18, 6, 20], demon: 0,
    lamps: [{ x: 540, y: 180, r: 360, col: [255, 50, 70], flick: 0.08 }, { x: 160, y: 310, r: 170, col: [255, 190, 90], flick: 0.3 }, { x: 260, y: 320, r: 150, col: [255, 190, 90], flick: 0.3 }, { x: 820, y: 320, r: 150, col: [255, 190, 90], flick: 0.3 }, { x: 930, y: 310, r: 170, col: [255, 190, 90], flick: 0.3 }],
    waves: [{ at: 0, spawns: [{ type: 'boss', side: 'R', name: 'THE ABBOT' }] }],
    props: [{ kind: 'drum', x: 200, z: 75 }, { kind: 'boxes', x: 880, z: 70, item: 'bento' }],
    exit: { kind: 'boss', label: '' },
  },
  // ---------------- Kyoko stage 2: MINISTRY DOWN (the quarantine camp, the bunker, the gate lab) ----------------
  {
    id: 'k2_camp', stage: 'kyo', act: 2, title: 'MINISTRY DOWN - COMMAND CAMP', bg: ['bg_k2_camp'], bgFallback: ['#0c1014', '#24282a'], rain: true, wet: true, steam: [950, 1216],
    width: 2166, floorTop: 388, floorBot: 532, dark: 0.36, tint: [8, 10, 14], mirror: 'odd',
    lamps: [...both([142, 990], 36, 300, [230, 240, 255], 0.05), ...both([455, 655], 270, 120, [255, 200, 120], 0.15), ...both([110, 300, 590, 835], 172, 50, [255, 40, 40], 0.35)],
    waves: [
      { at: 150, spawns: [{ type: 'drone', side: 'R', delay: 1.8, name: 'FLESH DRONE' }, { type: 'cop', side: 'R', name: 'TROOPER', gun: true }, { type: 'soldier', side: 'R', delay: 0.5, name: 'SOLDIER' }, { type: 'soldier', side: 'L', delay: 1.2, name: 'SOLDIER' }] },
      { at: 850, spawns: [{ type: 'drone', side: 'L', delay: 2.2, name: 'FLESH DRONE' }, { type: 'brute', side: 'R', name: 'HAZMAT HULK' }, { type: 'soldier', side: 'R', delay: 0.6, name: 'SOLDIER' }, { type: 'soldier', side: 'L', delay: 1, name: 'SOLDIER' }, { type: 'spitter', side: 'R', delay: 1.8, name: 'BLOATER' }, { type: 'cop', side: 'R', delay: 2.4, name: 'TROOPER', gun: true }] },
      { at: 1500, spawns: [{ type: 'drone', side: 'R', delay: 1.2, name: 'FLESH DRONE' }, { type: 'drone', side: 'L', delay: 2.6, name: 'FLESH DRONE' }, { type: 'cop', side: 'R', name: 'TROOPER', gun: true }, { type: 'cop', side: 'L', delay: 0.4, name: 'TROOPER', gun: true }, { type: 'soldier', side: 'R', delay: 1, name: 'SOLDIER' }, { type: 'soldier', side: 'L', delay: 1.4, name: 'SOLDIER' }, { type: 'brute', side: 'R', delay: 1.8, name: 'HAZMAT HULK' }] },
    ],
    props: [{ kind: 'drum', x: 550, z: 70 }, { kind: 'crate', x: 1050, z: 40, item: 'rifle' }, { kind: 'boxes', x: 1500, z: 70, item: 'coffee' }, { kind: 'crate', x: 1950, z: 35, item: 'pistol' }],
    exit: { kind: 'hatch', label: 'DOWN INTO THE BUNKER' },
  },
  {
    id: 'k2_bunker', stage: 'kyo', act: 2, title: 'MINISTRY DOWN - BUNKER B4', bg: ['bg_k2_bunker', 'bg_k2_bunker2'], bgFallback: ['#0a0c0c', '#1c2420'], steam: [475, 1279, 1691],
    width: 2166, floorTop: 386, floorBot: 532, dark: 0.46, tint: [4, 8, 8], demon: 1500,
    lamps: [...both([364, 570, 760, 1013], 120, 190, [120, 255, 140], 0.25), ...both([178], 79, 220, [255, 40, 30], 0.5), ...both([315, 938], 250, 70, [255, 40, 30], 0.3)],
    waves: [
      { at: 200, spawns: [{ type: 'drone', side: 'R', delay: 2.0, name: 'FLESH DRONE' }, { type: 'knife', side: 'R', name: 'MEDIC' }, { type: 'salary', side: 'R', delay: 0.4, name: 'TECHNICIAN' }, { type: 'soldier', side: 'L', delay: 0.7, name: 'SOLDIER' }, { type: 'cop', side: 'R', delay: 1.3, name: 'TROOPER', gun: true }] },
      { at: 900, spawns: [{ type: 'hostess', side: 'L', delay: 2.0, name: 'LONG-NECK HOSTESS' }, { type: 'spitter', side: 'R', name: 'BLOATER' }, { type: 'brute', side: 'L', delay: 0.6, name: 'HAZMAT HULK' }, { type: 'soldier', side: 'R', delay: 1.2, name: 'SOLDIER' }, { type: 'knife', side: 'R', delay: 2, name: 'MEDIC' }] },
      { at: 1550, spawns: [{ type: 'drone', side: 'R', delay: 2.0, name: 'FLESH DRONE' }, { type: 'brute', side: 'R', name: 'SPECIMEN' }, { type: 'brute', side: 'L', delay: 1.2, name: 'SPECIMEN' }, { type: 'cop', side: 'R', delay: 0.6, name: 'TROOPER', gun: true }, { type: 'spitter', side: 'R', delay: 2, name: 'BLOATER' }] },
      // the stage's mid-boss: the Ministry's riot commander holds the last corridor before the lab
      { at: 1650, spawns: [{ type: 'major', side: 'R', name: 'MAJOR HAGANE' }, { type: 'soldier', side: 'L', delay: 8, name: 'SOLDIER' }, { type: 'soldier', side: 'R', delay: 14, name: 'SOLDIER' }] },
    ],
    props: [{ kind: 'boxes', x: 600, z: 70, item: 'bento' }, { kind: 'crate', x: 1200, z: 40, item: 'rifle' }, { kind: 'drum', x: 1750, z: 70 }],
    exit: { kind: 'door', label: 'THE GATE LAB' },
  },
  {
    id: 'k2_lab', stage: 'kyo', act: 2, boss: 'kagami', title: 'DR. KAGAMI', bg: ['bg_k2_lab'], bgFallback: ['#061018', '#103040'],
    width: 1083, floorTop: 382, floorBot: 532, dark: 0.4, tint: [4, 10, 18], demon: 0,
    lamps: [{ x: 542, y: 158, r: 300, col: [120, 240, 255], flick: 0.12 }, { x: 44, y: 55, r: 140, col: [255, 40, 30], flick: 0.5 }, { x: 1037, y: 55, r: 140, col: [255, 40, 30], flick: 0.5 }, { x: 110, y: 300, r: 80, col: [80, 255, 120], flick: 0.2 }, { x: 980, y: 300, r: 80, col: [80, 255, 120], flick: 0.2 }],
    waves: [{ at: 0, spawns: [{ type: 'boss', side: 'R', name: 'DR. KAGAMI' }] }],
    props: [{ kind: 'drum', x: 200, z: 75 }, { kind: 'boxes', x: 880, z: 70, item: 'bento' }],
    exit: { kind: 'boss', label: '' },
  },
  // ---------------- Kyoko stage 3: THOUSAND GATES (the burning torii path, the shrine hall, the sealing stone) ----------------
  {
    id: 'k3_torii', stage: 'kyo', act: 3, title: 'THOUSAND GATES - THE PATH', bg: ['bg_k3_torii'], bgFallback: ['#140806', '#40180c'], wet: true,
    width: 2166, floorTop: 388, floorBot: 532, dark: 0.34, tint: [16, 6, 6], mirror: 'odd',
    lamps: [...both([83, 370, 687, 911], 257, 110, [255, 190, 90], 0.25), ...both([127, 515, 744, 1045], 200, 170, [255, 120, 40], 0.5), ...both([317, 519, 90], 85, 70, [90, 170, 255], 0.4), ...both([804], 44, 160, [190, 210, 255], 0)],
    waves: [
      { at: 150, spawns: [{ type: 'crow', side: 'R', delay: 1.6, name: 'PAPER CROW' }, { type: 'punk', side: 'R', name: 'PILGRIM' }, { type: 'punk', side: 'L', delay: 0.4, name: 'PILGRIM' }, { type: 'knife', side: 'R', delay: 1, name: 'FOX MAIDEN' }, { type: 'salary', side: 'R', delay: 1.6, name: 'WORSHIPPER' }, { type: 'salary', side: 'R', delay: 1.9, name: 'WORSHIPPER' }] },
      { at: 850, spawns: [{ type: 'lantern', side: 'L', delay: 1.8, name: 'LANTERN GHOST' }, { type: 'crow', side: 'R', delay: 2.6, name: 'PAPER CROW' }, { type: 'brute', side: 'R', name: 'STONE GUARDIAN' }, { type: 'knife', side: 'L', delay: 0.6, name: 'FOX MAIDEN' }, { type: 'spitter', side: 'R', delay: 1.4, name: 'BLOATER' }, { type: 'cop', side: 'R', delay: 2, name: 'TROOPER', gun: true }] },
      { at: 1500, spawns: [{ type: 'lantern', side: 'R', delay: 2.2, name: 'LANTERN GHOST' }, { type: 'knife', side: 'R', name: 'FOX MAIDEN' }, { type: 'knife', side: 'L', delay: 0.3, name: 'FOX MAIDEN' }, { type: 'knife', side: 'R', delay: 0.8, name: 'FOX MAIDEN' }, { type: 'brute', side: 'R', delay: 1.6, name: 'STONE GUARDIAN' }, { type: 'punk', side: 'L', delay: 2.2, name: 'PILGRIM' }] },
      // the stage's mid-boss: the Gatekeeper bars the top of the path
      { at: 1650, spawns: [{ type: 'gatekeeper', side: 'R', name: 'THE GATEKEEPER' }, { type: 'knife', side: 'L', delay: 7, name: 'FOX MAIDEN' }, { type: 'punk', side: 'R', delay: 13, name: 'PILGRIM' }, { type: 'knife', side: 'L', delay: 18, name: 'FOX MAIDEN' }] },
    ],
    props: [{ kind: 'boxes', x: 500, z: 70, item: 'coffee' }, { kind: 'crate', x: 1050, z: 35, item: 'rifle' }, { kind: 'drum', x: 1450, z: 75 }, { kind: 'boxes', x: 1900, z: 50, item: 'bento' }],
    exit: { kind: 'stairs', label: 'UP TO THE SHRINE HALL' },
  },
  {
    id: 'k3_hall', stage: 'kyo', act: 3, title: 'THOUSAND GATES - SHRINE HALL', bg: ['bg_k3_hall'], bgFallback: ['#100808', '#301410'],
    width: 2166, floorTop: 384, floorBot: 532, dark: 0.4, tint: [14, 6, 6], mirror: 'odd', demon: 1500,
    lamps: [...both([269, 816], 115, 150, [255, 200, 120], 0.2), ...both([75, 930], 145, 110, [255, 190, 110], 0.2), ...both([36, 420, 697, 1049], 290, 110, [255, 170, 70], 0.3), ...both([103, 634, 974, 135], 60, 60, [90, 170, 255], 0.5)], wet: true, steam: [560, 1606],
    waves: [
      { at: 200, spawns: [{ type: 'lantern', side: 'R', delay: 1.6, name: 'LANTERN GHOST' }, { type: 'knife', side: 'R', name: 'FOX MAIDEN' }, { type: 'salary', side: 'R', delay: 0.4, name: 'WORSHIPPER' }, { type: 'salary', side: 'L', delay: 0.6, name: 'WORSHIPPER' }, { type: 'salary', side: 'R', delay: 0.9, name: 'WORSHIPPER' }, { type: 'punk', side: 'R', delay: 1.6, name: 'SHRINE KEEPER' }] },
      { at: 900, spawns: [{ type: 'crow', side: 'L', delay: 2.0, name: 'PAPER CROW' }, { type: 'hostess', side: 'R', delay: 2.8, name: 'LONG-NECK HOSTESS' }, { type: 'brute', side: 'R', name: 'STONE GUARDIAN' }, { type: 'brute', side: 'L', delay: 1, name: 'STONE GUARDIAN' }, { type: 'spitter', side: 'R', delay: 1.6, name: 'BLOATER' }, { type: 'knife', side: 'R', delay: 2.2, name: 'FOX MAIDEN' }] },
      { at: 1550, spawns: [{ type: 'crow', side: 'R', delay: 1.4, name: 'PAPER CROW' }, { type: 'lantern', side: 'L', delay: 2.4, name: 'LANTERN GHOST' }, { type: 'knife', side: 'R', name: 'FOX MAIDEN' }, { type: 'knife', side: 'L', delay: 0.4, name: 'FOX MAIDEN' }, { type: 'cop', side: 'R', delay: 1, name: 'TROOPER', gun: true }, { type: 'punk', side: 'R', delay: 1.6, name: 'SHRINE KEEPER' }, { type: 'spitter', side: 'L', delay: 2.4, name: 'BLOATER' }] },
    ],
    props: [{ kind: 'crate', x: 600, z: 40, item: 'pistol' }, { kind: 'boxes', x: 1150, z: 70, item: 'bento' }, { kind: 'crate', x: 1700, z: 35, item: 'rifle' }],
    exit: { kind: 'door', label: 'THE SEALING STONE' },
  },
  {
    id: 'k3_stone', stage: 'kyo', act: 3, boss: 'fox', title: 'THE FOX PRIESTESS', bg: ['bg_k3_stone'], bgFallback: ['#080818', '#201040'],
    width: 1083, floorTop: 402, floorBot: 532, dark: 0.4, tint: [6, 6, 20], demon: 0,
    lamps: [{ x: 538, y: 214, r: 320, col: [90, 200, 255], flick: 0.15 }, { x: 51, y: 277, r: 170, col: [255, 150, 60], flick: 0.45 }, { x: 1029, y: 277, r: 170, col: [255, 150, 60], flick: 0.45 }],
    waves: [{ at: 0, spawns: [{ type: 'boss', side: 'R', name: 'THE FOX PRIESTESS' }] }],
    props: [{ kind: 'drum', x: 200, z: 75 }, { kind: 'boxes', x: 880, z: 70, item: 'bento' }],
    exit: { kind: 'boss', label: '' },
  },
  // ================= STAGES 4-6 (stage packs: pictures stream from ext/) =================
  // ---------------- Ren stage 4: RED LANTERN ROW (the lantern street, the Hundred Mask House, the Madam's theatre) ----------------
  {
    id: 'r4_row', stage: 'ren', act: 4, title: 'RED LANTERN ROW - THE LANTERN STREET', bg: ['bg_r4_row'], bgFallback: ['#1a0608', '#4a1018'], wet: true, rain: true,
    width: 2166, floorTop: 392, floorBot: 532, dark: 0.34, tint: [20, 4, 8], mirror: 'odd',
    lamps: [...both([135, 265, 400, 495, 595, 655, 735, 890, 985, 1055], 30, 120, [255, 60, 50], 0.25), ...both([60, 325, 725, 1050], 215, 150, [255, 110, 60], 0.35), ...both([290], 240, 120, [255, 170, 90], 0.2)],
    waves: [
      { at: 150, spawns: [{ type: 'dancer', side: 'R', name: 'MASKED DANCER' }, { type: 'punk', side: 'R', delay: 0.5, name: 'TOUT' }, { type: 'punk', side: 'L', delay: 1.0, name: 'TOUT' }, { type: 'salary', side: 'R', delay: 1.6, name: 'PATRON' }, { type: 'salary', side: 'R', delay: 1.9, name: 'PATRON' }] },
      { at: 850, spawns: [{ type: 'taiko', side: 'R', name: 'TAIKO DRUMMER' }, { type: 'dancer', side: 'L', delay: 0.8, name: 'MASKED DANCER' }, { type: 'lantern', side: 'R', delay: 1.6, name: 'LANTERN GHOST' }, { type: 'knife', side: 'R', delay: 2.2, name: 'YAKUZA' }] },
      { at: 1500, spawns: [{ type: 'dancer', side: 'R', name: 'MASKED DANCER' }, { type: 'dancer', side: 'L', delay: 0.4, name: 'MASKED DANCER' }, { type: 'hostess', side: 'R', delay: 1.4, name: 'LONG-NECK HOSTESS' }, { type: 'taiko', side: 'L', delay: 2.0, name: 'TAIKO DRUMMER' }, { type: 'punk', side: 'R', delay: 2.6, name: 'TOUT' }] },
    ],
    props: [{ kind: 'boxes', x: 500, z: 70, item: 'coffee' }, { kind: 'crate', x: 1050, z: 35, item: 'pistol' }, { kind: 'drum', x: 1400, z: 75 }, { kind: 'boxes', x: 1900, z: 50, item: 'bento' }],
    exit: { kind: 'door', label: 'INTO THE HUNDRED MASK HOUSE' },
  },
  {
    id: 'r4_house', stage: 'ren', act: 4, title: 'RED LANTERN ROW - HUNDRED MASK HOUSE', bg: ['bg_r4_house'], bgFallback: ['#140608', '#3a1010'],
    width: 2166, floorTop: 398, floorBot: 532, dark: 0.36, tint: [18, 6, 6], mirror: 'odd', demon: 1600,
    lamps: [...both([150, 420, 780, 1048], 62, 190, [255, 150, 80], 0.2), ...both([128], 320, 110, [255, 190, 110], 0.15), ...both([515, 640], 110, 120, [255, 40, 40], 0.5)],
    waves: [
      { at: 200, spawns: [{ type: 'dancer', side: 'R', name: 'MASKED DANCER' }, { type: 'dancer', side: 'L', delay: 0.6, name: 'MASKED DANCER' }, { type: 'salary', side: 'R', delay: 1.2, name: 'PATRON' }, { type: 'salary', side: 'L', delay: 1.4, name: 'PATRON' }, { type: 'knife', side: 'R', delay: 2.0, name: 'YAKUZA' }] },
      { at: 900, spawns: [{ type: 'taiko', side: 'R', name: 'TAIKO DRUMMER' }, { type: 'taiko', side: 'L', delay: 1.2, name: 'TAIKO DRUMMER' }, { type: 'hostess', side: 'R', delay: 2.0, name: 'LONG-NECK HOSTESS' }, { type: 'lantern', side: 'L', delay: 2.6, name: 'LANTERN GHOST' }] },
      { at: 1550, spawns: [{ type: 'dancer', side: 'R', name: 'MASKED DANCER' }, { type: 'dancer', side: 'R', delay: 0.3, name: 'MASKED DANCER' }, { type: 'dancer', side: 'L', delay: 0.6, name: 'MASKED DANCER' }, { type: 'taiko', side: 'R', delay: 1.6, name: 'TAIKO DRUMMER' }, { type: 'cop', side: 'L', delay: 2.2, name: 'BOUNCER', gun: true }] },
    ],
    props: [{ kind: 'crate', x: 600, z: 40, item: 'rifle' }, { kind: 'boxes', x: 1150, z: 70, item: 'bento' }, { kind: 'drum', x: 1700, z: 75 }],
    exit: { kind: 'stairs', label: 'UP TO THE THEATRE' },
  },
  {
    id: 'r4_stage', stage: 'ren', act: 4, boss: 'madam', title: 'THE MADAM OF A HUNDRED MASKS', bg: ['bg_r4_stage'], bgFallback: ['#100406', '#3a0a10'],
    width: 1083, floorTop: 396, floorBot: 532, dark: 0.38, tint: [18, 4, 6], demon: 0,
    lamps: [{ x: 125, y: 165, r: 200, col: [255, 140, 80], flick: 0.3 }, { x: 955, y: 165, r: 200, col: [255, 140, 80], flick: 0.3 }, { x: 588, y: 220, r: 300, col: [255, 40, 40], flick: 0.1 }, { x: 540, y: 380, r: 340, col: [255, 190, 110], flick: 0.08 }],
    waves: [{ at: 0, spawns: [{ type: 'boss', side: 'R', name: 'THE MADAM' }] }],
    props: [{ kind: 'drum', x: 200, z: 75 }, { kind: 'boxes', x: 880, z: 70, item: 'bento' }],
    exit: { kind: 'boss', label: '' },
  },
  {
    id: 'k4_channel', stage: 'kyo', act: 4, title: 'THE FLOODWORKS - OUTFLOW CHANNEL', bg: ['bg_k4_channel'], bgFallback: ['#040a10', '#0a2030'], wet: true, rain: true,
    width: 2166, floorTop: 396, floorBot: 532, dark: 0.36, tint: [2, 8, 14], mirror: 'odd',
    lamps: [...both([180, 520, 880], 120, 170, [140, 200, 255], 0.2), ...both([340, 760], 60, 130, [255, 190, 90], 0.35)],
    waves: [
      { at: 150, spawns: [{ type: 'drowned', side: 'R', name: 'DROWNED DIVER' }, { type: 'salary', side: 'R', delay: 0.6, name: 'DROWNED' }, { type: 'salary', side: 'L', delay: 1.0, name: 'DROWNED' }, { type: 'drowned', side: 'L', delay: 1.6, name: 'DROWNED DIVER' }] },
      { at: 850, spawns: [{ type: 'worker', side: 'R', name: 'FLOOD WORKER' }, { type: 'drowned', side: 'L', delay: 0.8, name: 'DROWNED DIVER' }, { type: 'spitter', side: 'R', delay: 1.6, name: 'BLOATER' }, { type: 'punk', side: 'R', delay: 2.2, name: 'DROWNED' }] },
      { at: 1500, spawns: [{ type: 'drowned', side: 'R', name: 'DROWNED DIVER' }, { type: 'drowned', side: 'L', delay: 0.4, name: 'DROWNED DIVER' }, { type: 'worker', side: 'R', delay: 1.4, name: 'FLOOD WORKER' }, { type: 'soldier', side: 'L', delay: 2.0, name: 'RESCUE SQUAD' }, { type: 'salary', side: 'R', delay: 2.6, name: 'DROWNED' }] },
    ],
    props: [{ kind: 'drum', x: 500, z: 70 }, { kind: 'crate', x: 1050, z: 35, item: 'pistol' }, { kind: 'boxes', x: 1400, z: 75, item: 'coffee' }, { kind: 'drum', x: 1900, z: 50 }],
    exit: { kind: 'door', label: 'INTO THE SURGE TANK' },
  },
  {
    id: 'k4_tank', stage: 'kyo', act: 4, title: 'THE FLOODWORKS - SURGE TANK', bg: ['bg_k4_tank'], bgFallback: ['#03080c', '#0a1a28'], wet: true,
    width: 2166, floorTop: 398, floorBot: 532, dark: 0.4, tint: [2, 6, 12], mirror: 'odd', demon: 1600,
    lamps: [...both([120, 470, 830], 40, 220, [170, 210, 255], 0.15), ...both([300, 650, 1000], 300, 120, [255, 170, 70], 0.3)],
    waves: [
      { at: 200, spawns: [{ type: 'drowned', side: 'R', name: 'DROWNED DIVER' }, { type: 'drowned', side: 'L', delay: 0.6, name: 'DROWNED DIVER' }, { type: 'salary', side: 'R', delay: 1.2, name: 'DROWNED' }, { type: 'worker', side: 'L', delay: 1.8, name: 'FLOOD WORKER' }] },
      { at: 900, spawns: [{ type: 'worker', side: 'R', name: 'FLOOD WORKER' }, { type: 'worker', side: 'L', delay: 1.2, name: 'FLOOD WORKER' }, { type: 'nurse', side: 'R', delay: 2.0, name: 'DROWNED NURSE' }, { type: 'drowned', side: 'L', delay: 2.6, name: 'DROWNED DIVER' }] },
      { at: 1550, spawns: [{ type: 'drowned', side: 'R', name: 'DROWNED DIVER' }, { type: 'drowned', side: 'R', delay: 0.3, name: 'DROWNED DIVER' }, { type: 'drowned', side: 'L', delay: 0.6, name: 'DROWNED DIVER' }, { type: 'worker', side: 'R', delay: 1.6, name: 'FLOOD WORKER' }, { type: 'soldier', side: 'L', delay: 2.2, name: 'RESCUE SQUAD', gun: true }] },
    ],
    props: [{ kind: 'crate', x: 600, z: 40, item: 'rifle' }, { kind: 'boxes', x: 1150, z: 70, item: 'bento' }, { kind: 'drum', x: 1700, z: 75 }],
    exit: { kind: 'stairs', label: 'DOWN TO THE SLUICE' },
  },
  {
    id: 'k4_sluice', stage: 'kyo', act: 4, boss: 'hag', title: 'THE RIVER HAG', bg: ['bg_k4_sluice'], bgFallback: ['#02060a', '#08182a'], wet: true,
    width: 1083, floorTop: 396, floorBot: 532, dark: 0.4, tint: [2, 6, 14], demon: 0,
    lamps: [{ x: 140, y: 140, r: 220, col: [170, 220, 255], flick: 0.2 }, { x: 940, y: 140, r: 220, col: [170, 220, 255], flick: 0.2 }, { x: 540, y: 260, r: 320, col: [90, 200, 220], flick: 0.1 }],
    waves: [{ at: 0, spawns: [{ type: 'boss', side: 'R', name: 'THE RIVER HAG' }] }],
    props: [{ kind: 'drum', x: 200, z: 75 }, { kind: 'boxes', x: 880, z: 70, item: 'bento' }],
    exit: { kind: 'boss', label: '' },
  },
  // ---------------- Ren stage 5: DEAD AIR (the TV tower: the lobby, Studio 6, the evening news set) ----------------
  {
    id: 'r5_lobby', stage: 'ren', act: 5, title: 'DEAD AIR - THE LOBBY', bg: ['bg_r5_lobby'], bgFallback: ['#06080e', '#18203a'],
    width: 2166, floorTop: 396, floorBot: 532, dark: 0.34, tint: [6, 8, 16], mirror: 'odd',
    lamps: [...both([160, 540, 900], 120, 190, [150, 190, 255], 0.35), ...both([360, 720], 40, 140, [255, 60, 60], 0.2)],
    waves: [
      { at: 150, spawns: [{ type: 'camera', side: 'R', name: 'CAMERAMAN' }, { type: 'salary', side: 'R', delay: 0.5, name: 'NIGHT SHIFT' }, { type: 'salary', side: 'L', delay: 1.0, name: 'NIGHT SHIFT' }, { type: 'boom', side: 'R', delay: 1.6, name: 'BOOM OPERATOR' }] },
      { at: 850, spawns: [{ type: 'boom', side: 'L', name: 'BOOM OPERATOR' }, { type: 'camera', side: 'R', delay: 0.8, name: 'CAMERAMAN' }, { type: 'punk', side: 'R', delay: 1.6, name: 'RUNNER' }, { type: 'cop', side: 'L', delay: 2.2, name: 'SECURITY' }] },
      { at: 1500, spawns: [{ type: 'camera', side: 'R', name: 'CAMERAMAN' }, { type: 'camera', side: 'L', delay: 0.5, name: 'CAMERAMAN' }, { type: 'boom', side: 'R', delay: 1.4, name: 'BOOM OPERATOR' }, { type: 'hostess', side: 'L', delay: 2.0, name: 'WEATHER GIRL' }, { type: 'salary', side: 'R', delay: 2.6, name: 'NIGHT SHIFT' }] },
    ],
    props: [{ kind: 'boxes', x: 500, z: 70, item: 'coffee' }, { kind: 'crate', x: 1050, z: 35, item: 'pistol' }, { kind: 'drum', x: 1400, z: 75 }, { kind: 'boxes', x: 1900, z: 50, item: 'bento' }],
    exit: { kind: 'door', label: 'INTO THE FREIGHT LIFT' },
  },
  {
    // v49 (Philip 6 Dec): up five floors in the freight lift; the doors open on every floor and the dead pour in
    id: 'r5_lift', stage: 'ren', act: 5, title: 'DEAD AIR - FREIGHT LIFT', bg: ['bg_r5_lift'], bgFallback: ['#0a0c12', '#1c2030'],
    width: 1083, floorTop: 400, floorBot: 532, dark: 0.26, tint: [6, 8, 16], lift: true,
    lamps: [{ x: 270, y: 26, r: 260, col: [220, 230, 255] }, { x: 541, y: 26, r: 280, col: [230, 236, 255], flick: 0.2 }, { x: 812, y: 26, r: 260, col: [220, 230, 255] }, { x: 541, y: 260, r: 200, col: [255, 60, 60], flick: 0.1 }],
    waves: [], props: [],
    exit: { kind: 'door', label: 'INTO STUDIO 6' },
  },
  {
    id: 'r5_studio', stage: 'ren', act: 5, title: 'DEAD AIR - STUDIO 6', bg: ['bg_r5_studio'], bgFallback: ['#08060c', '#201830'],
    width: 2166, floorTop: 398, floorBot: 532, dark: 0.38, tint: [8, 6, 14], mirror: 'odd', demon: 1600,
    lamps: [...both([140, 470, 820], 40, 230, [255, 230, 190], 0.15), ...both([300, 650, 1000], 260, 120, [120, 170, 255], 0.3)],
    waves: [
      { at: 200, spawns: [{ type: 'boom', side: 'R', name: 'BOOM OPERATOR' }, { type: 'boom', side: 'L', delay: 0.6, name: 'BOOM OPERATOR' }, { type: 'salary', side: 'R', delay: 1.2, name: 'STUDIO AUDIENCE' }, { type: 'salary', side: 'L', delay: 1.4, name: 'STUDIO AUDIENCE' }, { type: 'camera', side: 'R', delay: 2.0, name: 'CAMERAMAN' }] },
      { at: 900, spawns: [{ type: 'camera', side: 'R', name: 'CAMERAMAN' }, { type: 'camera', side: 'L', delay: 1.2, name: 'CAMERAMAN' }, { type: 'hostess', side: 'R', delay: 2.0, name: 'WEATHER GIRL' }, { type: 'drone', side: 'L', delay: 2.6, name: 'CAMERA DRONE' }] },
      { at: 1550, spawns: [{ type: 'boom', side: 'R', name: 'BOOM OPERATOR' }, { type: 'camera', side: 'R', delay: 0.3, name: 'CAMERAMAN' }, { type: 'boom', side: 'L', delay: 0.6, name: 'BOOM OPERATOR' }, { type: 'brute', side: 'R', delay: 1.6, name: 'FLOOR MANAGER' }, { type: 'cop', side: 'L', delay: 2.2, name: 'SECURITY', gun: true }] },
    ],
    props: [{ kind: 'crate', x: 600, z: 40, item: 'rifle' }, { kind: 'boxes', x: 1150, z: 70, item: 'bento' }, { kind: 'drum', x: 1700, z: 75 }],
    exit: { kind: 'stairs', label: 'UP TO THE NEWS SET' },
  },
  {
    id: 'r5_set', stage: 'ren', act: 5, boss: 'anchor', title: 'THE ANCHORMAN', bg: ['bg_r5_set'], bgFallback: ['#06040a', '#1a1028'],
    width: 1083, floorTop: 396, floorBot: 532, dark: 0.38, tint: [8, 6, 16], demon: 0,
    lamps: [{ x: 140, y: 120, r: 220, col: [255, 230, 200], flick: 0.15 }, { x: 940, y: 120, r: 220, col: [255, 230, 200], flick: 0.15 }, { x: 540, y: 200, r: 340, col: [130, 180, 255], flick: 0.25 }, { x: 540, y: 60, r: 160, col: [255, 40, 40], flick: 0.1 }],
    waves: [{ at: 0, spawns: [{ type: 'boss', side: 'R', name: 'THE ANCHORMAN' }] }],
    props: [{ kind: 'drum', x: 200, z: 75 }, { kind: 'boxes', x: 880, z: 70, item: 'bento' }],
    exit: { kind: 'boss', label: '' },
  },
  // ---------------- Kyoko stage 5: MINISTRY TOWER (the security lobby, the records floor, the Director's office) ----------------
  {
    id: 'k5_lobby', stage: 'kyo', act: 5, title: 'MINISTRY TOWER - SECURITY LOBBY', bg: ['bg_k5_lobby'], bgFallback: ['#04080a', '#14202a'],
    width: 2166, floorTop: 396, floorBot: 532, dark: 0.34, tint: [4, 8, 10], mirror: 'odd',
    lamps: [...both([160, 540, 900], 100, 200, [200, 230, 255], 0.25), ...both([360, 720], 40, 140, [255, 60, 50], 0.3)],
    waves: [
      { at: 150, spawns: [{ type: 'agent', side: 'R', name: 'MINISTRY AGENT' }, { type: 'salary', side: 'R', delay: 0.5, name: 'CLERK' }, { type: 'salary', side: 'L', delay: 1.0, name: 'CLERK' }, { type: 'agent', side: 'L', delay: 1.6, name: 'MINISTRY AGENT' }] },
      { at: 850, spawns: [{ type: 'hazmat', side: 'R', name: 'CLEANER' }, { type: 'agent', side: 'L', delay: 0.8, name: 'MINISTRY AGENT' }, { type: 'cop', side: 'R', delay: 1.6, name: 'TOWER GUARD' }, { type: 'nurse', side: 'L', delay: 2.2, name: 'MINISTRY NURSE' }] },
      { at: 1500, spawns: [{ type: 'agent', side: 'R', name: 'MINISTRY AGENT' }, { type: 'agent', side: 'L', delay: 0.4, name: 'MINISTRY AGENT' }, { type: 'hazmat', side: 'R', delay: 1.4, name: 'CLEANER' }, { type: 'soldier', side: 'L', delay: 2.0, name: 'TOWER GUARD' }, { type: 'salary', side: 'R', delay: 2.6, name: 'CLERK' }] },
    ],
    props: [{ kind: 'boxes', x: 500, z: 70, item: 'coffee' }, { kind: 'crate', x: 1050, z: 35, item: 'pistol' }, { kind: 'drum', x: 1400, z: 75 }, { kind: 'boxes', x: 1900, z: 50, item: 'bento' }],
    exit: { kind: 'door', label: 'UP TO THE RECORDS FLOOR' },
  },
  {
    id: 'k5_records', stage: 'kyo', act: 5, title: 'MINISTRY TOWER - RECORDS FLOOR', bg: ['bg_k5_records'], bgFallback: ['#06080a', '#182018'],
    width: 2166, floorTop: 398, floorBot: 532, dark: 0.4, tint: [6, 8, 6], mirror: 'odd', demon: 1600,
    lamps: [...both([140, 470, 820], 60, 210, [220, 255, 200], 0.3), ...both([300, 650, 1000], 260, 120, [255, 200, 120], 0.2)],
    waves: [
      { at: 200, spawns: [{ type: 'hazmat', side: 'R', name: 'CLEANER' }, { type: 'agent', side: 'L', delay: 0.6, name: 'MINISTRY AGENT' }, { type: 'salary', side: 'R', delay: 1.2, name: 'ARCHIVIST' }, { type: 'salary', side: 'L', delay: 1.4, name: 'ARCHIVIST' }] },
      { at: 900, spawns: [{ type: 'hazmat', side: 'R', name: 'CLEANER' }, { type: 'hazmat', side: 'L', delay: 1.2, name: 'CLEANER' }, { type: 'doctor', side: 'R', delay: 2.0, name: 'MINISTRY DOCTOR' }, { type: 'crow', side: 'L', delay: 2.6, name: 'PAPER CROW' }] },
      { at: 1550, spawns: [{ type: 'agent', side: 'R', name: 'MINISTRY AGENT' }, { type: 'agent', side: 'R', delay: 0.3, name: 'MINISTRY AGENT' }, { type: 'hazmat', side: 'L', delay: 0.6, name: 'CLEANER' }, { type: 'brute', side: 'R', delay: 1.6, name: 'SECTION CHIEF' }, { type: 'soldier', side: 'L', delay: 2.2, name: 'TOWER GUARD', gun: true }] },
    ],
    props: [{ kind: 'crate', x: 600, z: 40, item: 'rifle' }, { kind: 'boxes', x: 1150, z: 70, item: 'bento' }, { kind: 'drum', x: 1700, z: 75 }],
    exit: { kind: 'stairs', label: 'UP TO THE TOP FLOOR' },
  },
  {
    id: 'k5_office', stage: 'kyo', act: 5, boss: 'director', title: 'THE DIRECTOR', bg: ['bg_k5_office'], bgFallback: ['#06060a', '#1a1420'],
    width: 1083, floorTop: 396, floorBot: 532, dark: 0.38, tint: [8, 6, 10], demon: 0,
    lamps: [{ x: 140, y: 140, r: 220, col: [255, 220, 170], flick: 0.1 }, { x: 940, y: 140, r: 220, col: [255, 220, 170], flick: 0.1 }, { x: 540, y: 220, r: 340, col: [255, 60, 60], flick: 0.2 }],
    waves: [{ at: 0, spawns: [{ type: 'boss', side: 'R', name: 'THE DIRECTOR' }] }],
    props: [{ kind: 'drum', x: 200, z: 75 }, { kind: 'boxes', x: 880, z: 70, item: 'bento' }],
    exit: { kind: 'boss', label: '' },
  },
];
// ---------------- Stage 6, shared: THE LAST STOP (the crater, the ghost platform, the end of the line) ----------------
// both fighters play the same three rooms; each hero gets a copy so the stage runs on from their own stage 5
function finale(hero: 'ren' | 'kyo'): Room[] {
  const p = hero === 'ren' ? 'r6_' : 'k6_', rival = hero === 'ren' ? 'KYOKO SHIBA' : 'REN ASAGIRI';
  return [
    {
      id: p + 'crater', stage: hero, act: 6, title: 'THE LAST STOP - THE CRATER', bg: ['bg_f_crater'], bgFallback: ['#04060a', '#10201a'],
      width: 2166, floorTop: 396, floorBot: 532, dark: 0.36, tint: [4, 10, 8], mirror: 'odd',
      lamps: [...both([180, 560, 920], 90, 220, [140, 255, 200], 0.3), ...both([380, 760], 200, 160, [255, 80, 60], 0.25)],
      waves: [
        { at: 150, spawns: [{ type: 'passenger', side: 'R', name: 'PALE PASSENGER' }, { type: 'passenger', side: 'R', delay: 0.3, name: 'PALE PASSENGER' }, { type: 'passenger', side: 'L', delay: 0.8, name: 'PALE PASSENGER' }, { type: 'punk', side: 'L', delay: 1.4, name: 'THRALL' }, { type: 'passenger', side: 'R', delay: 1.8, name: 'PALE PASSENGER' }] },
        { at: 800, spawns: [{ type: 'porter', side: 'R', name: 'BAGGAGE PORTER' }, { type: 'passenger', side: 'L', delay: 0.6, name: 'PALE PASSENGER' }, { type: 'passenger', side: 'L', delay: 0.9, name: 'PALE PASSENGER' }, { type: 'dancer', side: 'R', delay: 1.6, name: 'MASKED DANCER' }, { type: 'drowned', side: 'L', delay: 2.2, name: 'DROWNED DIVER' }] },
        { at: 1500, spawns: [{ type: 'porter', side: 'R', name: 'BAGGAGE PORTER' }, { type: 'passenger', side: 'L', delay: 0.4, name: 'PALE PASSENGER' }, { type: 'passenger', side: 'R', delay: 0.8, name: 'PALE PASSENGER' }, { type: 'agent', side: 'L', delay: 1.4, name: 'MINISTRY AGENT' }, { type: 'camera', side: 'R', delay: 2.0, name: 'CAMERAMAN' }, { type: 'passenger', side: 'L', delay: 2.4, name: 'PALE PASSENGER' }] },
      ],
      props: [{ kind: 'boxes', x: 520, z: 70, item: 'bento' }, { kind: 'crate', x: 1050, z: 35, item: 'pistol' }, { kind: 'drum', x: 1400, z: 75 }, { kind: 'boxes', x: 1880, z: 50, item: 'coffee' }],
      exit: { kind: 'door', label: 'ON TO THE LAST PLATFORM' },
    },
    {
      id: p + 'platform', stage: hero, act: 6, title: 'THE LAST STOP - THE LAST PLATFORM', bg: ['bg_f_platform'], bgFallback: ['#04080a', '#102018'],
      width: 2166, floorTop: 398, floorBot: 532, dark: 0.4, tint: [4, 10, 8], mirror: 'odd', demon: 1700,
      lamps: [...both([150, 500, 860], 70, 200, [160, 255, 210], 0.35), ...both([320, 690], 250, 130, [255, 220, 160], 0.2)],
      waves: [
        { at: 200, spawns: [{ type: 'passenger', side: 'R', name: 'PALE PASSENGER' }, { type: 'passenger', side: 'L', delay: 0.4, name: 'PALE PASSENGER' }, { type: 'porter', side: 'R', delay: 1.0, name: 'BAGGAGE PORTER' }, { type: 'passenger', side: 'L', delay: 1.4, name: 'PALE PASSENGER' }, { type: 'passenger', side: 'R', delay: 1.8, name: 'PALE PASSENGER' }] },
        { at: 950, spawns: [{ type: 'rival', side: 'R', name: rival }] },
        { at: 1600, spawns: [{ type: 'porter', side: 'R', name: 'BAGGAGE PORTER' }, { type: 'porter', side: 'L', delay: 0.8, name: 'BAGGAGE PORTER' }, { type: 'passenger', side: 'R', delay: 1.2, name: 'PALE PASSENGER' }, { type: 'passenger', side: 'L', delay: 1.5, name: 'PALE PASSENGER' }, { type: 'hazmat', side: 'R', delay: 2.0, name: 'CLEANER' }, { type: 'taiko', side: 'L', delay: 2.6, name: 'TAIKO DRUMMER' }] },
      ],
      props: [{ kind: 'crate', x: 600, z: 40, item: 'rifle' }, { kind: 'boxes', x: 1300, z: 70, item: 'bento' }, { kind: 'drum', x: 1800, z: 75 }],
      exit: { kind: 'stairs', label: 'DOWN TO THE END OF THE LINE' },
    },
    {
      id: p + 'last', stage: hero, act: 6, boss: 'lastpass', title: 'THE LAST PASSENGER', bg: ['bg_f_last'], bgFallback: ['#040608', '#10181a'],
      width: 1083, floorTop: 396, floorBot: 532, dark: 0.4, tint: [4, 10, 8], demon: 0,
      lamps: [{ x: 140, y: 140, r: 220, col: [160, 255, 210], flick: 0.2 }, { x: 940, y: 140, r: 220, col: [160, 255, 210], flick: 0.2 }, { x: 540, y: 160, r: 380, col: [200, 255, 230], flick: 0.3 }],
      waves: [{ at: 0, spawns: [{ type: 'boss', side: 'R', name: 'THE LAST PASSENGER' }] }],
      props: [{ kind: 'drum', x: 200, z: 75 }, { kind: 'boxes', x: 880, z: 70, item: 'bento' }],
      exit: { kind: 'boss', label: '' },
    },
  ];
}
ROOMS.push(...finale('ren'), ...finale('kyo'));
// phase 3 of the Conductor: he drags Ren out through the windscreen onto the roof of the runaway cab (not a room you walk into)
export const CAB_ROOF: Room = {
  id: 'cabroof', title: 'THE ROOF - LAST STOP', bg: ['bg_roof'], bgFallback: ['#06040a', '#1a0a14'],
  width: 1083, floorTop: 400, floorBot: 494, dark: 0.42, tint: [16, 2, 8], roof: true, shake: 2, split: 386, demon: 0,
  lamps: [], sweep: { y0: 0, y1: 540, col: [255, 120, 60], every: 0.9 },
  waves: [], props: [], exit: { kind: 'boss', label: '' },
};
export const KYO_START = ROOMS.findIndex((r) => r.id === 'k_check');
export const heroOf = (r: Room) => r.stage || 'ren';
export const stageOf = (r: Room) => heroOf(r) + (r.act || 1);
// stage names and where each starts
export const STAGE_NAME: Record<string, string> = { ren1: 'LAST TRAIN TO KUROZAKI', ren2: 'NEON SPRAWL', ren3: 'THE RIFT', kyo1: 'QUARANTINE LINE', kyo2: 'MINISTRY DOWN', kyo3: 'THOUSAND GATES', ren4: 'RED LANTERN ROW', ren5: 'DEAD AIR', kyo4: 'THE FLOODWORKS', kyo5: 'MINISTRY TOWER', ren6: 'THE LAST STOP', kyo6: 'THE LAST STOP' };
export const stageStart = (hero: 'ren' | 'kyo', act: number) => ROOMS.findIndex((r) => heroOf(r) === hero && (r.act || 1) === act);

// the bottoms of painted furniture that pokes out onto the floor at the back, as screen y at 13 even steps across
// one 1083 px picture (x = 0, 90, 180 ... 1083); nobody may stand with their feet behind these (Game.zTop)
export const BACK_Y: Record<string, number[]> = {
  bg_r5_studio: [478, 448, 465, 465, 400, 396, 396, 396, 396, 396, 396, 412, 412],
  bg_r5_lobby: [490, 486, 476, 463, 446, 400, 396, 396, 396, 396, 396, 396, 396],
  bg_r5_set: [414, 412, 400, 396, 396, 396, 396, 396, 396, 396, 396, 412, 414],
  bg_k5_lobby: [500, 490, 465, 420, 400, 396, 396, 396, 396, 396, 396, 425, 425],
  bg_r4_house: [430, 430, 404, 398, 398, 400, 400, 398, 398, 398, 404, 418, 418],
  bg_k_lobby: [376, 386, 396, 382, 360, 360, 360, 360, 360, 360, 360, 360, 360],
  bg_k_theatre: [388, 394, 398, 380, 360, 360, 360, 360, 360, 360, 360, 360, 360],
  bg_car: [390, 390, 390, 390, 390, 390, 390, 390, 390, 390, 390, 390, 390],
  bg_car2: [390, 390, 390, 390, 390, 390, 390, 390, 390, 390, 390, 390, 390],
  bg_car4: [390, 390, 390, 390, 390, 390, 390, 390, 390, 390, 390, 390, 390],
  bg_cab: [372, 372, 372, 372, 372, 372, 372, 380, 388, 388, 388, 388, 388],
  bg_k_market: [394, 394, 396, 396, 380, 380, 392, 380, 394, 394, 394, 380, 380],
};
