import { describe, expect, it } from 'vitest';
import { PORTABLE as P, plog } from '../src/sim/pmath';

describe('portable fight maths', () => {
  const close = (a: number, b: number) => expect(Math.abs(a - b)).toBeLessThan(1e-14 * Math.max(1, Math.abs(b)));
  it('matches the browser to the last digits', () => {
    for (let i = -4000; i <= 4000; i++) {
      const x = i * 0.0371;
      close(P.sin(x), Math.sin(x));
      close(P.cos(x), Math.cos(x));
      close(P.asin(i / 4000), Math.asin(i / 4000));
      for (const y of [-300, -2.5, -0, 0, 0.3, 7, 900]) {
        close(P.atan2(y, x), Math.atan2(y, x));
        close(P.hypot(x, y), Math.hypot(x, y));
      }
      if (i > 0) close(plog(x), Math.log(x));
    }
  });
  it('handles the axes like Math.atan2', () => {
    for (const y of [0, -0, 1, -1]) for (const x of [0, -0, 1, -1]) expect(P.atan2(y, x)).toBe(Math.atan2(y, x));
  });
  it('gives these exact values on every engine', () => {
    let h = 0;
    for (let i = 1; i < 500; i++) h = (h * 0.7 + P.sin(i * 1.37) + P.cos(i * 0.91) + P.atan2(i, 77 - i) + P.asin(i / 500) + P.hypot(i, 3) + plog(i)) % 1000;
    expect(h).toMatchInlineSnapshot(`166.55577818377242`);
  });
});
