import { describe, expect, it } from 'vitest';
import { applyResult, fight, incomeFor, newRun, nextIncome, WIN_GOLD } from '../src/game/run';

describe('next round income', () => {
  it('splits base, win bonus and Lucky Coins, and matches the gold actually paid', () => {
    const run = newRun(42);
    run.board.items.push({ uid: 9001, defId: 'lucky_coin', x: 0, y: 0, rot: 0 } as (typeof run.board.items)[0]);
    const lose = nextIncome(run, false), win = nextIncome(run, true);
    expect(lose.round).toBe(2);
    expect(lose.base).toBe(incomeFor(2));
    expect(lose.items).toEqual([{ name: 'Lucky Coin', gold: 1 }]);
    expect(win.total - lose.total).toBe(WIN_GOLD);
    const setup = fight(run);
    const won = setup.result.winner === 0;
    const before = run.gold;
    const paid = applyResult(run, setup)!;
    expect(paid).toEqual(won ? win : lose);
    expect(run.gold - before).toBe(paid.total);
  });
});
