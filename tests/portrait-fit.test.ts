import { describe, expect, it } from 'vitest';
import { MAX_DROP, discIn, portraitDrop, standDrop } from '../src/ui/portraitFit';

const N = 100, disc = discIn(1.5, 0.1), stand = standDrop(disc);
/** A picture with solid boxes drawn on it: [left, top, right, bottom]. */
function picture(...boxes: [number, number, number, number][]) {
  const px = new Uint8ClampedArray(N * N * 4);
  for (const [l, t, r, b] of boxes) for (let y = t; y < b; y++) for (let x = l; x < r; x++) px[(y * N + x) * 4 + 3] = 255;
  return px;
}
const rim = (disc.cy - disc.r) * N; // the top of the disc, in pixels

describe('champion pictures in the menu rings', () => {
  it('stands a champion that fits on the lower edge of the ring', () => {
    expect(portraitDrop(picture([40, 40, 60, 80]), N, disc)).toBe(stand);
    expect(portraitDrop(picture(), N, disc)).toBe(stand);
  });
  it('lowers a tall champion until its head is under the rim', () => {
    const top = Math.round(rim) - 11;
    const drop = portraitDrop(picture([40, top, 60, 80]), N, disc);
    expect(top + drop * N).toBeGreaterThan(rim - 1);
    expect(drop).toBeGreaterThan(stand);
    expect(drop).toBeLessThan(MAX_DROP);
  });
  it('never lowers past the limit', () => {
    expect(portraitDrop(picture([40, 0, 60, 80]), N, disc)).toBe(MAX_DROP);
  });
  it('ignores thin tips and things held out to the side', () => {
    expect(portraitDrop(picture([30, 40, 70, 80], [50, 10, 51, 25]), N, disc)).toBe(stand);
    expect(portraitDrop(picture([40, 40, 60, 80], [5, 5, 20, 60]), N, disc)).toBe(stand);
  });
});
