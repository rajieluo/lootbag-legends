import { describe, expect, it } from 'vitest';
import { searraArrives } from '../src/game/searraEvent';

const run = {};

describe("Searra's arrival", () => {
  it('a fresh account meets her after its third run', () => {
    expect([1, 2, 3].map((n) => searraArrives(run, n, false, false))).toEqual([false, false, true]);
  });
  it('a player with more than three runs meets her after the next one', () => {
    expect(searraArrives(run, 41, false, false)).toBe(true);
  });
  it('never twice, never on a tutorial or daily run, and Doom goes first', () => {
    expect(searraArrives(run, 5, true, false)).toBe(false);
    expect(searraArrives({ tutorial: true } as never, 5, false, false)).toBe(false);
    expect(searraArrives({ daily: { day: '2026-12-21' } } as never, 5, false, false)).toBe(false);
    expect(searraArrives(run, 5, false, true)).toBe(false);
    expect(searraArrives(run, 6, false, false)).toBe(true);
  });
});
