import { describe, expect, it } from 'vitest';
import { CHAMPION_LIST, ITEMS, RECIPES, craftCost, type Rarity } from '../src/data';
import { ghostRoundProblem, maxGoldBy } from '../src/game/ghostCheck';
import { GhostPool, GAME_BUILD, type GhostRun } from '../src/game/ghosts';
import { applyResult, buyTo, fight, isOver, move, newRun, reroll, type RunState } from '../src/game/run';
import { botBoard } from '../src/game/bot';
import { findBagSpot, findSpot, recipeFor, type Board } from '../src/game/grid';
import { replaySetup } from '../src/game/replay';

/** A player who spends every coin: buys whatever is affordable, combines whenever possible, rerolls the rest. */
function spendAll(run: RunState) {
  for (let guard = 0; guard < 60; guard++) {
    let bought = false;
    run.shop.forEach((o, idx) => {
      if (!o.defId) return;
      const owned = [...run.board.items, ...run.bench];
      const partner = owned.find((p) => recipeFor(o.defId!, p.defId));
      if (partner && buyTo(run, idx, { combine: partner.uid }).ok) { bought = true; return; }
      if (buyTo(run, idx, { where: 'bench' }).ok) bought = true;
    });
    // Place what fits.
    for (const b of [...run.bench]) {
      const spot = b.defId === 'pouch' || b.defId === 'satchel' ? findBagSpot(run.board, b.defId) : findSpot(run.board, b.defId);
      if (spot) move(run, b.uid, { where: 'board', x: spot.x, y: spot.y, rot: spot.rot });
    }
    if (!bought && !reroll(run)) break;
  }
}

const ghost = (championId: string, round: number, board: Board, wins = 0, lives = 5): GhostRun => ({
  v: 1, runId: `g-${Math.random()}`, championId, source: 'player', build: GAME_BUILD, createdAt: 1, updatedAt: 1,
  ownerId: null, rounds: { [round]: { round, wins, lives, board } },
});
const item = (defId: string, x = 2, y = 1) => ({ defId, x, y, rot: 0 as const, uid: 0 });
const bag = { defId: 'backpack', x: 2, y: 1, rot: 0 as const, uid: 0 };

describe('ghost legality check', () => {
  it('passes every board of real runs that spend all their gold', () => {
    for (const c of CHAMPION_LIST) {
      for (let seed = 1; seed <= 4; seed++) {
        const run = newRun(seed * 977, c.id);
        while (!isOver(run) && run.round <= 15) {
          spendAll(run);
          const s = fight(run, false);
          const problem = ghostRoundProblem(c.id, run.round, run.wins, run.lives, s.playerBoard);
          expect(problem, `${c.id} seed ${seed} round ${run.round}`).toBeNull();
          applyResult(run, s);
        }
      }
    }
  }, 60_000);

  it('passes bot boards at full player budget', () => {
    for (const c of CHAMPION_LIST)
      for (let round = 1; round <= 15; round++)
        for (let seed = 1; seed <= 2; seed++) {
          const { board } = botBoard(round, seed * 31 + round, 1, c.id);
          expect(ghostRoundProblem(c.id, round, 0, 5, board), `${c.id} r${round}`).toBeNull();
        }
  }, 60_000);

  it('rejects a Legendary before round 9 and another champion\'s item', () => {
    expect(ghostRoundProblem('brakka', 1, 0, 5, { bags: [bag], items: [item('berserkers_heart')] })).toMatch(/before round 9/);
    expect(ghostRoundProblem('brakka', 12, 5, 5, { bags: [bag], items: [item('starcallers_galaxy')] })).toMatch(/another champion/);
  });

  it('rejects boards worth more gold than a run could have', () => {
    const epics = ITEMS.filter((i) => i.rarity === ('Epic' as Rarity) && !i.champion);
    const board: Board = { bags: [bag], items: epics.slice(0, 8).map((e) => item(e.id)) };
    expect(ghostRoundProblem('brakka', 6, 2, 3, board)).toMatch(/gold/);
    // Items that can be combined skip the rarity check, but still count at their cheapest gold.
    const rare = RECIPES.find((r) => ITEMS.find((i) => i.id === r.result)?.rarity === 'Rare')!;
    const many: Board = { bags: [bag], items: Array.from({ length: 6 }, () => item(rare.result)) };
    expect(6 * craftCost(rare.result)!).toBeGreaterThan(maxGoldBy(1) + 10);
    expect(ghostRoundProblem('brakka', 1, 0, 5, many)).toMatch(/gold/);
  });

  it('rejects impossible records and early upgrades', () => {
    const b: Board = { bags: [bag], items: [] };
    expect(ghostRoundProblem('brakka', 3, 5, 5, b)).toMatch(/wins/);
    expect(ghostRoundProblem('brakka', 3, 0, 9, b)).toMatch(/lives/);
    expect(ghostRoundProblem('brakka', 3, 0, 0, b)).toMatch(/lives/);
    expect(ghostRoundProblem('hektor', 2, 0, 5, { ...b, upgrades: ['a1', 'a2', 'ult'] })).toMatch(/upgrades/);
  });

  it('drops impossible rounds when the pool loads, and keeps the honest ones', async () => {
    const honest = newRun(5, 'kesh');
    const ok = ghost('kesh', 1, structuredClone(honest.board));
    const cheat = ghost('kesh', 1, { bags: [bag], items: [item('nightfall_kris')] });
    const pool = new GhostPool();
    await pool.use({ kind: 'memory', load: async () => [ok, cheat], save: async () => {} });
    expect(pool.all().map((r) => r.runId)).toEqual([ok.runId]);
  });
});

describe('untrusted boards (security audit, Dec 5)', () => {
  const run = newRun(11, 'brakka');
  const bad = (board: unknown): GhostRun => ({
    v: 1, runId: `bad-${Math.random()}`, championId: 'brakka', source: 'player', build: GAME_BUILD, createdAt: 1, updatedAt: 1,
    ownerId: null, rounds: { '1': { round: 1, wins: 0, lives: 5, board: board as Board } },
  });

  it('a malformed ghost never crashes the shop or the fight, and the pool still loads', async () => {
    const ok = ghost('brakka', 1, structuredClone(newRun(3, 'brakka').board));
    const rows = [bad({ bags: 5, items: 5 }), bad(null), bad({ bags: [null, 'x'], items: [{ defId: 7 }], upgrades: 'u' }), { ...bad({}), rounds: 3 }, ok];
    const pool = new GhostPool();
    await pool.use({ kind: 'memory', load: async () => rows as GhostRun[], save: async () => {} });
    expect(pool.all().map((r) => r.runId)).toEqual([ok.runId]);
    // Even if one slipped into the pool, picking it gives a bot instead of throwing.
    const raw = bad({ bags: 5, items: 5 });
    expect(pool.opponent(run, raw)).toBeNull();
  });

  it('replays keep only pieces that fit, so stacked items cannot freeze the page', () => {
    const items = Array.from({ length: 3000 }, (_, i) => ({ defId: ITEMS[i % ITEMS.length].id, x: 2, y: 1, rot: 0 as const, uid: i + 1 }));
    const b = { bags: [bag], items } as Board;
    const t = Date.now();
    const r = replaySetup({ round: 1, won: true, enemy: 'x', champions: ['brakka', 'lyra'], board: b, enemyBoard: b, seed: 1 }, '');
    expect(r!.setup.playerBoard.items.length).toBeLessThan(13);
    expect(Date.now() - t).toBeLessThan(3000);
  });
});
