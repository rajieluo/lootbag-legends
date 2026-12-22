import { beforeEach, describe, expect, it } from 'vitest';
import { GAUNTLET_SAVE_KEY, START_GOLD, incomeFor, isOver, loadRun, runWon, saveRun, type BattleSetup } from '../src/game/run';
import { BOSS_ROUNDS, GAUNTLET_LIVES, GAUNTLET_ROUNDS, TOGETHER_ROUNDS, bossFor, roundKind } from '../src/game/gauntlet';
import { duoFight, duoIncome, recordDuoFight, turnChampion, giveItem, giveProblem, hasGiven, newDuoRun, showChampion, swapChampion, takeBack, togetherFoe } from '../src/game/duo';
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

type Duo = ReturnType<typeof newDuoRun>;
/** Plays one whole round (both turns on a split round), forcing each fight's result; returns the fights. */
function playRound(run: Duo, results: boolean | boolean[] = true, fighter?: string): BattleSetup[] {
  const out: BattleSetup[] = [];
  for (let i = 0; i < 2; i++) {
    const won = Array.isArray(results) ? results[i] ?? true : results;
    const s = forced(duoFight(run, fighter), won);
    out.push(s);
    if (recordDuoFight(run, s).done) break;
  }
  return out;
}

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

  it('starts two champions with their own starters, shops and gold, and 15 shared lives', () => {
    const run = newDuoRun(1, ['brakka', 'lyra'], { day: DAY });
    expect(run.mode).toBe('gauntlet');
    expect(run.lives).toBe(GAUNTLET_LIVES);
    expect(run.gold).toBe(START_GOLD);
    expect(run.duo.other.gold).toBe(START_GOLD);
    expect(run.championId).toBe('brakka');
    expect(run.duo.other.championId).toBe('lyra');
    expect(run.duo.other.board.items.length).toBeGreaterThan(0);
    expect(run.duo.other.shop.every((o) => o.defId)).toBe(true);
    expect(() => newDuoRun(1, ['kesh', 'kesh'])).toThrow();
  });

  it('switching tabs swaps the champion, bag, storage, shop and gold (separate purses, Roger Dec 22) but keeps lives', () => {
    const run = newDuoRun(2, ['brakka', 'lyra'], { day: DAY });
    const brakkaBoard = run.board, lyraShop = run.duo.other.shop;
    run.target = 'colossus_maul';
    run.gold = 17;
    swapChampion(run);
    expect(run.championId).toBe('lyra');
    expect(run.shop).toBe(lyraShop);
    expect(run.target).toBeUndefined();
    expect(run.gold).toBe(START_GOLD);
    expect(run.duo.other.gold).toBe(17);
    expect(run.duo.other.board).toBe(brakkaBoard);
    showChampion(run, 'brakka');
    expect(run.championId).toBe('brakka');
    expect(run.target).toBe('colossus_maul');
    expect(run.gold).toBe(17);
  });

  it('split rounds play both champions against different opponents; each lost fight costs a life', () => {
    const run = newDuoRun(3, ['wren', 'pebble'], { day: DAY });
    const fights = playRound(run, [true, false]);
    expect(fights.map((f) => f.champions[0])).toEqual(['wren', 'pebble']);
    expect(fights[0].seed).not.toBe(fights[1].seed);
    expect(run.lives).toBe(GAUNTLET_LIVES - 1);
    expect(run.history.map((h) => [h.round, h.champions?.[0], h.won])).toEqual([[1, 'wren', true], [1, 'pebble', false]]);
    expect(run.round).toBe(2);
  });

  it('pays both champions a normal income, plus win gold per fight won', () => {
    const run = newDuoRun(4, ['brakka', 'kesh'], { day: DAY });
    const g0 = run.gold, k0 = run.duo.other.gold;
    playRound(run, true);
    // Each purse gets its own income and its own win gold; spoils come out of the first champion's income.
    const spoilsCost = run.spoils ? run.spoils.gold + 1 : 0;
    expect(run.championId).toBe('brakka');
    expect(run.gold - g0).toBe(incomeFor(2) + 1 - spoilsCost);
    expect(run.duo.other.gold - k0).toBe(incomeFor(2) + 1);
  });

  it('together rounds: one fighter, and one extra income for each of the next two rounds', () => {
    const run = newDuoRun(5, ['brakka', 'lyra'], { day: DAY });
    run.round = 3;
    const half = Math.ceil(incomeFor(4) / 2);
    expect(duoIncome(run)).toEqual({ income: incomeFor(4), bonus: half });
    const g0 = run.gold, l0 = run.duo.other.gold;
    const fights = playRound(run, false, 'lyra');
    expect(fights).toHaveLength(1);
    expect(fights[0].champions[0]).toBe('lyra');
    expect(run.lives).toBe(GAUNTLET_LIVES - 1);
    const spoils = (r: typeof run) => (r.spoils ? r.spoils.gold + 1 : 0);
    // The bonus (one income) is split between the two purses.
    expect(run.gold - g0).toBe(incomeFor(4) + half - spoils(run));
    expect(run.duo.other.gold - l0).toBe(incomeFor(4) + half);
    // Round 4 (split) still pays the bonus, round 5 doesn't.
    expect(duoIncome(run).bonus).toBe(Math.ceil(incomeFor(5) / 2));
    playRound(run, true);
    expect(duoIncome(run).bonus).toBe(0);
  });

  it('boss rounds: the picked champion fights the boss, a loss costs 2 lives', () => {
    const run = newDuoRun(6, ['pebble', 'lyra'], { day: DAY });
    run.round = 6;
    const boss = bossFor(run)!.championId;
    const [f] = playRound(run, false, 'pebble');
    expect(f.enemySource).toBe('boss');
    expect(f.champions).toEqual(['pebble', boss]);
    expect(run.lives).toBe(GAUNTLET_LIVES - 2);
  });

  it('ends after round 18; clearing it means beating the last boss', () => {
    const run = newDuoRun(7, ['brakka', 'wren'], { day: DAY });
    run.lives = 99;
    let guard = 0;
    while (!isOver(run) && guard++ < 40) {
      const kind = roundKind(run.round);
      playRound(run, true, kind === 'split' ? undefined : 'brakka');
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
    playRound(a, true);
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
    playRound(run, true, 'brakka');
    expect(run.duo.gifts).toBeUndefined();
  });

  it('together rounds preview exactly the opponent either champion would fight', () => {
    const run = newDuoRun(11, ['pebble', 'wren'], { day: DAY });
    run.round = 3;
    const foe = togetherFoe(run);
    const fought = duoFight(structuredClone(run), 'wren');
    expect(fought.champions[1]).toBe(foe.championId);
    expect(fought.enemyBoard).toEqual(foe.board);
    expect(duoFight(structuredClone(run), 'pebble').champions[1]).toBe(foe.championId);
  });

  it('keeps a separate score: history names both champions, mastery XP goes to whoever fought', () => {
    const run = newDuoRun(12, ['brakka', 'lyra'], { day: DAY });
    run.test = true;
    playRound(run, [true, false]);
    const past = summarize(run);
    expect(past.duo).toEqual(['brakka', 'lyra']);
    expect(past.mode).toBe('gauntlet');
    expect(duoXp(past, 'brakka')).toBe(20);
    expect(duoXp(past, 'lyra')).toBe(5);
  });

  it('split rounds go one champion at a time: the second shops after the first fight, income after both', () => {
    const run = newDuoRun(13, ['kesh', 'lyra'], { day: DAY });
    run.test = true;
    expect(turnChampion(run)).toBe('kesh');
    const g0 = run.gold;
    const first = forced(duoFight(run), false);
    expect(first.champions[0]).toBe('kesh');
    expect(recordDuoFight(run, first).done).toBe(false);
    // Lives drop now; gold and the round wait for the second fight.
    expect(run.lives).toBe(GAUNTLET_LIVES - 1);
    expect(run.round).toBe(1);
    expect(run.gold).toBe(g0);
    expect(run.championId).toBe('lyra');
    expect(turnChampion(run)).toBe('lyra');
    // The turn survives a save and reload.
    saveRun(run);
    const back = loadRun(GAUNTLET_SAVE_KEY) as Duo;
    expect(back.duo.turn).toBe(1);
    const second = forced(duoFight(back), true);
    expect(second.champions[0]).toBe('lyra');
    expect(second.ghost?.runId ?? 'bot').not.toBe(first.ghost?.runId ?? 'x');
    expect(recordDuoFight(back, second).done).toBe(true);
    expect(back.round).toBe(2);
    // Kesh lost (income only), Lyra won (income + win gold).
    expect(back.gold).toBe(g0 + incomeFor(2));
    expect(back.duo.other.gold).toBe(START_GOLD + incomeFor(2) + 1);
    expect(back.duo.turn).toBeUndefined();
    expect(back.championId).toBe('kesh');
  });
});

