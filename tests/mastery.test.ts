import { beforeEach, describe, expect, it } from 'vitest';
import { rememberRun, type PastRun } from '../src/game/runHistory';
import { portraitFrame, LEVEL_XP, MAX_LEVEL, XP_PER_STAR, champMastery, levelOf, loadMastery, payMasteryRewards, recordMasteryRun, rewardFor, runXp } from '../src/game/mastery';
import { cosmeticById } from '../src/data/cosmetics';
import { MASTERY_COSMETICS } from '../src/data/masteryCosmetics';
import { CHAMPION_LIST } from '../src/data';
import { equip, grantCosmetic, owns, stardust } from '../src/game/cosmetics';

const store = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
};

let n = 0;
const run = (championId: string, wins: number, lives = wins >= 10 ? 3 : 0): PastRun =>
  ({ runId: `m${n++}`, championId, wins, lives, endedAt: n, history: [] });

describe('champion mastery', () => {
  beforeEach(() => store.clear());

  it('pays 20 per win, 5 per loss and 100 for a 10-win run', () => {
    expect(runXp({ wins: 5, lives: 0 })).toBe(125);
    expect(runXp({ wins: 10, lives: 3 })).toBe(200 + 10 + 100); // 5 lives, 2 lost
  });

  it('levels 1-10 then stars', () => {
    expect(levelOf(0)).toMatchObject({ level: 1, into: 0, span: 150 });
    expect(levelOf(150)).toMatchObject({ level: 2, into: 0, span: 200 });
    expect(LEVEL_XP[MAX_LEVEL]).toBe(3150);
    expect(levelOf(3149).level).toBe(9);
    expect(levelOf(3150 + XP_PER_STAR * 2 + 7)).toMatchObject({ level: 10, stars: 2, into: 7, span: XP_PER_STAR });
  });

  it('counts each run once, per champion', () => {
    const r = run('lyra', 5);
    const g = recordMasteryRun(r)!;
    expect(g.xp).toBe(125);
    expect(recordMasteryRun(r)).toBeNull();
    expect(champMastery(loadMastery(), 'lyra').total).toBe(125);
    expect(champMastery(loadMastery(), 'kesh').total).toBe(0);
  });

  it('seeds XP from lifetime stats on first use, without counting the next run twice', () => {
    rememberRun(run('brakka', 10, 2)); // stats only, mastery not loaded yet
    rememberRun(run('brakka', 4));
    const next = run('brakka', 6);
    const g = recordMasteryRun(next)!;
    expect(g.before.total).toBe(315 + 105);
    rememberRun(next);
    expect(champMastery(loadMastery(), 'brakka').total).toBe(315 + 105 + 145);
  });

  it('pays Stardust and cosmetics once per level', () => {
    for (let i = 0; i < 9; i++) recordMasteryRun(run('wren', 5)); // 1125 XP: level 5
    expect(champMastery(loadMastery(), 'wren').level).toBe(5);
    const paid = payMasteryRewards();
    expect(paid).toBe(10 * (2 + 3 + 4 + 5));
    expect(owns('mastery_frame_bronze')).toBe(true);
    expect(owns('mastery_trail_wren')).toBe(false); // trail reward removed (Roger, Dec 12)
    expect(owns('mastery_frame_silver')).toBe(false);
    expect(payMasteryRewards()).toBe(0);
    expect(stardust()).toBe(paid);
  });

  it('every mastery cosmetic is in the catalog, granted only, for every champion', () => {
    for (const c of MASTERY_COSMETICS) {
      expect(cosmeticById(c.id)).toBeDefined();
      expect(c.price).toBeUndefined();
      expect(c.unlock).toBeTruthy();
    }
    for (const ch of CHAMPION_LIST) expect(cosmeticById(`mastery_trail_${ch.id}`)).toBeUndefined();
    for (let l = 2; l <= 12; l++) for (const id of rewardFor('lyra', l).cosmetics) expect(cosmeticById(id)).toBeDefined();
  });

  it('gives a level 10 champion its own border, unless a frame is equipped', () => {
    for (let i = 0; i < 26; i++) recordMasteryRun(run('kesh', 5)); // 3250 XP: level 10
    expect(portraitFrame('lyra')).toBeUndefined();
    expect(portraitFrame('kesh')?.id).toBe('mastery_border_kesh');
    grantCosmetic('frame_gilded');
    equip('frame_gilded');
    expect(portraitFrame('kesh')?.id).toBe('frame_gilded');
  });
});
