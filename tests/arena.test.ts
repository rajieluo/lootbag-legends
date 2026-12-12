import { describe, expect, it } from 'vitest';
import { ARENA_IDS, arenaSvg } from '../src/art/arenaArt';
import { arenaFor } from '../src/ui/arenaView';

describe('arena floors', () => {
  it('has the three painted floors, each a full picture', () => {
    expect(ARENA_IDS).toEqual(['sands', 'sanctum', 'glade']);
    for (const id of ARENA_IDS) expect(arenaSvg(id)).toMatch(/^<svg .*<\/svg>$/s);
  });

  it('gives a fight the same floor every time (replays)', () => {
    for (const seed of [0, 1, 1234, 0xffffffff]) expect(arenaFor(seed)).toBe(arenaFor(seed));
  });

  it('spreads fights evenly over the plain floor and the painted ones', () => {
    const n: Record<string, number> = { plain: 0, sands: 0, sanctum: 0, glade: 0 };
    for (let seed = 0; seed < 4000; seed++) n[arenaFor(seed * 7919 + 13) ?? 'plain']++;
    for (const id of Object.keys(n)) expect(n[id]).toBeGreaterThan(850);
  });
});
