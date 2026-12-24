import { describe, expect, it } from 'vitest';
import { CHAMPIONS, ITEMS, ITEM_BY_ID } from '../src/data';
import data from '../src/data/gearScore.json';
import { botBoard } from '../src/game/bot';
import { gearCap, gearScore, isOverGeared } from '../src/game/gearScore';
import { GAME_BUILD, GhostPool, isOnFire, isTooStrong, newRunId, type GhostRun } from '../src/game/ghosts';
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
    expect(data.cap).toHaveLength(14);
    expect(data.base).toHaveLength(14);
    for (const c of data.cap) { expect(c).toBeGreaterThan(50); expect(c).toBeLessThan(90); }
    expect(gearCap(20)).toBe(gearCap(14));
    for (const id of Object.keys(CHAMPIONS)) expect(data.champions, id).toHaveProperty(id);
    for (const id of Object.keys(data.items)) expect(ITEM_BY_ID, id).toHaveProperty(id);
  });

  it('never rules out a starting board, and scores items the fit has not seen by their price', () => {
    for (const id of Object.keys(CHAMPIONS)) expect(isOverGeared(id, 1, newRun(3, id).board), id).toBe(false);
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
});
