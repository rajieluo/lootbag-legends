/**
 * Seasons (Roger, Dec 14): each season rotates some items in and the same number out, so the pool keeps its size,
 * and puts a theme on top. Nothing here is live until LIVE_ITEM_SEASON is raised.
 *
 * Until then a season can be previewed on one device with ?season=N in the address (or VITE_SEASON=N at build time).
 * Other players never meet preview boards: the ghost check drops rounds holding items from a season that isn't live.
 *
 * Items from a season that isn't active, and items a season rotated out, are flagged `retired` when the item list is
 * built (items.ts): they stay known, so old saves, ghosts, replays and share links still load, but they are not sold,
 * not craftable, not given to bots and not listed in the Item index.
 */
export interface ItemSeasonDef {
  id: number;
  /** Draft names and themes: Roger has not picked them yet. */
  name: string;
  /** The existing mechanic this season puts forward, in one line. */
  theme: string;
  /** The look of the season's cosmetic set and skin line. */
  cosmeticTheme: string;
  /** Item ids that join the pool this season (their defs carry `season: id`). */
  itemsIn: string[];
  /** Item ids that leave the pool while this season is the active one. */
  itemsOut: string[];
}

export const ITEM_SEASONS: ItemSeasonDef[] = [
  {
    id: 1,
    name: 'Mend and Sever',
    theme: 'Healing and its counters: Wound items cut enemy healing, and new defenses shorten stuns, roots, taunts and slows.',
    cosmeticTheme: 'Emberforged',
    itemsIn: [
      'withering_charm', 'twinward_guard', 'honed_shortsword', 'voidglass_shard',
      'gravetoll_cleaver', 'witherbloom_censer', 'briarwound_plate', 'paragon_bulwark',
      // second paths for the new blues (Roger, Dec 14)
      'warlords_gauntlet', 'platesplitter_saber', 'voidward_shroud',
      // penetration purples kept apart from the Wound line (Roger, Dec 14)
      'keenstring_shortbow', 'voidscript_grimoire',
      // tome + bow blue (Roger, Dec 23)
      'spellstring_bow', 'threefold_warblade',
    ],
    // Draft, to be checked against pick and win rates before the season ships. Picked so that every blue that builds
    // a purple still builds at least two while this season is on, leaning on Big Staff routes (5 -> 3); H.A. Sword
    // keeps 3 (Roger). It is 8 out for 13 in, so Season 1 grows the pool by 5 unless Roger picks more to rotate out.
    itemsOut: [
      'stillstone_hourglass', 'wardveil_scepter', 'sorrowveil', // Echoing Lantern stays: it now builds from Spellstring Bow (Roger, Dec 23)
      'titans_girdle', 'bramble_mail', 'specter_waltz',
      'galeshot_longbow', // Leviathan Slayer (H.A. Sword + Hunter's Recurve)
      // Crimson Drinker stays in (Roger, Dec 14): H.A. Sword keeps 3 routes.
    ],
  },
  {
    id: 2,
    name: 'Spell and Steel',
    theme: 'Fighters against casters: attack damage with magic resist, crit defense and mana for attackers.',
    cosmeticTheme: 'To be picked',
    itemsIn: ['spellbreaker_shortblade', 'battle_hymnal', 'magebane_edge', 'dullward_aegis', 'warchanters_glaive'],
    itemsOut: [], // not picked yet
  },
];

/** The season every player is on. 0 = before Season 1: the pool as it was. */
export const LIVE_ITEM_SEASON = 0;

const previewSeason = (): number | null => {
  const env = (import.meta as { env?: Record<string, string | undefined> }).env?.VITE_SEASON
    ?? (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.VITE_SEASON;
  let raw: string | null | undefined = env;
  try {
    if (typeof location !== 'undefined') raw = new URLSearchParams(location.search).get('season') ?? raw;
  } catch { /* no address bar (tests, scripts) */ }
  const n = raw == null || raw === '' ? NaN : Number(raw);
  return Number.isInteger(n) && n >= 0 && n <= ITEM_SEASONS.length ? n : null;
};

/** The season this device plays: the live one, unless a preview asks for another. */
export const ACTIVE_ITEM_SEASON: number = previewSeason() ?? LIVE_ITEM_SEASON;
export const itemSeasonDef = (id: number = ACTIVE_ITEM_SEASON): ItemSeasonDef | undefined => ITEM_SEASONS.find((s) => s.id === id);

/** Is an item from this season in the pool for a device on `active`? Items with no season always are. */
export const seasonReached = (season: number | undefined, active: number = ACTIVE_ITEM_SEASON) => !season || season <= active;
/** Has the active season rotated this item out? Only the active season's list counts: an item sits out, then may return. */
export const isVaulted = (id: string, active: number = ACTIVE_ITEM_SEASON) => !!itemSeasonDef(active)?.itemsOut.includes(id);
