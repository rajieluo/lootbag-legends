import { describe, expect, it } from 'vitest';
import { randomVoiceLine } from '../src/data/voiceLines';

describe('voice line pick', () => {
  it('picks any of the lines at random', () => {
    const seen = new Set(Array.from({ length: 400 }, () => randomVoiceLine(4)));
    expect([...seen].sort()).toEqual([0, 1, 2, 3]);
  });
});
