// v20 picture effects (Philip 3 Dec picked 1, 2, 4, 9, 10 of the ten VFX ideas):
// 1 OVA impact frames (two-tone crimson/black, works without canvas filters so iPad Safari gets it too),
// 2 wet-floor reflections, 4 afterimages (drawn from Game), 9 last-enemy KO (driven from Game),
// 10 the old-OVA-tape look on ultimates and boss intros.
const W = 960, H = 540;

// ---------- 1: impact frame ----------
// the picture so far is cut to two tones: bright shapes go crimson on black, then (second half) black on crimson
export function impactFrame(c: CanvasRenderingContext2D, k: number, phase: number, bw = false) {
  let img: ImageData;
  try { img = c.getImageData(0, 0, c.canvas.width, c.canvas.height); } catch { return; }
  const d = img.data, n = d.length;
  // threshold from the scene's own brightness so dark rooms still give clear silhouettes
  let sum = 0, cnt = 0; for (let i = 0; i < n; i += 4 * 97) { sum += d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; cnt++; }
  const thr = Math.max(34, Math.min(170, (sum / Math.max(1, cnt)) * 1.6));
  const inv = phase % 2 === 1;
  // v63: the Ultimate's impact frames are stark black and white (a negative on the second frame)
  const hiR = bw ? (inv ? 0 : 255) : inv ? 10 : 236, hiG = bw ? hiR : inv ? 0 : 26, hiB = bw ? hiR : inv ? 6 : 44, loR = bw ? 255 - hiR : inv ? 196 : 10, loG = bw ? loR : inv ? 14 : 0, loB = bw ? loR : inv ? 30 : 6;
  for (let i = 0; i < n; i += 4) {
    const l = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;
    if (l > thr) { d[i] = hiR; d[i + 1] = hiG; d[i + 2] = hiB; } else { d[i] = loR; d[i + 1] = loG; d[i + 2] = loB; }
  }
  c.putImageData(img, 0, 0);
  void k;
}

// ---------- 2: wet floor reflections ----------
let rc: HTMLCanvasElement | null = null, rx: CanvasRenderingContext2D | null = null;
export function reflectCanvas(): CanvasRenderingContext2D | null {
  if (!rc) { rc = document.createElement('canvas'); rc.width = W / 2; rc.height = H / 2; rx = rc.getContext('2d'); }
  if (!rx) return null;
  rx.setTransform(1, 0, 0, 1, 0, 0); rx.globalAlpha = 1; rx.globalCompositeOperation = 'source-over'; rx.clearRect(0, 0, W / 2, H / 2);
  rx.setTransform(0.5, 0, 0, 0.5, 0, 0);
  return rx;
}
// mirror one body about its own floor line (squashed, as a wet floor shows it)
export function mirrorAbout(x: CanvasRenderingContext2D, floorY: number, squash = 0.62) { x.translate(0, floorY); x.scale(1, -squash); x.translate(0, -floorY); }
export function blitReflections(c: CanvasRenderingContext2D, top: number, alpha: number, t: number) {
  if (!rc) return;
  c.save(); c.beginPath(); c.rect(0, top, W, H - top); c.clip(); c.globalAlpha = alpha;
  // a slow ripple: the reflection drawn in a few horizontal bands nudged sideways
  const bands = 6, bh = (H - top) / bands;
  for (let b = 0; b < bands; b++) { const y0 = top + b * bh, dx = Math.sin(t * 2.2 + b * 1.7) * (1 + b * 0.5);
    const sy = y0 / 2, sh = Math.min(bh / 2 + 1, H / 2 - sy); if (sh > 0) c.drawImage(rc, 0, sy, W / 2, sh, dx, y0, W, sh * 2); }
  c.restore();
}

// ---------- v38 cast shadows (Philip 6 Dec: "characters in this game have shadows") ----------
// every body is drawn again, half size, flattened onto the floor and leaned back, then filled black and laid over the floor softly
let sc2: HTMLCanvasElement | null = null, sx: CanvasRenderingContext2D | null = null;
export function shadowCanvas(): CanvasRenderingContext2D | null {
  if (!sc2) { sc2 = document.createElement('canvas'); sc2.width = W / 2; sc2.height = H / 2; sx = sc2.getContext('2d'); }
  if (!sx) return null;
  sx.setTransform(1, 0, 0, 1, 0, 0); sx.globalAlpha = 1; sx.globalCompositeOperation = 'source-over'; sx.clearRect(0, 0, W / 2, H / 2);
  sx.setTransform(0.5, 0, 0, 0.5, 0, 0);
  return sx;
}
// lay one body down on its own floor line: squashed to a third of its height and leaned back to the right, as if lit from the front left
export function castAbout(x: CanvasRenderingContext2D, footX: number, floorY: number, lean = -0.62, squash = 0.3) { x.translate(footX, floorY); x.transform(1, 0, lean, squash, 0, 0); x.translate(-footX, -floorY); }
export function blitShadows(c: CanvasRenderingContext2D, top: number, alpha: number) {
  if (!sc2 || !sx) return;
  sx.setTransform(1, 0, 0, 1, 0, 0); sx.globalAlpha = 1; sx.globalCompositeOperation = 'source-in'; sx.fillStyle = '#05040a'; sx.fillRect(0, 0, W / 2, H / 2); sx.globalCompositeOperation = 'source-over';
  c.save(); c.beginPath(); c.rect(0, top - 6, W, H - top + 6); c.clip(); c.globalAlpha = alpha; c.imageSmoothingEnabled = true;
  c.drawImage(sc2, 0, 0, W / 2, H / 2, 0, 0, W, H); c.restore();
}

// ---------- 10: old OVA tape look ----------
let grain: HTMLCanvasElement | null = null, gc: HTMLCanvasElement | null = null, gx: CanvasRenderingContext2D | null = null;
function grainTile() {
  if (grain) return grain;
  grain = document.createElement('canvas'); grain.width = grain.height = 128; const g = grain.getContext('2d')!; const id = g.createImageData(128, 128);
  for (let i = 0; i < id.data.length; i += 4) { const v = Math.random() * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
  g.putImageData(id, 0, 0); return grain;
}
export function filmLook(c: CanvasRenderingContext2D, k: number, t: number) {
  if (k <= 0.01) return;
  const cw = c.canvas.width, ch = c.canvas.height;
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
  // colour fringe: red copy nudged right, cyan copy nudged left, laid on lightly
  if (!gc) { gc = document.createElement('canvas'); gx = gc.getContext('2d'); }
  if (gx && gc) {
    if (gc.width !== cw || gc.height !== ch) { gc.width = cw; gc.height = ch; }
    for (const [col, dx] of [['#ff0000', 3], ['#00ffff', -3]] as [string, number][]) {
      gx.globalCompositeOperation = 'source-over'; gx.clearRect(0, 0, cw, ch); gx.drawImage(c.canvas, 0, 0);
      gx.globalCompositeOperation = 'multiply'; gx.fillStyle = col; gx.fillRect(0, 0, cw, ch);
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.16 * k; c.drawImage(gc, dx * (cw / W), 0);
    }
  }
  // warm film cast and a slow gate flicker
  c.globalCompositeOperation = 'soft-light'; c.globalAlpha = (0.22 + 0.05 * Math.sin(t * 31)) * k; c.fillStyle = '#ffb070'; c.fillRect(0, 0, cw, ch);
  // grain
  const gt = grainTile(); c.globalCompositeOperation = 'overlay'; c.globalAlpha = 0.22 * k;
  const ox = Math.floor(Math.random() * 128), oy = Math.floor(Math.random() * 128);
  for (let y = -oy; y < ch; y += 128) for (let x = -ox; x < cw; x += 128) c.drawImage(gt, x, y);
  // faint tape lines and one rolling brighter band
  c.globalCompositeOperation = 'multiply'; c.globalAlpha = 0.1 * k; c.fillStyle = '#000';
  for (let y = 0; y < ch; y += 3) c.fillRect(0, y, cw, 1);
  const by = ((t * 70) % (ch + 80)) - 40; c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.05 * k; c.fillStyle = '#ffe0c0'; c.fillRect(0, by, cw, 26);
  // heavier corners
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = k;
  const g = c.createRadialGradient(cw / 2, ch / 2, ch * 0.3, cw / 2, ch / 2, cw * 0.6); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(10,0,4,0.55)'); c.fillStyle = g; c.fillRect(0, 0, cw, ch);
  c.restore();
}

// v63 ink-wash freeze: drains the colour from what is drawn so far (the stage) and darkens it a touch, like an ink painting
export function inkWash(c: CanvasRenderingContext2D, k: number) {
  if (k <= 0.01) return;
  c.save(); c.globalCompositeOperation = 'saturation'; c.globalAlpha = Math.min(1, k); c.fillStyle = '#808080'; c.fillRect(-W, -H, W * 3, H * 3);
  c.globalCompositeOperation = 'multiply'; c.globalAlpha = 0.45 * k; c.fillStyle = '#9890a0'; c.fillRect(-W, -H, W * 3, H * 3); c.restore();
}
// v63 the heavier OVA look while an Ultimate plays: tight scanlines tinted in the hero's colour and a faint picture weave
export function ovaLines(c: CanvasRenderingContext2D, t: number, kyo: boolean, k: number) {
  if (k <= 0.01) return;
  c.save(); c.globalCompositeOperation = 'multiply'; c.globalAlpha = 0.16 * k; c.fillStyle = '#000'; for (let y = (Math.floor(t * 60) % 2); y < H; y += 2) c.fillRect(0, y, W, 1);
  c.globalCompositeOperation = 'overlay'; c.globalAlpha = 0.18 * k; c.fillStyle = kyo ? '#ff2050' : '#a040ff'; c.fillRect(0, 0, W, H);
  const wy = ((t * 140) % (H + 60)) - 30; c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.06 * k; c.fillStyle = '#fff'; c.fillRect(0, wy, W, 3); c.restore();
}
