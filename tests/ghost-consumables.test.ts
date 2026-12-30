import { afterEach, describe, expect, it } from 'vitest';
import { newChallenge } from '../src/game/challenge';
import { dailyFor, type DailyTag } from '../src/game/daily';
import { FOE_ONE_CONSUMABLE_FROM, setDailyLineup } from '../src/game/dailyFoes';
import { gearScore } from '../src/game/gearScore';
import { POOL_SIZE, ghosts, recordedGear, keepOneConsumable, type GhostRun } from '../src/game/ghosts';
import { fight, newRun, opponentPool, replayDailyFight } from '../src/game/run';
import { damageProfile } from '../src/sim/damageProfile';
import type { Board } from '../src/game/grid';

const at = (defId: string, x: number, y = 0) => ({ uid: 0, defId, x, y, rot: 0 as const });
const STOCKED: Board = {
  bags: [at('backpack', 0)],
  items: [at('whetstone', 0), at('health_potion', 1), at('apple', 2), at('stamina_tonic', 0, 1), at('apple', 1, 1)],
};
const ids = (b: Board) => b.items.map((i) => i.defId);
const ALL = ids(STOCKED);
const ONE = ['whetstone', 'health_potion'];

const stockedRun = (runId: string, wins: number): GhostRun => ({
  v: 1, runId, championId: 'brakka', source: 'player', build: 'test', createdAt: 1, updatedAt: 1, ownerId: null, done: true, finalWins: wins,
  rounds: { 1: { round: 1, wins, lives: 5, board: structuredClone(STOCKED) } },
});
const OLD_DAY = '2026-12-24';

describe('ghosts bring one consumable (Roger, Dec 24)', () => {
  afterEach(() => { for (const day of [OLD_DAY, FOE_ONE_CONSUMABLE_FROM]) setDailyLineup(day, null); });

  it('keeps the first consumable and everything else, without touching the recorded board', () => {
    const board = structuredClone(STOCKED);
    expect(ids(keepOneConsumable(board))).toEqual(ONE);
    expect(board).toEqual(STOCKED);
    const single = keepOneConsumable(board);
    expect(keepOneConsumable(single)).toBe(single);
  });

  it('in normal runs, whatever the record', () => {
    ghosts.add(...Array.from({ length: POOL_SIZE * 2 }, (_, i) => stockedRun(`stocked-${i}`, 0)));
    for (const wins of [0, 9]) {
      const run = { ...newRun(7, 'brakka'), wins };
      const pool = opponentPool(run);
      expect(pool[0].kind).toBe('ghost');
      const s = fight(run);
      expect(s.enemySource).toBe('ghost');
      expect(ids(s.enemyBoard)).toEqual(ONE);
      // Left out on purpose, so the fight screen doesn't call them missing.
      expect(s.ghost!.dropped).toEqual([]);
      expect(pool[0].damage).toEqual(damageProfile('brakka', s.enemyBoard, 1));
    }
    expect(ids(ghosts.get('stocked-0')!.rounds['1'].board)).toEqual(ALL);
  });

  it('in "Beat my profile" runs', () => {
    const run = newRun(7, 'brakka');
    run.challenge = newChallenge('owner', 'Roger', [stockedRun('saved', 5)]);
    expect(ids(fight(run).enemyBoard)).toEqual(ONE);
  });

  it('in the gear score: extra consumables add nothing', () => {
    expect(recordedGear(stockedRun('scored', 0), 1)).toBe(gearScore('brakka', 1, { ...STOCKED, items: STOCKED.items.slice(0, 2) }));
  });

  it('in dailies from FOE_ONE_CONSUMABLE_FROM on, and the leaderboard check fights the same board', () => {
    for (const [day, want] of [[OLD_DAY, ALL], [FOE_ONE_CONSUMABLE_FROM, ONE]] as const) {
      const d = dailyFor(day);
      const tag: DailyTag = { day: d.day, twist: d.twist };
      setDailyLineup(day, { 1: { runId: 'x', championId: 'brakka', name: 'x', wins: 0, lives: 5, board: STOCKED } });
      const run = newRun(d.seed, d.championId, { daily: tag });
      const shown = opponentPool(run)[0].board!;
      const s = fight(run);
      expect(ids(s.enemyBoard)).toEqual(want);
      expect(shown).toEqual(s.enemyBoard);
      expect(replayDailyFight(tag, d.seed, d.championId, 1, s.playerBoard).won).toBe(s.result.winner === 0);
    }
  });
});
