/**
 * Champion mastery (Roger, Dec 12): each champion earns XP from finished runs and climbs levels 1-10,
 * then earns ★ stars. Levels pay cosmetic rewards only (Stardust, portrait frames, title), never power.
 * Kept on this device like the lifetime stats (playerStats.ts). Tutorial runs never finish, and Doom's fight
 * is not a run, so neither reaches here.
 */
import { WINS_TO_WIN, START_LIVES } from './run';
import type { PastRun } from './runHistory';
import { loadStats } from './playerStats';
import { MASTERY_FRAMES, championBorder } from '../data/masteryCosmetics';
import type { CosmeticDef } from '../data/cosmetics';
import { addStardust, equipped, grantCosmetic, stardust } from './cosmetics';

const KEY = 'backpack-battler:mastery:v1';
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
  xp: Record<string, number>;
  counted: string[];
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
}

/**
 * Mastery on this device. The first time, every champion's lifetime stats are turned into XP
 * (wins, losses, 10-win runs), so champions already played start with their levels.
 */
export function loadMastery(): MasteryState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw) as MasteryState;
      if (s && s.version === 1 && s.xp) return { version: 1, xp: s.xp, counted: Array.isArray(s.counted) ? s.counted : [] };
    }
  } catch { /* fall through and rebuild */ }
  const stats = loadStats();
  const s: MasteryState = { version: 1, xp: {}, counted: [...stats.counted] };
  for (const [id, c] of Object.entries(stats.champs)) {
    const xp = c.fightWins * XP_PER_WIN + c.fightLosses * XP_PER_LOSS + c.perfectRuns * XP_PERFECT_BONUS;
    if (xp > 0) s.xp[id] = xp;
  }
  save(s);
  return s;
}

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
  const before = levelOf(s.xp[run.championId] ?? 0);
  const xp = runXp(run);
  s.xp[run.championId] = before.total + xp;
  save(s);
  return { championId: run.championId, xp, before, after: levelOf(before.total + xp) };
}

/** What one mastery step pays. Steps 2-10 are levels; 11+ are ★ stars. */
export interface MasteryReward {
  stardust: number;
  /** Cosmetic ids granted (src/data/cosmetics.ts), never buyable. */
  cosmetics: string[];
  /** Short line for the level-up banner and the ladder, e.g. "Bronze frame". */
  label?: string;
}

/** Mastery Stardust (Roger, Dec 13: halved, was 10 x level and 25 per star). */
export const STARDUST_PER_STAR = 10;
export const STARDUST_PER_LEVEL = 5;
export function rewardFor(_championId: string, step: number): MasteryReward {
  if (step > MAX_LEVEL) return { stardust: STARDUST_PER_STAR, cosmetics: [] };
  const cosmetics: string[] = [];
  let label: string | undefined;
  const frame = MASTERY_FRAMES[step];
  if (frame) { cosmetics.push(frame.id); label = frame.label; }
  return { stardust: STARDUST_PER_LEVEL * step, cosmetics, label };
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
 * Pays every reward a champion's mastery has reached and not yet paid: Stardust and cosmetics, each under a
 * one-time key ("mastery:<champion>:<step>"), so calling it again pays nothing twice. Also pays levels a
 * player had on their first visit after mastery arrived (seeded from lifetime stats).
 * Returns the Stardust paid now.
 */
export function payMasteryRewards(s = loadMastery()): number {
  const before = stardust();
  for (const [championId, xp] of Object.entries(s.xp)) {
    const top = stepOf(levelOf(xp));
    for (let step = 2; step <= top; step++) {
      const r = rewardFor(championId, step);
      const key = `mastery:${championId}:${step}`;
      addStardust(r.stardust, `${championId} mastery ${step}`, key);
      for (const id of r.cosmetics) grantCosmetic(id, `${key}:${id}`);
    }
  }
  return stardust() - before;
}

/**
 * The frame round a champion's portrait: your equipped frame, else that champion's mastery border once it is
 * level 10 (Roger, Dec 12), else none.
 */
export function portraitFrame(championId: string, s = loadMastery()): CosmeticDef | undefined {
  return equipped('frame') ?? (champMastery(s, championId).level >= MAX_LEVEL ? championBorder(championId) : undefined);
}
