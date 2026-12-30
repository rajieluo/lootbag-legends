import { describe, expect, it } from 'vitest';
import { CHAMPION_LIST, ITEMS, ITEM_BY_ID } from '../src/data';
import data from '../src/data/gearScore.json';
import { botBoard } from '../src/game/bot';
import { KEEP, KEEPS, KEEP_NEW, NEW_UNTIL_XP, gearCap, gearScore, keepFor } from '../src/game/gearScore';
import { GAME_BUILD, GhostPool, boardShare, isOnFire, isTooStrong, newRunId, type GhostRun } from '../src/game/ghosts';
import type { Board } from '../src/game/grid';
import { newRun } from '../src/game/run';

const ROUND = 9;
const weak = botBoard(3, 5, undefined, 'lyra').board;
/** A board one item better per step: the same bags with more purples on them. */
const loaded = (n: number): Board => ({ ...structuredClone(weak), items: Array.from({ length: n }, (_, i) => ({ uid: 50 + i, defId: 'boundless_edge', x: 0, y: 0, rot: 0 as const })) });
let k = 0;
const ghost = (board: Board, round = ROUND, wins = 5): GhostRun => ({
  v: 1, runId: `${newRunId(k)}-${k++}`, championId: 'lyra', source: 'player', build: GAME_BUILD, createdAt: 0, updatedAt: k,
  rounds: { [round]: { round, wins, lives: 3, board } },
});

describe('gear score', () => {
  it('goes up with better gear and asks more of later rounds', () => {
    expect(gearScore('lyra', ROUND, loaded(6))).toBeGreaterThan(gearScore('lyra', ROUND, loaded(2)));
    expect(gearScore('lyra', 4, loaded(2))).toBeGreaterThan(gearScore('lyra', 12, loaded(2)));
  });

  it('has a cap for every round, points for every champion, and only knows real items', () => {
    expect(data.caps).toHaveLength(KEEPS.length);
    for (const row of data.caps) expect(row).toHaveLength(14);
    expect(data.base).toHaveLength(14);
    for (const c of data.caps[KEEPS.indexOf(KEEP)]) { expect(c).toBeGreaterThan(50); expect(c).toBeLessThan(90); }
    expect(gearCap(20)).toBe(gearCap(14));
    for (const id of CHAMPION_LIST.map((c) => c.id)) expect(data.champions, id).toHaveProperty(id);
    for (const id of Object.keys(data.items)) expect(ITEM_BY_ID, id).toHaveProperty(id);
  });

  it('never rules out a starting board, and scores items the fit has not seen by their price', () => {
    for (const id of CHAMPION_LIST.map((c) => c.id)) expect(gearScore(id, 1, newRun(3, id).board), id).toBeLessThan(gearCap(1));
    for (const i of ITEMS) expect(Number.isFinite(gearScore('lyra', ROUND, { ...weak, items: [{ uid: 1, defId: i.id, x: 0, y: 0, rot: 0 }] })), i.id).toBe(true);
  });

  it('keeps boards over the cap out of the opponent pool, even with the closest record', () => {
    const strong = ghost(loaded(8)), fair = ghost(weak, ROUND, 2);
    expect(isTooStrong(strong, ROUND)).toBe(true);
    expect(isTooStrong(fair, ROUND)).toBe(false);
    const pool = new GhostPool();
    pool.add(strong, fair);
    const run = { ...newRun(8), round: ROUND, wins: 5, lives: 3 };
    expect(pool.matchup(run).ghosts.map((r) => r.runId)).toEqual([fair.runId]);
  });

  it("only the round that is too strong is left out, not the ghost's whole run", () => {
    const g = ghost(loaded(8));
    g.rounds['10'] = { round: 10, wins: 5, lives: 3, board: weak };
    const pool = new GhostPool();
    pool.add(g);
    expect(pool.matchup({ ...newRun(8), round: ROUND }).ghosts).toEqual([]);
    expect(pool.matchup({ ...newRun(8), round: 10 }).ghosts).toHaveLength(1);
  });

  it('lets players on a win streak with few losses meet boards over the cap', () => {
    const strong = ghost(loaded(8));
    const pool = new GhostPool();
    pool.add(strong);
    const run = (results: string) => ({
      ...newRun(8), round: ROUND, wins: 5, lives: 3,
      history: [...results].map((c, i) => ({ round: i + 1, won: c === 'W', enemy: 'x' })) as ReturnType<typeof newRun>['history'],
    });
    for (const [results, hot] of [['', false], ['WW', false], ['WWW', true], ['LWWW', true], ['WWWL', false], ['LLWWW', false], ['WWLWW', false]] as const) {
      expect(isOnFire(run(results)), results).toBe(hot);
      expect(pool.matchup(run(results)).ghosts.length, results).toBe(hot ? 1 : 0);
    }
  });

  it('gives new players easier boards, growing to the normal cap with mastery XP', () => {
    expect([0, NEW_UNTIL_XP / 2, NEW_UNTIL_XP, 9999].map(keepFor)).toEqual([KEEP_NEW, expect.closeTo(0.6), expect.closeTo(KEEP), expect.closeTo(KEEP)]);
    for (let r = 1; r <= 14; r++) for (let k = 0.45; k <= 0.8; k += 0.05) expect(gearCap(r, k), `r${r} ${k}`).toBeGreaterThanOrEqual(gearCap(r, k - 0.05));
    // A board between the two caps: normal players can meet it, a brand-new one can't.
    const mid = Array.from({ length: 30 }, (_, i) => botBoard(ROUND, i, undefined, 'lyra').board).find((b) => { const s = gearScore('lyra', ROUND, b); return s > gearCap(ROUND, KEEP_NEW) && s <= gearCap(ROUND); })!;
    expect(mid).toBeDefined();
    const pool = new GhostPool();
    pool.add(ghost(mid));
    const at = (startXp?: number) => ({ ...newRun(8, 'brakka', { startXp }), round: ROUND });
    expect(pool.matchup(at(0)).ghosts).toEqual([]);
    expect(pool.matchup(at(NEW_UNTIL_XP)).ghosts).toHaveLength(1);
    expect(pool.matchup(at()).ghosts).toHaveLength(1); // a run saved before this rule
  });

  it("a new player's hot streak only lifts them to the normal cap", () => {
    const history = [1, 2, 3].map((round) => ({ round, won: true, enemy: 'x' })) as ReturnType<typeof newRun>['history'];
    expect(boardShare({ ...newRun(8, 'brakka', { startXp: 0 }), history })).toBe(KEEP);
    expect(boardShare({ ...newRun(8, 'brakka', { startXp: NEW_UNTIL_XP }), history })).toBe(1);
  });
});
