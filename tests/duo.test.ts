import { beforeEach, describe, expect, it } from 'vitest';
import { GAUNTLET_SAVE_KEY, START_GOLD, incomeFor, isOver, loadRun, runWon, saveRun, type BattleSetup } from '../src/game/run';
import { BOSS_ROUNDS, GAUNTLET_LIVES, GAUNTLET_ROUNDS, TOGETHER_ROUNDS, bossFor, roundKind } from '../src/game/gauntlet';
import { applyDuoRound, duoFights, duoIncome, giveItem, giveProblem, hasGiven, newDuoRun, showChampion, swapChampion, takeBack, togetherFoe } from '../src/game/duo';
import { duoXp } from '../src/game/mastery';
import { duoGhostId } from '../src/game/run';
import { ghosts } from '../src/game/ghosts';
import { summarize } from '../src/game/runHistory';

const store = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
};

const forced = (setup: BattleSetup, won: boolean): BattleSetup => ({ ...setup, result: { ...setup.result, winner: won ? 0 : 1 } });
const DAY = '2026-12-15';

describe('Duo Gauntlet rounds', () => {
  it('split, split, together, split, split, boss, three times (Roger, Dec 15)', () => {
    const kinds = Array.from({ length: GAUNTLET_ROUNDS }, (_, i) => roundKind(i + 1)[0]).join('');
    expect(kinds).toBe('sstssbsstssbsstssb');
    expect([...BOSS_ROUNDS]).toEqual([6, 12, 18]);
    expect([...TOGETHER_ROUNDS]).toEqual([3, 9, 15]);
  });
});

describe('Duo Gauntlet run', () => {
  beforeEach(() => store.clear());

  it('starts two champions with their own starters and shops, one purse and 15 shared lives', () => {
    const run = newDuoRun(1, ['brakka', 'lyra'], { day: DAY });
    expect(run.mode).toBe('gauntlet');
    expect(run.lives).toBe(GAUNTLET_LIVES);
    expect(run.gold).toBe(START_GOLD * 2);
    expect(run.championId).toBe('brakka');
    expect(run.duo.other.championId).toBe('lyra');
    expect(run.duo.other.board.items.length).toBeGreaterThan(0);
    expect(run.duo.other.shop.every((o) => o.defId)).toBe(true);
    expect(() => newDuoRun(1, ['kesh', 'kesh'])).toThrow();
  });

  it('switching tabs swaps the champion, bag, storage and shop but keeps gold and lives', () => {
    const run = newDuoRun(2, ['brakka', 'lyra'], { day: DAY });
    const brakkaBoard = run.board, lyraShop = run.duo.other.shop;
    run.target = 'colossus_maul';
    run.gold = 17;
    swapChampion(run);
    expect(run.championId).toBe('lyra');
    expect(run.shop).toBe(lyraShop);
    expect(run.target).toBeUndefined();
    expect(run.gold).toBe(17);
    expect(run.duo.other.board).toBe(brakkaBoard);
    showChampion(run, 'brakka');
    expect(run.championId).toBe('brakka');
    expect(run.target).toBe('colossus_maul');
  });

  it('split rounds play both champions against different opponents; each lost fight costs a life', () => {
    const run = newDuoRun(3, ['wren', 'pebble'], { day: DAY });
    const fights = duoFights(run);
    expect(fights.map((f) => f.champions[0])).toEqual(['wren', 'pebble']);
    expect(fights[0].seed).not.toBe(fights[1].seed);
    applyDuoRound(run, [forced(fights[0], true), forced(fights[1], false)]);
    expect(run.lives).toBe(GAUNTLET_LIVES - 1);
    expect(run.history.map((h) => [h.round, h.champions?.[0], h.won])).toEqual([[1, 'wren', true], [1, 'pebble', false]]);
    expect(run.round).toBe(2);
  });

  it('pays both champions a normal income, plus win gold per fight won', () => {
    const run = newDuoRun(4, ['brakka', 'kesh'], { day: DAY });
    const g0 = run.gold;
    const fights = duoFights(run);
    applyDuoRound(run, fights.map((f) => forced(f, true)));
    // Spoils come out of the income (Gauntlet rule), the rest is 2 incomes + 2 win gold.
    const spoilsCost = run.spoils ? run.spoils.gold + 1 : 0;
    expect(run.gold - g0).toBe(2 * incomeFor(2) + 2 - spoilsCost);
  });

  it('together rounds: one fighter, and one extra income for each of the next two rounds', () => {
    const run = newDuoRun(5, ['brakka', 'lyra'], { day: DAY });
    run.round = 3;
    expect(duoIncome(run)).toEqual({ income: 2 * incomeFor(4), bonus: incomeFor(4) });
    const fights = duoFights(run, 'lyra');
    expect(fights).toHaveLength(1);
    expect(fights[0].champions[0]).toBe('lyra');
    const g0 = run.gold;
    applyDuoRound(run, [forced(fights[0], false)]);
    expect(run.lives).toBe(GAUNTLET_LIVES - 1);
    const spoils = (r: typeof run) => (r.spoils ? r.spoils.gold + 1 : 0);
    expect(run.gold - g0).toBe(3 * incomeFor(4) - spoils(run));
    // Round 4 (split) still pays the bonus, round 5 doesn't.
    expect(duoIncome(run).bonus).toBe(incomeFor(5));
    applyDuoRound(run, duoFights(run).map((f) => forced(f, true)));
    expect(duoIncome(run).bonus).toBe(0);
  });

  it('boss rounds: the picked champion fights the boss, a loss costs 2 lives', () => {
    const run = newDuoRun(6, ['pebble', 'lyra'], { day: DAY });
    run.round = 6;
    const [f] = duoFights(run, 'pebble');
    expect(f.enemySource).toBe('boss');
    expect(f.champions).toEqual(['pebble', bossFor(run)!.championId]);
    applyDuoRound(run, [forced(f, false)]);
    expect(run.lives).toBe(GAUNTLET_LIVES - 2);
  });

  it('ends after round 18; clearing it means beating the last boss', () => {
    const run = newDuoRun(7, ['brakka', 'wren'], { day: DAY });
    run.lives = 99;
    let guard = 0;
    while (!isOver(run) && guard++ < 40) {
      const kind = roundKind(run.round);
      applyDuoRound(run, duoFights(run, kind === 'split' ? undefined : 'brakka').map((f) => forced(f, true)));
      run.reward = undefined;
    }
    expect(run.round).toBe(18);
    expect(run.history.length).toBe(12 * 2 + 3 + 3);
    expect(run.bosses).toBe(3);
    expect(runWon(run)).toBe(true);
    expect(runWon(summarize(run))).toBe(true);
  });

  it('records one ghost per champion; a later duo meets those boards, never its own', () => {
    const a = newDuoRun(8, ['brakka', 'lyra'], { day: DAY });
    applyDuoRound(a, duoFights(a));
    const ga = ghosts.all().find((r) => r.runId === duoGhostId(a.runId!, 'brakka'));
    const gb = ghosts.all().find((r) => r.runId === duoGhostId(a.runId!, 'lyra'));
    expect(ga?.championId).toBe('brakka');
    expect(gb?.championId).toBe('lyra');
    expect(ga?.mode).toBe('gauntlet');
    const b = newDuoRun(9, ['kesh', 'wren'], { day: DAY });
    const pool = ghosts.matchup(b).ghosts.map((r) => r.runId);
    expect(pool).toContain(ga!.runId);
    // Never its own boards.
    expect(ghosts.matchup(a).ghosts.some((r) => r.runId.startsWith(a.runId!))).toBe(false);
  });

  it('saves and loads with both champions', () => {
    const run = newDuoRun(10, ['fizzwick', 'varro'], { day: DAY });
    saveRun(run);
    const back = loadRun(GAUNTLET_SAVE_KEY)!;
    expect(back.duo?.order).toEqual(['fizzwick', 'varro']);
    expect(back.duo?.other.championId).toBe('varro');
    expect(back.duo?.other.board.items.length).toBe(run.duo.other.board.items.length);
  });
});

describe('Duo Gauntlet item gives', () => {
  it('each champion may give one item on a together round, and take it back before the fight', () => {
    const run = newDuoRun(11, ['brakka', 'lyra'], { day: DAY });
    const item = run.board.items[0];
    expect(giveProblem(run, item.uid)).toMatch(/together rounds/);
    run.round = 3;
    expect(giveItem(run, item.uid).ok).toBe(true);
    expect(run.board.items.some((i) => i.uid === item.uid)).toBe(false);
    expect(run.duo.other.bench.some((i) => i.uid === item.uid)).toBe(true);
    expect(hasGiven(run, 'brakka')).toBe(true);
    expect(giveItem(run, run.board.items[0].uid).ok).toBe(false);
    // Lyra can give one back too.
    swapChampion(run);
    const lyraItem = run.board.items[0];
    expect(giveItem(run, lyraItem.uid).ok).toBe(true);
    // Brakka takes his back: it returns to his storage and he may give again.
    expect(takeBack(run, 'brakka').ok).toBe(true);
    swapChampion(run);
    expect(run.bench.some((i) => i.uid === item.uid)).toBe(true);
    expect(hasGiven(run, 'brakka')).toBe(false);
    expect(hasGiven(run, 'lyra')).toBe(true);
  });

  it('never gives a Legendary or a bag, and gifts reset after the round', () => {
    const run = newDuoRun(12, ['brakka', 'lyra'], { day: DAY });
    run.round = 3;
    run.bench.push({ uid: 5000, defId: 'berserkers_heart', rot: 0 });
    run.bench.push({ uid: 5001, defId: 'satchel', rot: 0 });
    expect(giveProblem(run, 5000)).toMatch(/Legendar/);
    expect(giveProblem(run, 5001)).toMatch(/bags/);
    expect(giveItem(run, run.board.items[0].uid).ok).toBe(true);
    applyDuoRound(run, duoFights(run, 'brakka'));
    expect(run.duo.gifts).toBeUndefined();
  });

  it('together rounds preview exactly the opponent either champion would fight', () => {
    const run = newDuoRun(11, ['pebble', 'wren'], { day: DAY });
    run.round = 3;
    const foe = togetherFoe(run);
    const fought = duoFights(structuredClone(run), 'wren')[0];
    expect(fought.champions[1]).toBe(foe.championId);
    expect(fought.enemyBoard).toEqual(foe.board);
    expect(duoFights(structuredClone(run), 'pebble')[0].champions[1]).toBe(foe.championId);
  });

  it('keeps a separate score: history names both champions, mastery XP goes to whoever fought', () => {
    const run = newDuoRun(12, ['brakka', 'lyra'], { day: DAY });
    run.test = true;
    applyDuoRound(run, duoFights(run).map((s, i) => forced(s, i === 0)));
    const past = summarize(run);
    expect(past.duo).toEqual(['brakka', 'lyra']);
    expect(past.mode).toBe('gauntlet');
    expect(duoXp(past, 'brakka')).toBe(20);
    expect(duoXp(past, 'lyra')).toBe(5);
  });
});

