import type { ItemDef } from './types';

/**
 * Season items (Roger, Dec 14): curated same-tier combinations that fill roles the item set was missing.
 * Season 1: anti-heal (Wound), crowd-control resistance, early armor and magic penetration.
 * Season 2: attack damage with magic resist, crit defense, mana for attackers.
 * Numbers are rough on purpose: balance comes later (Roger). Each def carries its `season`; see seasons.ts for when it is live.
 */
const WOUND_S = 3;

export const SEASON_ITEMS: ItemDef[] = [
  // ---- Season 1 blues (white + white) ----
  { kind: 'item', id: 'withering_charm', name: 'Withering Charm', rarity: 'Rare', w: 1, h: 3, tags: ['Trinket'], icon: '🥀', season: 1,
    desc: '+30 HP. Your damage Wounds: enemy heals 25% less for 3s. Unique.', stats: { hp: 30 }, wound: { pct: 0.25, on: 'damage', duration: WOUND_S } },
  { kind: 'item', id: 'twinward_guard', name: 'Twinward Guard', rarity: 'Rare', w: 2, h: 2, tags: ['Armor'], icon: '🛡️', season: 1,
    desc: '+14 armor. +26 MR. Stuns, roots, taunts and slows on you are 20% shorter. Unique.', stats: { armor: 14, mr: 26 }, tenacity: 0.2 },
  { kind: 'item', id: 'honed_shortsword', name: 'Honed Shortsword', rarity: 'Rare', w: 1, h: 3, tags: ['Weapon'], icon: '🗡️', season: 1,
    desc: '+10 AD. Ignore 12% armor. Unique.', stats: { ad: 10 }, armorPen: 0.12 },
  { kind: 'item', id: 'voidglass_shard', name: 'Voidglass Shard', rarity: 'Rare', w: 1, h: 3, tags: ['Gem', 'Magic'], icon: '🔮', season: 1,
    desc: '+16 AP. Ignore 12% MR.', stats: { ap: 16 }, magicPen: 0.12 },
  { kind: 'item', id: 'spellstring_bow', name: 'Spellstring Bow', rarity: 'Rare', w: 1, h: 3, tags: ['Weapon', 'Magic'], icon: '🏹', season: 1,
    desc: '+10% attack speed. +10 start mana. +2 mana regen. After a skill, your next autoattack deals 10 + 40% AD more. Unique.', stats: { as: 0.1, mana: 10, manaRegen: 2 }, spellstrike: { base: 10, ad: 0.4, cooldown: 1.5 } },
  // ---- Season 1 purples (blue + blue) ----
  { kind: 'item', id: 'gravetoll_cleaver', name: 'Gravetoll Cleaver', rarity: 'Epic', w: 3, h: 4, tags: ['Weapon'], icon: '🪓', season: 1,
    desc: '+24 AD. +30% attack speed. +45 HP. Autoattacks Wound: enemy heals 40% less for 3s. Unique.', stats: { ad: 24, as: 0.3, hp: 45 }, wound: { pct: 0.4, on: 'auto', duration: WOUND_S } },
  { kind: 'item', id: 'witherbloom_censer', name: 'Witherbloom Censer', rarity: 'Epic', w: 3, h: 5, tags: ['Magic'], icon: '🏺', season: 1,
    desc: '+40 AP. +80 HP. Skills and Ult Wound: enemy heals 40% less for 3s. Unique.', stats: { ap: 40, hp: 80 }, wound: { pct: 0.4, on: 'skill', duration: WOUND_S } },
  { kind: 'item', id: 'briarwound_plate', name: 'Briarwound Plate', rarity: 'Epic', w: 3, h: 3, tags: ['Armor'], icon: '🌹', season: 1,
    desc: '+45 armor. +40 HP. Thorns 3. Enemies that damage you are Wounded: they heal 40% less for 3s. Unique.', stats: { armor: 45, hp: 40, thorns: 3 }, wound: { pct: 0.4, on: 'struck', duration: WOUND_S } },
  { kind: 'item', id: 'paragon_bulwark', name: 'Paragon Bulwark', rarity: 'Epic', w: 3, h: 4, tags: ['Armor'], icon: '🛡️', season: 1,
    desc: '+55 armor. +32 MR. Stuns, roots, taunts and slows on you are 35% shorter. Unique.', stats: { armor: 55, mr: 32 }, tenacity: 0.35 },
  // Second paths for the Season 1 blues (Roger, Dec 14): each new blue builds two purples, and War Hammer, Leech Blade and Wraith Cowl gain one.
  { kind: 'item', id: 'warlords_gauntlet', name: "Warlord's Gauntlet", rarity: 'Epic', w: 3, h: 3, tags: ['Armor', 'Weapon'], icon: '🥊', season: 1,
    desc: '+16 AD. +50 HP. +20 armor. +20 MR. Stuns, roots, taunts and slows on you are 30% shorter. Unique.', stats: { ad: 16, hp: 50, armor: 20, mr: 20 }, tenacity: 0.3 },
  { kind: 'item', id: 'platesplitter_saber', name: 'Platesplitter Saber', rarity: 'Epic', w: 3, h: 5, tags: ['Weapon'], icon: '🗡️', season: 1,
    desc: '+26 AD. +45 HP. Ignore 22% armor. Melee autoattacks stun 0.2s, once per second. Unique.', stats: { ad: 26, hp: 45 }, armorPen: 0.22, crushingBlow: { maxHpPct: 0, stun: 0.2, cooldown: 1 } },
  { kind: 'item', id: 'voidward_shroud', name: 'Voidward Shroud', rarity: 'Epic', w: 3, h: 3, tags: ['Armor', 'Magic'], icon: '🧥', season: 1,
    desc: '+30 AP. +40 MR. +25 HP. +12 haste. Ignore 15% MR.', stats: { ap: 30, mr: 40, hp: 25, haste: 12 }, magicPen: 0.15 },
  { kind: 'item', id: 'keenstring_shortbow', name: 'Keenstring Shortbow', rarity: 'Epic', w: 2, h: 4, tags: ['Weapon'], icon: '🏹', season: 1,
    desc: '+16 AD. +40% attack speed. Ignore 25% armor. Unique.', stats: { ad: 16, as: 0.4 }, armorPen: 0.25 },
  { kind: 'item', id: 'voidscript_grimoire', name: 'Voidscript Grimoire', rarity: 'Epic', w: 3, h: 3, tags: ['Magic'], icon: '📕', season: 1,
    desc: '+45 AP. +15 start mana. +2 mana regen. Ignore 22% MR.', stats: { ap: 45, mana: 15, manaRegen: 2 }, magicPen: 0.22 },
  // The first three-part item (Roger, Dec 23): Spellstring Bow + Twinblades + War Hammer.
  { kind: 'item', id: 'threefold_warblade', name: 'Threefold Warblade', rarity: 'Epic', w: 3, h: 5, tags: ['Weapon'], icon: '🔱', season: 1,
    desc: '+25 AD. +40% attack speed. +45 HP. +10 start mana. +2 mana regen. After a skill, your next autoattack deals 15 + 100% AD more. Unique.', stats: { ad: 25, as: 0.4, hp: 45, mana: 10, manaRegen: 2 }, spellstrike: { base: 15, ad: 1, cooldown: 1.5 } },
  // ---- Season 2 blues ----
  { kind: 'item', id: 'spellbreaker_shortblade', name: 'Spellbreaker Shortblade', rarity: 'Rare', w: 1, h: 4, tags: ['Weapon'], icon: '🗡️', season: 2,
    desc: '+8 AD. +28 MR.', stats: { ad: 8, mr: 28 } },
  { kind: 'item', id: 'battle_hymnal', name: 'Battle Hymnal', rarity: 'Rare', w: 2, h: 2, tags: ['Trinket'], icon: '📯', season: 2,
    desc: '+15% attack speed. +10 start mana. +2 mana regen.', stats: { as: 0.15, mana: 10, manaRegen: 2 } },
  // ---- Season 2 purples ----
  { kind: 'item', id: 'magebane_edge', name: 'Magebane Edge', rarity: 'Epic', w: 2, h: 4, tags: ['Weapon'], icon: '⚔️', season: 2,
    desc: '+30 AD. +35 MR. At 30% HP: gain a 60 shield, once. Unique.', stats: { ad: 30, mr: 35 }, lowHpShield: { threshold: 0.3, amount: 60 } },
  { kind: 'item', id: 'dullward_aegis', name: 'Dullward Aegis', rarity: 'Epic', w: 4, h: 3, tags: ['Armor'], icon: '🛡️', season: 2,
    desc: '+30 armor. +30 MR. +30 HP. +2.5 HP regen. Enemy crits deal 25% less to you. Unique.', stats: { armor: 30, mr: 30, hp: 30, regen: 2.5 }, critResist: 0.25 },
  { kind: 'item', id: 'warchanters_glaive', name: "Warchanter's Glaive", rarity: 'Epic', w: 2, h: 6, tags: ['Weapon'], icon: '🔱', season: 2,
    desc: '+14 AD. +40% attack speed. +20 start mana. +2 mana regen. Autoattacks give 2 mana.', stats: { ad: 14, as: 0.4, mana: 20, manaRegen: 2 }, manaOnHit: 2 },
];

/** Shapes of the season purples (rows top to bottom), merged into SHAPES. */
export const SEASON_SHAPES: Record<string, string[]> = {
  gravetoll_cleaver: ['###', '.##', '.#.', '.#.'], // cleaver: square head with a beak on its top left (Roger), haft below
  witherbloom_censer: ['.#.', '.#.', '.#.', '###', '.#.'], // censer hanging on a long chain
  briarwound_plate: ['###', '###', '.#.'], // breastplate
  paragon_bulwark: ['###', '###', '.#.', '.#.'], // kite shield
  warlords_gauntlet: ['##.', '###', '###'], // armored fist, thumb side short
  platesplitter_saber: ['..#', '.##', '.#.', '##.', '#..'], // curved saber, tip up
  voidward_shroud: ['###', '###', '#.#'], // cloak, split at the hem
  threefold_warblade: ['#.#', '###', '.#.', '.#.', '.#.'], // three blades on one long grip, the middle one shorter
  keenstring_shortbow: ['##', '##', '#.', '##'], // bow: grip on the left, limbs curling right, string showing up top
  voidscript_grimoire: ['###', '###', '#..'], // closed book with a ribbon hanging from its spine
  dullward_aegis: ['.##.', '####', '.##.'], // round shield
  warchanters_glaive: ['.#', '##', '##', '#.', '#.', '#.'], // glaive: blade over a long shaft
};
/** Real cell counts where they differ from w x h. */
export const SEASON_SHAPE_CELLS: Record<string, number> = {
  gravetoll_cleaver: 7, witherbloom_censer: 7, briarwound_plate: 7, paragon_bulwark: 8, warlords_gauntlet: 8, platesplitter_saber: 7, voidward_shroud: 8, threefold_warblade: 8, keenstring_shortbow: 7, voidscript_grimoire: 7, dullward_aegis: 8, warchanters_glaive: 8,
};

export const SEASON_RECIPES: { a: string; b: string; c?: string; result: string }[] = [
  // Season 1
  { a: 'leech_fang', b: 'garnet_shard', result: 'withering_charm' },
  { a: 'warded_bracer', b: 'null_mantle', result: 'twinward_guard' },
  { a: 'whetstone', b: 'wooden_sword', result: 'honed_shortsword' },
  { a: 'dark_shard', b: 'sparkcaster_wand', result: 'voidglass_shard' },
  { a: 'withering_charm', b: 'twinquiver', result: 'gravetoll_cleaver' },
  { a: 'withering_charm', b: 'wailing_mask', result: 'witherbloom_censer' },
  { a: 'withering_charm', b: 'spiked_shield', result: 'briarwound_plate' },
  { a: 'twinward_guard', b: 'chain_hauberk', result: 'paragon_bulwark' },
  { a: 'twinward_guard', b: 'war_hammer', result: 'warlords_gauntlet' },
  { a: 'honed_shortsword', b: 'war_hammer', result: 'platesplitter_saber' },
  { a: 'voidglass_shard', b: 'wraith_cowl', result: 'voidward_shroud' },
  // Wound and penetration never share a recipe (Roger, Dec 14)
  { a: 'honed_shortsword', b: 'hunters_recurve', result: 'keenstring_shortbow' },
  { a: 'voidglass_shard', b: 'runic_codex', result: 'voidscript_grimoire' },
  // Spellstring Bow (Roger, Dec 23). In Season 1 Echoing Lantern builds from it instead of Runic Codex.
  { a: 'primer_tome', b: 'recurve_bow', result: 'spellstring_bow' },
  { a: 'spellstring_bow', b: 'wraith_cowl', result: 'echoing_lantern' },
  { a: 'spellstring_bow', b: 'twinquiver', c: 'war_hammer', result: 'threefold_warblade' },
  // Season 2
  { a: 'wooden_sword', b: 'null_mantle', result: 'spellbreaker_shortblade' },
  { a: 'primer_tome', b: 'quill_dagger', result: 'battle_hymnal' },
  { a: 'spellbreaker_shortblade', b: 'ga_sword', result: 'magebane_edge' },
  { a: 'twinward_guard', b: 'troll_hide', result: 'dullward_aegis' },
  { a: 'battle_hymnal', b: 'twinquiver', result: 'warchanters_glaive' },
];
