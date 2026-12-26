import { describe, expect, it } from 'vitest';
import { START_BAN, START_RULE, simulate, startAngle, type StartRule } from '../src/sim/combat';
import { DAILY_ANGLES_FROM, dailyFor, dailyStartRule, prevDay } from '../src/game/daily';
import { applyResult, fight, newRun, replayDailyFight } from '../src/game/run';
import { replaySetup } from '../src/game/replay';
import { decodeReplay, encodeReplay } from '../src/game/replayLink';

const deg = (r: number) => ((((r * 180) / Math.PI) % 360) + 360) % 360;
/** Distance in degrees from `a` to the nearest of the given axis angles. */
const off = (a: number, axes: number[]) => Math.min(...axes.map((x) => { const d = Math.abs(a - x) % 360; return Math.min(d, 360 - d); }));
const HORIZONTAL = [0, 180], VERTICAL = [90, 270], DIAGONAL = [45, 135, 225, 315];
const us = Array.from({ length: 3601 }, (_, i) => Math.min(0.999999, i / 3600));
const angles = (ranged: boolean, rule?: StartRule) => us.map((u) => deg(startAngle(ranged, u, rule)));
/** Every whole degree that is allowed is reached. */
const covers = (got: number[], ok: (d: number) => boolean) => {
  for (let d = 0; d < 360; d++) if (ok(d)) expect(off(d, got), `${d}°`).toBeLessThan(0.2);
};

describe('starting heading', () => {
  it('melee never starts within 15° of horizontal or vertical, and reaches everything else', () => {
    expect(START_BAN).toBeCloseTo((15 * Math.PI) / 180);
    const got = angles(false);
    for (const a of got) expect(off(a, [...HORIZONTAL, ...VERTICAL])).toBeGreaterThanOrEqual(15 - 1e-3);
    covers(got, (d) => off(d, [...HORIZONTAL, ...VERTICAL]) >= 15);
  });
  it('ranged never starts within 15° of vertical or a diagonal, and reaches everything else', () => {
    const got = angles(true);
    for (const a of got) expect(off(a, [...VERTICAL, ...DIAGONAL])).toBeGreaterThanOrEqual(15 - 1e-3);
    covers(got, (d) => off(d, [...VERTICAL, ...DIAGONAL]) >= 15);
  });
  it('rule 1 is unchanged, for fights recorded with it', () => {
    covers(angles(false, 1), (d) => off(d, HORIZONTAL) >= 15);
    covers(angles(true, 1), (d) => off(d, VERTICAL) >= 15);
    expect(deg(startAngle(false, 0.25, 1))).toBeCloseTo(90);
    expect(deg(startAngle(true, 0.25, 1))).toBeCloseTo(180);
  });
});

describe('starting angle rule of recorded fights', () => {
  it('new fights record the current rule, which replays and long links keep', () => {
    const run = newRun(4242, 'brakka');
    const s = fight(run, false);
    applyResult(run, s);
    const rec = run.history[0];
    expect(rec.startRule).toBe(START_RULE);
    const got = decodeReplay(encodeReplay(rec, rec.seed!))!;
    expect(got.rec.startRule).toBe(START_RULE);
    expect(replaySetup(got.rec, '')!.setup.result.duration).toBe(s.result.duration);
  });
  it('fights recorded before the rule existed replay with rule 1', () => {
    const run = newRun(4242, 'brakka');
    applyResult(run, fight(run, false));
    const { startRule: _, ...old } = run.history[0];
    const side = (i: 0 | 1) => ({ name: '', championId: old.champions![i], round: 1, board: i ? old.enemyBoard! : old.board! });
    const first = simulate(side(0), side(1), old.seed!, 1).snapshots;
    expect(replaySetup(old, run.runId)!.setup.result.snapshots).toEqual(first);
    expect(simulate(side(0), side(1), old.seed!, 2).snapshots).not.toEqual(first);
    // A long link made before the rule existed has no rule part.
    const link = encodeReplay(old, old.seed!).split('.').slice(0, 11).join('.');
    expect(replaySetup(decodeReplay(link)!.rec, '')!.setup.result.snapshots).toEqual(first);
  });
  it('dailies switch on DAILY_ANGLES_FROM, and their leaderboard check uses the same rule', () => {
    expect(dailyStartRule(prevDay(DAILY_ANGLES_FROM))).toBe(1);
    expect(dailyStartRule(DAILY_ANGLES_FROM)).toBe(2);
    for (const day of [prevDay(DAILY_ANGLES_FROM), DAILY_ANGLES_FROM]) {
      const d = dailyFor(day);
      const run = newRun(d.seed, d.championId, { daily: { day: d.day, twist: d.twist } });
      for (let i = 0; i < 4; i++) {
        const s = fight(run);
        expect(s.startRule).toBe(dailyStartRule(day));
        expect(replayDailyFight(run.daily!, d.seed, d.championId, run.round, s.playerBoard).won).toBe(s.result.winner === 0);
        applyResult(run, s);
      }
    }
  });
});
