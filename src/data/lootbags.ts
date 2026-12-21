/**
 * Lootbags (from the Roblox version): a bag bought with Stardust that holds one random champion skin. A skin the
 * player already has turns into Stardust instead, at half of the skin's shop price. Looks only. Stardust is the
 * only way to pay.
 *
 * What is in a bag is worked out from data/gear.ts, so a new skin joins the bags the day it is added:
 *   in   every skin that is sold for a plain Stardust `price`
 *   out  everything that belongs to a season or a pass, and everything that is not a skin
 *   out  skins of a champion this player cannot play yet: a bag never hands out a skin that cannot be worn
 * A skin is in one of two tiers: "costume" (a costume skin with a model of its own) or "skin" (a recolour). A bag
 * gives each tier a share of the odds, and every skin of a tier the same chance. bagOdds returns exactly the table
 * openBag rolls on, and the shop shows that same table before every purchase, so the odds on screen are the real ones.
 */
import { GEAR, gearById, type GearDef } from './gear';

/** A duplicate pays back this share of the skin's shop price (rounded down): 200 for a 400 skin, 350 for a 700 one. */
export const DUPLICATE = 0.5;

export type BagTier = 'skin' | 'costume';
export const BAG_TIERS: Record<BagTier, { label: string; plural: string; color: number }> = {
  skin: { label: 'Skin', plural: 'Skins', color: 0x3d8bfd },
  costume: { label: 'Costume skin', plural: 'Costume skins', color: 0xb26bff },
};

export interface BagDef { id: string; name: string; price: number; color: number; color2: number; blurb: string; weights: [BagTier, number][] }
/** weights: tier and share rows, in the order they are shown. The odds are each share over their total (a tier with nothing in it is left out). */
export const BAGS: BagDef[] = [
  { id: 'bag_skins', name: 'Skin Lootbag', price: 250, color: 0xe8c170, color2: 0x8a5f3a, blurb: 'One random skin for one of your champions. Mostly recolours, sometimes a costume.', weights: [['skin', 80], ['costume', 20]] },
  { id: 'bag_dreams', name: 'Dream Lootbag', price: 500, color: 0xb26bff, color2: 0x4a2a7a, blurb: 'Always a costume skin: the ones that bring a whole new model.', weights: [['costume', 100]] },
];
export const bagById = (id: string) => BAGS.find((b) => b.id === id);

/** The tier of a catalog entry, or undefined if it never comes out of a bag. */
export function bagTierOf(def: GearDef | undefined): BagTier | undefined {
  if (!def || gearById(def.id) !== def) return undefined;
  if (def.type !== 'skin' || def.season !== undefined || def.src !== undefined) return undefined;
  if (typeof def.price !== 'number' || def.price <= 0) return undefined;
  return def.kit ? 'costume' : 'skin';
}

/** What a duplicate of this skin pays in Stardust. */
export const bagRefund = (def: GearDef) => Math.floor((def.price ?? 0) * DUPLICATE);

export interface BagOdds {
  tiers: { tier: BagTier; p: number; each: number; count: number }[];
  /** In tier order, then catalog order; their p add up to 1 (or the list is empty). */
  items: { def: GearDef; tier: BagTier; p: number }[];
}

/** A bag's odds for one player. canUse(championId) says whether the player can play that champion (absent: everyone). */
export function bagOdds(bag: BagDef, canUse?: (championId: string) => boolean): BagOdds {
  const groups = bag.weights
    .map(([tier, weight]) => ({ tier, weight, items: GEAR.filter((d) => bagTierOf(d) === tier && (!canUse || canUse(d.champion))) }))
    .filter((g) => g.items.length > 0 && g.weight > 0);
  const total = groups.reduce((a, g) => a + g.weight, 0);
  const out: BagOdds = { tiers: [], items: [] };
  for (const g of groups) {
    const share = g.weight / total, each = share / g.items.length;
    out.tiers.push({ tier: g.tier, p: share, each, count: g.items.length });
    for (const def of g.items) out.items.push({ def, tier: g.tier, p: each });
  }
  return out;
}

/** The item a roll lands on: r is a number from 0 up to (not including) 1. The same r always gives the same item. */
export function bagPick(odds: BagOdds, r: number) {
  let acc = 0;
  for (const it of odds.items) {
    acc += it.p;
    if (r < acc) return it;
  }
  return odds.items[odds.items.length - 1]; // r at the very top, where rounding leaves the sum a hair under 1
}

/** Does the player own every skin these odds can give? (Then a bag could only pay Stardust back, at a loss, so it is not sold.) */
export const bagAllOwned = (odds: BagOdds, owned: string[]) => odds.items.every((it) => owned.includes(it.def.id));

export interface BagResult { bag: string; id: string; tier: BagTier; dup: boolean; dust: number; paid: number }
export type BagRefusal = 'unknown' | 'empty' | 'all-owned' | 'too-poor';

/**
 * Works out what opening a bag does to a wallet, without changing it: the skin, whether it is a duplicate and the
 * Stardust paid back. r: the roll, a random number from 0 up to 1, made by the caller.
 */
export function rollBag(wallet: { stardust: number; owned: string[] }, bagId: string, canUse: ((championId: string) => boolean) | undefined, r: number): BagResult | BagRefusal {
  const bag = bagById(bagId);
  if (!bag || !(r >= 0 && r <= 1)) return 'unknown';
  const odds = bagOdds(bag, canUse);
  if (!odds.items.length) return 'empty';
  if (bagAllOwned(odds, wallet.owned)) return 'all-owned';
  if (wallet.stardust < bag.price) return 'too-poor';
  const it = bagPick(odds, r);
  const dup = wallet.owned.includes(it.def.id);
  return { bag: bag.id, id: it.def.id, tier: it.tier, dup, dust: dup ? bagRefund(it.def) : 0, paid: bag.price };
}

/**
 * A probability as a percentage for the odds table: exact when it is short ("80%", "2.5%"), else rounded to four
 * decimal places past its first digit ("1.4286%"). rounded is true when the number shown was rounded.
 */
export function bagPercent(p: number): { text: string; rounded: boolean } {
  const pct = p * 100;
  for (let decimals = 0; decimals <= 2; decimals++) {
    const scale = 10 ** decimals;
    const rounded = Math.floor(pct * scale + 0.5) / scale;
    if (Math.abs(rounded - pct) < 1e-9) return { text: `${rounded.toFixed(decimals)}%`, rounded: false };
  }
  const lead = pct > 0 ? Math.max(0, -Math.floor(Math.log10(pct))) : 0;
  return { text: `${pct.toFixed(4 + lead)}%`, rounded: true };
}
