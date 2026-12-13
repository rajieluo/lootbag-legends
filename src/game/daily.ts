/**
 * Daily challenge (Roger, Dec 12): one run a day, the same for every player.
 *
 * Each UTC day has a seed. The seed fixes the champion, the twist, every shop (rerolls included,
 * because rollShop is seeded by run seed + round + rerolls), every opponent and every fight. So two
 * players who buy and pack the same way get the same results, and a result can be checked by
 * replaying its fights (dailyVerify.ts).
 *
 * Daily runs stay out of the normal ghost pool and the home-screen stats. They are still uploaded
 * (tagged with `daily`) so the day's leaderboard can be read from the same table.
 */
import { CHAMPIONS, CHAMPION_LIST } from '../data';
import { UNLOCK_CODES, isReleased } from '../data/release';
import { hashSeed } from '../sim/rng';

export type TwistId = 'rich' | 'bags' | 'ahead' | 'bounty' | 'reroll';

export interface Twist {
  id: TwistId;
  icon: string;
  name: string;
  text: string;
}

/** Twist of the day: one small rule change. Order matters (it decides which day gets which); add new ones at the end. */
export const TWISTS: Twist[] = [
  { id: 'rich', icon: '💰', name: 'Rich Start', text: 'Start with 12 gold instead of 6.' },
  { id: 'bags', icon: '🎒', name: 'Bag Day', text: 'A free Satchel in storage, and bags show up twice as often.' },
  { id: 'ahead', icon: '⏩', name: 'Fast Forward', text: 'Shops roll as if it were 2 rounds later.' },
  { id: 'bounty', icon: '🪙', name: 'Bounty', text: 'Each win pays 3 gold instead of 1.' },
  { id: 'reroll', icon: '🔄', name: 'Free Reroll', text: 'The first reroll each round is free.' },
];
export const TWIST_BY_ID = Object.fromEntries(TWISTS.map((t) => [t.id, t])) as Record<TwistId, Twist>;

/** What a daily run carries in its RunState and its uploaded ghost row. */
export interface DailyTag {
  /** UTC date, YYYY-MM-DD. */
  day: string;
  twist: TwistId;
}

/** Day #1 of the daily challenge. */
export const DAILY_EPOCH = '2026-12-12';
const DAY_MS = 86_400_000;

/** Today's (or `now`'s) UTC date as YYYY-MM-DD. */
export const dayKey = (now = Date.now()) => new Date(now).toISOString().slice(0, 10);
/** Challenge number shown to players: #1 on DAILY_EPOCH. */
export const dailyNumber = (day: string) => Math.round((Date.parse(day) - Date.parse(DAILY_EPOCH)) / DAY_MS) + 1;
/** Milliseconds until the next challenge (UTC midnight). */
export const msToNextDay = (now = Date.now()) => DAY_MS - (now % DAY_MS);
/** The day before `day`, as YYYY-MM-DD. */
export const prevDay = (day: string) => dayKey(Date.parse(day) - DAY_MS);

/**
 * Champions a daily can use: released ones that nobody has to unlock first (so not Hektor, whom each
 * player unlocks through Doom). The same list on every device, so everyone gets the same champion.
 */
export const dailyChampions = () => CHAMPION_LIST.filter((c) => isReleased(c.id) && !(c.id in UNLOCK_CODES)).map((c) => c.id);

export interface Daily extends DailyTag {
  number: number;
  seed: number;
  championId: string;
}

/**
 * The challenge for a day. Champion and twist step through their lists with step sizes that share no
 * factor with the list lengths, so neither repeats two days running and every pairing comes up.
 */
export function dailyFor(day = dayKey()): Daily {
  const number = dailyNumber(day);
  const champs = dailyChampions();
  const n = Math.max(0, number - 1);
  const step = (len: number) => [3, 5, 2, 7, 11].find((s) => s % len !== 0 && gcd(s, len) === 1) ?? 1;
  const championId = champs[(n * step(champs.length)) % champs.length] ?? 'brakka';
  const twist = TWISTS[(n * step(TWISTS.length) + 1) % TWISTS.length].id;
  return { day, number, seed: hashSeed('daily', day), championId: CHAMPIONS[championId] ? championId : 'brakka', twist };
}
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

/** Champions daily bots may play: the same fixed list on every device (never this device's unlocks). */
export const dailyCanFace = (championId: string) => dailyChampions().includes(championId);

/** "4h 12m" until the next challenge. */
export function untilNext(now = Date.now()): string {
  const m = Math.max(1, Math.floor(msToNextDay(now) / 60_000));
  return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`;
}
