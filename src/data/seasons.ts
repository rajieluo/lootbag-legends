/**
 * Seasons (from the Roblox version): one config per season, and everything else reads from it. This is the
 * cosmetics and season pass half of "Epic: Seasons". Nothing on either track changes a fight.
 *
 * A season has a number, a name, start and end times (UTC, in seconds) and:
 *   premium    the premium track: a reward on every tier
 *   free       the free track: a reward on every second tier
 *   drops      the weekly shop drops: piece k goes on sale for Stardust at the start of week k
 *   shop       pieces sold for Stardust from the season's first day
 *   endReward  a cosmetic for everyone who finished at least one run in the season
 *   missions   three a week; a week's missions open when it starts and stay open for the rest of the season
 * A reward is { dust } or { id } (a piece from data/gear.ts). The season changes by the clock, so a new one starts
 * without an update that day.
 */
import { GEAR, SEASON_COSMETICS, type GearDef, type SeasonCosmetic, type SeasonSrc } from './gear';

/**
 * Whether the premium track is offered. Off for now (Roger, Dec 23): the season is its free track and missions. While
 * off, the Season screen leaves the track out for anyone who doesn't own it, and its pieces read as coming to the shop
 * when the season is over (seasonCost). Set to true to bring it back; the rewards and saved progress are untouched.
 */
export const PREMIUM_TRACK: boolean = false;

export const DAY = 86400, WEEK = 604800;
/** The pass: 30 tiers of 100 season points. Past the last tier, every further 100 points pays a little Stardust. */
export const TIERS = 30, PER_TIER = 100, BONUS_DUST = 20;
/**
 * Season points from play. Most points come from the missions (about 2,500 of the 3,000 a season needs), so a
 * player who joins in the second month can still finish.
 */
export const POINTS = { run: 20, win: 5, daily: 30 };

export type Reward = { dust: number; id?: undefined } | { id: string; dust?: undefined };
export type MissionKind = 'runs' | 'wins' | 'fights' | 'daily' | 'dailywins' | 'champs' | 'bigrun';
export interface Mission { id: string; week: number; kind: MissionKind; goal: number; min?: number; pts: number; text: string }
export interface Season {
  n: number;
  name: string;
  line: string;
  starts: number;
  ends: number;
  color: number;
  color2: number;
  /** tier (1..TIERS) -> reward */
  premium: Record<number, Reward>;
  free: Record<number, Reward>;
  drops: string[];
  shop: string[];
  endReward?: string;
  weeks: number;
  missions: Mission[];
}

const utc = (y: number, m: number, d: number) => Date.UTC(y, m - 1, d) / 1000;
const dust = (n: number): Reward => ({ dust: n });
const cos = (id: string): Reward => ({ id });

const MISSION_TEXT: Record<MissionKind, (m: { goal: number; min?: number }) => string> = {
  runs: (m) => (m.goal === 1 ? 'Finish a run' : `Finish ${m.goal} runs`),
  wins: (m) => `Win ${m.goal} fights`,
  fights: (m) => `Play ${m.goal} fights`,
  daily: (m) => (m.goal === 1 ? 'Finish a daily challenge' : `Finish ${m.goal} daily challenges`),
  dailywins: (m) => `Win ${m.goal} fights in daily challenges`,
  champs: (m) => `Finish a run with ${m.goal} different champions`,
  bigrun: (m) => {
    if ((m.min ?? 0) >= 10) return m.goal === 1 ? 'Win a run (10 wins)' : `Win ${m.goal} runs (10 wins)`;
    return m.goal === 1 ? `Finish a run with ${m.min} or more wins` : `Finish ${m.goal} runs with ${m.min} or more wins`;
  },
};
const MISSION_POINTS: Record<MissionKind, number> = { runs: 60, wins: 60, fights: 60, daily: 60, dailywins: 60, champs: 80, bigrun: 80 };

type Row = [MissionKind, number, number?];
function season(s: Omit<Season, 'weeks' | 'missions' | 'premium' | 'free'> & { premium: Reward[]; free: Record<number, Reward>; rows: Row[][] }): Season {
  const { rows, premium, ...rest } = s;
  const missions: Mission[] = [];
  rows.forEach((row, w) => row.forEach(([kind, goal, min], k) => {
    missions.push({ id: `w${w + 1}${'abc'[k]}`, week: w + 1, kind, goal, min, pts: MISSION_POINTS[kind], text: MISSION_TEXT[kind]({ goal, min }) });
  }));
  return { ...rest, premium: Object.fromEntries(premium.map((r, i) => [i + 1, r])), weeks: Math.ceil((s.ends - s.starts) / WEEK), missions };
}

export const SEASONS: Season[] = [
  season({
    n: 1,
    name: 'Emberforged',
    line: 'Molten metal and forge fire.',
    // Thirteen weeks from 2026-12-17, the same dates as the Roblox version.
    starts: utc(2026, 12, 17),
    ends: utc(2027, 3, 18),
    color: 0xff7a1a,
    color2: 0xffd36a,
    // Five skins in all, on tiers 5, 10, 15, 20 and 30: three Emberforged ones and two Fever Dreams costume skins.
    premium: [
      cos('s1_head_brakka_visor'), cos('s1_tint_brakka_brass'), dust(100), cos('s1_head_lyra_candles'), cos('s1_skin_pebble'),
      cos('s1_tint_lyra_coalfire'), cos('s1_back_wren_quiver'), dust(100), cos('s1_frame_forgemaster'), cos('s1_skin_brakka'),
      cos('s1_tint_pebble_pigiron'), cos('s1_head_pebble_chimney'), dust(100), cos('s1_head_kesh_mask'), cos('skin_wren_peacock'),
      cos('s1_tint_wren_kiln'), dust(100), cos('s1_back_fizzwick_furnace'), cos('s1_trail_cinders'), cos('skin_hektor_hologram'),
      cos('s1_tint_kesh_bluing'), dust(100), cos('s1_side_varro_lantern'), dust(100), cos('s1_tint_hektor_smelter'),
      dust(100), cos('s1_side_lyra_sprite'), cos('s1_floor_foundry'), dust(100), cos('s1_skin_kesh'),
    ],
    free: {
      2: dust(60), 4: cos('s1_tint_fizzwick_copper'), 6: dust(60), 8: cos('s1_head_wren_goggles'), 10: dust(60),
      12: cos('s1_tint_varro_charcoal'), 14: cos('s1_frame_apprentice'), 16: dust(60), 18: cos('s1_tint_hektor_rivet'), 20: dust(60),
      22: cos('s1_back_hektor_stacks'), 24: dust(60), 26: cos('s1_tint_brakka_quenched'), 28: dust(60), 30: cos('s1_skin_fizzwick'),
    },
    drops: [
      's1_tint_lyra_brasswork', 's1_back_brakka_hammers', 's1_tint_pebble_clinker', 's1_head_fizzwick_goggles', 's1_tint_wren_tin',
      's1_back_pebble_ingots', 's1_tint_kesh_hearth', 's1_head_varro_bandana', 's1_tint_fizzwick_soot', 's1_back_kesh_tongs',
      's1_tint_varro_bellows', 's1_head_hektor_heatsink', 's1_tint_hektor_annealed',
    ],
    shop: ['s1_skin_lyra', 's1_skin_wren', 's1_skin_varro'],
    endReward: 's1_frame_veteran',
    rows: [
      [['runs', 2], ['wins', 8], ['daily', 1]],
      [['wins', 12], ['champs', 2], ['bigrun', 1, 6]],
      [['runs', 3], ['daily', 2], ['fights', 25]],
      [['wins', 15], ['dailywins', 6], ['bigrun', 1, 7]],
      [['runs', 3], ['champs', 3], ['daily', 2]],
      [['wins', 15], ['fights', 30], ['bigrun', 2, 6]],
      [['runs', 4], ['daily', 3], ['dailywins', 8]],
      [['wins', 18], ['champs', 3], ['bigrun', 1, 8]],
      [['runs', 4], ['daily', 3], ['fights', 35]],
      [['wins', 20], ['dailywins', 10], ['bigrun', 2, 7]],
      [['runs', 4], ['champs', 4], ['daily', 3]],
      [['wins', 20], ['fights', 40], ['bigrun', 1, 10]],
      [['runs', 5], ['daily', 4], ['bigrun', 2, 8]],
    ],
  }),
];

// ---------- lookups ----------
export type Piece = GearDef | SeasonCosmetic;
export interface Where { n: number; src: SeasonSrc; tier?: number; week?: number }

const BY_N = new Map(SEASONS.map((s) => [s.n, s]));
export const seasonByN = (n: number) => BY_N.get(n);
const PIECES: Piece[] = [...GEAR, ...SEASON_COSMETICS].filter((d) => d.season !== undefined);
const PIECE = new Map(PIECES.map((d) => [d.id, d]));
/** A season piece by id (gear or a frame, trail or arena). */
export const seasonPiece = (id: string | null | undefined) => (id ? PIECE.get(id) : undefined);
/** A season's pieces. */
export const seasonSet = (n: number) => PIECES.filter((d) => d.season === n);

const WHERE = new Map<string, Where>();
for (const s of SEASONS) {
  for (const [tier, r] of Object.entries(s.premium)) if (r.id) WHERE.set(r.id, { n: s.n, src: 'premium', tier: Number(tier) });
  for (const [tier, r] of Object.entries(s.free)) if (r.id) WHERE.set(r.id, { n: s.n, src: 'free', tier: Number(tier) });
  s.drops.forEach((id, i) => WHERE.set(id, { n: s.n, src: 'drop', week: i + 1 }));
  for (const id of s.shop) WHERE.set(id, { n: s.n, src: 'shop' });
  if (s.endReward) WHERE.set(s.endReward, { n: s.n, src: 'end' });
}

/** The season running at `now` (Unix seconds), if any. */
export const seasonAt = (now: number) => SEASONS.find((s) => now >= s.starts && now < s.ends);
/** The next season still to start, if any. */
export const upcomingSeason = (now: number) => SEASONS.filter((s) => s.starts > now).sort((a, b) => a.starts - b.starts)[0];

/** Which week of the season `now` is in (1 on the first day), and when the next week starts (absent in the last week). */
export function seasonWeek(s: Season, now: number): { week: number; nextAt?: number } {
  const week = Math.min(s.weeks, Math.max(1, Math.floor((now - s.starts) / WEEK) + 1));
  const nextAt = s.starts + week * WEEK;
  return { week, nextAt: week < s.weeks && nextAt < s.ends ? nextAt : undefined };
}

/** The pass tier `pts` season points have reached (0 to TIERS), and how many bonus steps lie past the last tier. */
export const tierOf = (pts: number) => Math.min(TIERS, Math.max(0, Math.floor(pts / PER_TIER)));
export const bonusSteps = (pts: number) => Math.max(0, Math.floor(pts / PER_TIER) - TIERS);

/** Where a season piece comes from, or undefined for anything that is not a season piece. */
export const whereFrom = (id: string) => WHERE.get(id);
/** When a weekly drop goes on sale. */
export const dropAt = (s: Season, week: number) => s.starts + (week - 1) * WEEK;

/**
 * A season piece's Stardust price if it can be bought at `now`, else undefined: a weekly drop from its week on,
 * a season shop piece from the season's first day, and every piece of a season once that season is over.
 */
export function seasonCost(def: Pick<Piece, 'id' | 'cost'> | undefined, now: number): number | undefined {
  const w = def && WHERE.get(def.id);
  const s = w && BY_N.get(w.n);
  if (!s || !w || !def?.cost) return undefined;
  if (now >= s.ends || (w.src === 'drop' && now >= dropAt(s, w.week!)) || (w.src === 'shop' && now >= s.starts)) return def.cost;
  return undefined;
}

/** One line on how a season piece is earned, for shop cards: "Season 1 pass, tier 12". */
export function seasonNote(id: string): string | undefined {
  const w = WHERE.get(id);
  if (!w) return undefined;
  if (w.src === 'premium') return PREMIUM_TRACK ? `Season ${w.n} pass, tier ${w.tier}` : `In the shop after Season ${w.n} ends`;
  if (w.src === 'free') return `Season ${w.n} free track, tier ${w.tier}`;
  if (w.src === 'drop') return `Season ${w.n} shop drop, week ${w.week}`;
  if (w.src === 'shop') return `In the shop when Season ${w.n} starts`;
  return `For playing Season ${w.n}`;
}
