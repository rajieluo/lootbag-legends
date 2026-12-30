import { baseId, comboFor, copiesOf, ITEMS, ITEM_BY_ID, RARITY_MIN_ROUND, RECIPES, priceOf, sellValue, getDef, CHAMPIONS, CHAMPION_LIST, isReleased, type Rarity, type Stats } from '../data';
import { RECOMMENDED } from '../data/recommended';
import { botPickOrder, upgradesFor } from './upgrades';
import { Rng } from '../sim/rng';
import { plog } from '../sim/pmath';
import { bestSpot, cellsOf, findBagSpot, findSpot, type Board, type Placed } from './grid';
import { incomeFor, rarityOdds, withoutOwnedLegendaries, tierWeights, START_GOLD, SHOP_SIZE } from './run';

const NAMES = ['Grimwald', 'Sera', 'Old Tomas', 'Ivy', 'Barrow', 'Kestrel', 'Mira', 'Dunmore', 'Pip', 'Halvard'];

/** `starter` replaces the champion's starter items (Head Start daily twist); ones that don't fit are left out. */
export function starterBoard(nextUid: () => number, championId = 'brakka', starter: readonly string[] = CHAMPIONS[championId].starter): Board {
  const board: Board = { bags: [{ uid: nextUid(), defId: CHAMPIONS[championId].startBag ?? 'backpack', x: 2, y: 1, rot: 0 }], items: [] };
  for (const defId of starter) {
    const spot = findSpot(board, defId);
    if (spot) board.items.push({ ...spot, uid: nextUid() });
  }
  return board;
}

/** Items a champion can find: neutral ones and its own. Gauntlet-only items join only when `gauntlet` is set.
 * Seeds, sprouts and plants (Burdock) are never in this pool: seeds come from their own shop roll (seedPoolFor) and the rest are grown. */
export const itemPoolFor = (championId: string, gauntlet = false) => ITEMS.filter((i) => !i.retired && !i.family && (!i.champion || i.champion === championId) && (gauntlet || !i.gauntletOnly));
/** Seeds a champion's shop can offer (none unless the champion has `seeds`). */
export const seedPoolFor = (championId: string) => (CHAMPIONS[championId]?.seeds ? ITEMS.filter((i) => i.seed && i.champion === championId) : []);
/** Seeds and sprouts on the board grow one stage (after a fight spent in the backpack). */
export function growPlants(board: Board): void {
  for (const it of board.items) {
    const next = ITEM_BY_ID[it.defId]?.growsInto;
    if (next && ITEM_BY_ID[next]) it.defId = next;
  }
}
/** Picks a seed of a rarity rolled with the round's odds (Legendary seeds follow the one-per-run rule by plant family). */
export function rollSeed(rng: Rng, championId: string, round: number, ownedFamilies: Set<string>): string | null {
  const pool = seedPoolFor(championId).filter((i) => RARITY_MIN_ROUND[i.rarity] <= round && !(i.rarity === 'Legendary' && ownedFamilies.has(i.family!)));
  if (!pool.length) return null;
  const odds = rarityOdds(round);
  const tiers = (Object.keys(odds) as Rarity[]).filter((r) => odds[r] > 0 && pool.some((i) => i.rarity === r));
  let t = rng.next() * tiers.reduce((s, r) => s + odds[r], 0);
  let tier = tiers[tiers.length - 1];
  for (const r of tiers) if ((t -= odds[r]) <= 0) {
    tier = r;
    break;
  }
  return rng.pick(pool.filter((i) => i.rarity === tier)).id;
}

/** Picks the champion a bot plays this fight. */
/** Released champions only (Roger, Dec 4): unreleased ones never show up as bots. */
const BOT_CHAMPIONS = CHAMPION_LIST.filter((c) => isReleased(c.id));
/** `allowed` narrows the pick for this player (game/run.ts: no Hektor before they meet Doom). */
export const botChampion = (seed: number, allowed: (id: string) => boolean = () => true) => {
  const pool = BOT_CHAMPIONS.filter((c) => allowed(c.id));
  return new Rng(seed ^ 0x5bd1e995).pick(pool.length ? pool : BOT_CHAMPIONS).id;
};

/** Share of a player's total earnings a bot gets to spend (weaker early so new players can win). */
export const botStrength = (round: number) => Math.min(1, 0.55 + 0.035 * round);

// ---------------------------------------------------------------------------------------------
// How much a bot wants each stat (Roger, Dec 1: bots build toward their champion's stats).
// The champion's recommended stats (src/data/recommended.ts) count most, in order; a little
// HP and resists is always welcome; everything else barely counts.

/** One "component's worth" of each stat, so stats can be added up (a Wooden Sword is 1 AD unit, and so on). */
const STAT_UNIT: Required<Stats> = { hp: 28, ad: 8, ap: 15, as: 0.2, crit: 0.12, armor: 25, mr: 25, haste: 12, manaRegen: 2, mana: 25, lifesteal: 0.11, regen: 2.5, thorns: 3 };
const BASE_WEIGHT: Partial<Record<keyof Stats, number>> = { hp: 0.35, armor: 0.25, mr: 0.25 };
const REC_WEIGHTS = [1, 0.8, 0.6];
/** Kit extras the three recommended stats leave out. */
export const EXTRA_WEIGHT: Record<string, Partial<Record<keyof Stats, number>>> = {
  brakka: { thorns: 0.5, regen: 0.3, mr: 0.35 },
  lyra: { manaRegen: 0.5, mana: 0.3 },
  pebble: { armor: 0.5, regen: 0.4 },
  wren: { as: 0.6, lifesteal: 0.4 },
  kesh: { manaRegen: 0.3, as: 0.2 },
  fizzwick: { manaRegen: 0.5, mana: 0.3 },
  varro: { as: 0.4, lifesteal: 0.3 },
  hektor: { manaRegen: 0.4, mana: 0.2, haste: 0.2 },
  searra: { manaRegen: 0.4, armor: 0.3, mr: 0.3 },
  rex: { ad: 0.3, as: 0.2, crit: 0.2 },
  burdock: { as: 0.4, armor: 0.3, mr: 0.3 },
  sage: { armor: 0.3, lifesteal: 0.3 },
  tilly: { manaRegen: 0.4, as: 0.3, haste: 0.2 },
};

/** Final say over a champion's weights where the recommended order alone builds badly. */
export const OVERRIDE_WEIGHT: Record<string, Partial<Record<keyof Stats, number>>> = {
  // Armor-first Brakka bots won ~30% and dragged mirrors past fatigue; damage-first with armor second won ~50% (scripts/bot-matrix.ts, Dec 1).
  brakka: { ad: 1, armor: 0.7, as: 0.4 },
};
export const weightCache = new Map<string, Partial<Record<keyof Stats, number>>>();
/** Stat weights a bot of this champion buys toward. */
export function botStatWeights(championId: string): Partial<Record<keyof Stats, number>> {
  const hit = weightCache.get(championId);
  if (hit) return hit;
  const w: Partial<Record<keyof Stats, number>> = { ...BASE_WEIGHT, ...EXTRA_WEIGHT[championId] };
  RECOMMENDED[championId]?.stats.forEach((s, k) => {
    w[s.stat] = Math.max(w[s.stat] ?? 0, REC_WEIGHTS[k] ?? 0.5);
  });
  Object.assign(w, OVERRIDE_WEIGHT[championId]);
  weightCache.set(championId, w);
  return w;
}

/** Weighted stat units of one item, no diminishing returns. */
function statFit(championId: string, id: string): number {
  const w = botStatWeights(championId);
  let fit = 0;
  for (const [s, v] of Object.entries(ITEM_BY_ID[id]?.stats ?? {}) as [keyof Stats, number][]) fit += ((w[s] ?? 0.1) * v) / STAT_UNIT[s];
  return fit;
}

export const fitCache = new Map<string, number>();
/** How well an item suits a champion: weighted stat units plus bonuses for kit items. */
export function itemFit(championId: string, id: string): number {
  const k = `${championId}|${id}`;
  const hit = fitCache.get(k);
  if (hit !== undefined) return hit;
  const d = ITEM_BY_ID[id];
  const w = botStatWeights(championId);
  let fit = statFit(championId, id);
  if (RECOMMENDED[championId]?.item === baseId(id)) fit += 1.5;
  if (d?.champion === championId) fit += 1.5;
  // Plants are the gardener's kit: never sold off as filler.
  if (d?.family) fit += 3;
  if (d?.skillCrit && (w.crit ?? 0) >= 0.5) fit += 1;
  // Frostwaltz Fan turns off basic-attack crits: only AP champions want it.
  if (d?.critToSkills && (w.ap ?? 0) < 0.5) fit -= 3;
  fitCache.set(k, fit);
  return fit;
}

/** Diminishing returns: each stat's value bends over after about this many units, so bots spread across their stats. */
const STAT_SOFTCAP = 3;
const bend = (units: number) => STAT_SOFTCAP * plog(1 + units / STAT_SOFTCAP);

/** Value of a whole set of items to a champion: each weighted stat with diminishing returns, plus kit-item bonuses. */
/** True when `id` is a Unique item already among `ids`: a second copy would do nothing. */
export const dupUnique = (id: string, ids: string[]) => !!ITEM_BY_ID[id]?.unique && ids.some((o) => baseId(o) === baseId(id));

export function buildValue(championId: string, ids: string[]): number {
  const w = botStatWeights(championId);
  const units: Partial<Record<keyof Stats, number>> = {};
  let bonus = 0;
  for (const [k, id] of ids.entries()) {
    if (dupUnique(id, ids.slice(0, k))) continue; // extra copies of a Unique item count for nothing
    const d = ITEM_BY_ID[id];
    for (const [s, v] of Object.entries(d?.stats ?? {}) as [keyof Stats, number][]) units[s] = (units[s] ?? 0) + v / STAT_UNIT[s];
    bonus += itemFit(championId, id) - statFit(championId, id);
  }
  let v = bonus;
  for (const [s, u] of Object.entries(units) as [keyof Stats, number][]) v += (w[s] ?? 0.1) * bend(u);
  return v;
}

/** What adding one item is worth on top of `ids`. */
export const marginalValue = (championId: string, id: string, ids: string[]) => buildValue(championId, [...ids, id]) - buildValue(championId, ids);

const RECIPE_OF = new Map(RECIPES.map((r) => [r.result, r]));

/** Every item in a goal's recipe tree, the goal included. */
function treeOf(id: string, out = new Set<string>()): Set<string> {
  out.add(id);
  const r = RECIPE_OF.get(id);
  if (r) {
    treeOf(r.a, out);
    treeOf(r.b, out);
  }
  return out;
}

/** Gold still needed to finish `id` with the items in `have` (consumed as used): buy it built or build it from parts, whichever is cheaper. */
function costToFinish(id: string, have: Map<string, number>): number {
  const n = have.get(id) ?? 0;
  if (n > 0) {
    have.set(id, n - 1);
    return 0;
  }
  const r = RECIPE_OF.get(id);
  if (!r) return priceOf(id);
  const trial = new Map(have);
  const parts = costToFinish(r.a, trial) + costToFinish(r.b, trial);
  if (parts <= priceOf(id)) {
    for (const [k, v] of trial) have.set(k, v);
    return parts;
  }
  return priceOf(id);
}

const counts = (ids: string[]) => {
  const m = new Map<string, number>();
  for (const id of ids) m.set(id, (m.get(id) ?? 0) + 1);
  return m;
};

/** Finished (Epic) items a bot of this champion aims for, best suited first. */
function goalOptions(championId: string): string[] {
  return RECIPES.map((r) => r.result)
    .filter((id) => ITEM_BY_ID[id]?.rarity === 'Epic' && (!ITEM_BY_ID[id].champion || ITEM_BY_ID[id].champion === championId))
    .sort((a, b) => itemFit(championId, b) - itemFit(championId, a));
}

/** Picks a goal among the best few, the better ones more often, so bots of one champion still vary. */
function pickGoal(rng: Rng, championId: string, exclude: Set<string>, owned: string[]): string | null {
  // Judged on top of what the bot already owns or plans, so a second goal covers a different stat.
  const top = goalOptions(championId)
    .filter((g) => !exclude.has(g) && !dupUnique(g, owned))
    .map((g) => ({ g, v: marginalValue(championId, g, owned) }))
    .sort((a, b) => b.v - a.v)
    .slice(0, 5)
    .map((o) => o.g);
  if (!top.length) return null;
  const ws = top.map((g) => Math.max(0.01, marginalValue(championId, g, owned)) ** 2);
  let roll = rng.next() * ws.reduce((s, x) => s + x, 0);
  for (let k = 0; k < top.length; k++) if ((roll -= ws[k]) <= 0) return top[k];
  return top[top.length - 1];
}

/** One shop of offers, rolled with the player's rarity odds and item weights (bags are bought as needed instead). */
function rollBotShop(rng: Rng, championId: string, round: number, owned: string[] = []): string[] {
  const fullPool = itemPoolFor(championId).filter((i) => RARITY_MIN_ROUND[i.rarity] <= round);
  const odds = rarityOdds(round);
  const out: string[] = [];
  for (let n = 0; n < SHOP_SIZE; n++) {
    // Same rule as the player's shop: no Legendary the bot already owns, none twice in one shop.
    const pool = withoutOwnedLegendaries(fullPool, [...owned, ...out]);
    const tiers = (Object.keys(odds) as Rarity[]).filter((r) => odds[r] > 0 && pool.some((i) => i.rarity === r));
    const tierTotal = tiers.reduce((s, r) => s + odds[r], 0);
    let t = rng.next() * tierTotal;
    let tier = tiers[tiers.length - 1];
    for (const r of tiers) if ((t -= odds[r]) <= 0) {
      tier = r;
      break;
    }
    const list = pool.filter((i) => i.rarity === tier);
    const ws = tierWeights(list, championId);
    let roll = rng.next() * ws.reduce((s, w) => s + w, 0);
    let pick = list[list.length - 1].id;
    for (let k = 0; k < list.length; k++) if ((roll -= ws[k]) <= 0) {
      pick = list[k].id;
      break;
    }
    out.push(pick);
  }
  return out;
}

/** Filler (off-plan) items must give at least this much fit per gold. */
const FILLER_MIN = 0.12;
/** Gold a bot holds back for goal parts (a H.A. Sword or Big Staff costs 7) until its last shop. */
const GOAL_RESERVE = 7;
/** Rerolls a bot will pay for per round while hunting for goal parts. */
const MAX_REROLLS = 2;

/**
 * How a bot shops (Roger, Dec 1). Both put their champion's stats first.
 * - focused: buys parts for its goal items, then on-stat filler; combines only on plan or when nothing is lost.
 * - opportunistic: also grabs any shop item that combines with something it owns, and combines every pair it can.
 */
export type BotPersona = 'focused' | 'opportunistic';
export const BOT_PERSONAS: BotPersona[] = ['focused', 'opportunistic'];
/** Picks the persona a bot opponent plays this fight (each equally likely). */
export const botPersona = (seed: number): BotPersona => new Rng(seed ^ 0x27d4eb2f).pick(BOT_PERSONAS);

/** The recipe result an item makes with one already owned, if any. */
const combinesWith = (id: string, owned: string[]): string | null => {
  for (const r of RECIPES) {
    if (r.a === id && owned.includes(r.b) && ITEM_BY_ID[r.result]) return r.result;
    if (r.b === id && owned.includes(r.a) && ITEM_BY_ID[r.result]) return r.result;
  }
  return null;
};

/**
 * Stand-in for another player's board when no recorded ghost fits.
 * Plays the shop round by round like a player: it picks one or two finished items that suit its
 * champion's stats, buys their parts when the shop offers them, combines them, and spends what is
 * left on items that still fit its stats. It earns `budgetMult` of a player's income.
 * `stacking` (data/stacks.ts, experiment): most copies it may stack. It stacks twins once its backpack is full, and then
 * also builds finished items it already has a second time to stack them.
 */
export function botBoard(round: number, seed: number, budgetMult = botStrength(round), championId = 'brakka', persona: BotPersona = 'focused', stacking = 1): { name: string; board: Board } {
  const opportunist = persona === 'opportunistic';
  const rng = new Rng(seed);
  let uid = 1;
  const nextUid = () => uid++;
  const board = starterBoard(nextUid, championId);
  const fit = (id: string) => itemFit(championId, id);
  let gold = 0;

  const goals: string[] = [];
  /** Goals that are a second copy of an item on the board, to stack. */
  const secondCopies = new Set<string>();
  const tried = new Set<string>();
  const addGoal = () => {
    const g = pickGoal(rng, championId, tried, [...board.items.map((i) => i.defId), ...goals]);
    if (g) {
      goals.push(g);
      tried.add(g);
    }
  };
  addGoal();
  addGoal();
  const planned = () => {
    const s = new Set<string>();
    for (const g of goals) treeOf(g, s);
    return s;
  };
  const onBoard = () => board.items.map((i) => i.defId);
  /** Gold left to finish every goal with what is on the board. */
  const planCost = (ids: string[]) => {
    const have = counts(ids);
    for (const id of secondCopies) if (have.has(id)) have.set(id, have.get(id)! - 1);
    return goals.reduce((s, g) => s + costToFinish(g, have), 0);
  };

  /** Stacks the best pair of twins the plan doesn't need, freeing the space of one. */
  const stackTwins = (only?: string): boolean => {
    if (stacking <= 1) return false;
    const keep = planned();
    const twins = board.items.filter((a) => (!only || a.defId === only) && !(keep.has(a.defId) && !goals.includes(a.defId))
      && comboFor(a.defId, a.defId, stacking) && board.items.some((b) => b !== a && b.defId === a.defId));
    const a = twins.sort((p, q) => fit(q.defId) - fit(p.defId))[0];
    if (!a) return false;
    const b = board.items.find((o) => o !== a && o.defId === a.defId)!;
    board.items = board.items.filter((i) => i !== b).map((i) => (i === a ? { ...a, defId: comboFor(a.defId, a.defId, stacking)!.result } : i));
    return true;
  };

  /** Makes room for an item: buys a bag if needed, or sells the least useful off-plan item. */
  const place = (defId: string, spend: number, prefer?: Set<string>): Omit<Placed, 'uid'> | null => {
    const spot = () => (prefer ? bestSpot(board, defId, prefer) : findSpot(board, defId));
    let s = spot();
    for (const bagId of ['satchel', 'pouch']) {
      if (s) break;
      const bp = priceOf(bagId);
      const bs = gold - spend >= bp ? findBagSpot(board, bagId) : null;
      if (!bs) continue;
      board.bags.push({ ...bs, uid: nextUid() });
      gold -= bp;
      s = spot();
    }
    while (!s && stackTwins()) s = spot();
    if (s) return s;
    const keep = planned();
    const junk = board.items.filter((i) => !keep.has(i.defId) && fit(i.defId) < fit(defId)).sort((a, b) => fit(a.defId) - fit(b.defId))[0];
    if (!junk) return null;
    board.items = board.items.filter((i) => i !== junk);
    s = spot();
    if (s) gold += sellValue(junk.defId);
    else board.items.push(junk);
    return s;
  };

  /** Combines parts on the board when the result is on plan or simply better. */
  const combine = () => {
    for (let again = true; again; ) {
      again = false;
      const keep = planned();
      for (const r of RECIPES) {
        const a = board.items.find((i) => i.defId === r.a);
        const b = a && board.items.find((i) => i.defId === r.b && i !== a);
        if (!a || !b || !ITEM_BY_ID[r.result] || (stacking <= 1 && dupUnique(r.result, board.items.map((i) => i.defId)))) continue;
        if (!keep.has(r.result) && !opportunist) {
          const ids = board.items.map((i) => i.defId);
          const rest = board.items.filter((i) => i !== a && i !== b).map((i) => i.defId);
          if (buildValue(championId, [...rest, r.result]) < 0.9 * buildValue(championId, ids)) continue;
        }
        const freed = new Set([...cellsOf(a), ...cellsOf(b)].map(([x, y]) => `${x},${y}`));
        const before = board.items;
        board.items = board.items.filter((i) => i !== a && i !== b);
        // Second copy of a finished item: straight onto the first.
        const twin = stacking > 1 && ITEM_BY_ID[r.result].rarity === 'Epic' ? board.items.find((i) => i.defId === r.result) : undefined;
        if (twin) {
          twin.defId = comboFor(r.result, r.result, stacking)!.result;
          again = true;
          break;
        }
        const s = place(r.result, 0, freed);
        if (!s) {
          board.items = before;
          continue;
        }
        board.items.push({ ...s, uid: nextUid() });
        again = true;
        break;
      }
    }
    // A finished goal makes room for the next one.
    // (A goal for a second copy stays until the item is stacked: finishing it does that.)
    for (let k = goals.length - 1; k >= 0; k--) if (board.items.some((i) => i.defId === goals[k]) && !secondCopies.has(goals[k])) goals.splice(k, 1);
    for (const id of [...secondCopies]) if (!board.items.some((i) => i.defId === id)) {
      secondCopies.delete(id);
      const k = goals.indexOf(id);
      if (k >= 0) goals.splice(k, 1);
    }
    // Stacking: finished items worth a second copy become goals again once the bag is nearly full.
    if (stacking > 1 && goals.length < 2 && !findSpot(board, 'ga_sword')) {
      const again = board.items.filter((i) => ITEM_BY_ID[i.defId].rarity === 'Epic' && copiesOf(i.defId) === 1 && RECIPE_OF.has(i.defId) && !goals.includes(i.defId))
        .sort((p, q) => fit(q.defId) - fit(p.defId))[0];
      if (again) {
        goals.push(again.defId);
        secondCopies.add(again.defId);
      }
    }
    while (goals.length < 2 && tried.size < goalOptions(championId).length) {
      const n = goals.length;
      addGoal();
      if (goals.length === n) break;
    }
  };

  const buy = (id: string) => {
    const price = priceOf(id);
    if (price > gold) return false;
    // No free spot, but a twin to stack it on (and not a part the plan needs).
    const twin = stacking > 1 && !findSpot(board, id) && !planned().has(id) ? board.items.find((i) => i.defId === id && comboFor(id, id, stacking)) : undefined;
    if (twin) {
      twin.defId = comboFor(id, id, stacking)!.result;
      gold -= price;
      return true;
    }
    const s = place(id, price);
    if (!s) return false;
    board.items.push({ ...s, uid: nextUid() });
    gold -= price;
    combine();
    return true;
  };

  const debt = !!CHAMPIONS[championId]?.debt;
  const seedChance = CHAMPIONS[championId]?.seeds?.chance ?? 0;
  for (let r = 1; r <= round; r++) {
    gold += (r === 1 ? START_GOLD : incomeFor(r)) * budgetMult;
    // Rex keeps his Lucky Coin income.
    if (debt && r > 1) gold += board.items.reduce((n, i) => n + (ITEM_BY_ID[i.defId]?.goldPerRound ?? 0), 0);
    // Burdock: last round's seeds grew during the fight, and each shop slot may offer a new seed. Bots buy the first one they can afford.
    if (seedChance > 0) {
      if (r > 1) growPlants(board);
      for (let n = 0; n < SHOP_SIZE; n++) {
        if (rng.next() >= seedChance) continue;
        const seed = rollSeed(rng, championId, r, new Set(board.items.map((i) => ITEM_BY_ID[i.defId]?.family ?? '')));
        if (seed && buy(seed)) break;
      }
    }
    let left: string[] = [];
    for (let roll = 0; roll <= MAX_REROLLS; roll++) {
      const offers = rollBotShop(rng, championId, r, onBoard());
      left = offers;
      const reserve = r < round && goals.length ? GOAL_RESERVE : 0;
      // Goal parts first (the ones that cut the most off the plan), then (opportunists) anything that
      // combines with an owned item, best result for the champion first, then the best filler per gold.
      for (let bought = true; bought; ) {
        bought = false;
        const now = planCost(onBoard());
        const ranked = offers
          .map((id, k) => {
            const saves = now - planCost([...onBoard(), id]);
            const own = ITEM_BY_ID[id].champion === championId;
            // Off-plan filler: added value per gold (stats the bot already has a lot of count less).
            const filler = marginalValue(championId, id, onBoard()) / priceOf(id);
            const makes = opportunist ? combinesWith(id, onBoard()) : null;
            const score = saves > 0 ? 100 + saves : own ? 50 : makes ? 20 + fit(makes) : filler;
            return { id, k, score, ok: saves > 0 || own || !!makes || (filler >= FILLER_MIN && gold - priceOf(id) >= reserve) };
          })
          .filter((o) => o.ok && priceOf(o.id) <= gold && !dupUnique(o.id, onBoard()))
          .sort((a, b) => b.score - a.score);
        for (const o of ranked) {
          if (buy(o.id)) {
            offers.splice(o.k, 1);
            bought = true;
            break;
          }
        }
      }
      if (gold < 4 || !goals.length || roll === MAX_REROLLS) break;
      gold -= 1;
    }
    // Buy Now, Pay Later (Roger, Dec 7): a Rex bot always ends its shopping by buying one more item into debt,
    // a Lucky Coin if the shop has one, else the most expensive item left, then pays the interest at the fight.
    if (debt && gold >= 1) {
      const pick = left.includes('lucky_coin') ? 'lucky_coin'
        : [...left].filter((id) => !dupUnique(id, onBoard())).sort((a, b) => priceOf(b) - priceOf(a))[0];
      const s = pick ? place(pick, priceOf(pick)) : null;
      if (pick && s) {
        board.items.push({ ...s, uid: nextUid() });
        gold -= priceOf(pick);
        combine();
      }
    }
    if (gold < 0) gold -= Math.ceil(-gold / 2);
  }
  // sanity: drop anything unknown
  board.items = board.items.filter((i) => getDef(i.defId));
  // Hektor: upgrades by round, picked in an order suited to the build.
  if (CHAMPIONS[championId].upgrades) {
    const ups = upgradesFor(championId, round, botPickOrder(board));
    if (ups.length) board.upgrades = ups;
  }
  return { name: rng.pick(NAMES), board };
}
