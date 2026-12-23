import { beforeEach, describe, expect, it } from 'vitest';
import { GEAR, SEASON_COSMETICS, gearById } from '../src/data/gear';
import { cosmeticById } from '../src/data/cosmetics';
import { PER_TIER, PREMIUM_TRACK, SEASONS, TIERS, WEEK, bonusSteps, seasonAt, seasonCost, seasonNote, seasonSet, seasonWeek, tierOf, whereFrom } from '../src/data/seasons';
import { loadCosmetics } from '../src/game/cosmetics';
import { claimSeason, seasonFinished, seasonFought, seasonView, setPremiumForTest, setSeasonClock, takeSeasonEnded } from '../src/game/seasonPass';

const store = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
};

const S1 = SEASONS[0];
const run = (id: string, wins: number, championId = 'brakka', daily?: unknown) => ({ runId: id, championId, wins, daily });

describe('season config', () => {
  it('every reward, drop and shop piece exists and belongs to its season', () => {
    for (const s of SEASONS) {
      const ids = [...Object.values(s.premium), ...Object.values(s.free)].flatMap((r) => (r.id ? [r.id] : [])).concat(s.drops, s.shop, s.endReward ?? []);
      expect(new Set(ids).size).toBe(ids.length);
      for (const id of ids) {
        const def = gearById(id) ?? SEASON_COSMETICS.find((d) => d.id === id);
        expect(def, id).toBeTruthy();
        expect(def!.season, id).toBe(s.n);
        expect(def!.cost, id).toBeGreaterThan(0);
        expect(cosmeticById(id) ?? gearById(id), id).toBeTruthy();
      }
      // and the other way round: every piece of the set is handed out somewhere
      for (const d of seasonSet(s.n)) expect(whereFrom(d.id), d.id).toBeTruthy();
      expect(Object.keys(s.premium).length).toBe(TIERS);
      for (const t of Object.keys(s.free)) expect(Number(t) % 2).toBe(0);
      expect(s.missions.length).toBe(s.weeks * 3);
    }
  });

  it('season gear has no plain price, and plain gear no season', () => {
    for (const g of GEAR) expect((g.price !== undefined) !== (g.season !== undefined), g.id).toBe(true);
  });

  it('tiers, bonus steps and weeks follow the points and the clock', () => {
    expect(tierOf(0)).toBe(0);
    expect(tierOf(PER_TIER * 3 + 99)).toBe(3);
    expect(tierOf(PER_TIER * 99)).toBe(TIERS);
    expect(bonusSteps(PER_TIER * TIERS)).toBe(0);
    expect(bonusSteps(PER_TIER * (TIERS + 2) + 5)).toBe(2);
    expect(seasonAt(S1.starts - 1)).toBeUndefined();
    expect(seasonAt(S1.starts)?.n).toBe(1);
    expect(seasonAt(S1.ends)).toBeUndefined();
    expect(seasonWeek(S1, S1.starts).week).toBe(1);
    expect(seasonWeek(S1, S1.starts + WEEK).week).toBe(2);
    expect(seasonWeek(S1, S1.ends - 1)).toEqual({ week: S1.weeks, nextAt: undefined });
  });

  it('sells a drop from its week, a shop piece all season, and everything once the season is over', () => {
    const drop = gearById(S1.drops[2])!, shop = gearById(S1.shop[0])!, prem = gearById('s1_skin_brakka')!;
    expect(seasonCost(drop, S1.starts + WEEK)).toBeUndefined();
    expect(seasonCost(drop, S1.starts + 2 * WEEK)).toBe(drop.cost);
    expect(seasonCost(shop, S1.starts - 1)).toBeUndefined();
    expect(seasonCost(shop, S1.starts)).toBe(shop.cost);
    expect(seasonCost(prem, S1.ends - 1)).toBeUndefined();
    expect(seasonCost(prem, S1.ends)).toBe(prem.cost);
    expect(seasonCost(gearById('skin_brakka_obsidian'), S1.ends)).toBeUndefined();
    expect(seasonNote('s1_skin_brakka')).toBe(PREMIUM_TRACK ? 'Season 1 pass, tier 10' : 'In the shop after Season 1 ends');
    expect(seasonNote(S1.drops[0])).toBe('Season 1 shop drop, week 1');
  });
});

describe('season pass', () => {
  beforeEach(() => {
    store.clear();
    setSeasonClock(S1.starts + 10);
  });

  it('pays a run its points once, and counts the missions open that week', () => {
    for (let i = 0; i < 8; i++) seasonFought(run('a', i), true);
    const got = seasonFinished(run('a', 8))!;
    // 20 for the run + 5 a win, and the week's "Win 8 fights" mission (60)
    expect(got.pts).toBe(20 + 40);
    expect(seasonFinished(run('a', 8))).toBeNull();
    const v = seasonView();
    expect(v.pts).toBe(60 + 60);
    expect(v.missions.find((m) => m.id === 'w1b')!.done).toBe(true);
    expect(v.missions.find((m) => m.id === 'w1a')!.have).toBe(1);
    expect(v.missions.every((m) => m.week === 1)).toBe(true);
    const second = seasonFinished(run('b', 0))!;
    expect(second.missions).toEqual(['Finish 2 runs']);
    expect(second.pts).toBe(20 + 60);
  });

  it('a tutorial run earns nothing', () => {
    expect(seasonFinished({ ...run('t', 3), tutorial: {} })).toBeNull();
    expect(seasonView().pts).toBe(0);
  });

  it('claims free rewards as tiers are reached, and premium ones only with the pass', () => {
    expect(claimSeason()).toBe('nothing');
    for (let i = 0; i < 6; i++) seasonFinished(run(`r${i}`, 10, ['brakka', 'lyra', 'wren', 'kesh'][i % 4]));
    const v = seasonView();
    expect(v.tier).toBe(4);
    expect(v.waiting).toBe(2);
    expect(claimSeason(4, 'prem')).toBe('premium');
    expect(claimSeason(30, 'free')).toBe('not-reached');
    const before = loadCosmetics().stardust;
    expect(claimSeason()).toEqual([{ dust: 60 }, { id: 's1_tint_fizzwick_copper' }]);
    expect(loadCosmetics().stardust).toBe(before + 60);
    expect(loadCosmetics().owned).toContain('s1_tint_fizzwick_copper');
    expect(claimSeason()).toBe('nothing');
    setPremiumForTest(1, true);
    expect(seasonView().waiting).toBe(seasonView().tier);
    const prem = claimSeason(1, 'prem');
    expect(prem).toEqual([{ id: 's1_head_brakka_visor' }]);
  });

  it('pays bonus Stardust for every 100 points past the last tier', () => {
    setSeasonClock(S1.ends - 100);
    const before = loadCosmetics().stardust;
    let i = 0;
    while (seasonView().pts < PER_TIER * (TIERS + 1)) seasonFinished(run(`x${i++}`, 10, 'brakka', {}));
    expect(loadCosmetics().stardust).toBeGreaterThanOrEqual(before + 20);
  });

  it('closes a season out when it ends: unclaimed rewards and the end reward', () => {
    seasonFinished(run('a', 10));
    seasonFinished(run('b', 10, 'lyra'));
    expect(seasonView().tier).toBeGreaterThanOrEqual(2);
    setSeasonClock(S1.ends + 5);
    expect(seasonView().season).toBeUndefined();
    const ended = takeSeasonEnded()!;
    expect(ended.n).toBe(1);
    expect(ended.got).toContainEqual({ dust: 60 });
    expect(ended.got).toContainEqual({ id: 's1_frame_veteran' });
    expect(loadCosmetics().owned).toContain('s1_frame_veteran');
    expect(takeSeasonEnded()).toBeNull();
  });
});
