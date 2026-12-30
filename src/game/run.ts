import { comboFor, type Combo, BAG_BY_ID, CHAMPIONS, ITEMS, PRICE, RECIPES, REMOVED_IDS, RARITY_MIN_ROUND, isConsumable, migrateId, getDef, priceOf, sellValue, craftCost, ITEM_BY_ID, type ItemDef, type Rarity } from '../data';
import { Rng, hashSeed } from '../sim/rng';
import { START_RULE, simulate, type BattleResult, type StartRule } from '../sim/combat';
import { bestSpot, cellsOf, canPlaceBag, canPlaceItem, findBagSpot, findSpot, itemsOnBag, size, type Board, type Placed, type Rot, type Upgrade } from './grid';
import { botBoard, botChampion, botPersona, itemPoolFor, starterBoard, growPlants, rollSeed } from './bot';
import { POOL_SIZE, ghosts, keepOneConsumable, newRunId, restoreBoard, type GhostOpponent, type GhostRun } from './ghosts';
import { canFace } from './devUnlock';
import { BAG_REWARD, BAG_REWARD_ID, BOSS_LOSS_LIVES, GAUNTLET_LIVES, GAUNTLET_ROUNDS, bossBoard, bossBoons, bossFor, bossName, dayKey, isGauntlet, rewardOptions } from './gauntlet';
import { damageProfile, type DamageProfile } from '../sim/damageProfile';
import { challengeOpponent, cleanChallengeRuns, type ChallengeState } from './challenge';
import { TUTORIAL_CHAMPION, TUTORIAL_GOLD, TUTORIAL_SEED, TUTORIAL_TARGET, tutorialBoard, tutorialEnemy, tutorialShop, type TutorialState } from './tutorial';
import { matchLog } from './matchLog';
import { grantUpgrades, needsUpgradePick, pickUpgrade } from './upgrades';
import { ENGINE, buyEntry, whereEntry, type LogEntry } from './runLog';
import { ORCHARD_APPLES, SALE_MIN_PRICE, TWIST_NERF_FROM, dailyCanFace, dailyStartRule, streakBounty, headStartItem, slamParts, type DailyTag } from './daily';
import { FOE_ONE_CONSUMABLE_FROM, FOE_WHOLE_FROM, dailyFoe, type DailyFoe } from './dailyFoes';
import type { DuoState } from './duo';

export const WINS_TO_WIN = 10;
export const START_LIVES = 5;
export const START_GOLD = 6;
export const SHOP_SIZE = 5;
/** At most this many bags in the shop at once, locked bags included (Roger: never a shop of only bags). */
export const MAX_SHOP_BAGS = 2;
export const BENCH_SIZE = 8;
export const REROLL_COST = 1;

export const incomeFor = (round: number) => Math.min(12, 5 + round);

/**
 * Buy Now, Pay Later (Rex, Roger Dec 7): his runs may buy with any gold above 0 and go into debt (no buying while in debt).
 * Everyone else needs the full price.
 */
export const canAfford = (run: RunState, price: number) => (CHAMPIONS[run.championId]?.debt ? run.gold >= 1 : run.gold >= price);
/** Interest charged on debt when the fight starts (Roger): half the debt, rounded up (-1 -> -2, -3 -> -5). */
export const debtInterest = (gold: number) => (gold < 0 ? Math.ceil(-gold / 2) : 0);

export interface Owned {
  uid: number;
  defId: string;
  rot: Rot;
}
export interface Offer {
  defId: string | null;
  locked: boolean;
}
export interface RunState {
  version: 1;
  seed: number;
  championId: string;
  round: number;
  gold: number;
  lives: number;
  wins: number;
  board: Board;
  bench: Owned[];
  shop: Offer[];
  rerolls: number;
  /** Slamming daily twist: combines made this run (a free part every other one). */
  slamCombines?: number;
  uidCounter: number;
  history: RoundRecord[];
  /** Id of this run in the ghost pool (async PvP). Older saves get one on load. */
  runId?: string;
  /** Test run (`?legendary` in the URL): starts with the champion's Legendary in storage and is never recorded as a ghost. */
  test?: boolean;
  /** The player's mastery XP (all champions) when the run started: new players meet easier boards. Absent in older saves, dailies and challenges. */
  startXp?: number;
  /** Stacking experiment (data/stacks.ts): most copies in one stack. Absent = off. Set on test runs only. */
  stacking?: number;
  /** Item the player is building toward (see game/target.ts); its missing parts are highlighted in the shop. */
  target?: string;
  /** Gauntlet run (Duo Gauntlet: 18 rounds, two champions, bosses at 6/12/18; see game/gauntlet.ts). Absent for a normal run. */
  mode?: 'gauntlet';
  /** Gauntlet: the UTC day the run started, which fixes its three bosses. */
  day?: string;
  /** Gauntlet: bosses beaten so far. */
  bosses?: number;
  /**
   * Duo Gauntlet (game/duo.ts): the second champion. The run's own championId, board, bench, shop and target are
   * the champion on screen; `other` holds the one parked behind the other tab. Gold and lives are shared.
   */
  duo?: DuoState;
  /** Gauntlet: a boss reward waiting to be picked (1 of 3 Epics or the bag option). */
  reward?: { round: number; options: string[] };
  /** Gauntlet spoils after every fight (Roger, Dec 3): 1 of 3 items of one tier, or `gold`. Unclaimed spoils turn into the gold at the next fight. */
  spoils?: { round: number; tier: Rarity; options: string[]; gold: number };
  /** Tutorial run (game/tutorial.ts): scripted shop and fights, never saved, recorded as a ghost or kept in history. */
  tutorial?: TutorialState;
  /** Daily challenge (game/daily.ts): the day and its twist. Fixed opponents, own save slot, own leaderboard. */
  daily?: DailyTag;
  /** "Beat my profile" challenge (game/challenge.ts): every opponent is one of that player's saved runs. Own save slot, never recorded as a ghost. */
  challenge?: ChallengeState;
  /** Fragile daily twist: items sold this run, never offered again. */
  gone?: string[];
  /** The server's ticket for this run (serverWallet.ts): it fixed the seed, and the run can earn Stardust. */
  ticket?: string;
  /** Everything the player did, in order, so the server can play the run again (runLog.ts). Absent in runs from before Dec 26. */
  log?: LogEntry[];
  /** The rules version the log starts on, and the one its end was played on. */
  startEngine?: string;
  engine?: string;
}

/** One fight of a run, kept for the run history on the end screen. Fields after `ghost` are absent in older saves. */
export interface RoundRecord {
  round: number;
  won: boolean;
  enemy: string;
  /** Ghost run id when the opponent was another player's recorded board. */
  ghost?: string;
  /** Champions: [you, enemy]. */
  champions?: [string, string];
  /** Record after this fight. */
  wins?: number;
  lives?: number;
  /** Fight length in seconds and total damage dealt: [you, enemy]. */
  duration?: number;
  dealt?: [number, number];
  /** Fight recap, [you, enemy]: HP left and max at the end, damage taken, healing, shields gained. */
  hp?: [number, number];
  maxHp?: [number, number];
  taken?: [number, number];
  healed?: [number, number];
  shields?: [number, number];
  /** Both boards as they fought. */
  board?: Board;
  enemyBoard?: Board;
  /** Gauntlet: the boss fought this round (BossDef id). */
  boss?: string;
  /** The fight's rng seed, so it can be replayed (game/replay.ts). */
  seed?: number;
  /** Starting angle rule the fight used; missing means rule 1 (fights before Dec 22). */
  startRule?: StartRule;
}

export type Where = { where: 'board'; x: number; y: number; rot: Rot } | { where: 'bench'; rot?: Rot };


/** The Legendary item locked to a champion, if it has one. */
export const legendaryFor = (championId: string) => ITEMS.find((i) => i.rarity === 'Legendary' && i.champion === championId && !i.growsInto);

/** Gold a run starts with (Rich Start daily twist: 12). */
export const startGold = (daily?: DailyTag) => (daily?.twist === 'rich' ? 12 : START_GOLD);
/**
 * Gold for winning a fight, paid with the next round's income. Bounty daily twist: 1 more per win in the
 * current streak, this win included (1st win in a row +1, 2nd +2, ...); a flat 3 per win before
 * TWISTS_V3_FROM. Call after the fight is in the history.
 */
export const winGold = (run: RunState) => {
  if (run.daily?.twist !== 'bounty') return 1;
  return streakBounty(run.daily.day) ? 1 + winStreak(run) : 3;
};
/** What the next reroll costs (Free Reroll daily twist: the first one each round is free). */
export const rerollCost = (run: Pick<RunState, 'daily' | 'rerolls'>) => (run.daily?.twist === 'reroll' && run.rerolls === 0 ? 0 : REROLL_COST);
/** The round shops roll for (Fast Forward daily twist: 2 rounds ahead). */
export const shopRound = (run: Pick<RunState, 'daily' | 'round'>) => run.round + (run.daily?.twist === 'ahead' ? 2 : 0);
/** Savings daily twist: 1 gold per 5 unspent gold at the end of the round, at most this much. */
export const SAVINGS_MAX = 3;
export const savingsGold = (run: Pick<RunState, 'daily' | 'gold'>) => (run.daily?.twist === 'savings' ? Math.min(SAVINGS_MAX, Math.floor(Math.max(0, run.gold) / 5)) : 0);
/**
 * Gold for selling an item. Full Refund daily twist: what it cost, which for a crafted item is its parts'
 * price (never the shop's built premium, so buying parts, combining and selling makes no gold).
 */
export const sellPrice = (run: Pick<RunState, 'daily'>, defId: string) => {
  if (run.daily?.twist !== 'refund') return sellValue(defId);
  return getDef(defId).kind === 'item' ? craftCost(defId) ?? priceOf(defId) : priceOf(defId);
};
/**
 * What a shop offer costs. Sale Day daily twist: 1 gold less on offers costing SALE_MIN_PRICE or more
 * (Roger, Dec 16); before TWIST_NERF_FROM it was 1 less on everything, never under 1.
 */
export const shopPrice = (run: Pick<RunState, 'daily'>, defId: string) => {
  const p = priceOf(defId);
  if (run.daily?.twist !== 'sale') return p;
  if (run.daily.day < TWIST_NERF_FROM) return Math.max(1, p - 1);
  return p >= SALE_MIN_PRICE ? p - 1 : p;
};
/** Lucky Shop daily twist: Rare and Epic offers twice as likely. */
const luckyOdds = (odds: Record<Rarity, number>): Record<Rarity, number> => ({ ...odds, Rare: odds.Rare * 2, Epic: odds.Epic * 2 });

/** A seed handed out by the server, so a player can't pick a lucky one (src/server/tickets.ts). */
export interface RunTicket { runId: string; seed: number; token: string }

/** Adds a move to the run's log. */
const note = (run: RunState, ...entry: LogEntry) => { run.log?.push(entry); };

export function newRun(seed = (Math.random() * 2 ** 32) >>> 0, championId = 'brakka', opts: { legendary?: boolean; daily?: DailyTag; mode?: 'gauntlet'; day?: string; startXp?: number; ticket?: RunTicket | null; stacking?: number } = {}): RunState {
  if (opts.ticket) seed = opts.ticket.seed;
  const run: RunState = {
    version: 1, seed, championId, round: 1, gold: startGold(opts.daily), lives: START_LIVES, wins: 0,
    board: { bags: [], items: [] }, bench: [], shop: Array.from({ length: SHOP_SIZE }, () => ({ defId: null, locked: false })),
    rerolls: 0, uidCounter: 1, history: [], runId: opts.ticket?.runId ?? newRunId(seed), log: [], startEngine: ENGINE, engine: ENGINE,
    ...(opts.ticket?.token ? { ticket: opts.ticket.token } : {}),
    ...(opts.startXp !== undefined ? { startXp: opts.startXp } : {}),
  };
  // Head Start daily twist: one finished item instead of the starter parts (storage if it doesn't fit the bag).
  const headStart = opts.daily?.twist === 'headstart' ? headStartItem(championId) : null;
  run.board = starterBoard(() => nextUid(run), championId, headStart ? [headStart] : undefined);
  if (headStart && !run.board.items.length) run.bench.push({ uid: nextUid(run), defId: headStart, rot: 0 });
  if (opts.mode === 'gauntlet') {
    run.mode = 'gauntlet';
    run.day = opts.day ?? dayKey();
    run.lives = GAUNTLET_LIVES;
    run.bosses = 0;
  }
  // Test run (Roger): the champion's Legendary waits in storage from round 1.
  const leg = opts.legendary ? legendaryFor(championId) : undefined;
  if (leg) {
    run.test = true;
    run.bench.push({ uid: nextUid(run), defId: leg.id, rot: 0 });
    // A free Satchel too, so the 2x3 fits next to the starting bag.
    run.bench.push({ uid: nextUid(run), defId: 'satchel', rot: 0 });
  }
  // Stacking test run: never recorded as a ghost, and earns nothing.
  if (opts.stacking && opts.stacking > 1) {
    run.test = true;
    run.stacking = opts.stacking;
  }
  if (opts.daily) {
    run.daily = { day: opts.daily.day, twist: opts.daily.twist };
    // Bag Day: a free Satchel waits in storage.
    if (opts.daily.twist === 'bags') run.bench.push({ uid: nextUid(run), defId: 'satchel', rot: 0 });
    // Orchard: Apples in storage.
    if (opts.daily.twist === 'orchard') for (let i = 0; i < ORCHARD_APPLES; i++) run.bench.push({ uid: nextUid(run), defId: 'apple', rot: 0 });
  }
  rollShop(run);
  return run;
}

/** The scripted tutorial run: Brakka, fixed shop and opponents, Angel's Bargain as the build target. */
export function newTutorialRun(): RunState {
  const run = newRun(TUTORIAL_SEED, TUTORIAL_CHAMPION);
  run.tutorial = { acked: [] };
  delete run.log;
  run.uidCounter = 1;
  run.board = tutorialBoard(() => nextUid(run));
  run.gold = TUTORIAL_GOLD[1];
  run.target = TUTORIAL_TARGET;
  for (const o of run.shop) o.locked = false;
  rollShop(run);
  return run;
}

export function nextUid(run: RunState): number {
  return run.uidCounter++;
}

/** Fights won in a row this run, counting back from the latest fight (Roger: the streak is per run). 0 after a loss. */
export function winStreak(run: RunState): number {
  let n = 0;
  for (let i = run.history.length - 1; i >= 0 && run.history[i].won; i--) n++;
  return n;
}

export const isOver = (run: RunState) =>
  run.lives <= 0 || (isGauntlet(run) ? run.history.some((h) => h.round >= GAUNTLET_ROUNDS) : run.wins >= WINS_TO_WIN);
/** Did this run end in victory? Normal: 10 wins. Gauntlet: beat the round 15 boss. */
export const runWon = (run: Pick<RunState, 'mode' | 'wins' | 'history'>) =>
  run.mode === 'gauntlet' ? run.history.some((h) => h.round >= GAUNTLET_ROUNDS && h.won && !!h.boss) : run.wins >= WINS_TO_WIN;

/**
 * Chance (in %) that an item offer is each rarity, by round (Roger: fewer purples late, more blue parts).
 * Rarities with nothing in the pool are skipped and the rest re-weighted.
 */
export function rarityOdds(round: number): Record<Rarity, number> {
  if (round < RARITY_MIN_ROUND.Rare) return { Common: 100, Rare: 0, Epic: 0, Legendary: 0 };
  if (round < RARITY_MIN_ROUND.Epic) return { Common: 75, Rare: 25, Epic: 0, Legendary: 0 };
  // Midgame and early lategame: purples are rare, blue parts common. Purples pick up again from round 10.
  if (round <= 7) return { Common: 62, Rare: 32, Epic: 6, Legendary: 0 };
  if (round <= 9) return { Common: 56, Rare: 36, Epic: 6, Legendary: round >= RARITY_MIN_ROUND.Legendary ? 2 : 0 };
  return { Common: 50, Rare: 35, Epic: 12, Legendary: 3 };
}
/** Within a rarity every item is equally likely (Roger), except your own champion's items at 1.3x. */
const itemWeight = (i: ItemDef, championId: string) => (i.champion === championId ? 1.3 : 1);
/**
 * Core components many items build from (Roger, Dec 1): each is 3x as likely as it would otherwise be (1.5x, then 2x after the two-blue tree added more Rares, then 3x on Dec 15)
 * within its rarity. Boosting weights alone would come out under 2x once the tier renormalizes, so the
 * multiplier is solved per tier: m = k·O / (O − (k−1)·B) for boost k, B = base weight of boosted items, O = the rest.
 */
export const CORE_COMPONENTS = new Set(['ga_sword', 'big_staff']);
export const CORE_COMPONENT_BOOST = 3;
/**
 * Damage-type odds (Roger, Dec 18): magic champions see physical Rare/Epic damage items (H.A. Sword, Crimson Drinker...)
 * less often, and physical champions see magic ones less often, at this weight vs an ordinary item. An off-type core
 * component loses its boost too. Mixed champions (no `damage` on the champion) see everything evenly.
 */
export const OFF_TYPE_WEIGHT = 0.5;
/** Which damage type a Rare/Epic item is for: AP items are magic; AD, attack speed or big crit without AP is physical. */
export function itemDamageType(i: ItemDef): 'physical' | 'magic' | null {
  if (i.rarity !== 'Rare' && i.rarity !== 'Epic') return null;
  const s = i.stats ?? {};
  const ap = s.ap ?? 0, ad = s.ad ?? 0;
  if (ap > 0 && ad <= 0) return 'magic';
  if (ap <= 0 && (ad > 0 || (s.as ?? 0) > 0 || (s.crit ?? 0) >= 0.15)) return 'physical';
  return null;
}
export const isOffType = (i: ItemDef, championId: string): boolean => {
  const own = CHAMPIONS[championId]?.damage;
  const t = own && itemDamageType(i);
  return !!t && t !== own;
};
export function tierWeights(list: ItemDef[], championId: string): number[] {
  const off = list.map((i) => isOffType(i, championId));
  const base = list.map((i, k) => itemWeight(i, championId) * (off[k] ? OFF_TYPE_WEIGHT : 1));
  const boosted = list.map((i, k) => CORE_COMPONENTS.has(i.id) && !off[k]);
  const boost = CORE_COMPONENT_BOOST;
  const B = list.reduce((s, _i, k) => s + (boosted[k] ? base[k] : 0), 0);
  const O = base.reduce((s, w) => s + w, 0) - B;
  const m = B > 0 && O > (boost - 1) * B ? (boost * O) / (O - (boost - 1) * B) : boost;
  return list.map((_i, k) => (boosted[k] ? base[k] * m : base[k]));
}

/** The pool minus any Legendary already in `owned` (each Legendary is one per run, for players and bots). */
export const withoutOwnedLegendaries = (pool: ItemDef[], owned: Iterable<string>): ItemDef[] => {
  const have = owned instanceof Set ? owned : new Set(owned);
  return pool.filter((i) => i.rarity !== 'Legendary' || !have.has(i.id));
};

export function rollShop(run: RunState): void {
  if (run.tutorial) {
    // Tutorial: the scripted offers for this round (and reroll); locked offers keep their slot.
    const script = tutorialShop(run.round, run.rerolls);
    run.shop.forEach((o, i) => {
      if (o.locked && o.defId) return;
      o.locked = false;
      o.defId = script[i] ?? null;
    });
    return;
  }
  // Duo Gauntlet: each champion gets its own shop rolls (the first champion keeps the solo seed).
  const rng = new Rng(run.duo && run.duo.order[1] === run.championId ? hashSeed(run.seed, 'shop', run.round, run.rerolls, 'duo2') : hashSeed(run.seed, 'shop', run.round, run.rerolls));
  const sr = shopRound(run);
  // Fragile daily twist: items sold this run are gone from the pool.
  const gone = new Set(run.gone ?? []);
  const fullPool = itemPoolFor(run.championId, isGauntlet(run)).filter((i) => RARITY_MIN_ROUND[i.rarity] <= sr && !gone.has(i.id));
  const odds = run.daily?.twist === 'lucky' ? luckyOdds(rarityOdds(sr)) : rarityOdds(sr);
  // Bag Day doubled bag odds until TWIST_NERF_FROM (Roger, Dec 16: now just the free Satchel).
  const bagBoost = run.daily?.twist === 'bags' && run.daily.day < TWIST_NERF_FROM ? 2 : 1;
  // A Legendary the player already has (backpack, storage, or a kept shop offer) is never offered again,
  // and one shop never shows the same Legendary twice. With none left, the Legendary odds go to the other rarities.
  const taken = new Set([...run.board.items.map((i) => i.defId), ...run.bench.map((b) => b.defId)]);
  for (const o of run.shop) if (o.locked && o.defId) taken.add(o.defId);
  const isBag = (o: Offer) => !!o.defId && !!BAG_BY_ID[o.defId];
  let bags = run.shop.filter((o) => o.locked && isBag(o)).length;
  const seedChance = CHAMPIONS[run.championId]?.seeds?.chance ?? 0;
  for (const offer of run.shop) {
    if (offer.locked && offer.defId) continue;
    offer.locked = false;
    const pool = withoutOwnedLegendaries(fullPool, taken);
    const tiers = (Object.keys(odds) as Rarity[]).filter((r) => odds[r] > 0 && pool.some((i) => i.rarity === r));
    const tierTotal = tiers.reduce((s, r) => s + odds[r], 0);
    // Seeds (Burdock): a slot offers a random seed instead of an item this often (Roger: 1 in 5).
    if (seedChance > 0 && rng.next() < seedChance) {
      const have = new Set([...taken].map((id) => ITEM_BY_ID[id]?.family ?? ''));
      const seed = rollSeed(rng, run.championId, sr, have);
      if (seed) {
        offer.defId = seed;
        taken.add(seed);
        continue;
      }
    }
    // ~1 in 6 offers is a bag, a bit more often early when space is tight.
    // Capped at MAX_SHOP_BAGS per shop, so there is always room for items.
    if (rng.next() < (run.round <= 4 ? 0.22 : 0.14) * bagBoost && bags < MAX_SHOP_BAGS) {
      bags++;
      offer.defId = rng.next() < 0.5 ? 'pouch' : 'satchel';
      continue;
    }
    // First the rarity, then an item of that rarity.
    let t = rng.next() * tierTotal;
    let tier = tiers[tiers.length - 1];
    for (const r of tiers) {
      t -= odds[r];
      if (t <= 0) {
        tier = r;
        break;
      }
    }
    const list = pool.filter((i) => i.rarity === tier);
    const weights = tierWeights(list, run.championId);
    const total = weights.reduce((s, w) => s + w, 0);
    let roll = rng.next() * total;
    offer.defId = list[list.length - 1].id;
    for (let k = 0; k < list.length; k++) {
      roll -= weights[k];
      if (roll <= 0) {
        offer.defId = list[k].id;
        break;
      }
    }
    taken.add(offer.defId);
  }
}

export function reroll(run: RunState): boolean {
  const cost = rerollCost(run);
  if (run.gold < cost) return false;
  run.gold -= cost;
  run.rerolls++;
  rollShop(run);
  note(run, 'R');
  return true;
}

export function toggleLock(run: RunState, idx: number): void {
  const o = run.shop[idx];
  if (!o.defId) return;
  o.locked = !o.locked;
  note(run, 'l', idx);
}

/** Buys an offer. Puts it straight into the backpack if there's room, else into storage. */
export function buy(run: RunState, idx: number): { ok: boolean; reason?: string } {
  const o = run.shop[idx];
  if (!o.defId) return { ok: false, reason: 'Sold out' };
  const price = shopPrice(run, o.defId);
  if (!canAfford(run, price)) return { ok: false, reason: run.gold < 0 ? 'In debt' : 'Not enough gold' };
  const def = getDef(o.defId);
  const spot = def.kind === 'bag' ? findBagSpot(run.board, def.id) : findSpot(run.board, def.id);
  if (!spot && run.bench.length >= BENCH_SIZE) return { ok: false, reason: 'Storage is full' };
  run.gold -= price;
  const uid = nextUid(run);
  if (spot) (def.kind === 'bag' ? run.board.bags : run.board.items).push({ ...spot, uid });
  else run.bench.push({ uid, defId: def.id, rot: 0 });
  o.defId = null;
  o.locked = false;
  note(run, 'b', idx);
  return { ok: true };
}

type Found =
  | { at: 'item'; p: Placed }
  | { at: 'bag'; p: Placed }
  | { at: 'bench'; p: Owned; idx: number };

export function find(run: RunState, uid: number): Found | null {
  const it = run.board.items.find((i) => i.uid === uid);
  if (it) return { at: 'item', p: it };
  const bag = run.board.bags.find((b) => b.uid === uid);
  if (bag) return { at: 'bag', p: bag };
  const idx = run.bench.findIndex((b) => b.uid === uid);
  if (idx >= 0) return { at: 'bench', p: run.bench[idx], idx };
  return null;
}

export function canSell(run: RunState, uid: number): boolean {
  const f = find(run, uid);
  if (!f) return false;
  if (f.at === 'bag') return BAG_BY_ID[f.p.defId].sellable && itemsOnBag(run.board, f.p).length === 0;
  return true;
}

export function sell(run: RunState, uid: number): boolean {
  if (!canSell(run, uid)) return false;
  const f = find(run, uid)!;
  run.gold += sellPrice(run, f.p.defId);
  // Fragile daily twist: a sold item never shows up in the shop again (bags still do).
  if (run.daily?.twist === 'fragile' && getDef(f.p.defId).kind === 'item' && !(run.gone ??= []).includes(f.p.defId)) run.gone.push(f.p.defId);
  remove(run, uid);
  note(run, 's', uid);
  return true;
}

function remove(run: RunState, uid: number) {
  run.board.items = run.board.items.filter((i) => i.uid !== uid);
  run.board.bags = run.board.bags.filter((i) => i.uid !== uid);
  run.bench = run.bench.filter((i) => i.uid !== uid);
}

/** Can this thing be moved to `to`? */
export function canMove(run: RunState, uid: number, to: Where): boolean {
  const f = find(run, uid);
  if (!f) return false;
  const def = getDef(f.p.defId);
  if (f.at === 'bag' && (!BAG_BY_ID[def.id].sellable || itemsOnBag(run.board, f.p).length > 0)) return false;
  if (to.where === 'bench') return f.at === 'bench' || run.bench.length < BENCH_SIZE;
  const p = { defId: def.id, x: to.x, y: to.y, rot: to.rot };
  return def.kind === 'bag' ? canPlaceBag(run.board, p, uid) : canPlaceItem(run.board, p, uid);
}

export function move(run: RunState, uid: number, to: Where): boolean {
  const ok = moveTo(run, uid, to);
  if (ok) note(run, 'm', uid, ...whereEntry(to));
  return ok;
}

function moveTo(run: RunState, uid: number, to: Where): boolean {
  if (!canMove(run, uid, to)) return false;
  const f = find(run, uid)!;
  const def = getDef(f.p.defId);
  if (to.where === 'bench') {
    if (f.at === 'bench') {
      if (to.rot !== undefined) f.p.rot = to.rot;
      return true;
    }
    remove(run, uid);
    run.bench.push({ uid, defId: def.id, rot: to.rot ?? f.p.rot });
    return true;
  }
  remove(run, uid);
  (def.kind === 'bag' ? run.board.bags : run.board.items).push({ uid, defId: def.id, x: to.x, y: to.y, rot: to.rot });
  return true;
}

/**
 * Turns an item a quarter turn clockwise (four taps bring it back). On the board the shape turns
 * around its centre and nudges to a nearby spot if needed; if no turn fits, it tries the next ones.
 */
export function rotate(run: RunState, uid: number): boolean {
  const ok = turn(run, uid);
  if (ok) note(run, 'r', uid);
  return ok;
}

function turn(run: RunState, uid: number): boolean {
  const f = find(run, uid);
  if (!f) return false;
  if (f.at === 'bench') {
    f.p.rot = ((f.p.rot + 1) % 4) as Rot;
    return true;
  }
  const { x, y, defId } = f.p as Placed;
  const { w, h } = size(defId, f.p.rot);
  for (let step = 1; step < 4; step++) {
    const rot = ((f.p.rot + step) % 4) as Rot;
    const nw = size(defId, rot);
    const cx = x + (w - nw.w) / 2;
    const cy = y + (h - nw.h) / 2;
    const tries: [number, number][] = [
      [Math.floor(cx), Math.floor(cy)], [Math.ceil(cx), Math.ceil(cy)], [Math.floor(cx), Math.ceil(cy)], [Math.ceil(cx), Math.floor(cy)], [x, y],
    ];
    for (const [tx, ty] of tries) if (moveTo(run, uid, { where: 'board', x: tx, y: ty, rot })) return true;
  }
  return false;
}

/** Hektor's upgrade pick. */
export function takeUpgrade(run: RunState, pick: Upgrade): boolean {
  if (!needsUpgradePick(run.championId, run.round, run.board) || run.board.upgrades?.includes(pick)) return false;
  pickUpgrade(run.championId, run.round, run.board, pick);
  note(run, 'u', pick);
  return true;
}

/** One slot of this round's opponent pool, as the shop shows it. */
export interface PoolSlot {
  kind: 'ghost' | 'bot';
  championId: string;
  /** Ghosts only: the player's name and their record going into this round. */
  name?: string;
  wins?: number;
  lives?: number;
  /** Whether this opponent's board mostly deals physical or magic damage (from a quick mirror sim). */
  damage: DamageProfile;
  /** Daily challenge: the board you'll fight this round, shown before the fight (Roger, Dec 13). */
  board?: Board;
  /** Daily challenge: the bot's name. */
  botName?: string;
}

/** Champion a bot in pool slot `slot` plays this round (fixed per run, round and slot). */
const botSlotChampion = (run: RunState, slot: number, salt = 0) => botChampion(hashSeed(run.seed, 'botslot', run.round, run.history.length, slot + salt * 100), faceFilter(run));
/** Which champions bots may play: daily runs use one fixed list for everyone (never this device's unlocks). */
const faceFilter = (run: RunState) => {
  const day = run.daily?.day;
  return day ? (id: string) => dailyCanFace(id, day) : canFace;
};

/**
 * The round's matchup. Daily runs don't use the normal matchup: each round has one opponent fixed for
 * the day, the same for every player (Roger, Dec 12). It's a regular player's recorded board from the
 * day's lineup (dailyFoes.ts, Roger Dec 14), else the bot this seeded slot fields.
 */
export function matchupFor(run: RunState, salt = 0, avoid?: string[]): { ghosts: GhostRun[]; slot: number } {
  if (!run.daily) return ghosts.matchup(run, { salt, avoid });
  const rng = new Rng(hashSeed(run.seed, 'ghost', run.round, run.history.length));
  return { ghosts: [], slot: Math.floor(rng.next() * POOL_SIZE) };
}

/**
 * This round's opponent pool (Roger, Dec 1): the closest-record ghosts, then bots in the slots left,
 * each with the champion it will play. The fight picks one slot at random from exactly this list.
 */
export function opponentPool(run: RunState, salt = 0): PoolSlot[] {
  if (run.challenge) return challengePool(run);
  const m = matchupFor(run, salt);
  const key = String(run.round);
  // The shop redraws on every move; bot boards and damage sims only change with the round or the ghost pool.
  const cacheKey = [run.runId, salt, run.round, run.history.length, run.wins, run.lives, ...m.ghosts.map((r) => r.runId), run.daily ? dailyFoe(run.daily.day, run.round)?.runId ?? 'bot' : ''].join('|');
  const hit = poolCache.get(cacheKey);
  if (hit) return hit;
  // Ghosts wear what their owners wear now (Roger, Dec 23): ask while the player shops.
  void ghosts.refreshLooks(run.daily ? [foeOwner(dailyFoe(run.daily.day, run.round))] : m.ghosts.map((r) => r.ownerId));
  // Daily challenge (Roger, Dec 13): the opponents are fixed, so show exactly the one you'll fight, board and all.
  if (run.daily) {
    const o = slotOpponent(run, m, m.slot);
    const damage = damageProfile(o.championId, o.board, run.round);
    const slots: PoolSlot[] = [o.g
      ? { kind: 'ghost', championId: o.championId, name: o.name, wins: o.g.wins, lives: o.g.lives, damage, board: o.board }
      : { kind: 'bot', championId: o.championId, damage, board: o.board, botName: o.name }];
    cachePool(cacheKey, slots);
    return slots;
  }
  const slots = Array.from({ length: POOL_SIZE }, (_, i): PoolSlot => {
    const o = slotOpponent(run, m, i, salt);
    const damage = damageProfile(o.championId, o.board, run.round);
    const r = m.ghosts[i];
    if (!r) return { kind: 'bot', championId: o.championId, damage };
    const s = r.rounds[key];
    return { kind: 'ghost', championId: r.championId, name: ghosts.nameOf(r), wins: s.wins, lives: s.lives, damage };
  });
  cachePool(cacheKey, slots);
  return slots;
}
/** A few recent pools (a Duo Gauntlet shop flips between its two champions' pools). */
const poolCache = new Map<string, PoolSlot[]>();
function cachePool(key: string, slots: PoolSlot[]) {
  poolCache.set(key, slots);
  while (poolCache.size > 4) poolCache.delete(poolCache.keys().next().value!);
}

/** Challenge runs: the profile's runs you might meet this round (one of them, at random). */
function challengePool(run: RunState): PoolSlot[] {
  const c = run.challenge!;
  const key = String(run.round);
  const last = run.history[run.history.length - 1]?.ghost;
  let list = c.runs.filter((r) => r.rounds[key]);
  if (list.length > 1) list = list.filter((r) => r.runId !== last);
  const cacheKey = ['challenge', run.runId, run.round, ...list.map((r) => r.runId)].join('|');
  const hit = poolCache.get(cacheKey);
  if (hit) return hit;
  void ghosts.refreshLooks([c.ownerId]);
  let slots: PoolSlot[] = list.map((r) => {
    const s = r.rounds[key];
    const board = keepOneConsumable(restoreBoard(s.board).board);
    return { kind: 'ghost', championId: r.championId, name: c.ownerName, wins: s.wins, lives: s.lives, damage: damageProfile(r.championId, board, run.round) };
  });
  if (!slots.length) {
    // Every saved run ended before this round: the deepest one's final board stands in.
    const o = challengeOpponent(c, run.seed, run.round, last);
    if (o) slots = [{ kind: 'ghost', championId: o.championId, name: c.ownerName, wins: o.wins, lives: o.lives, damage: damageProfile(o.championId, o.board, run.round) }];
  }
  cachePool(cacheKey, slots);
  return slots;
}

/** The opponent a pool slot stands for: the ghost's recorded board, else the bot that slot would field. Shared by the shop preview and fight(). */
export function slotOpponent(run: RunState, m: { ghosts: GhostRun[] } | null, slot: number, salt = 0) {
  const foe = run.daily ? dailyGhost(run) : null;
  if (foe) return { g: foe, championId: foe.championId, board: foe.board, name: foe.name };
  const enemySeed = salt ? hashSeed(run.seed, 'enemy', run.round, run.history.length, salt) : hashSeed(run.seed, 'enemy', run.round, run.history.length);
  const g = m && slot < m.ghosts.length ? ghosts.opponent(run, m.ghosts[slot]) : null;
  const championId = g ? g.championId : m && slot >= m.ghosts.length ? botSlotChampion(run, slot, salt) : botChampion(enemySeed, faceFilter(run));
  const bot = g ? null : botBoard(run.round, enemySeed, undefined, championId, botPersona(enemySeed), run.stacking);
  return { g, championId, board: g ? g.board : bot!.board, name: g ? g.name : bot!.name };
}

/** Whose run a daily opponent is. Lineups stored before Dec 23 don't say, but the run may be in the pool. */
const foeOwner = (f: DailyFoe | undefined) => f && (f.ownerId ?? ghosts.get(f.runId)?.ownerId);

/** Daily challenge: this round's opponent from the day's lineup (a regular player's board), or null for the day's bot. */
function dailyGhost(run: RunState): GhostOpponent | null {
  const f = dailyFoe(run.daily!.day, run.round);
  if (!f) return null;
  const { day } = run.daily!;
  let restored: ReturnType<typeof restoreBoard>;
  try { restored = restoreBoard(f.board, day < FOE_WHOLE_FROM); } catch { return null; }
  if (!restored.board.bags.length) return null;
  const board = day < FOE_ONE_CONSUMABLE_FROM ? restored.board : keepOneConsumable(restored.board);
  return { runId: f.runId, ownerId: foeOwner(f), championId: f.championId, board, name: f.name, wins: f.wins, lives: f.lives, dropped: restored.dropped };
}

export interface BattleSetup {
  enemyName: string;
  /** 'ghost' = another player's recorded board for this round; 'bot' = generated fallback. */
  enemySource: 'ghost' | 'bot' | 'boss';
  /** Gauntlet boss fought this round (BossDef id). */
  boss?: string;
  /** For ghosts: which run, whose it is, its record at this round, and items that no longer exist or fit. */
  ghost?: { runId: string; ownerId?: string | null; wins: number; lives: number; dropped: string[] };
  /** Champion each side plays: [you, enemy]. */
  champions: [string, string];
  enemyBoard: Board;
  playerBoard: Board;
  result: BattleResult;
  merged: string[];
  /** The fight's rng seed: the same boards and seed always play out the same fight (replays). */
  seed?: number;
  /** The starting angle rule it was fought with. */
  startRule?: StartRule;
  /** Buy Now, Pay Later: interest taken from the debt when this fight started. */
  interest?: number;
  /** Demo and Close: the item thrown away in this fight and the gold it paid (filled in by applyResult). */
  sold?: { item: string; gold: number };
  /**
   * Doom's arrival (game/doomEvent.ts): the unlock fight after a run. It never counts toward the run.
   * Searra's arrival (game/searraEvent.ts) is the same kind of fight, with `boss` set to her.
   */
  doom?: { tier: 4 | 5 | 6; round: number; boss?: 'searra' };
}

/** An opponent settled beforehand: the server playing a logged run again (src/server/engine.ts). `g` null = a bot. */
export interface KnownOpponent { g: GhostOpponent | null; championId: string; board: Board; name: string }

/** The bot a run meets this round, playing `championId`. */
export function knownBot(run: RunState, championId: string): KnownOpponent {
  const seed = hashSeed(run.seed, 'enemy', run.round, run.history.length);
  const bot = botBoard(run.round, seed, undefined, championId, botPersona(seed));
  return { g: null, championId, board: bot.board, name: bot.name };
}

/**
 * Ends the shop phase: finds an opponent and runs the fight.
 * Recipes no longer merge on their own here (Roger); the player combines by dragging one part onto the other.
 */
export function fight(run: RunState, useGhosts = true, known?: KnownOpponent, duo: { salt?: number; avoid?: string[]; noInterest?: boolean } = {}): BattleSetup {
  // Buy Now, Pay Later: the debt grows by its interest when the fight starts (once per round in a Duo Gauntlet).
  const interest = duo.noInterest ? 0 : debtInterest(run.gold);
  run.gold -= interest;
  const merged: { defId: string }[] = [];
  const toStorage: string[] = [];
  // Gauntlet boss round: the day's boss board instead of the opponent pool.
  const boss = bossFor(run);
  if (boss) {
    const playerBoard: Board = structuredClone(run.board);
    const enemyBoard = bossBoard(boss);
    const result = simulate(
      // Boons for arriving with lives to spare (Roger, Dec 3).
      { name: 'You', championId: run.championId, round: run.round, board: playerBoard, boons: bossBoons(run.lives) },
      { name: bossName(boss), championId: boss.championId, round: run.round, board: enemyBoard },
      battleSeed(run.seed, run.round),
      START_RULE,
    );
    return { enemyName: bossName(boss), enemySource: 'boss', boss: boss.id, champions: [run.championId, boss.championId], enemyBoard, playerBoard, result, seed: battleSeed(run.seed, run.round), startRule: START_RULE, ...(interest ? { interest } : {}), merged: [] };
  }
  // Async PvP: fight another player's board from this round if one is recorded, else a bot.
  // The same pool the shop shows (opponentPool): one slot at random, ghost or bot.
  // Tutorial: a fixed opponent, never a recorded player.
  // Challenge: one of the challenged profile's saved runs at this round (bot only if none can field a board).
  const lastGhost = run.history[run.history.length - 1]?.ghost;
  const ch = run.challenge && !known ? challengeOpponent(run.challenge, run.seed, run.round, lastGhost) : null;
  const scripted = known ? null : run.tutorial ? tutorialEnemy(run.round) : ch ? { name: ch.name, board: ch.board, championId: ch.championId } : null;
  // Daily: the day's fixed opponent (a regular player's board from the day's lineup, else the day's bot).
  const m = scripted || known ? null : run.daily ? matchupFor(run) : useGhosts && !run.challenge ? ghosts.matchup(run, duo) : null;
  const picked = scripted ? null : known ?? slotOpponent(run, m, m ? m.slot : 0, duo.salt ?? 0);
  const g = ch ?? picked?.g ?? null;
  const enemyChampion = scripted ? scripted.championId : picked!.championId;
  const enemy = scripted ? { name: scripted.name, board: scripted.board } : { name: picked!.name, board: picked!.board };
  note(run, 'f', g?.runId ?? 0, enemyChampion);
  const playerBoard: Board = structuredClone(run.board);
  const seed = duo.salt ? hashSeed(battleSeed(run.seed, run.round), duo.salt) : battleSeed(run.seed, run.round);
  const startRule = run.daily ? dailyStartRule(run.daily.day) : START_RULE;
  const result = simulate(
    { name: 'You', championId: run.championId, round: run.round, board: playerBoard },
    { name: enemy.name, championId: enemyChampion, round: run.round, board: enemy.board },
    seed,
    startRule,
  );
  return {
    enemyName: enemy.name,
    enemySource: g ? 'ghost' : 'bot',
    ghost: g ? { runId: g.runId, ownerId: g.ownerId, wins: g.wins, lives: g.lives, dropped: g.dropped } : undefined,
    champions: [run.championId, enemyChampion],
    enemyBoard: enemy.board,
    playerBoard,
    result,
    seed,
    startRule,
    ...(interest ? { interest } : {}),
    merged: [...merged.map((m) => m.defId), ...toStorage].map((id) => ITEM_BY_ID[id].name),
  };
}

/**
 * Plays one daily fight again from the stored board alone (leaderboard checks, dailyBoard.ts): the
 * opponent comes from the day's lineup (load it first, dailyFoes.ts) and the fight seed from the day's
 * seed, so the result must match what was recorded.
 */
export function replayDailyFight(daily: DailyTag, seed: number, championId: string, round: number, board: Board): { won: boolean; enemy: string; enemyChampion: string } {
  const run = { seed, round, championId, daily, history: new Array(round - 1) } as unknown as RunState;
  const o = slotOpponent(run, matchupFor(run), matchupFor(run).slot);
  // Stored boards have no uids; adjacency needs each piece to have its own.
  let uid = 1;
  const own: Board = { ...structuredClone(board), bags: board.bags.map((p) => ({ ...p, uid: uid++ })), items: board.items.map((p) => ({ ...p, uid: uid++ })) };
  const result = simulate(
    { name: 'You', championId, round, board: own },
    { name: o.name, championId: o.championId, round, board: o.board },
    battleSeed(seed, round),
    dailyStartRule(daily.day),
  );
  return { won: result.winner === 0, enemy: o.name, enemyChampion: o.championId };
}

/** Rng seed of a run's fight in a round (runs before replays can still be replayed from it). */
export const battleSeed = (runSeed: number, round: number) => hashSeed(runSeed, 'battle', round);

/** End-of-fight numbers for the run history recap, [you, enemy]. */
function recap(setup: BattleSetup): Pick<RoundRecord, 'hp' | 'maxHp' | 'taken' | 'healed' | 'shields'> {
  const T = setup.result.totals;
  const last = setup.result.snapshots[setup.result.snapshots.length - 1];
  const both = (f: (t: (typeof T)[0]) => number): [number, number] => [Math.round(f(T[0])), Math.round(f(T[1]))];
  return {
    ...(last ? { hp: [Math.max(0, Math.round(last.hp[0])), Math.max(0, Math.round(last.hp[1]))], maxHp: [Math.round(last.maxHp[0]), Math.round(last.maxHp[1])] } : {}),
    taken: both((t) => t.taken.enemy + t.taken.fatigue),
    healed: both((t) => t.healed.regen + t.healed.lifesteal + t.healed.abilities + t.healed.items + t.healed.revive),
    shields: both((t) => t.shieldGained),
  };
}

/** `record` false: played again by the server, so it is no new ghost. */
export function applyResult(run: RunState, setup: BattleSetup, record = true): void {
  const won = recordFight(run, setup, record);
  if (isOver(run)) return;
  advanceRound(run, won);
}

/**
 * The fight's own consequences: trophies or lives, boss reward, run history, the ghost recording, and what the
 * fight used up (consumables, Demo and Close's throw) or grew (seeds). Returns whether the player won.
 * The board fought with is the run's current one (in a Duo Gauntlet: the champion shown, see game/duo.ts).
 */
export function recordFight(run: RunState, setup: BattleSetup, record = true): boolean {
  const won = setup.result.winner === 0;
  note(run, 'a', won ? 1 : 0);
  const before = { wins: run.wins, lives: run.lives };
  if (won) run.wins++;
  else run.lives = Math.max(0, run.lives - (setup.boss ? BOSS_LOSS_LIVES : 1));
  // Spoils left unpicked from last round: take the gold.
  if (run.spoils) claimSpoils(run, 'gold');
  // Gauntlet: beating a boss earns a reward pick, offered in the next shop.
  if (won && setup.boss) {
    run.bosses = (run.bosses ?? 0) + 1;
    if (run.round < GAUNTLET_ROUNDS) run.reward = { round: run.round, options: rewardOptions(run, run.round) };
  }
  const dealt = (i: 0 | 1) => {
    const d = setup.result.totals[i].dealt;
    return Math.round(d.auto + d.skill + d.ult + d.thorns);
  };
  run.history.push({
    round: run.round, won, enemy: setup.enemyName, ...(setup.ghost ? { ghost: setup.ghost.runId } : {}), ...(setup.boss ? { boss: setup.boss } : {}),
    champions: setup.champions, wins: run.wins, lives: run.lives,
    duration: Math.round(setup.result.duration * 10) / 10, dealt: [dealt(0), dealt(1)],
    ...recap(setup),
    board: structuredClone(setup.playerBoard), enemyBoard: structuredClone(setup.enemyBoard),
    ...(setup.seed !== undefined ? { seed: setup.seed } : {}), ...(setup.startRule ? { startRule: setup.startRule } : {}),
  });
  // Record the board this player fought with, so later players at this round can fight it.
  // Test runs (Legendary from round 1) stay out of the pool so they never face real players.
  // Tutorial runs too: scripted, so they'd only pollute the pool.
  // Challenge runs too: they never met the normal pool. Gauntlet runs go to their own pool (Roger, Dec 2),
  // one ghost per champion (ghostView), so a later player's split round can meet either board.
  if (record && !run.test && !run.tutorial && !run.challenge) ghosts.record(ghostView(run), run.round, setup.playerBoard, won, before, matchLog(setup), isOver(run));
  // Demo and Close (Rex): the item he threw is gone from the run and pays its sell value. His ghost keeps it (the board
  // recorded above is from before the fight).
  const demo = setup.result.events.find((e) => e.kind === 'demo' && e.side === 0);
  if (demo?.kind === 'demo' && demo.item && !run.tutorial) {
    const before = run.board.items.length;
    run.board.items = run.board.items.filter((i) => i.uid !== demo.uid);
    if (run.board.items.length < before) {
      run.gold += demo.gold;
      setup.sold = { item: demo.item, gold: demo.gold };
    }
  }
  // Seeds and sprouts in the backpack grow one stage per fight (Roger); storage doesn't count.
  if (!run.tutorial) growPlants(run.board);
  // Consumables on the board were used in this fight (Roger): they're gone afterwards. Storage is untouched.
  run.board.items = run.board.items.filter((i) => !isConsumable(i.defId));
  return won;
}

/**
 * Duo Gauntlet runs keep one ghost per champion: same run, its own id (`<runId>~<championId>`) and only that
 * champion's fights in its history. Other runs record as themselves.
 */
export const duoGhostId = (runId: string, championId: string) => `${runId}~${championId}`;
function ghostView(run: RunState): RunState {
  if (!run.duo || !run.runId) return run;
  return { ...run, runId: duoGhostId(run.runId, run.championId), history: run.history.filter((h) => h.champions?.[0] === run.championId) };
}

/** On to the next round: income, upgrades due, spoils and a fresh shop. */
function advanceRound(run: RunState, won: boolean): void {
  run.round++;
  run.rerolls = 0;
  // Hektor: a pick missed in an earlier round is filled in (the new one waits for the shop).
  grantUpgrades(run.championId, run.round, run.board);
  const coins = run.board.items.reduce((s, i) => s + (ITEM_BY_ID[i.defId].goldPerRound ?? 0), 0);
  // Gauntlet (Roger, Dec 3): part of the income comes as spoils, a pick of 3 items of one tier or a little less gold.
  const spoils = isGauntlet(run) && !run.test ? spoilsFor(run) : undefined;
  // Savings is counted on the gold left over from the round just fought, before income.
  run.gold += savingsGold(run) + incomeFor(run.round) - (spoils ? PRICE[spoils.tier] : 0) + coins + (won ? winGold(run) : 0);
  if (spoils) run.spoils = spoils;
  // Tutorial: exactly the gold each scripted round needs.
  if (run.tutorial) run.gold = TUTORIAL_GOLD[run.round] ?? run.gold;
  rollShop(run);
}

const SAVE_KEY = 'backpack-battler:run:v1';
/** Challenge runs keep their own slot, so starting one never replaces a normal run in progress. */
const CHALLENGE_SAVE_KEY = 'backpack-battler:challenge-run:v1';
/** Daily challenge runs have their own slot (game/dailyStore.ts), so a daily never replaces a normal run in progress. */
export const DAILY_SAVE_KEY = 'backpack-battler:daily-run:v1';
/** Gauntlet runs have their own slot, so starting one never ends a normal run in progress. */
export const GAUNTLET_SAVE_KEY = 'backpack-battler:gauntlet:v1';
/** Saves a run in progress to its slot, or clears the slot once the run is over. `null` clears the normal slot. */
export function saveRun(run: RunState | null): void {
  // Tutorial runs are never saved, so they can't replace (or clear) a real run in progress.
  if (run?.tutorial) return;
  const key = run?.daily ? DAILY_SAVE_KEY : run?.challenge ? CHALLENGE_SAVE_KEY : run?.mode === 'gauntlet' ? GAUNTLET_SAVE_KEY : SAVE_KEY;
  try {
    if (run && !isOver(run)) localStorage.setItem(key, JSON.stringify(run));
    else localStorage.removeItem(key);
  } catch {
    /* storage unavailable: runs just won't resume */
  }
}
/** The challenge run in progress, if any. */
export function loadChallengeRun(): RunState | null {
  const run = loadRun(CHALLENGE_SAVE_KEY);
  if (!run?.challenge) return null;
  // One started before its runs were checked (Dec 26) may hold a malformed run.
  run.challenge.runs = cleanChallengeRuns(run.challenge.runs);
  return run.challenge.runs.length ? run : null;
}
/**
 * Brings a saved run up to the current items and rules. If it was played on other rules until now, the log says where
 * they changed.
 */
export function updateRun(run: RunState, engine = ENGINE): RunState {
  // Items merged into others (Seedstone -> Garnet Shard) keep working in old saves.
  for (const p of [...run.board.items, ...run.bench]) p.defId = migrateId(p.defId);
  for (const o of run.shop) if (o.defId) o.defId = migrateId(o.defId);
  // Items removed from the game (Rally Banner) are refunded and dropped; offers for them empty out.
  const keep = (p: { defId: string }) => {
    const refund = REMOVED_IDS[p.defId];
    if (refund === undefined) return true;
    run.gold += refund;
    return false;
  };
  run.board.items = run.board.items.filter(keep);
  run.bench = run.bench.filter(keep);
  for (const o of run.shop) if (o.defId && REMOVED_IDS[o.defId] !== undefined) o.defId = null;
  if (run.target) run.target = migrateId(run.target);
  if (run.target && !RECIPES.some((r) => r.result === run.target)) run.target = undefined;
  if (run.log && run.engine !== engine) {
    run.log.push(['e', engine]);
    run.engine = engine;
  }
  return run;
}
export function loadRun(key = SAVE_KEY): RunState | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const run = JSON.parse(raw) as RunState;
    if (run.version !== 1) return null;
    run.runId ??= newRunId(run.seed);
    return updateRun(run);
  } catch {
    return null;
  }
}

/**
 * Drag-and-drop combine: drop item `uid` (from the backpack or storage) onto `targetUid` (in the backpack or storage).
 * Onto a backpack item: the finished item takes the target's spot (or the nearest place it fits), else goes to storage.
 * Onto a storage item: the finished item stays in storage, in the target's slot (Roger).
 */
export function combineOnto(run: RunState, uid: number, targetUid: number): { ok: boolean; reason?: string; result?: string; bonus?: string; refund?: string[] } {
  if (uid === targetUid) return { ok: false };
  const src = find(run, uid);
  const target = find(run, targetUid);
  if (!src || src.at === 'bag' || !target || target.at === 'bag') return { ok: false };
  const combo = comboIn(run, src.p.defId, target.p.defId);
  if (!combo) return { ok: false };
  const prefer = src.at === 'item' && target.at === 'item' ? cellsOf(src.p as Placed) : [];
  const before = { items: run.board.items, bench: run.bench, uids: run.uidCounter };
  run.board.items = run.board.items.filter((i) => i.uid !== uid);
  run.bench = run.bench.filter((i) => i.uid !== uid);
  if (!combineInto(run, targetUid, combo, prefer)) {
    run.board.items = before.items;
    run.bench = before.bench;
    run.uidCounter = before.uids;
    return { ok: false, reason: NO_ROOM_FOR_SPARE };
  }
  note(run, 'c', uid, targetUid);
  return { ok: true, result: combo.result, bonus: slamBonus(run), ...(combo.refund.length ? { refund: combo.refund } : {}) };
}

const NO_ROOM_FOR_SPARE = 'No room for the spare copy';
/** What two items make in this run. */
export const comboIn = (run: Pick<RunState, 'stacking'>, a: string, b: string): Combo | null => comboFor(a, b, run.stacking);

/**
 * Slamming daily twist: every second combine (Roger, Dec 17) drops a random part into storage (or the backpack if storage is
 * full; none if neither has room). Seeded by run, round and uid counter, so the same moves get the same parts.
 */
function slamBonus(run: RunState): string | undefined {
  if (run.daily?.twist !== 'slam') return undefined;
  // Every other combine (Roger, Dec 17): the 2nd, 4th, 6th...
  run.slamCombines = (run.slamCombines ?? 0) + 1;
  if (run.slamCombines % 2) return undefined;
  const parts = slamParts(run.championId);
  if (!parts.length) return undefined;
  const defId = new Rng(hashSeed(run.seed, 'slam', run.round, run.uidCounter)).pick(parts);
  if (run.bench.length < BENCH_SIZE) run.bench.push({ uid: nextUid(run), defId, rot: 0 });
  else {
    const spot = findSpot(run.board, defId);
    if (!spot) return undefined;
    run.board.items.push({ ...spot, uid: nextUid(run) });
  }
  return defId;
}

/**
 * Replaces `targetUid` with the combo's result: in its storage slot, or at its backpack spot (storage if nothing fits).
 * Spare copies go to storage, or the backpack if storage is full. False, with nothing changed, if a spare has no room.
 */
function combineInto(run: RunState, targetUid: number, { result, refund }: Combo, extraPrefer: [number, number][] = []): boolean {
  const before = { items: [...run.board.items], bench: [...run.bench], uids: run.uidCounter };
  putResult(run, targetUid, result, extraPrefer);
  for (const defId of refund) {
    const spot = run.bench.length < BENCH_SIZE ? null : findSpot(run.board, defId);
    if (spot) run.board.items.push({ ...spot, uid: nextUid(run) });
    else if (run.bench.length < BENCH_SIZE) run.bench.push({ uid: nextUid(run), defId, rot: 0 });
    else {
      run.board.items = before.items;
      run.bench = before.bench;
      run.uidCounter = before.uids;
      return false;
    }
  }
  return true;
}

function putResult(run: RunState, targetUid: number, result: string, extraPrefer: [number, number][]) {
  const idx = run.bench.findIndex((i) => i.uid === targetUid);
  if (idx >= 0) {
    run.bench[idx] = { uid: nextUid(run), defId: result, rot: 0 };
    return;
  }
  const target = run.board.items.find((i) => i.uid === targetUid)!;
  const prefer = new Set([...cellsOf(target), ...extraPrefer].map(([x, y]) => `${x},${y}`));
  run.board.items = run.board.items.filter((i) => i.uid !== targetUid);
  const spot = bestSpot(run.board, result, prefer);
  if (spot) run.board.items.push({ ...spot, uid: nextUid(run) });
  else run.bench.push({ uid: nextUid(run), defId: result, rot: 0 });
}

export type BuyTarget = Where | { combine: number };

/** Drag-to-buy: buy shop offer `idx` straight into a backpack spot, storage (bags too, to place later), or onto a recipe partner. */
export function buyTo(run: RunState, idx: number, to: BuyTarget): { ok: boolean; reason?: string; result?: string; bonus?: string; refund?: string[] } {
  const o = run.shop[idx];
  if (!o?.defId) return { ok: false, reason: 'Sold out' };
  const price = shopPrice(run, o.defId);
  if (!canAfford(run, price)) return { ok: false, reason: run.gold < 0 ? 'In debt' : 'Not enough gold' };
  const def = getDef(o.defId);
  let combo: Combo | null = null;
  if ('combine' in to) {
    const target = run.board.items.find((i) => i.uid === to.combine) ?? run.bench.find((i) => i.uid === to.combine);
    combo = target && def.kind === 'item' ? comboIn(run, def.id, target.defId) : null;
    if (!target || !combo) return { ok: false, reason: "Those don't combine" };
    if (!combineInto(run, target.uid, combo)) return { ok: false, reason: NO_ROOM_FOR_SPARE };
  } else if (to.where === 'bench') {
    if (run.bench.length >= BENCH_SIZE) return { ok: false, reason: 'Storage is full' };
    run.bench.push({ uid: nextUid(run), defId: def.id, rot: to.rot ?? 0 });
  } else {
    const p = { defId: def.id, x: to.x, y: to.y, rot: to.rot };
    const fits = def.kind === 'bag' ? canPlaceBag(run.board, p) : canPlaceItem(run.board, p);
    if (!fits) return { ok: false, reason: "Doesn't fit there" };
    (def.kind === 'bag' ? run.board.bags : run.board.items).push({ ...p, uid: nextUid(run) });
  }
  run.gold -= price;
  o.defId = null;
  o.locked = false;
  note(run, 't', idx, ...buyEntry(to));
  return { ok: true, result: combo?.result, ...(combo ? { bonus: slamBonus(run) } : {}), ...(combo?.refund.length ? { refund: combo.refund } : {}) };
}

/**
 * Gauntlet spoils tier by the round you are going into (Roger, Dec 3), counted by the fight just played:
 * 1-5 Common, 6 (Gatekeeper) Rare, 7-11 Common, 12 Epic, 13-17 Rare (rounds moved for the Duo Gauntlet, Dec 15).
 */
export const spoilsTier = (round: number): Rarity => (round === 13 ? 'Epic' : round === 7 || round >= 14 ? 'Rare' : 'Common');
/** Taking gold instead of an item gives this much less than the item's shop price. */
export const SPOILS_GOLD_DISCOUNT = 1;

/** Three different items of the round's spoils tier from your champion's pool (shop weights), plus the gold option. */
export function spoilsFor(run: RunState): RunState['spoils'] {
  const tier = spoilsTier(run.round);
  const rng = new Rng(hashSeed(run.seed, 'spoils', run.round));
  // Duo Gauntlet: spoils can go to either champion, so only neutral items (no champion's own items).
  const owner = run.duo ? '' : run.championId;
  const list = itemPoolFor(owner, true).filter((i) => i.rarity === tier && RARITY_MIN_ROUND[i.rarity] <= run.round);
  const w = tierWeights(list, owner);
  const options: string[] = [];
  while (options.length < 3 && options.length < list.length) {
    const total = list.reduce((sum, it, k) => sum + (options.includes(it.id) ? 0 : w[k]), 0);
    let x = rng.next() * total;
    const pick = list.find((it, k) => !options.includes(it.id) && (x -= w[k]) < 0) ?? list.find((it) => !options.includes(it.id))!;
    options.push(pick.id);
  }
  return { round: run.round, tier, options, gold: PRICE[tier] - SPOILS_GOLD_DISCOUNT };
}

/** Takes the spoils: an item goes into the backpack if it fits, else storage (fails when both are full), or the gold. */
export function claimSpoils(run: RunState, id: string): { ok: boolean; reason?: string } {
  const sp = run.spoils;
  if (!sp) return { ok: false };
  if (id === 'gold') {
    run.gold += sp.gold;
    run.spoils = undefined;
    return { ok: true };
  }
  if (!sp.options.includes(id)) return { ok: false };
  const s = findSpot(run.board, id);
  if (s) run.board.items.push({ ...s, uid: nextUid(run) });
  else if (run.bench.length < BENCH_SIZE) run.bench.push({ uid: nextUid(run), defId: id, rot: 0 });
  else return { ok: false, reason: 'Storage is full: sell or place something first' };
  run.spoils = undefined;
  return { ok: true };
}

/**
 * Gauntlet: takes a boss reward. An Epic goes into the backpack if it fits, else storage; the bag option
 * adds two Satchels the same way. Fails (reward kept) when there's no room for it anywhere.
 */
export function claimReward(run: RunState, id: string): { ok: boolean; reason?: string } {
  const r = run.reward;
  if (!r || !r.options.includes(id)) return { ok: false };
  const ids = id === BAG_REWARD_ID ? BAG_REWARD : [id];
  const room = BENCH_SIZE - run.bench.length;
  const trial = structuredClone(run.board);
  let toBench = 0;
  for (const defId of ids) {
    const s = ITEM_BY_ID[defId] ? findSpot(trial, defId) : findBagSpot(trial, defId);
    if (s) (ITEM_BY_ID[defId] ? trial.items : trial.bags).push({ ...s, uid: -1 });
    else toBench++;
  }
  if (toBench > room) return { ok: false, reason: 'Storage is full: sell or place something first' };
  for (const defId of ids) {
    const isItem = !!ITEM_BY_ID[defId];
    const s = isItem ? findSpot(run.board, defId) : findBagSpot(run.board, defId);
    if (s) (isItem ? run.board.items : run.board.bags).push({ ...s, uid: nextUid(run) });
    else run.bench.push({ uid: nextUid(run), defId, rot: 0 });
  }
  run.reward = undefined;
  return { ok: true };
}
