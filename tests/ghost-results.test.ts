import { beforeEach, describe, expect, it, vi } from 'vitest';
import { loadCosmetics, stardust } from '../src/game/cosmetics';
import { GHOST_DAY_MAX, GHOST_WIN_STARDUST, collectGhostReward, ghostReward, parseGhostResults, winPct, winsToday } from '../src/game/ghostResults';

const ME = '11111111-2222-3333-4444-555555555555';
const raw = {
  wins: 3, fights: 8, today: '2026-12-24',
  runs: [
    { runId: 'a', champion: 'lyra', runWins: 8, playedAt: '2026-12-20T10:00:00Z', wins: 2, fights: 3 },
    { runId: 'b', champion: 'wren', runWins: 4, playedAt: '2026-12-19T10:00:00Z', wins: 0, fights: 0 },
  ],
  recent: [{ name: '<b>', champion: 'tilly', round: 12, ghost: 'lyra', won: true, at: '2026-12-24T04:00:00Z' }],
  days: [{ day: '2026-12-09', wins: 5 }, { day: '2026-12-10', wins: 2 }, { day: '2026-12-23', wins: 40 }, { day: '2026-12-24', wins: 4 }],
};

describe('ghost results', () => {
  beforeEach(() => {
    const store: Record<string, string> = {};
    vi.stubGlobal('localStorage', { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v; }, removeItem: (k: string) => { delete store[k]; } });
  });

  it('reads the server answer and survives junk', () => {
    const r = parseGhostResults(raw, ME);
    expect(r.runs.map((x) => x.runId)).toEqual(['a']);
    expect(winPct(r.runs[0])).toBe(67);
    expect(winPct({ wins: 0, fights: 0 })).toBe(0);
    expect(r.recent[0].name).not.toContain('<');
    for (const junk of [null, 5, { runs: 'x', days: [null, { day: 'x', wins: 3 }], recent: [{}] }]) expect(ghostReward(parseGhostResults(junk, ME)).stardust).toBe(0);
  });

  it('pays finished days once, capped per day, within the two weeks', () => {
    const r = parseGhostResults(raw, ME);
    const due = 2 * GHOST_WIN_STARDUST + GHOST_DAY_MAX; // Dec 10 and 23; Dec 9 is too old, today is not over
    expect(ghostReward(r)).toMatchObject({ stardust: due, wins: 42 });
    expect(winsToday(r)).toBe(4);
    expect(collectGhostReward(r)).toBe(due);
    expect(stardust()).toBe(due);
    expect(collectGhostReward(r)).toBe(0);
    expect(stardust()).toBe(due);
    expect(loadCosmetics().keys).toHaveLength(2);
    // The next day, only the day that just ended is new.
    expect(ghostReward({ ...r, today: '2026-12-25' })).toMatchObject({ stardust: 4 * GHOST_WIN_STARDUST, wins: 4 });
  });

  it('keeps players apart on a shared device', () => {
    collectGhostReward(parseGhostResults(raw, ME));
    expect(ghostReward(parseGhostResults(raw, '99999999-2222-3333-4444-555555555555')).wins).toBe(42);
  });
});
