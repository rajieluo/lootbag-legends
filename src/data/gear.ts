/**
 * Champion gear and season cosmetics, from the Roblox version (3D fights only): looks, never power.
 *
 * Gear belongs to one champion and is bought with Stardust like the rest of data/cosmetics.ts (same wallet).
 * `type` is the slot, and a champion wears one of each:
 *   skin    a recolour of the whole champion (colour maps in arena3d/data/gearSkins.json); a costume skin (`kit`)
 *           also brings a model of its own, and some give off particles in a fight (`fx`)
 *   head    headgear                         back    worn on the back or shoulders
 *   side    an extra that floats or sits beside the champion
 *   weapon  replaces the weapon that orbits as the basic attack
 *   pet     replaces the champion's companion (Hektor's satellite, Tilly's dog Bolt)
 * Season pieces carry `season`, `src`, `rarity` and `cost` in place of `price`: game/seasons.ts says when they can
 * be bought. The list also holds each season's frames, trails and arenas (no `champion`); data/cosmetics.ts adds
 * those to its own catalog.
 *
 * The list itself is src/data/gearList.json, first written by tools/roblox-data.mjs.
 */
import list from './gearList.json';

export type GearSlot = 'skin' | 'head' | 'back' | 'side' | 'weapon' | 'pet';
export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic';
export type SeasonSrc = 'premium' | 'free' | 'drop' | 'shop' | 'end';

export interface SeasonPiece {
  season?: number;
  src?: SeasonSrc;
  rarity?: Rarity;
  /** Stardust price whenever the piece is in the shop (see game/seasons.ts). */
  cost?: number;
}

export interface GearDef extends SeasonPiece {
  id: string;
  type: GearSlot;
  champion: string;
  name: string;
  blurb: string;
  price?: number;
  /** The champion group the add-on takes the place of (Sword, Boulder, Drone). */
  replace?: string;
  /** A costume skin: it has a model of its own, named by its id. */
  kit?: boolean;
  /** Particles the skin gives off in a fight. */
  fx?: string;
  /** Part colours of the champion that are not drawn while this is worn (a hat that covers Tilly's bun). */
  hide?: string[];
  /** A skin that only swaps colours. */
  recolor?: boolean;
  set?: string;
}

export interface SeasonCosmetic extends SeasonPiece {
  id: string;
  type: 'frame' | 'trail' | 'floor';
  name: string;
  blurb: string;
  style?: string;
  color?: number;
  color2?: number;
  arena?: string;
}

const ALL = list as (GearDef | SeasonCosmetic)[];
export const GEAR: GearDef[] = ALL.filter((d): d is GearDef => 'champion' in d);
/** Season frames, trails and arenas. */
export const SEASON_COSMETICS: SeasonCosmetic[] = ALL.filter((d): d is SeasonCosmetic => !('champion' in d));

export const GEAR_SLOTS: GearSlot[] = ['skin', 'head', 'back', 'side', 'weapon', 'pet'];
export const GEAR_LABEL: Record<GearSlot, string> = { skin: 'Skin', head: 'Headgear', back: 'Back', side: 'Extra', weapon: 'Weapon', pet: 'Companion' };
/** What a piece is called on its card: a skin that only swaps colours is a "Recolor". */
export const gearLabel = (d: GearDef) => (d.recolor ? 'Recolor' : GEAR_LABEL[d.type]);
/** The champions that have a 3D model, and so gear. */
export const GEAR_CHAMPIONS = ['brakka', 'lyra', 'pebble', 'wren', 'kesh', 'fizzwick', 'varro', 'hektor', 'searra', 'tilly', 'sage'];

const BY_ID = new Map(GEAR.map((g) => [g.id, g]));
export const gearById = (id: string | null | undefined): GearDef | undefined => (id ? BY_ID.get(id) : undefined);
export const gearOf = (championId: string): GearDef[] => GEAR.filter((g) => g.champion === championId);

/** Where a piece is equipped in the wallet: its own slot for its own champion ("head:brakka"). */
export const gearSlotKey = (d: Pick<GearDef, 'type' | 'champion'>) => `${d.type}:${d.champion}`;

/** The gear a champion is wearing, from a wallet's `equipped` map: catalog entries, skin first. */
export function wornGear(equipped: Record<string, string | undefined> | undefined, owned: string[] | undefined, championId: string): GearDef[] {
  const out: GearDef[] = [];
  if (!equipped) return out;
  for (const slot of GEAR_SLOTS) {
    const def = gearById(equipped[`${slot}:${championId}`]);
    if (def && def.type === slot && def.champion === championId && (!owned || owned.includes(def.id))) out.push(def);
  }
  return out;
}
