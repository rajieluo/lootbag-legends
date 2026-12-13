import { beforeEach, describe, expect, it } from 'vitest';
import { TWISTS, dailyChampions, dailyFor, dailyNumber, dayKey, msToNextDay } from '../src/game/daily';
import { dailyStreak, finishDaily, loadDailyRun, resultFor, startDaily } from '../src/game/dailyStore';
import { compareEntries, dailyRunProblem, rankEntries } from '../src/game/dailyBoard';
import { GhostPool, ghosts, type DailyEntry } from '../src/game/ghosts';
import { applyResult, buy, fight, isOver, loadRun, newRun, opponentPool, rerollCost, reroll, saveRun, type RunState } from '../src/game/run';
import { ITEM_BY_ID, priceOf } from '../src/data';
import { recordRunStats } from '../src/game/playerStats';
import { summarize } from '../src/game/runHistory';
import '../src/game/dailyRewards';
import { stardust } from '../src/game/cosmetics';
import { dailyRewardsOn, dailyStardust } from '../src/game/dailyStore';

const store = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
};

/** A simple player: buy whatever is affordable each round, then fight. */
function play(run: RunState, maxRounds = 30) {
  for (let i = 0; i < maxRounds && !isOver(run); i++) {
    for (let k = 0; k < run.shop.length; k++) {
      const id = run.shop[k].defId;
      if (id && run.gold >= priceOf(id)) buy(run, k);
    }
    const setup = fight(run);
    applyResult(run, setup);
  }
}

describe('daily challenge', () => {
  beforeEach(() => store.clear());

  it('numbers days from Dec 12 2026 and counts down to UTC midnight', () => {
    expect(dailyNumber('2026-12-12')).toBe(1);
    expect(dailyNumber('2027-01-01')).toBe(21);
    expect(dayKey(Date.parse('2026-12-12T23:59:00Z'))).toBe('2026-12-12');
    expect(msToNextDay(Date.parse('2026-12-12T23:00:00Z'))).toBe(3_600_000);
  });

  it('never repeats the champion or the twist two days running, and avoids champions players unlock', () => {
    expect(dailyChampions()).not.toContain('hektor');
    let prev = dailyFor('2026-12-12');
    for (let i = 1; i < 40; i++) {
      const d = dailyFor(dayKey(Date.parse('2026-12-12') + i * 86_400_000));
      expect(d.championId).not.toBe(prev.championId);
      expect(d.twist).not.toBe(prev.twist);
      expect(dailyChampions()).toContain(d.championId);
      prev = d;
    }
    // Every twist comes up within a cycle.
    const seen = new Set(Array.from({ length: TWISTS.length }, (_, i) => dailyFor(dayKey(Date.parse('2026-12-12') + i * 86_400_000)).twist));
    expect(seen.size).toBe(TWISTS.length);
  });

  it('gives every player the same shops and opponents', () => {
    const d = dailyFor('2026-12-14');
    const a = newRun(d.seed, d.championId, { daily: d });
    const b = newRun(d.seed, d.championId, { daily: d });
    expect(a.shop).toEqual(b.shop);
    expect(opponentPool(a)).toEqual(opponentPool(b));
    // Ghosts never join a daily's pool.
    const normal = newRun(5);
    ghosts.add({ v: 1, runId: 'ghost-x', championId: normal.championId, source: 'player', build: 'x', createdAt: 1, updatedAt: 1, rounds: { 1: { round: 1, wins: 0, lives: 5, board: normal.board } } });
    expect(opponentPool(a).every((s) => s.kind === 'bot')).toBe(true);
    expect(fight(a).enemySource).toBe('bot');
  });

  it('shows exactly the opponent and board you will fight', () => {
    const d = dailyFor('2026-12-17');
    const run = newRun(d.seed, d.championId, { daily: d });
    for (let i = 0; i < 4; i++) {
      const pool = opponentPool(run);
      expect(pool).toHaveLength(1);
      const setup = fight(run);
      expect(setup.champions[1]).toBe(pool[0].championId);
      expect(setup.enemyBoard).toEqual(pool[0].board);
      expect(setup.enemyName).toBe(pool[0].botName);
      applyResult(run, setup);
    }
  });

  it('applies the twists', () => {
    const base = { day: '2026-12-20' };
    expect(newRun(1, 'brakka', { daily: { ...base, twist: 'rich' } }).gold).toBe(12);
    expect(newRun(1, 'brakka', { daily: { ...base, twist: 'bags' } }).bench.map((b) => b.defId)).toContain('satchel');
    const rr = newRun(1, 'brakka', { daily: { ...base, twist: 'reroll' } });
    expect(rerollCost(rr)).toBe(0);
    expect(reroll(rr)).toBe(true);
    expect(rr.gold).toBe(6);
    expect(rerollCost(rr)).toBe(1);
    // Fast Forward: round 1 shops can already offer Rares.
    const ahead = Array.from({ length: 40 }, (_, s) => newRun(s, 'brakka', { daily: { ...base, twist: 'ahead' } }));
    expect(ahead.some((r) => r.shop.some((o) => o.defId && ITEM_BY_ID[o.defId]?.rarity === 'Rare'))).toBe(true);
    const normal = Array.from({ length: 40 }, (_, s) => newRun(s, 'brakka'));
    expect(normal.some((r) => r.shop.some((o) => o.defId && ITEM_BY_ID[o.defId]?.rarity === 'Rare'))).toBe(false);
  });

  it('keeps its own save slot, one try a day, and a streak', () => {
    const normal = newRun(9);
    saveRun(normal);
    const d = dailyFor('2026-12-12');
    const run = startDaily(d)!;
    expect(run.daily?.day).toBe('2026-12-12');
    expect(loadRun()?.seed).toBe(normal.seed);
    expect(loadDailyRun()?.seed).toBe(d.seed);
    play(run);
    saveRun(run); // the end screen clears the finished run's own slot
    expect(loadRun()?.seed).toBe(normal.seed);
    const res = finishDaily(run)!;
    expect(res.wins).toBe(run.wins);
    expect(resultFor(d.day)).not.toBeNull();
    expect(startDaily(d)).toBeNull();
    expect(dailyStreak('2026-12-12')).toBe(1);
    expect(dailyStreak('2026-12-13')).toBe(1);
    expect(dailyStreak('2026-12-14')).toBe(0);
  });

  it('pays daily Stardust once per day', () => {
    expect(dailyRewardsOn()).toBe(true);
    const d = dailyFor('2026-12-16');
    const run = newRun(d.seed, d.championId, { daily: d });
    play(run);
    const before = stardust();
    finishDaily(run);
    expect(stardust() - before).toBe(dailyStardust(run));
    finishDaily(run);
    expect(stardust() - before).toBe(dailyStardust(run));
  });

  it('leaves daily runs out of lifetime stats', () => {
    const d = dailyFor('2026-12-12');
    const run = newRun(d.seed, d.championId, { daily: d });
    play(run);
    const stats = recordRunStats(summarize(run));
    expect(stats.champs[d.championId]).toBeUndefined();
  });

  it('verifies real results by replaying them from the stored boards', () => {
    // Players who buy differently, so boards with adjacency (which needs per-piece ids) come up.
    for (const day of ['2026-12-12', '2026-12-15']) {
      const d = dailyFor(day);
      for (let p = 0; p < 4; p++) {
        const run = newRun(d.seed, d.championId, { daily: d });
        for (let i = 0; i < 30 && !isOver(run); i++) {
          for (let k = 0; k < run.shop.length; k++) {
            const id = run.shop[k].defId;
            if (id && (k + p + i) % 3 !== 0 && run.gold >= priceOf(id)) buy(run, k);
          }
          applyResult(run, fight(run));
        }
        expect(dailyRunProblem(structuredClone(ghosts.get(run.runId!)!), d)).toBeNull();
      }
    }
  });

  it('verifies a real result by replaying it, and rejects a faked one', () => {
    const d = dailyFor('2026-12-13');
    const run = newRun(d.seed, d.championId, { daily: d });
    play(run);
    const g = structuredClone(ghosts.get(run.runId!)!);
    expect(g.daily).toEqual({ day: d.day, twist: d.twist });
    expect(dailyRunProblem(g, d)).toBeNull();
    // Flip one result: the replay no longer matches.
    const faked = structuredClone(g);
    const r1 = faked.rounds['1'];
    r1.won = !r1.won;
    expect(dailyRunProblem(faked, d)).not.toBeNull();
    // Wrong day.
    expect(dailyRunProblem(g, dailyFor('2026-12-14'))).not.toBeNull();
  });

  it('makes a short share link for a daily from an earlier visit (not in the loaded pool)', async () => {
    const d = dailyFor('2026-12-13');
    const run = newRun(d.seed, d.championId, { daily: d });
    play(run, 2);
    const stored = { ...structuredClone(ghosts.get(run.runId!)!), ownerId: 'me' };
    const saved: string[] = [];
    const pool = new GhostPool();
    await pool.use({
      kind: 'supabase', ownerId: 'me', load: async () => [stored], save: async (r) => void saved.push(r.runId),
      fetchOne: async (id) => (id === stored.runId ? structuredClone(stored) : null),
    });
    await pool.ready;
    expect(pool.get(stored.runId)).toBeUndefined();
    expect(await pool.storeForShare(stored.runId, run.history[run.history.length - 1].enemyBoard)).toBe(true);
    expect(saved).toEqual([stored.runId]);
    // Someone else's run is never written.
    const other = new GhostPool();
    await other.use({ kind: 'supabase', ownerId: 'you', load: async () => [], save: async () => {}, fetchOne: async () => structuredClone(stored) });
    expect(await other.storeForShare(stored.runId, undefined)).toBe(false);
  });

  it('keeps daily runs out of the normal ghost pool', async () => {
    const d = dailyFor('2026-12-13');
    const run = newRun(d.seed, d.championId, { daily: d });
    play(run, 2);
    const g = ghosts.get(run.runId!)!;
    const pool = new GhostPool();
    await pool.use({ kind: 'memory', load: async () => [{ ...structuredClone(g), build: '2099-01-01' }], save: async () => {} });
    expect(pool.size).toBe(0);
    // This device's own daily run stays in memory (for sharing) but never fights in a normal run.
    const normal = newRun(4242, d.championId);
    normal.round = 1;
    expect(ghosts.matchup(normal).ghosts.some((r) => r.runId === run.runId)).toBe(false);
  });

  it('ranks by wins, then lives, one entry per player', () => {
    const e = (runId: string, ownerId: string, wins: number, lives: number, createdAt: number, done = true): DailyEntry =>
      ({ runId, ownerId, name: runId, championId: 'kesh', wins, lives, done, createdAt });
    const ranked = rankEntries([
      e('a', 'p1', 8, 1, 1), e('b', 'p2', 10, 2, 2), e('c', 'p3', 10, 4, 3),
      e('d', 'p1', 10, 5, 4), // p1's second try doesn't count
      e('e', 'p4', 3, 5, 5, false), // unfinished
    ]);
    expect(ranked.map((x) => x.runId)).toEqual(['c', 'b', 'a']);
    expect(compareEntries(e('x', 'q', 5, 2, 1), e('y', 'r', 5, 2, 2))).toBeLessThan(0);
  });
});
