import { beforeEach, describe, expect, it } from 'vitest';
import { buildTipDue, markBuildTipSeen } from '../src/game/buildTip';
import { rememberRun, type PastRun } from '../src/game/runHistory';

const store = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
};

let n = 0;
const finish = (wins: number, extra: Partial<PastRun> = {}): PastRun => {
  const r = { runId: `r${n++}`, championId: 'brakka', wins, lives: wins >= 10 ? 2 : 0, endedAt: n, history: [], ...extra };
  rememberRun(r);
  return r;
};

describe('build guide tip', () => {
  beforeEach(() => store.clear());

  it('shows on the first lost run, once', () => {
    const r = finish(3);
    expect(buildTipDue(r)).toBe(true);
    // Still due when the results reopen after Doom's fight, until it was seen.
    expect(buildTipDue(r)).toBe(true);
    markBuildTipSeen();
    expect(buildTipDue(r)).toBe(false);
  });

  it('counts losses, not runs: a won run first does not use it up', () => {
    expect(buildTipDue(finish(10))).toBe(false);
    expect(buildTipDue(finish(6, { championId: 'lyra' }))).toBe(true);
  });

  it('leaves players who already lost runs before this update alone', () => {
    finish(4);
    expect(buildTipDue(finish(2, { championId: 'wren' }))).toBe(false);
  });

  it('is not for daily challenges, and a lost daily does not use it up', () => {
    expect(buildTipDue(finish(3, { daily: '2026-12-24' }))).toBe(false);
    expect(buildTipDue(finish(3))).toBe(true);
  });
});
