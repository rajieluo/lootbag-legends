import { describe, expect, it } from 'vitest';
import { HITSTOP_PRESETS, hitstopMs } from '../src/ui/hitstop';

describe('hitstop', () => {
  const p = HITSTOP_PRESETS.find((x) => x.name === 'medium')!;
  it('freezes on melee autos and on every crit', () => {
    expect(hitstopMs({ crit: false }, false, p)).toBe(p.melee);
    expect(hitstopMs({ crit: true }, true, p)).toBe(p.crit);
    expect(hitstopMs({ crit: true, skill: 'Fireblast' }, false, p)).toBe(p.crit);
  });
  it('skips ranged autos and plain skill hits', () => {
    expect(hitstopMs({ crit: false }, true, p)).toBe(0);
    expect(hitstopMs({ crit: false, skill: 'Fireblast' }, false, p)).toBe(0);
  });
  it('presets get longer, crits longer than melee', () => {
    for (let i = 1; i < HITSTOP_PRESETS.length; i++) {
      expect(HITSTOP_PRESETS[i].melee).toBeGreaterThan(HITSTOP_PRESETS[i - 1].melee);
      expect(HITSTOP_PRESETS[i].crit).toBeGreaterThan(HITSTOP_PRESETS[i].melee);
    }
  });
});

describe('hitstop ease', () => {
  it('holds still, then ramps back to full speed', async () => {
    const { hitstopRate } = await import('../src/ui/hitstop');
    const p = HITSTOP_PRESETS.find((x) => x.name === 'video')!;
    expect(hitstopRate(100, 100, p)).toBe(0);
    expect(hitstopRate(40, 100, p)).toBe(0);
    expect(hitstopRate(0, 100, p)).toBe(1);
    expect(hitstopRate(17.5, 100, p)).toBeCloseTo(0.5);
    expect(hitstopRate(10, 100, HITSTOP_PRESETS[1])).toBe(0);
  });
});
