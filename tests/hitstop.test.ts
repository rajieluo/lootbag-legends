import { describe, expect, it } from 'vitest';
import { HITSTOP, hitstopMs, hitstopRate } from '../src/ui/hitstop';

describe('hitstop', () => {
  it('freezes on melee autos and on every crit', () => {
    expect(hitstopMs({ crit: false }, false)).toBe(HITSTOP.melee);
    expect(hitstopMs({ crit: true }, true)).toBe(HITSTOP.crit);
    expect(hitstopMs({ crit: true, skill: 'Fireblast' }, false)).toBe(HITSTOP.crit);
    expect(HITSTOP.crit).toBeGreaterThan(HITSTOP.melee);
  });
  it('skips ranged autos and plain skill hits', () => {
    expect(hitstopMs({ crit: false }, true)).toBe(0);
    expect(hitstopMs({ crit: false, skill: 'Fireblast' }, false)).toBe(0);
  });
  it('holds still, then ramps back to full speed', () => {
    expect(hitstopRate(100, 100, 0.35)).toBe(0);
    expect(hitstopRate(40, 100, 0.35)).toBe(0);
    expect(hitstopRate(0, 100, 0.35)).toBe(1);
    expect(hitstopRate(17.5, 100, 0.35)).toBeCloseTo(0.5);
    expect(hitstopRate(10, 100, 0)).toBe(0);
  });
});
