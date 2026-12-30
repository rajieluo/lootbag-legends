import { beforeEach, describe, expect, it } from 'vitest';
import { SALE_MIN_PRICE, TWISTS, TWISTS_V2_FROM, TWISTS_V3_FROM, DAILY_LOCKED_FROM, FOE_LOCKED_FROM, dailyCanFace, dailyChampions, dailyFor, dailyNumber, dayKey, headStartItem, msToNextDay, slamParts, twistText, type TwistId } from '../src/game/daily';
import { dailyStreak, finishDaily, loadDailyRun, resultFor, startDaily } from '../src/game/dailyStore';
import { compareEntries, dailyRunProblem, rankEntries } from '../src/game/dailyBoard';
import { GhostPool, ghosts, type DailyEntry } from '../src/game/ghosts';
import { applyResult, buy, combineOnto, fight, isOver, loadRun, newRun, opponentPool, rarityOdds, rerollCost, reroll, rollShop, saveRun, sell, sellPrice, shopPrice, winGold, type RunState } from '../src/game/run';
import { CHAMPIONS, CHAMPION_LIST, RECIPES, craftCost } from '../src/data';
import { BAG_BY_ID, ITEM_BY_ID, priceOf } from '../src/data';
import { isReleased } from '../src/data/release';
import { isPlayable } from '../src/game/devUnlock';
import { doomDue } from '../src/game/doomEvent';
import { payMasteryRewards, recordMasteryRun } from '../src/game/mastery';
import { searraDue } from '../src/game/searraEvent';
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

  it('never repeats the champion or the twist two days running', () => {
    let prev = dailyFor('2026-12-12');
    for (let i = 1; i < 40; i++) {
      const d = dailyFor(dayKey(Date.parse('2026-12-12') + i * 86_400_000));
      expect(d.championId).not.toBe(prev.championId);
      expect(d.twist).not.toBe(prev.twist);
      expect(dailyChampions(d.day)).toContain(d.championId);
      prev = d;
    }
    // Every twist comes up within a cycle of the full rotation.
    const seen = new Set(Array.from({ length: TWISTS.length }, (_, i) => dailyFor(dayKey(Date.parse(TWISTS_V3_FROM) + i * 86_400_000)).twist));
    expect(seen.size).toBe(TWISTS.length);
  });

  it('can pick champions players still have to unlock from Dec 24, never unreleased ones', () => {
    const champs = (from: string, n: number) => Array.from({ length: n }, (_, i) => dailyFor(dayKey(Date.parse(from) + i * 86_400_000)).championId);
    // Days before keep the champions they were played with (their leaderboards still verify).
    expect(champs('2026-12-12', 12)).toEqual(['brakka', 'wren', 'varro', 'pebble', 'fizzwick', 'lyra', 'kesh', 'brakka', 'wren', 'varro', 'pebble', 'fizzwick']);
    const cycle = champs(DAILY_LOCKED_FROM, 9);
    expect(cycle[0]).toBe('hektor');
    expect(cycle).toContain('searra');
    expect(new Set(cycle).size).toBe(9);
    for (const id of cycle) expect(isReleased(id)).toBe(true);
    // Opponents too (Roger, Dec 23): every champion but the unreleased ones, from FOE_LOCKED_FROM.
    for (const c of CHAMPION_LIST) expect(dailyCanFace(c.id, FOE_LOCKED_FROM)).toBe(isReleased(c.id));
    for (const id of ['hektor', 'searra']) expect(dailyCanFace(id, '2026-12-23')).toBe(false);
  });

  it('lends a locked champion for the day only', () => {
    for (const id of ['hektor', 'searra']) {
      const d = dailyFor(Array.from({ length: 9 }, (_, i) => dayKey(Date.parse(DAILY_LOCKED_FROM) + i * 86_400_000)).find((x) => dailyFor(x).championId === id)!);
      expect(isPlayable(id)).toBe(false);
      const run = startDaily(d)!;
      expect(loadDailyRun()?.championId).toBe(id);
      play(run);
      finishDaily(run);
      const gain = recordMasteryRun(summarize(run))!;
      expect(gain.championId).toBe(id);
      expect(() => payMasteryRewards()).not.toThrow();
      expect(isPlayable(id)).toBe(false);
      expect(doomDue(run)).toBe(false);
      expect(searraDue(run)).toBe(false);
    }
  });

  it('keeps the twists of days played before the new twists (their leaderboards still verify)', () => {
    const old = ['2026-12-12', '2026-12-13', '2026-12-14', '2026-12-15'].map((d) => dailyFor(d).twist);
    expect(old).toEqual(['bags', 'reroll', 'ahead', 'rich']);
    expect(dailyFor(TWISTS_V2_FROM).twist).toBe('headstart');
    // Dec 16-23 keep the 12-twist schedule; the 13-twist one (with Fragile) starts on Bounty.
    const v2 = Array.from({ length: 8 }, (_, i) => dailyFor(dayKey(Date.parse(TWISTS_V2_FROM) + i * 86_400_000)).twist);
    expect(v2).toEqual(['headstart', 'slam', 'bounty', 'lucky', 'bags', 'savings', 'sale', 'reroll']);
    expect(dailyFor(TWISTS_V3_FROM).twist).toBe('bounty');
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

  it('applies Bounty (streak gold) and Fragile', () => {
    const tw = (twist: TwistId, day = TWISTS_V3_FROM) => newRun(1, 'brakka', { daily: { day, twist } });
    // Days before streak gold (Dec 18 drew Bounty) keep the flat 3 gold a win.
    const old = tw('bounty', '2026-12-18');
    old.history.push({ round: 1, won: true, enemy: 'x' }, { round: 2, won: true, enemy: 'x' });
    expect(winGold(old)).toBe(3);
    expect(twistText({ ...dailyFor('2026-12-18') })).toBe('Each win pays 3 gold instead of 1.');
    expect(twistText({ ...dailyFor(TWISTS_V3_FROM) })).toContain('current streak');
    // Bounty: 1 bonus gold per win in the current streak, this win included; a loss resets it.
    const b = tw('bounty');
    const rec = (won: boolean) => b.history.push({ round: b.history.length + 1, won, enemy: 'x' });
    rec(true);
    expect(winGold(b)).toBe(2);
    rec(true); rec(true);
    expect(winGold(b)).toBe(4);
    rec(false); rec(true);
    expect(winGold(b)).toBe(2);
    expect(winGold(tw('rich'))).toBe(1);
    // Paid with the next round's income.
    const bf = tw('bounty');
    const g0 = bf.gold;
    applyResult(bf, fight(bf));
    expect(bf.gold - g0).toBe(7 + (bf.history[0].won ? 2 : 0));
    // Fragile: a sold item never shows up again (bags still do); other twists keep offering it.
    const offered = (r: RunState, id: string) => {
      let seen = false;
      for (let i = 0; i < 60; i++) {
        r.gold = 99;
        reroll(r);
        seen ||= r.shop.some((o) => o.defId === id);
      }
      return seen;
    };
    for (const [twist, shows] of [['fragile', false], ['rich', true]] as const) {
      const r = tw(twist);
      const id = r.shop.find((o) => o.defId && ITEM_BY_ID[o.defId])!.defId!;
      r.bench.push({ uid: 999, defId: id, rot: 0 });
      expect(sell(r, 999)).toBe(true);
      expect(r.gone ?? []).toEqual(twist === 'fragile' ? [id] : []);
      expect(offered(r, id)).toBe(shows);
    }
  });

  it('applies the Dec 15 twists', () => {
    const base = { day: '2026-12-20' };
    const tw = (twist: TwistId, champ = 'brakka', seed = 1) => newRun(seed, champ, { daily: { ...base, twist } });
    // Head Start: a finished Rare instead of the starter parts, for every daily champion.
    expect(headStartItem('pebble')).toBe('ogre_sash');
    for (const c of dailyChampions()) {
      const item = headStartItem(c)!;
      expect(ITEM_BY_ID[item].rarity).toBe('Rare');
      const r = tw('headstart', c);
      expect([...r.board.items, ...r.bench].map((i) => i.defId)).toEqual([item]);
      expect(twistText({ twist: 'headstart', championId: c })).toContain(ITEM_BY_ID[item].name);
    }
    // Savings: 1 per 5 unspent, at most 3, before income.
    const sv = tw('savings');
    sv.gold = 11;
    const g0 = sv.gold;
    applyResult(sv, fight(sv));
    const won = sv.history[0].won;
    expect(sv.gold - g0).toBe(2 + 7 + (won ? 1 : 0));
    // Full Refund: a part sells for its price, a crafted item for its parts.
    const rf = tw('refund');
    expect(sellPrice(rf, 'wooden_sword')).toBe(priceOf('wooden_sword'));
    const built = RECIPES.find((x) => ITEM_BY_ID[x.result]?.rarity === 'Epic')!.result;
    expect(sellPrice(rf, built)).toBe(craftCost(built));
    const uid = rf.board.items[0].uid, id = rf.board.items[0].defId;
    sell(rf, uid);
    expect(rf.gold).toBe(6 + priceOf(id));
    // Lucky Shop: more Rares than usual at round 3.
    const rares = (twist?: TwistId) => Array.from({ length: 200 }, (_, s) => {
      const r = twist ? tw(twist, 'brakka', s) : newRun(s, 'brakka');
      r.round = 3;
      rollShop(r);
      return r.shop.filter((o) => o.defId && ITEM_BY_ID[o.defId]?.rarity === 'Rare').length;
    }).reduce((a, b) => a + b, 0);
    expect(rarityOdds(3).Rare).toBeGreaterThan(0);
    expect(rares('lucky')).toBeGreaterThan(rares() * 1.4);
    // Orchard: 3 Apples in storage.
    expect(tw('orchard').bench.map((b) => b.defId)).toEqual(['apple', 'apple', 'apple']);
    // Sale Day (Roger, Dec 16): 1 gold off items costing 4 or more; before Dec 17, 1 off everything, never under 1.
    const sale = tw('sale');
    for (const id of ['apple', 'wooden_sword', 'ga_sword', 'satchel']) {
      const p = priceOf(id);
      expect(shopPrice(sale, id)).toBe(p >= SALE_MIN_PRICE ? p - 1 : p);
      expect(shopPrice({ daily: { day: '2026-12-16', twist: 'sale' } }, id)).toBe(Math.max(1, p - 1));
    }
    // Bag Day: bag odds double only before Dec 17 (now just the free Satchel).
    const bagOffers = (day: string, twist?: TwistId) => Array.from({ length: 200 }, (_, s) => {
      const r = newRun(s, 'brakka', twist ? { daily: { day, twist } } : {});
      return r.shop.filter((o) => o.defId && BAG_BY_ID[o.defId]).length;
    }).reduce((a, b) => a + b, 0);
    expect(bagOffers('2026-12-20', 'bags')).toBe(bagOffers('2026-12-20', 'rich'));
    expect(bagOffers('2026-12-15', 'bags')).toBeGreaterThan(bagOffers('2026-12-15', 'rich') * 1.3);
    // Slamming (Roger, Dec 17): every second combine drops a free part in storage; the same moves get the same part.
    const slam = () => {
      const r = tw('slam');
      const rec = RECIPES.find((x) => ITEM_BY_ID[x.a]?.rarity === 'Common' && ITEM_BY_ID[x.b]?.rarity === 'Common' && !ITEM_BY_ID[x.a].champion && !ITEM_BY_ID[x.b].champion)!;
      r.bench = [{ uid: 800, defId: rec.a, rot: 0 }, { uid: 801, defId: rec.b, rot: 0 }];
      const first = combineOnto(r, 800, 801);
      expect(first.result).toBe(rec.result);
      expect(first.bonus).toBeUndefined();
      r.bench = [{ uid: 900, defId: rec.a, rot: 0 }, { uid: 901, defId: rec.b, rot: 0 }];
      const res = combineOnto(r, 900, 901);
      expect(res.result).toBe(rec.result);
      expect(slamParts('brakka')).toContain(res.bonus);
      expect(r.bench.map((b) => b.defId)).toEqual([rec.result, res.bonus]);
      return res.bonus;
    };
    expect(slam()).toBe(slam());
    // No other twist gives a free part.
    const plain = tw('rich');
    const rec = RECIPES[0];
    plain.bench = [{ uid: 900, defId: rec.a, rot: 0 }, { uid: 901, defId: rec.b, rot: 0 }];
    expect(combineOnto(plain, 900, 901).bonus).toBeUndefined();
    expect(CHAMPIONS.brakka.starter.length).toBe(2);
  });

  it('verifies honest runs on every twist', () => {
    // Pebble too: his Head Start item is a shop-only Rare, which round 1 can't normally have.
    for (const [day, t] of [...TWISTS.map((t) => ['2026-12-20', t.id] as const), ['2026-12-22', 'headstart'] as const, ['2026-12-28', 'bounty'] as const,
      // Hektor (picks upgrades mid-run) and Searra.
      ...(['bounty', 'headstart', 'ahead', 'slam'] as const).flatMap((t) => [['2026-12-24', t] as const, ['2026-12-26', t] as const])]) {
      const d = { ...dailyFor(day), twist: t };
      for (let p = 0; p < 3; p++) {
        const run = newRun(d.seed, d.championId, { daily: d });
        for (let i = 0; i < 30 && !isOver(run); i++) {
          for (let k = 0; k < run.shop.length; k++) {
            const id = run.shop[k].defId;
            if (id && (k + p + i) % 3 !== 0 && run.gold >= shopPrice(run, id)) buy(run, k);
          }
          // Combine whatever pairs up (Slamming pays for each), and sell a spare part now and then (Full Refund).
          for (let again = true; again; ) {
            again = false;
            const all = [...run.board.items, ...run.bench];
            for (const a of all) for (const b of all) if (!again && a.uid !== b.uid && combineOnto(run, a.uid, b.uid).ok) again = true;
          }
          if (i % 4 === 3 && run.bench.length) sell(run, run.bench[0].uid);
          applyResult(run, fight(run));
        }
        expect(dailyRunProblem(structuredClone(ghosts.get(run.runId!)!), d), `${t} ${d.championId} player ${p}`).toBeNull();
      }
    }
  }, 90_000); // Plays 50+ whole runs: 17 to 27 s on a CI runner, so the default 20 s limit fails it at random.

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
