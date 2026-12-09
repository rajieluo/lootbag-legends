import { describe, expect, it } from 'vitest';
import { nextVoiceLine } from '../src/data/voiceLines';

describe('voice line order', () => {
  it('goes 1, 2, 3, 4 by ults used, then starts over, per champion and line set', () => {
    expect([0, 1, 2, 3, 4].map(() => nextVoiceLine('rex:lines', 4))).toEqual([0, 1, 2, 3, 0]);
    expect(nextVoiceLine('rex:close', 4)).toBe(0);
    expect(nextVoiceLine('brakka:lines', 4)).toBe(0);
  });
});
