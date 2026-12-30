/**
 * Hektor's Runic Snare: a magic circle painted once onto two canvases, which the 2D arena shows as images and the 3D
 * arena as floor decals. The band of runes turns one way and the star inside it the other, so nothing is redrawn
 * while a fight runs.
 */

/** Canvas size in pixels; the circle's edge is EDGE of the way out, which leaves room for the glow. */
const SIZE = 512;
const EDGE = 0.94;
/** How wide to draw the canvas for a circle of radius 1. */
export const RUNE_SPAN = 2 / EDGE;
/** Radians per second: the band of runes, and the star turning against it. */
export const RUNE_SPIN = 0.35;
export const STAR_SPIN = -0.6;
/** Seconds the ring takes to open when it is cast. */
const OPEN = 0.3;

/** How far open the ring is `age` seconds after the cast: 0.4 to 1, with a small overshoot. */
export function ringOpen(age: number): number {
  const q = Math.min(1, Math.max(0, age / OPEN)) - 1;
  return 0.4 + 0.6 * (1 + 2.2 * q * q * q + 1.2 * q * q);
}

/** Invented glyphs, not a real alphabet: strokes as x, y pairs in a box from -1 to 1. */
const GLYPHS: readonly (readonly (readonly number[])[])[] = [
  [[0, -1, 0, 1], [0, -1, 0.7, -0.4, 0, 0.2]],
  [[-0.6, 1, -0.6, -1, 0.6, 0, 0.6, 1]],
  [[0, -1, 0, 1], [-0.7, -0.3, 0, -1, 0.7, -0.3], [-0.5, 0.5, 0.5, 0.5]],
  [[-0.6, -1, 0.6, -0.3, -0.6, 0.4], [0.6, -0.3, 0.6, 1]],
  [[0, -1, 0.65, 0, 0, 1, -0.65, 0, 0, -1], [0, -0.3, 0, 0.3]],
  [[-0.5, -1, -0.5, 1], [-0.5, -0.6, 0.6, -1], [-0.5, 0.1, 0.6, -0.3]],
  [[-0.7, -1, 0, -0.1, 0.7, -1], [0, -0.1, 0, 1], [-0.5, 0.6, 0.5, 0.2]],
  [[-0.6, 1, 0, -1, 0.6, 1], [0, -0.1, 0, 1]],
];
const RUNES = 12;

function canvas(paint: (c: CanvasRenderingContext2D, R: number) => void): HTMLCanvasElement {
  const el = document.createElement('canvas');
  el.width = el.height = SIZE;
  const c = el.getContext('2d')!;
  c.translate(SIZE / 2, SIZE / 2);
  c.lineCap = c.lineJoin = 'round';
  paint(c, (SIZE / 2) * EDGE);
  return el;
}

/** Strokes a path as a glowing line: a dark edge so it reads on pale floors, violet, then a light core. */
function glow(c: CanvasRenderingContext2D, path: Path2D, w: number) {
  c.strokeStyle = 'rgba(46, 16, 101, 0.6)';
  c.lineWidth = w * 2.4;
  c.stroke(path);
  c.strokeStyle = '#a855f7';
  c.lineWidth = w * 1.4;
  c.stroke(path);
  c.strokeStyle = '#f3e8ff';
  c.lineWidth = w * 0.6;
  c.stroke(path);
}

function circle(r: number): Path2D {
  const p = new Path2D();
  p.arc(0, 0, r, 0, Math.PI * 2);
  return p;
}

/** The outer band: two rings with the runes standing between them, on a violet wash that covers the whole circle. */
function paintBand(c: CanvasRenderingContext2D, R: number) {
  c.fillStyle = 'rgba(76, 29, 149, 0.38)';
  c.fill(circle(R));
  const band = circle(R);
  band.addPath(circle(R * 0.68));
  c.fillStyle = 'rgba(46, 16, 101, 0.5)';
  c.fill(band, 'evenodd');
  glow(c, circle(R * 0.98), 7);
  glow(c, circle(R * 0.68), 4);
  for (let i = 0; i < RUNES; i++) {
    c.save();
    c.rotate((i * Math.PI * 2) / RUNES);
    c.translate(0, -R * 0.83);
    const p = new Path2D();
    for (const s of GLYPHS[(i * 5) % GLYPHS.length]) {
      for (let k = 0; k < s.length; k += 2) p[k ? 'lineTo' : 'moveTo'](s[k] * R * 0.085, s[k + 1] * R * 0.095);
    }
    glow(c, p, 6);
    c.restore();
  }
}

/** The inside: a seven-pointed star around a small ring with one rune in it. */
function paintStar(c: CanvasRenderingContext2D, R: number) {
  const star = new Path2D();
  for (let i = 0; i < 7; i++) {
    const a = (i * 3 * Math.PI * 2) / 7 - Math.PI / 2;
    star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * R * 0.65, Math.sin(a) * R * 0.65);
  }
  star.closePath();
  glow(c, star, 3.5);
  c.fillStyle = 'rgba(46, 16, 101, 0.75)';
  c.fill(circle(R * 0.2));
  glow(c, circle(R * 0.2), 4);
  const p = new Path2D();
  for (const s of GLYPHS[4]) for (let k = 0; k < s.length; k += 2) p[k ? 'lineTo' : 'moveTo'](s[k] * R * 0.11, s[k + 1] * R * 0.12);
  glow(c, p, 5);
}

let painted: { band: HTMLCanvasElement; star: HTMLCanvasElement } | undefined;
/** The two layers, painted the first time a snare is shown. */
export function runeRing() {
  return (painted ??= { band: canvas(paintBand), star: canvas(paintStar) });
}
