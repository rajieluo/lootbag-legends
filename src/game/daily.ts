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
import { CHAMPIONS, ITEMS, ITEM_BY_ID, RECIPES, craftCost, isConsumable } from '../data';
import { RECOMMENDED } from '../data/recommended';
import { hashSeed } from '../sim/rng';
import type { StartRule } from '../sim/combat';

export type TwistId = 'rich' | 'bags' | 'ahead' | 'bounty' | 'reroll' | 'headstart' | 'savings' | 'refund' | 'lucky' | 'orchard' | 'slam' | 'sale' | 'fragile';

export interface Twist {
  id: TwistId;
  icon: string;
  name: string;
  text: string;
}

/** Twist of the day: one small rule change. Order matters (it decides which day gets which); add new ones at the end. */
export const TWISTS: Twist[] = [
  { id: 'rich', icon: '💰', name: 'Rich Start', text: 'Start with 12 gold instead of 6.' },
  { id: 'bags', icon: '🎒', name: 'Bag Day', text: 'Start with a free Satchel in storage.' },
  { id: 'ahead', icon: '⏩', name: 'Fast Forward', text: 'Shops roll as if it were 2 rounds later.' },
  // Bounty pays streak gold from TWISTS_V3_FROM (Roger, Dec 15); before that each win paid 3 (OLD_BOUNTY_TEXT).
  { id: 'bounty', icon: '🪙', name: 'Bounty', text: 'Each win pays 1 bonus gold per win in your current streak.' },
  { id: 'reroll', icon: '🔄', name: 'Free Reroll', text: 'The first reroll each round is free.' },
  // Added Dec 15 (Roger); in the rotation from TWISTS_V2_FROM.
  { id: 'headstart', icon: '🛡️', name: 'Head Start', text: 'Start with a finished item instead of your 2 starter parts.' },
  { id: 'savings', icon: '🏦', name: 'Savings', text: 'Each round, every 5 unspent gold earns 1 more, up to 3.' },
  { id: 'refund', icon: '💸', name: 'Full Refund', text: 'Items sell back for what they cost.' },
  { id: 'lucky', icon: '✨', name: 'Lucky Shop', text: 'Rare and Epic items show up twice as often.' },
  { id: 'orchard', icon: '🍎', name: 'Orchard', text: 'Start with 3 Apples in storage.' },
  { id: 'slam', icon: '🔨', name: 'Slamming', text: 'Every second item you combine gives a free random part.' },
  { id: 'sale', icon: '🏷️', name: 'Sale Day', text: 'Shop items that cost 4 gold or more cost 1 less.' },
  // Added Dec 15 (Roger).
  { id: 'fragile', icon: '🏺', name: 'Fragile', text: 'Items you sell are gone for good: they never show up in your shop again.' },
];
/** How many twists were in the rotation before TWISTS_V2_FROM. */
const TWISTS_V1 = 5;
/**
 * First day of the full twist rotation (Roger, Dec 15). Days before it keep the 5-twist schedule they were
 * played with, so their leaderboards still verify. If this ships later than the date, move it to the
 * day after the deploy.
 */
export const TWISTS_V2_FROM = '2026-12-16';
/**
 * First day of the evened-out strong twists (Roger, Dec 16: "even out the stronger ones"): Bag Day loses
 * its doubled bag odds, Sale Day only takes 1 off items costing SALE_MIN_PRICE or more. Earlier days keep
 * the old rules so their leaderboards still verify.
 */
export const TWIST_NERF_FROM = '2026-12-17';
export const SALE_MIN_PRICE = 4;
/**
 * First day of the 13-twist rotation with Fragile (Roger, Dec 15; shipped Dec 22). It starts on Bounty, and
 * Bounty pays streak gold from this day on. Earlier days keep the 12-twist schedule and the flat 3-gold
 * Bounty they were played with, so their leaderboards still verify.
 */
export const TWISTS_V3_FROM = '2026-12-24';
/** How many twists were in the rotation from TWISTS_V2_FROM until TWISTS_V3_FROM. */
const TWISTS_V2 = 12;
const OLD_BOUNTY_TEXT = 'Each win pays 3 gold instead of 1.';
/** Bounty's streak gold (on from TWISTS_V3_FROM) rather than the flat 3 gold per win. */
export const streakBounty = (day: string) => day >= TWISTS_V3_FROM;
export const TWIST_BY_ID = Object.fromEntries(TWISTS.map((t) => [t.id, t])) as Record<TwistId, Twist>;

/**
 * First day dailies use starting angle rule 2 (Roger, Dec 22). Earlier days keep rule 1, so their leaderboards still
 * verify. If this ships later than the date, move it to the day after the deploy.
 */
export const DAILY_ANGLES_FROM = '2026-12-23';
/**
 * First day dailies fight on portable maths (rule 3, sim/pmath.ts). Earlier days keep the browser's maths, so their
 * leaderboards still verify. If this ships later than the date, move it to the day after the deploy.
 */
export const DAILY_PORTABLE_FROM = '2026-12-28';
export const dailyStartRule = (day: string): StartRule => (day >= DAILY_PORTABLE_FROM ? 3 : day >= DAILY_ANGLES_FROM ? 2 : 1);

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
 * First day the daily's champion can be one that players still have to unlock (Roger, Dec 22): Hektor and Searra.
 * Everyone plays them that day; it doesn't unlock them for normal runs. Earlier days keep the old rotation, so
 * their leaderboards still verify. If this ships later than the date, move it to the day after the deploy.
 */
export const DAILY_LOCKED_FROM = '2026-12-24';
/**
 * The champion rotations, written out so that releasing a champion can't change the schedule of days already
 * played. To add a newly released one, start a new list with its own first day, as DAILY_LOCKED_FROM does.
 * Never an unreleased champion: the daily shows its champion to everyone (Roger, Dec 22).
 */
const ROTATION_V1 = ['brakka', 'lyra', 'pebble', 'wren', 'kesh', 'fizzwick', 'varro'];
const ROTATION_V2 = [...ROTATION_V1, 'hektor', 'searra'];
/** Champions the daily rotates through on `day`. The same list on every device, so everyone gets the same champion. */
export const dailyChampions = (day = dayKey()): string[] => (day >= DAILY_LOCKED_FROM ? ROTATION_V2 : ROTATION_V1);
/**
 * First day a daily's opponents can be champions players still have to unlock (Roger, Dec 23): every champion but the
 * unreleased ones. Earlier days keep the opponents they were played against, so their leaderboards still verify. If
 * this ships later than the date, move it to the day after the deploy.
 */
export const FOE_LOCKED_FROM = '2026-12-24';
/** Champions a daily's opponents may play on `day` (recorded players and bots), the same on every device. */
export const dailyFoeChampions = (day = dayKey()): string[] => (day >= FOE_LOCKED_FROM ? ROTATION_V2 : ROTATION_V1);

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
  const champs = dailyChampions(day);
  // The rotation with locked champions starts on Hektor.
  const locked = day >= DAILY_LOCKED_FROM;
  const n = Math.max(0, locked ? number - dailyNumber(DAILY_LOCKED_FROM) : number - 1);
  const championId = champs[((locked ? champs.indexOf('hektor') : 0) + n * step(champs.length)) % champs.length] ?? 'brakka';
  return { day, number, seed: hashSeed('daily', day), championId: CHAMPIONS[championId] ? championId : 'brakka', twist: twistFor(day) };
}

/**
 * The day's twist: the 5-twist schedule before TWISTS_V2_FROM, the 12-twist one starting on Head Start until
 * TWISTS_V3_FROM, then the full list starting on Bounty.
 */
function twistFor(day: string): TwistId {
  const oldIdx = (n: number) => (Math.max(0, n) * step(TWISTS_V1) + 1) % TWISTS_V1;
  const n = dailyNumber(day) - 1;
  const n0 = dailyNumber(TWISTS_V2_FROM) - 1;
  const n1 = dailyNumber(TWISTS_V3_FROM) - 1;
  if (n < n0) return TWISTS[oldIdx(n)].id;
  if (n < n1) return TWISTS[(TWISTS_V1 + (n - n0) * step(TWISTS_V2)) % TWISTS_V2].id;
  const bounty = TWISTS.findIndex((t) => t.id === 'bounty');
  return TWISTS[(bounty + (n - n1) * step(TWISTS.length)) % TWISTS.length].id;
}
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
/** A step through a list of `len` that visits every entry and never stays put. */
const step = (len: number) => [3, 5, 2, 7, 11].find((s) => s % len !== 0 && gcd(s, len) === 1) ?? 1;

/**
 * Head Start: the finished item a champion starts with instead of its starter parts. A Rare from the
 * champion's recommended item: the item itself if it is a Rare, else one of its Rare parts, a crafted one
 * first (Pebble's parts are both shop-only Rares, so he gets Ogre's Sash). Null keeps the starters.
 */
export function headStartItem(championId: string): string | null {
  const rec = RECOMMENDED[championId]?.item;
  if (!rec || !ITEM_BY_ID[rec]) return null;
  const rare = (id: string | undefined): id is string => !!id && ITEM_BY_ID[id]?.rarity === 'Rare';
  if (rare(rec)) return rec;
  const r = RECIPES.find((x) => x.result === rec);
  const parts = [r?.a, r?.b].filter(rare);
  return parts.find((id) => craftCost(id) !== null) ?? parts[0] ?? null;
}

/** A day's twist text, naming the Head Start item for the day's champion (and the flat Bounty on days before streak gold). */
export function twistText(d: Pick<Daily, 'twist' | 'championId'> & { day?: string }): string {
  const item = d.twist === 'headstart' ? headStartItem(d.championId) : null;
  if (item) return `Start with ${ITEM_BY_ID[item].name} instead of your 2 starter parts.`;
  if (d.twist === 'bounty' && d.day && !streakBounty(d.day)) return OLD_BOUNTY_TEXT;
  return TWIST_BY_ID[d.twist].text;
}

/** Orchard: Apples waiting in storage at the start. */
export const ORCHARD_APPLES = 3;

/**
 * Slamming: the parts a free roll can give. Common items that are a part in some recipe and that this
 * champion can be offered (no consumables, seeds or other champions' items).
 */
export function slamParts(championId: string): string[] {
  const parts = new Set(RECIPES.flatMap((r) => [r.a, r.b]));
  return ITEMS.filter((i) => i.rarity === 'Common' && parts.has(i.id) && !i.retired && !i.family && !isConsumable(i.id) && (!i.champion || i.champion === championId)).map((i) => i.id);
}

/** Champions daily bots may play: the same fixed list on every device (never this device's unlocks). */
export const dailyCanFace = (championId: string, day = dayKey()) => dailyFoeChampions(day).includes(championId);

/** "4h 12m" until the next challenge. */
export function untilNext(now = Date.now()): string {
  const m = Math.max(1, Math.floor(msToNextDay(now) / 60_000));
  return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`;
}
