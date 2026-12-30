/**
 * Champion mastery (Roger, Dec 12): each champion earns XP from finished runs and climbs levels 1-10,
 * then earns ★ stars. Levels pay cosmetic rewards only (Stardust, portrait frames, title), never power.
 * Kept on this device and, for a signed-in player, synced to their account (Roger, Dec 13; cloudSave.ts). Tutorial runs never finish, and Doom's fight
 * is not a run, so neither reaches here.
 */
import { WINS_TO_WIN, START_LIVES } from './run';
import type { PastRun } from './runHistory';
import { loadStats } from './playerStats';
import { MASTERY_TIERS, masteryFramesOf, type MasteryFrame } from '../data/masteryCosmetics';
import type { CosmeticDef } from '../data/cosmetics';
import { addStardust, deviceId, equipped, loadCosmetics, stardust, updateCosmetics } from './cosmetics';

export const MASTERY_KEY = 'backpack-battler:mastery:v1';
const KEY = MASTERY_KEY;
const MAX_COUNTED = 50;

export const XP_PER_WIN = 20;
export const XP_PER_LOSS = 5;
export const XP_PERFECT_BONUS = 100;
export const MAX_LEVEL = 10;
/** XP for each ★ star after level 10. */
export const XP_PER_STAR = 600;

/** XP needed to go from `level` to `level + 1` (150, 200, ... 550). */
export const xpToNext = (level: number) => 150 + 50 * (level - 1);

/** Total XP needed to reach each level: LEVEL_XP[l] for level l (index 0 unused, level 1 = 0). */
export const LEVEL_XP: number[] = [0, 0];
for (let l = 2; l <= MAX_LEVEL; l++) LEVEL_XP[l] = LEVEL_XP[l - 1] + xpToNext(l - 1);

export interface MasteryState {
  version: 1;
  /** Each champion's XP on every device (the sum of xpBy). */
  xp: Record<string, number>;
  /**
   * XP earned on each device (cosmetics deviceId()), per champion. Only grows, so the player account (cloudSave.ts)
   * merges two copies by taking the larger count per device and champion, never counting a run twice.
   */
  xpBy: Record<string, Record<string, number>>;
  counted: string[];
}

type MasteryListener = (s: MasteryState) => void;
const masteryListeners = new Set<MasteryListener>();
/** Called after every change (the account sync uploads it). Returns an unsubscribe function. */
export function onMasteryChange(fn: MasteryListener): () => void {
  masteryListeners.add(fn);
  return () => masteryListeners.delete(fn);
}

function settle(s: MasteryState): MasteryState {
  const xp: Record<string, number> = {};
  for (const per of Object.values(s.xpBy)) for (const [id, n] of Object.entries(per)) xp[id] = (xp[id] ?? 0) + n;
  s.xp = xp;
  return s;
}

const xpMap = (v: unknown): Record<string, number> => {
  const out: Record<string, number> = {};
  if (v && typeof v === 'object') for (const [k, n] of Object.entries(v)) if (typeof n === 'number' && Number.isFinite(n) && n > 0) out[k] = Math.floor(n);
  return out;
};

/** A clean copy of any stored or downloaded mastery state (null if it isn't one). */
export function parseMastery(raw: unknown): MasteryState | null {
  const s = raw as Partial<MasteryState> | null;
  if (!s || typeof s !== 'object' || s.version !== 1 || !s.xp) return null;
  const counted = Array.isArray(s.counted) ? s.counted.filter((x): x is string => typeof x === 'string') : [];
  const xpBy: Record<string, Record<string, number>> = {};
  if (s.xpBy && typeof s.xpBy === 'object') {
    for (const [dev, per] of Object.entries(s.xpBy)) { const m = xpMap(per); if (Object.keys(m).length) xpBy[dev] = m; }
  } else {
    // Saved before per-device counts: all of it was earned on this device.
    const m = xpMap(s.xp);
    if (Object.keys(m).length) xpBy[deviceId()] = m;
  }
  return settle({ version: 1, xp: {}, xpBy, counted });
}

/** Combines this device's mastery with the player account's: the larger XP per device and champion. */
export function mergeMastery(local: MasteryState, remote: MasteryState): MasteryState {
  const xpBy: Record<string, Record<string, number>> = {};
  for (const src of [local.xpBy, remote.xpBy]) {
    for (const [dev, per] of Object.entries(src)) {
      const out = (xpBy[dev] ??= {});
      for (const [id, n] of Object.entries(per)) out[id] = Math.max(out[id] ?? 0, n);
    }
  }
  return settle({ version: 1, xp: {}, xpBy, counted: [...new Set([...remote.counted, ...local.counted])].slice(-MAX_COUNTED) });
}

/** Replaces this device's mastery (the player account's sync, cloudSave.ts). */
export function storeMastery(s: MasteryState) {
  save(settle(s));
}

export interface MasteryLevel {
  level: number;
  /** ★ stars past level 10. */
  stars: number;
  /** XP into the current level (or star). */
  into: number;
  /** XP the current level (or star) needs in all. */
  span: number;
  total: number;
}

export function runXp(run: Pick<PastRun, 'wins' | 'lives'>): number {
  const losses = Math.max(0, START_LIVES - run.lives);
  return run.wins * XP_PER_WIN + losses * XP_PER_LOSS + (run.wins >= WINS_TO_WIN ? XP_PERFECT_BONUS : 0);
}

/** A Duo Gauntlet champion's XP: its own fights, plus the full-run bonus if the duo cleared all three bosses. */
export function duoXp(run: Pick<PastRun, 'history' | 'bosses'>, championId: string): number {
  const mine = run.history.filter((h) => h.champions?.[0] === championId);
  const wins = mine.filter((h) => h.won).length;
  return wins * XP_PER_WIN + (mine.length - wins) * XP_PER_LOSS + ((run.bosses ?? 0) >= 3 ? XP_PERFECT_BONUS : 0);
}

export function levelOf(total: number): MasteryLevel {
  const top = LEVEL_XP[MAX_LEVEL];
  if (total >= top) {
    const past = total - top;
    return { level: MAX_LEVEL, stars: Math.floor(past / XP_PER_STAR), into: past % XP_PER_STAR, span: XP_PER_STAR, total };
  }
  let level = 1;
  while (level < MAX_LEVEL && total >= LEVEL_XP[level + 1]) level++;
  return { level, stars: 0, into: total - LEVEL_XP[level], span: xpToNext(level), total };
}

/** Steps reached between two totals: levels 2-10, then stars as 11, 12, ... (so rewards can be paid per step). */
export const stepOf = (m: MasteryLevel) => m.level + m.stars;

function save(s: MasteryState) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* no storage: mastery just isn't kept */ }
  for (const fn of masteryListeners) fn(s);
}

/**
 * Mastery on this device. The first time, every champion's lifetime stats are turned into XP
 * (wins, losses, 10-win runs), so champions already played start with their levels.
 */
export function loadMastery(): MasteryState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = parseMastery(JSON.parse(raw));
      if (s) return s;
    }
  } catch { /* fall through and rebuild */ }
  const stats = loadStats();
  const mine: Record<string, number> = {};
  for (const [id, c] of Object.entries(stats.champs)) {
    const xp = c.fightWins * XP_PER_WIN + c.fightLosses * XP_PER_LOSS + c.perfectRuns * XP_PERFECT_BONUS;
    if (xp > 0) mine[id] = xp;
  }
  const s = settle({ version: 1, xp: {}, xpBy: Object.keys(mine).length ? { [deviceId()]: mine } : {}, counted: [...stats.counted] });
  save(s);
  return s;
}

/** XP earned with every champion together: how experienced the player is (new players get easier opponents, ghosts.ts). */
export const totalXp = (s = loadMastery()): number => Object.values(s.xp).reduce((a, b) => a + b, 0);

export const champMastery = (s: MasteryState, championId: string) => levelOf(s.xp[championId] ?? 0);

export interface MasteryGain {
  championId: string;
  xp: number;
  before: MasteryLevel;
  after: MasteryLevel;
}

/** Adds one finished run's XP. Returns what changed, or null if the run was already counted. */
export function recordMasteryRun(run: PastRun): MasteryGain | null {
  const s = loadMastery();
  if (s.counted.includes(run.runId)) return null;
  s.counted = [...s.counted, run.runId].slice(-MAX_COUNTED);
  const mine = (s.xpBy[deviceId()] ??= {});
  // Duo Gauntlet: each champion earns XP for the fights it fought; clearing all three bosses pays both the full-run bonus.
  const gains = (run.duo ?? [run.championId]).map((id) => {
    const before = levelOf(s.xp[id] ?? 0);
    const xp = run.duo ? duoXp(run, id) : runXp(run);
    mine[id] = (mine[id] ?? 0) + xp;
    return { championId: id, xp, before, after: levelOf(before.total + xp) };
  });
  save(settle(s));
  // The end screen shows one strip: the champion that earned more.
  return gains.reduce((a, b) => (b.xp > a.xp ? b : a));
}

/** What one mastery step pays. Steps 2-10 are levels; 11+ are ★ stars. */
export interface MasteryReward {
  stardust: number;
  /** The champion's own frame this level unlocks (data/masteryCosmetics.ts). */
  frame?: MasteryFrame;
  /** Short line for the level-up banner and the ladder, e.g. "Bronze frame". */
  label?: string;
}

/** Mastery Stardust (Roger, Dec 13: halved, was 10 x level and 25 per star). */
export const STARDUST_PER_STAR = 10;
export const STARDUST_PER_LEVEL = 5;
export function rewardFor(championId: string, step: number): MasteryReward {
  if (step > MAX_LEVEL) return { stardust: STARDUST_PER_STAR };
  return {
    stardust: STARDUST_PER_LEVEL * step,
    frame: masteryFramesOf(championId).find((f) => f.level === step),
    label: MASTERY_TIERS.find((t) => t.level === step)?.label,
  };
}

/** Rewards for every step crossed by a gain, in order. */
export function rewardsBetween(championId: string, before: MasteryLevel, after: MasteryLevel): { step: number; reward: MasteryReward }[] {
  const out: { step: number; reward: MasteryReward }[] = [];
  for (let s = stepOf(before) + 1; s <= stepOf(after); s++) out.push({ step: s, reward: rewardFor(championId, s) });
  return out;
}

/** Title shown under a champion's name at level 10. */
export const masteryTitle = (m: MasteryLevel) => (m.level >= MAX_LEVEL ? 'Master' : null);

/**
 * Pays every reward a champion's mastery has reached and not yet paid: Stardust under a
 * one-time key ("mastery:<champion>:<step>"), so calling it again pays nothing twice. Also pays levels a
 * player had on their first visit after mastery arrived (seeded from lifetime stats).
 * Frames need no paying (they follow from the level); a new one gets its "new" dot here.
 * Returns the Stardust paid now.
 */
export function payMasteryRewards(s = loadMastery()): number {
  const before = stardust();
  for (const [championId, xp] of Object.entries(s.xp)) {
    const top = stepOf(levelOf(xp));
    for (let step = 2; step <= top; step++) {
      const r = rewardFor(championId, step);
      const key = `mastery:${championId}:${step}`;
      if (loadCosmetics().keys.includes(key)) continue;
      addStardust(r.stardust, `${championId} mastery ${step}`, key);
      const frame = r.frame;
      if (frame) updateCosmetics((w) => { w.unseen.push(frame.id); });
    }
  }
  return stardust() - before;
}

/** Whether a champion's mastery has reached one of its frames. */
export const frameEarned = (f: MasteryFrame, s = loadMastery()) => champMastery(s, f.champion).level >= f.level;

const NO_FRAME = 'none';
const frameSlot = (championId: string) => `frame:${championId}`;

/**
 * A champion's own mastery frame, as it wears it: the one picked for it, else the best it has earned.
 * None if it has earned none, or was told to wear no frame.
 */
export function ownFrame(championId: string, s = loadMastery(), w = loadCosmetics()): MasteryFrame | undefined {
  const pick = w.equipped[frameSlot(championId)];
  if (pick === NO_FRAME) return undefined;
  const earned = masteryFramesOf(championId).filter((f) => frameEarned(f, s));
  return earned.find((f) => f.id === pick) ?? earned[earned.length - 1];
}

/**
 * The frame a champion wears (Roger, Dec 21: mastery frames are per champion): what was picked for this champion,
 * else the equipped shop frame, else the best mastery frame it has earned.
 */
export function portraitFrame(championId: string, s = loadMastery(), w = loadCosmetics()): CosmeticDef | undefined {
  const pick = w.equipped[frameSlot(championId)];
  if (pick === NO_FRAME) return undefined;
  const own = ownFrame(championId, s, w);
  return own && own.id === pick ? own : equipped('frame', w) ?? own;
}

/**
 * Puts a frame on, chosen while looking at `championId`. Its own mastery frame goes on that champion only; a shop
 * frame goes on every champion that has no pick of its own; null takes off what this champion wears. False if the
 * frame isn't earned or owned.
 */
export function wearFrame(championId: string, def: CosmeticDef | null): boolean {
  const s = loadMastery();
  const own = masteryFramesOf(championId);
  const mine = def && own.find((f) => f.id === def.id);
  if (def && !(mine ? frameEarned(mine, s) : def.type === 'frame' && loadCosmetics().owned.includes(def.id))) return false;
  updateCosmetics((w) => {
    const slot = frameSlot(championId);
    if (mine) w.equipped[slot] = mine.id;
    else if (def) {
      w.equipped.frame = def.id;
      delete w.equipped[slot];
    } else {
      // A shop frame comes off everywhere. A mastery frame comes off this champion, and the shop frame others wear stays.
      const worn = portraitFrame(championId, s, w);
      if (worn && worn.id === w.equipped.frame) delete w.equipped.frame;
      if (own.some((f) => frameEarned(f, s)) || w.equipped.frame) w.equipped[slot] = NO_FRAME;
      else delete w.equipped[slot];
    }
    w.equippedAt = Date.now();
  });
  return true;
}
