/**
 * How this player's ghosts do against other players (Roger, Dec 24): each past run's win % as a ghost, the latest
 * fights, and Stardust for the fights the ghosts win.
 *
 * The server counts the fights (ghost_fights and my_ghosts() in supabase/migrations/0009_ghost_results.sql): every
 * fight of another player's run against one of this player's recorded boards, dated by the server's clock. Fights
 * against your own ghosts, tutorial, test and "Beat my profile" runs are not in it.
 *
 * Rewards are paid per finished UTC day under a one-time key, so collecting on two devices pays once: the day's
 * count can't change any more, and the wallet (cosmetics.ts, and the server's copy) refuses a key it has seen.
 */
import { addStardust, loadCosmetics } from './cosmetics';
import { dayKey, prevDay } from './daily';
import { sendGhostClaim } from './serverWallet';
import { safeName } from './playerName';
import { supabaseAuth, supabaseConfig, supabaseRest } from './supabaseStore';

/** Stardust per ghost win: what a win in your own run pays. */
export const GHOST_WIN_STARDUST = 3;
/** The most one day of ghost wins pays. */
export const GHOST_DAY_MAX = 30;
/** A day's reward waits this many days to be collected. */
export const GHOST_CLAIM_DAYS = 14;

/** One past run's record as a ghost. */
export interface GhostRecord {
  runId: string;
  champion: string;
  /** Wins of the run itself. */
  runWins: number;
  playedAt: number;
  wins: number;
  fights: number;
}

/** One fight another player had against one of this player's ghosts. */
export interface GhostFight {
  name: string;
  champion: string;
  round: number;
  /** The ghost's champion. */
  ghost: string;
  /** The ghost won. */
  won: boolean;
  at: number;
}

export interface GhostResults {
  /** Whose ghosts these are (reward keys are per player). */
  ownerId: string;
  wins: number;
  fights: number;
  runs: GhostRecord[];
  recent: GhostFight[];
  /** Ghost wins per UTC day, recent days only. */
  days: { day: string; wins: number }[];
  /** The server's UTC date. */
  today: string;
}

const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
const str = (v: unknown) => (typeof v === 'string' ? v : '');
const list = (v: unknown) => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') : []) as Record<string, unknown>[];
const isDay = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);

/** The answer of my_ghosts() in the shape the screens use. Names are other players' text, so they are cleaned. */
export function parseGhostResults(raw: unknown, ownerId: string): GhostResults {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    ownerId,
    wins: num(r.wins), fights: num(r.fights),
    today: isDay(r.today) ? r.today : dayKey(),
    runs: list(r.runs).map((x) => ({
      runId: str(x.runId), champion: str(x.champion), runWins: num(x.runWins), playedAt: Date.parse(str(x.playedAt)) || 0,
      wins: num(x.wins), fights: num(x.fights),
    })).filter((x) => x.fights > 0),
    recent: list(r.recent).map((x) => ({
      name: safeName(str(x.name)) || 'A player', champion: str(x.champion), round: num(x.round), ghost: str(x.ghost),
      won: x.won === true, at: Date.parse(str(x.at)) || 0,
    })),
    days: list(r.days).filter((x) => isDay(x.day)).map((x) => ({ day: x.day as string, wins: num(x.wins) })),
  };
}

export const winPct = (r: { wins: number; fights: number }) => (r.fights ? Math.round((r.wins / r.fights) * 100) : 0);
export const dayStardust = (wins: number) => Math.min(GHOST_DAY_MAX, wins * GHOST_WIN_STARDUST);
export const ghostRewardKey = (ownerId: string, day: string) => `ghost:${ownerId.slice(0, 8)}:${day}`;

export interface GhostReward { stardust: number; wins: number; days: { day: string; wins: number }[] }

/** What is waiting to be collected: the finished days of the last two weeks that were not paid yet. */
export function ghostReward(r: GhostResults, paid: string[] = loadCosmetics().keys): GhostReward {
  let first = r.today;
  for (let i = 0; i < GHOST_CLAIM_DAYS; i++) first = prevDay(first);
  const days = r.days.filter((d) => d.wins > 0 && d.day < r.today && d.day >= first && !paid.includes(ghostRewardKey(r.ownerId, d.day)));
  return {
    days,
    wins: days.reduce((n, d) => n + d.wins, 0),
    stardust: days.reduce((n, d) => n + dayStardust(d.wins), 0),
  };
}

/** Ghost wins so far today; they can be collected tomorrow. */
export const winsToday = (r: GhostResults) => r.days.find((d) => d.day === r.today)?.wins ?? 0;

/** Pays what is waiting. Returns the Stardust paid. */
export function collectGhostReward(r: GhostResults): number {
  const due = ghostReward(r);
  for (const d of due.days) addStardust(dayStardust(d.wins), 'ghost wins', ghostRewardKey(r.ownerId, d.day));
  if (due.days.length) sendGhostClaim();
  return due.stardust;
}

/** Are there other players to fight this player's ghosts? (Not in the test build or local play.) */
export const hasGhostResults = () => !!supabaseConfig();

let last: GhostResults | null = null;
/** The last answer, if it is this player's: screens show it at once and then ask again. */
export function knownGhostResults(): GhostResults | null {
  const cfg = supabaseConfig();
  return cfg && last && last.ownerId === supabaseAuth(cfg).userId ? last : null;
}

/** Asks the server. Null when it can't be reached. */
export async function loadGhostResults(): Promise<GhostResults | null> {
  const cfg = supabaseConfig();
  if (!cfg) return null;
  try {
    const auth = supabaseAuth(cfg);
    await auth.token();
    const id = auth.userId;
    const raw = await (await supabaseRest(auth)('rpc/my_ghosts', { method: 'POST', body: '{}' })).json();
    // Signed in to another account while asking: the answer may be either player's.
    if (!id || auth.userId !== id) return null;
    return (last = parseGhostResults(raw, id));
  } catch (e) {
    console.warn('[ghosts] results failed', e);
    return null;
  }
}
