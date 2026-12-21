/**
 * Champion gear and lootbags on this device: buying, wearing and opening (data/gear.ts, data/lootbags.ts). They
 * share the cosmetics wallet (game/cosmetics.ts): the same Stardust, the same owned list, and one equipped slot per
 * champion and kind ("head:brakka"). Looks only.
 */
import { cosmeticById } from '../data/cosmetics';
import { gearById, gearSlotKey, wornGear, type GearDef, type GearSlot } from '../data/gear';
import { rollBag, type BagRefusal, type BagResult } from '../data/lootbags';
import { seasonCost } from '../data/seasons';
import { deviceId, loadCosmetics, updateCosmetics, type BuyResult, type CosmeticState } from './cosmetics';
import { isPlayable } from './devUnlock';

/** What a piece of gear costs right now, or undefined if it cannot be bought (a season piece not on sale yet). */
export const gearPrice = (def: GearDef, now = Date.now() / 1000): number | undefined => def.price ?? seasonCost(def, now);

const spend = (s: CosmeticState, n: number) => {
  const dev = deviceId();
  s.spentBy[dev] = (s.spentBy[dev] ?? 0) + n;
};
const earn = (s: CosmeticState, n: number) => {
  const dev = deviceId();
  s.earnedBy[dev] = (s.earnedBy[dev] ?? 0) + n;
};

/** Buys a piece of gear with Stardust and puts it on. */
export function buyGear(id: string): BuyResult {
  const def = gearById(id);
  if (!def) return 'unknown';
  const s = loadCosmetics();
  if (s.owned.includes(id)) return 'owned';
  const price = gearPrice(def);
  if (price === undefined) return 'not-for-sale';
  if (s.stardust < price) return 'too-poor';
  updateCosmetics((w) => {
    spend(w, price);
    w.owned.push(id);
    w.equipped[gearSlotKey(def)] = id;
    w.equippedAt = Date.now();
  });
  return 'ok';
}

/** Puts on an owned piece of gear (in its own slot, for its own champion). */
export function equipGear(id: string): boolean {
  const def = gearById(id);
  if (!def || !loadCosmetics().owned.includes(id)) return false;
  updateCosmetics((w) => {
    w.equipped[gearSlotKey(def)] = id;
    w.equippedAt = Date.now();
  });
  return true;
}

/** Takes off whatever a champion wears in a slot. */
export function unequipGear(slot: GearSlot, championId: string) {
  updateCosmetics((w) => {
    delete w.equipped[`${slot}:${championId}`];
    w.equippedAt = Date.now();
  });
}

/** What a champion is wearing on this device. */
export const wornBy = (championId: string, s = loadCosmetics()) => wornGear(s.equipped, s.owned, championId);

/** Gives a cosmetic or a piece of gear for free (the season pass). True if it is newly owned. */
export function grantPiece(id: string): boolean {
  if (!gearById(id) && !cosmeticById(id)) return false;
  if (loadCosmetics().owned.includes(id)) return false;
  updateCosmetics((w) => {
    w.owned.push(id);
    w.unseen.push(id);
  });
  return true;
}

/** Adds Stardust that is not tied to a one-time key (pass rewards keep their own record). */
export function grantStardust(n: number) {
  if (n > 0) updateCosmetics((w) => earn(w, Math.floor(n)));
}

/**
 * Buys and opens a lootbag: one random skin for a champion this player can play, or Stardust back for a duplicate.
 * The wallet changes only when the bag is opened.
 */
export function openBag(bagId: string, r = Math.random()): BagResult | BagRefusal {
  const res = rollBag(loadCosmetics(), bagId, isPlayable, r);
  if (typeof res === 'string') return res;
  updateCosmetics((w) => {
    spend(w, res.paid);
    if (res.dup) earn(w, res.dust);
    else {
      w.owned.push(res.id);
      w.unseen.push(res.id);
    }
  });
  return res;
}
