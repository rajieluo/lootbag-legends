/**
 * What a player's champions wear, for the ghosts other players fight (Roger, Dec 23): a ghost shows its owner's current
 * gear, frame and trail, not what was worn when the run was recorded.
 *
 * Equipped cosmetics live on the player's device and in their private account save, so each player also publishes one
 * public row with just the equipped ids (player_looks, supabase/migrations/0008_player_looks.sql), guests included.
 * cloudSave.ts sends it whenever the equipped set may have changed; the ghost pool reads it by owner id. Looks only.
 */
import { CHAMPIONS } from '../data';
import { cosmeticById, type CosmeticDef } from '../data/cosmetics';
import { MASTERY_FRAMES } from '../data/masteryCosmetics';
import { wornGear, type GearDef } from '../data/gear';
import { equipped, loadCosmetics } from './cosmetics';
import { loadMastery, portraitFrame } from './mastery';
import { supabaseAuth, supabaseConfig, supabaseRest } from './supabaseStore';

/**
 * Equipped ids by slot, with the wallet's own keys: "trail", "frame" (the shop frame every champion wears),
 * "frame:brakka" (a champion's own frame, or "none") and "skin:brakka", "head:brakka"... (data/gear.ts).
 */
export type Worn = Record<string, string | undefined>;

/** What one fighter shows. */
export interface Looks { gear: GearDef[]; frame?: CosmeticDef; trail?: CosmeticDef }

const NO_FRAME = 'none';

/** What this device's player wears on a champion. */
export function myLooks(championId: string): Looks {
  const w = loadCosmetics();
  return { gear: wornGear(w.equipped, w.owned, championId), frame: portraitFrame(championId, loadMastery(), w), trail: equipped('trail', w) };
}

/** Everything this device's player wears, on every champion. Only what they own and have earned. */
export function myWorn(): Worn {
  const w = loadCosmetics(), mastery = loadMastery();
  const out: Worn = {};
  const trail = equipped('trail', w), shop = equipped('frame', w);
  if (trail) out.trail = trail.id;
  if (shop) out.frame = shop.id;
  for (const id of Object.keys(CHAMPIONS)) {
    const frame = portraitFrame(id, mastery, w);
    if (frame?.id !== shop?.id) out[`frame:${id}`] = frame?.id ?? NO_FRAME;
    for (const g of wornGear(w.equipped, w.owned, id)) out[`${g.type}:${id}`] = g.id;
  }
  return out;
}

/** What another player's champion shows. The row is that player's upload: ids that don't exist or don't fit are ignored. */
export function looksFrom(worn: Worn | undefined, championId: string): Looks {
  if (!worn || typeof worn !== 'object') return { gear: [] };
  const own = worn[`frame:${championId}`];
  const mastery = MASTERY_FRAMES.find((f) => f.id === own && f.champion === championId);
  const shop = cosmeticById(worn.frame), trail = cosmeticById(worn.trail);
  return {
    gear: wornGear(worn, undefined, championId),
    frame: own === NO_FRAME ? undefined : mastery ?? (shop?.type === 'frame' && shop.style !== 'mastery' ? shop : undefined),
    trail: trail?.type === 'trail' ? trail : undefined,
  };
}

const SENT_KEY = 'backpack-battler:looks-sent:v1';

/**
 * Publishes what this player wears if it changed since this device last sent it. `account` is the signed-in account
 * the device has just synced with, or null for a guest. Never throws: a failed send is tried again at the next sync.
 */
export async function publishLooks(account: string | null): Promise<void> {
  const cfg = supabaseConfig();
  if (!cfg) return;
  try {
    const auth = supabaseAuth(cfg);
    await auth.token();
    const id = auth.userId;
    if (!id || (account && account !== id)) return;
    const worn = myWorn();
    const sent = localStorage.getItem(SENT_KEY), now = `${id}|${JSON.stringify(worn)}`;
    // A guest who never wore anything needs no row.
    if (sent === now || (!sent && !account && !Object.keys(worn).length)) return;
    await supabaseRest(auth)('player_looks?on_conflict=owner_id', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify({ owner_id: id, worn }),
    });
    localStorage.setItem(SENT_KEY, now);
  } catch (e) {
    console.warn('[looks] not published', e);
  }
}
