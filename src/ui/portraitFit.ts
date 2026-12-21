/**
 * How far down a champion's 3D picture sits in its round portrait on the menu, so a tall one (Brakka) stays inside
 * the ring instead of poking out of the top (Roger, Dec 21). All sizes are shares of the picture's side.
 */

/** The portrait's disc, seen from the picture laid over it at `scale` times its size, `lift` of the disc's size above its middle. */
export const discIn = (scale: number, lift: number) => ({ cx: 0.5, cy: 0.5 + lift / scale, r: 0.5 / scale });
export type Disc = ReturnType<typeof discIn>;

/** The furthest a champion is lowered: past this its feet and face would be lost for the sake of a banner. */
export const MAX_DROP = 0.15;
/** Thin tips (a sword's point, a feather) may still reach over the rim: this share of the drawn pixels is let through. */
const TIPS = 0.01;
/** Only what stands over the middle of the disc counts: a wing or a blade held out sideways is not helped by lowering. */
const MIDDLE = 0.8;

/** `rgba`: the picture's pixels, `n` a side. 0 for a champion that already fits. */
export function portraitDrop(rgba: ArrayLike<number>, n: number, disc: Disc): number {
  const over: number[] = [];
  let drawn = 0;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if (rgba[(y * n + x) * 4 + 3] < 64) continue;
    drawn++;
    const dx = (x + 0.5) / n - disc.cx;
    if (Math.abs(dx) > disc.r * MIDDLE) continue;
    const need = disc.cy - Math.sqrt(disc.r ** 2 - dx ** 2) - y / n;
    if (need > 0) over.push(need);
  }
  over.sort((a, b) => b - a);
  return Math.min(MAX_DROP, over[Math.floor(drawn * TIPS)] ?? 0);
}
