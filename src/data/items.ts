import type { ItemDef } from './types';
import { PLANT_ITEMS } from './plants';
import { SEASON_ITEMS, SEASON_RECIPES } from './seasonItems';
import { isVaulted, seasonReached } from './itemSeasons';

// Items give the champion stats. Weapon/Magic/Armor tags drive neighbour effects.
const BASE_ITEMS: ItemDef[] = [
  // Neutral
  { kind: 'item', id: 'wooden_sword', name: 'Wooden Sword', rarity: 'Common', w: 1, h: 2, tags: ['Weapon'], icon: '🗡️',
    desc: '+8 AD.', stats: { ad: 8 } },
  { kind: 'item', id: 'iron_plate', name: 'Iron Plate', rarity: 'Common', w: 2, h: 2, tags: ['Armor'], icon: '🔩',
    desc: '+25 armor.', stats: { armor: 25 } },
  { kind: 'item', id: 'health_potion', name: 'Healing Draught', rarity: 'Common', w: 1, h: 1, tags: ['Potion'], icon: '🧪',
    desc: 'At 30% HP: heal 45 once. Used up after the fight.', lowHpHeal: { threshold: 0.3, amount: 45 } },
  { kind: 'item', id: 'apple', name: 'Apple', rarity: 'Common', w: 1, h: 1, tags: ['Food'], icon: '🍎',
    desc: '+2 HP regen. Used up after the fight.', stats: { regen: 2 } },
  { kind: 'item', id: 'whetstone', name: 'Whetstone', rarity: 'Common', w: 1, h: 1, tags: ['Trinket'], icon: '🪨', price: 6,
    desc: '+3 AD per adjacent Weapon.', adjWeaponAd: 3, synergy: { needs: 'weapon', max: 4 } },
  { kind: 'item', id: 'stamina_tonic', name: 'Stamina Tonic', rarity: 'Common', w: 1, h: 1, tags: ['Potion'], icon: '🥤',
    desc: '+25 start mana. +50% attack speed for the first 10s. Used up after the fight. Unique.', stats: { mana: 25 }, haste: { as: 0.5, duration: 10 } },
  { kind: 'item', id: 'lucky_coin', name: 'Lucky Coin', rarity: 'Rare', w: 1, h: 1, tags: ['Trinket'], icon: '🪙', price: 5, sell: 3,
    desc: '+1 gold per round. +5% crit.', goldPerRound: 1, stats: { crit: 0.05 } },
  // Health
  { kind: 'item', id: 'garnet_shard', name: 'Garnet Shard', rarity: 'Common', w: 1, h: 2, tags: ['Gem'], icon: '❤️',
    desc: '+28 HP. Pebble: +1 Growth at the start.', stats: { hp: 28 }, startGrowth: 1 },
  { kind: 'item', id: 'ogre_sash', name: "Ogre's Sash", rarity: 'Rare', w: 1, h: 3, tags: ['Armor'], icon: '🎀',
    desc: '+55 HP.', stats: { hp: 55 } },
  // Brakka's items
  { kind: 'item', id: 'spiked_shield', name: 'Spiked Shield', rarity: 'Rare', w: 2, h: 2, tags: ['Armor'], icon: '🌵',
    desc: '+25 armor. Thorns 2: attackers take 2 damage.', stats: { armor: 25, thorns: 2 } },
  { kind: 'item', id: 'troll_hide', name: 'Troll Hide', rarity: 'Rare', w: 2, h: 2, tags: ['Armor'], icon: '🧌',
    desc: '+20 HP. +2.5 HP regen.', stats: { regen: 2.5, hp: 20 } },
  { kind: 'item', id: 'war_hammer', name: 'War Hammer', rarity: 'Rare', w: 2, h: 3, tags: ['Weapon'], icon: '🔨',
    desc: '+8 AD. +28 HP. Melee autoattacks stun 0.2s, once per second. Unique.', stats: { ad: 8, hp: 28 }, crushingBlow: { maxHpPct: 0, stun: 0.2, cooldown: 1 } },
  { kind: 'item', id: 'bramble_mail', name: 'Thornweave Mail', rarity: 'Epic', w: 2, h: 3, tags: ['Armor'], icon: '🥀',
    desc: '+67 armor. Thorns 4: attackers take 4 damage.', stats: { armor: 67, thorns: 4 } },
  { kind: 'item', id: 'titans_girdle', name: "Titan's Girdle", rarity: 'Epic', w: 1, h: 3, tags: ['Armor'], icon: '🎗️',
    desc: '+25 armor. +20 HP. +3 HP regen. Thorns 2. Adjacent Armor items: +5% armor and MR.', stats: { armor: 25, regen: 3, thorns: 2, hp: 20 }, adjArmorPct: 0.05, synergy: { needs: 'armor', max: 4 } },
  { kind: 'item', id: 'berserkers_heart', name: "Berserker's Heart", rarity: 'Legendary', w: 2, h: 3, tags: ['Gem', 'Armor'], icon: '❤️‍🔥', champion: 'brakka',
    desc: '+15 armor. +10 MR. Ironclad Challenge: Berserk for 4s, trading half your armor and MR for attack speed. Unique.', stats: { armor: 15, mr: 10 }, berserk: { share: 0.5, asPer: 0.0075, duration: 4 } },
  // Legendaries (shop only, from round 9, one per champion): each bends its champion's kit. Plain 2x3 rectangles, balanced for 6 cells (Roger).
  { kind: 'item', id: 'starcallers_galaxy', name: "Starcaller's Galaxy", rarity: 'Legendary', w: 2, h: 3, tags: ['Magic'], icon: '🪐', champion: 'lyra',
    desc: '+40 AP. +10 haste. Starfall becomes 10 orbiting stars for 20s. The stars creep toward the enemy. Unique.', stats: { ap: 40, haste: 10 }, starTrap: { stars: 10, ring: 160, starR: 26, revs: 0.5, duration: 20, startCharge: 0, creep: 30 } },
  { kind: 'item', id: 'worldspine_core', name: 'Worldspine Core', rarity: 'Legendary', w: 2, h: 3, tags: ['Gem', 'Armor'], icon: '🌋', champion: 'pebble',
    desc: '+40 HP. +10 armor. +10 MR. Landslide drops 3 boulders. Boulders never break. Unique.', stats: { hp: 40, armor: 10, mr: 10 }, ultRocks: 3, rockBuff: { base: 1, maxHp: 0.03 } },
  { kind: 'item', id: 'trappers_snarebow', name: "Trapper's Snarebow", rarity: 'Legendary', w: 2, h: 3, tags: ['Weapon'], icon: '🦅', champion: 'wren',
    desc: '+18 AD. +30% attack speed. Volley drops a trap that roots 1.25s. A snare readies a free Piercing Arrow with +50% damage. Unique.', stats: { ad: 18, as: 0.3 }, snareTrap: { radius: 72, root: 1.25, duration: 10, qBonus: 0.5 } },
  { kind: 'item', id: 'nightfall_kris', name: 'Nightfall Kris', rarity: 'Legendary', w: 2, h: 3, tags: ['Weapon', 'Magic'], icon: '🌘', champion: 'kesh',
    desc: '+15 AP. +10% crit. Veil Flurry resets your skills and readies a free Shadowstep. Unique.', stats: { ap: 15, crit: 0.1 }, ultResetSkill: 0 },
  { kind: 'item', id: 'hundredfold_scabbard', name: 'Hundredfold Scabbard', rarity: 'Legendary', w: 2, h: 3, tags: ['Weapon'], icon: '🗡️', champion: 'varro',
    desc: '+20 AD. +15% attack speed. Up to 12 blades. My Best Weapon drops 2 more. Unique.', stats: { ad: 20, as: 0.15 }, bladeSheath: { max: 12, swing: 2, slash: 4 } },
  { kind: 'item', id: 'blast_powder_barrel', name: 'Blast Powder Barrel', rarity: 'Legendary', w: 2, h: 3, tags: ['Magic'], icon: '🧨', champion: 'fizzwick',
    desc: '+30 AP. +10 haste. Big Boom\'s new mines roll around and blast the enemy away. Unique.', stats: { ap: 30, haste: 10 }, bouncingMines: { speed: 220, knock: { speed: 500, duration: 0.7 } } },
  { kind: 'item', id: 'doomsday_array', name: 'Doomsday Array', rarity: 'Legendary', w: 2, h: 3, tags: ['Magic'], icon: '📡', champion: 'hektor',
    desc: '+30 AP. +10 haste. Orbital Laser strikes instantly. Unique.', stats: { ap: 30, haste: 10 }, instantOrbital: true },
  { kind: 'item', id: 'emberheart_crest', name: 'Emberwing Crest', rarity: 'Legendary', w: 2, h: 3, tags: ['Magic'], icon: '🐲', champion: 'searra',
    desc: '+30 AP. +10 haste. When Dragonborn pins the enemy, Searra casts a free Fury Wing. Unique.', stats: { ap: 30, haste: 10 }, pinCleave: true },
  { kind: 'item', id: 'followup_cadence', name: 'Followup Cadence', rarity: 'Legendary', w: 2, h: 3, tags: ['Weapon'], icon: '🛹', champion: 'rex',
    desc: '+18 AD. +20% attack speed. After each ability, your next basic attack deals double damage. Unique.', stats: { ad: 18, as: 0.2 }, pitchAmp: 2 },
  { kind: 'item', id: 'golden_circlet', name: 'Golden Circlet', rarity: 'Legendary', w: 2, h: 3, tags: ['Gem', 'Armor'], icon: '👑', champion: 'sage',
    desc: '+25 HP. +10 armor. Thousand Hairs clones stay until popped. Up to 5 clones. Each new clone gives its Seventy-Two Changes attack speed at once. Unique.', stats: { hp: 25, armor: 10 }, circlet: { maxClones: 5 } },
  { kind: 'item', id: 'spare_parts_kit', name: 'Spare Parts Kit', rarity: 'Legendary', w: 2, h: 3, tags: ['Magic'], icon: '🧰', champion: 'tilly',
    desc: '+40 AP. +10 haste. Overwind breaks Bolt into 5 parts. Each part Tilly picks up gives 20 mana. Overwind also gives Tilly Fetch!\'s shield. Unique.', stats: { ap: 40, haste: 10 }, spareParts: { parts: 5, mana: 20, shield: true } },
  // Big bases (2x4)
  { kind: 'item', id: 'ga_sword', name: 'H.A. Sword', rarity: 'Rare', w: 2, h: 4, tags: ['Weapon'], icon: '⚔️', price: 7,
    desc: '+20 AD.', stats: { ad: 20 } },
  { kind: 'item', id: 'big_staff', name: 'Unnecessarily Big Staff', rarity: 'Rare', w: 2, h: 4, tags: ['Weapon', 'Magic'], icon: '🪄', price: 7,
    desc: '+50 AP.', stats: { ap: 50 } },
  // Components
  { kind: 'item', id: 'agility_cloak', name: 'Nimble Cloak', rarity: 'Common', w: 1, h: 2, tags: ['Trinket'], icon: '🧥',
    desc: '+12% crit.', stats: { crit: 0.12 } },
  { kind: 'item', id: 'leech_fang', name: 'Leech Fang', rarity: 'Common', w: 1, h: 1, tags: ['Trinket'], icon: '🦷',
    desc: '+3% lifesteal per adjacent Weapon. Autoattacks only.', adjWeaponLifesteal: 0.03, synergy: { needs: 'weapon', max: 4 } },
  { kind: 'item', id: 'recurve_bow', name: 'Hornbow', rarity: 'Common', w: 1, h: 2, tags: ['Trinket'], icon: '🏹',
    desc: '+5% attack speed per adjacent Weapon.', adjWeaponAs: 0.05, synergy: { needs: 'weapon', max: 4 } },
  { kind: 'item', id: 'sparkcaster_wand', name: 'Sparkcaster Wand', rarity: 'Common', w: 1, h: 2, tags: ['Weapon', 'Magic'], icon: '🎇',
    desc: '+15 AP.', stats: { ap: 15 } },
  { kind: 'item', id: 'warded_bracer', name: 'Warded Bracer', rarity: 'Common', w: 1, h: 2, tags: ['Armor'], icon: '🧤',
    desc: '+13 armor.', stats: { armor: 13 } },
  { kind: 'item', id: 'dark_shard', name: 'Dark Shard', rarity: 'Common', w: 1, h: 1, tags: ['Gem'], icon: '🔮', price: 6,
    desc: '+5 AP per adjacent Magic item.', adjMagicAp: 5, synergy: { needs: 'magic', max: 4 } },
  { kind: 'item', id: 'primer_tome', name: 'Primer Tome', rarity: 'Common', w: 1, h: 2, tags: ['Magic'], icon: '📘',
    desc: '+8 AP. +10 start mana. +2 mana regen.', stats: { ap: 8, mana: 10, manaRegen: 2 } },
  { kind: 'item', id: 'wailing_mask', name: 'Wailing Mask', rarity: 'Rare', w: 2, h: 2, tags: ['Magic'], icon: '🎭',
    desc: '+18 AP. +40 HP.', stats: { ap: 18, hp: 40 } },
  { kind: 'item', id: 'runic_codex', name: 'Runic Codex', rarity: 'Rare', w: 4, h: 1, tags: ['Magic'], icon: '📖',
    desc: '+33 AP. +15 start mana. +2 mana regen.', stats: { ap: 33, mana: 15, manaRegen: 2 } },
  { kind: 'item', id: 'leech_blade', name: 'Leech Blade', rarity: 'Rare', w: 2, h: 3, tags: ['Weapon'], icon: '🩸',
    desc: '+13 AD. +11% lifesteal, autoattacks only.', stats: { ad: 13, lifesteal: 0.11 } },
  { kind: 'item', id: 'hunters_recurve', name: "Hunter's Recurve", rarity: 'Rare', w: 2, h: 3, tags: ['Weapon'], icon: '🏹',
    desc: '+5 AD. +35% attack speed.', stats: { ad: 5, as: 0.35 } },
  { kind: 'item', id: 'chain_hauberk', name: 'Chain Hauberk', rarity: 'Rare', w: 2, h: 2, tags: ['Armor'], icon: '⛓️',
    desc: '+42 armor.', stats: { armor: 42 } },
  // Finished 2x4 items
  { kind: 'item', id: 'boundless_edge', name: 'Boundless Edge', rarity: 'Epic', w: 2, h: 4, tags: ['Weapon'], icon: '🔪', price: 12,
    desc: '+20 AD. +25% crit. +20% attack speed. Skills and Ult can crit. Unique.', stats: { ad: 20, crit: 0.25, as: 0.2 }, skillCrit: true },
  { kind: 'item', id: 'crimson_drinker', name: 'Crimson Drinker', rarity: 'Epic', w: 2, h: 4, tags: ['Weapon'], icon: '🩸', price: 12,
    desc: '+33 AD. +16% lifesteal, autoattacks only. Overheal becomes a shield, up to 60. Unique.', stats: { ad: 33, lifesteal: 0.16 }, overhealShieldCap: 60 },
  { kind: 'item', id: 'angels_bargain', name: "Angel's Bargain", rarity: 'Epic', w: 2, h: 4, tags: ['Weapon'], icon: '👼', price: 12,
    desc: '+20 AD. +15 armor. Revive once at 30% HP. Unique.', stats: { ad: 20, armor: 15 }, revive: { hpPct: 0.3 } },
  { kind: 'item', id: 'galeshot_longbow', name: 'Leviathan Slayer', rarity: 'Epic', w: 2, h: 4, tags: ['Weapon'], icon: '🎯', price: 12,
    desc: '+25 AD. +40% attack speed. Ignore 30% armor. Unique.', stats: { ad: 25, as: 0.4 }, armorPen: 0.3 },
  { kind: 'item', id: 'wizards_overhat', name: "Wizard's Overhat", rarity: 'Epic', w: 2, h: 4, tags: ['Weapon', 'Magic'], icon: '🎩', price: 12,
    desc: '+70 AP. +25% magic damage. Unique.', stats: { ap: 70 }, magicAmp: 0.25, unique: true },
  { kind: 'item', id: 'stillstone_hourglass', name: 'Stillstone Hourglass', rarity: 'Epic', w: 2, h: 4, tags: ['Weapon', 'Magic', 'Armor'], icon: '⏳', price: 12,
    desc: '+60 AP. +42 armor. At 35% HP: invulnerable for 2s, once. Unique.', stats: { ap: 60, armor: 42 }, stasis: { threshold: 0.35, duration: 2 } },
  { kind: 'item', id: 'gloomfire_staff', name: 'Gloomfire Staff', rarity: 'Epic', w: 2, h: 4, tags: ['Weapon', 'Magic'], icon: '🔥', price: 12,
    desc: '+60 AP. +40 HP. +40% magic damage to enemies below 50% HP. Unique.', stats: { ap: 60, hp: 40 }, executeMagic: { threshold: 0.5, bonus: 0.4 } },
  { kind: 'item', id: 'echoing_lantern', name: 'Echoing Lantern', rarity: 'Epic', w: 2, h: 4, tags: ['Weapon', 'Magic'], icon: '🏮', price: 12,
    desc: '+30 AP. +20 MR. +25 HP. +15 haste. +15 start mana. +2 mana regen. Skills fire an echo bolt. Unique.', stats: { ap: 30, manaRegen: 2, haste: 15, mana: 15, mr: 20, hp: 25 }, skillEcho: { base: 6, ap: 0.05 } },
  { kind: 'item', id: 'sorrowveil', name: 'Sorrowveil', rarity: 'Epic', w: 2, h: 4, tags: ['Weapon', 'Magic'], icon: '👺', price: 12,
    desc: '+25 AP. +95 HP. Skills burn 2% max HP per second for 3s. Unique.', stats: { ap: 25, hp: 95 }, skillBurn: { pctMaxHp: 0.02, duration: 3 } },
  { kind: 'item', id: 'hollowvoid_rod', name: 'Hollowvoid Rod', rarity: 'Epic', w: 2, h: 4, tags: ['Weapon', 'Magic'], icon: '🕳️', price: 12,
    desc: '+55 AP. +40 HP. +15 start mana. +2 mana regen. Ignore 45% MR.', stats: { ap: 55, manaRegen: 2, mana: 15, hp: 40 }, magicPen: 0.45 },
  { kind: 'item', id: 'wardveil_scepter', name: 'Wardveil Scepter', rarity: 'Epic', w: 2, h: 4, tags: ['Weapon', 'Magic', 'Armor'], icon: '🫧', price: 12,
    desc: '+50 AP. +38 MR. +16 haste. Blocks an enemy skill every 12s. Unique.', stats: { ap: 50, mr: 38, haste: 16 }, spellShield: { cooldown: 12 } },
  { kind: 'item', id: 'boundless_orb', name: 'Boundless Orb', rarity: 'Epic', w: 2, h: 4, tags: ['Weapon', 'Magic'], icon: '🌑', price: 12,
    desc: '+60 AP. +30% crit. Skills and Ult can crit. Unique.', stats: { ap: 60, crit: 0.3 }, skillCrit: true },
  // Mage crit damage (Roger, Dec 1): the spell-side Specter Waltz. Zephyr Blade + Rimeguard Buckler (Rimeguard's second path).
  { kind: 'item', id: 'frostwaltz_fan', name: 'Frostwaltz Fan', rarity: 'Epic', w: 2, h: 3, tags: ['Magic'], icon: '🪭',
    desc: '+20 AP. +30% crit. +16 haste. +30 armor. Only skills and Ult crit, for 1.5x, or 2x with a Boundless item. Unique.', stats: { ap: 20, crit: 0.3, haste: 16, armor: 30 }, skillCrit: true, skillCritMult: 2, skillCritMultAlone: 1.5, critToSkills: true },
  // Magic resist
  { kind: 'item', id: 'glimmer_mote', name: 'Glimmering Mote', rarity: 'Common', w: 1, h: 2, tags: ['Trinket'], icon: '💠',
    desc: '+12 haste.', stats: { haste: 12 } },
  { kind: 'item', id: 'rimeguard_buckler', name: 'Rimeguard Buckler', rarity: 'Rare', w: 2, h: 3, tags: ['Armor'], icon: '❄️',
    desc: '+30 armor. +14 haste.', stats: { armor: 30, haste: 14 } },
  { kind: 'item', id: 'frostcore_aegis', name: 'Frostcore Aegis', rarity: 'Epic', w: 2, h: 3, tags: ['Armor'], icon: '🧊',
    desc: '+55 armor. +20 haste. +20 start mana. Thorns 2. Enemy attacks 15% slower.', stats: { armor: 55, haste: 20, mana: 20, thorns: 2 }, chillAura: 0.15 },
  { kind: 'item', id: 'null_mantle', name: 'Hexward Scarf', rarity: 'Common', w: 1, h: 2, tags: ['Armor'], icon: '🧣',
    desc: '+25 MR.', stats: { mr: 25 } },
  { kind: 'item', id: 'warding_cloak', name: 'Warding Cloak', rarity: 'Rare', w: 2, h: 2, tags: ['Armor'], icon: '🧿',
    desc: '+45 MR.', stats: { mr: 45 } },
  { kind: 'item', id: 'wraith_cowl', name: 'Wraith Cowl', rarity: 'Rare', w: 2, h: 2, tags: ['Armor'], icon: '👻',
    desc: '+28 MR. +25 HP. +12 haste.', stats: { mr: 28, hp: 25, haste: 12 } },
  { kind: 'item', id: 'spirit_mantle', name: 'Spirit Mantle', rarity: 'Epic', w: 2, h: 3, tags: ['Armor'], icon: '🌫️',
    desc: '+40 MR. +65 HP. +2.5 HP regen.', stats: { mr: 40, hp: 65, regen: 2.5 } },
  { kind: 'item', id: 'natures_bulwark', name: "Nature's Bulwark", rarity: 'Epic', w: 2, h: 3, tags: ['Armor'], icon: '🌿',
    desc: '+85 MR. +20 armor. +25 HP. +16 haste.', stats: { mr: 85, armor: 20, haste: 16, hp: 25 } },
  // Bruiser (HP item + hammer): HP + AD, hits harder the bigger you are
  { kind: 'item', id: 'colossus_maul', name: 'Colossus Maul', rarity: 'Epic', w: 2, h: 4, tags: ['Weapon'], icon: '🪓',
    desc: '+10 AD. +80 HP. Every 2s an autoattack deals +2% of your max HP. Melee: also stuns 0.2s. Unique.', stats: { ad: 10, hp: 80 }, crushingBlow: { maxHpPct: 0.02, stun: 0.2, cooldown: 2 } },
  // Pebble's items: HP that feeds Growth
  // Retired Dec 7 (Roger): Sash + Troll Hide now builds Mountainheart v2. Kept for old saves and ghosts; price pinned to its old crafted price.
  { kind: 'item', id: 'mountainheart', name: 'Mountainheart', rarity: 'Epic', w: 2, h: 3, tags: ['Gem', 'Armor'], icon: '🏔️', price: 15, retired: true,
    desc: '+50 HP. +2.5 HP regen. Pebble: +2 Growth at the start, +50% HP per Growth. Others: +50 HP. Unique.', stats: { hp: 50, regen: 2.5 }, startGrowth: 2, growthHp: 0.5, noGrowthHp: 50 },
  // Mountainheart v2 (Roger, Dec 7): Sash + Troll Hide builds this now, a 3x3 heart minus a corner. The original stays (retired) so old saves and ghosts keep it.
  { kind: 'item', id: 'mountainheart_v2', name: 'Mountainheart', // shown as plain Mountainheart (Roger); id keeps v2
    rarity: 'Epic', w: 3, h: 3, tags: ['Gem', 'Armor'], icon: '🏔️',
    desc: '+70 HP. +2.5 HP regen. Pebble: +2 Growth at the start, +50% HP per Growth. Others: +50 HP. Unique.', stats: { hp: 70, regen: 2.5 }, startGrowth: 2, growthHp: 0.5, noGrowthHp: 50 },
  // Wren's items: attack speed / crit / on-hit tree (Quill Dagger → Zephyr Blade and Twinblades → finished bows and blades)
  { kind: 'item', id: 'quill_dagger', name: 'Quill Dagger', rarity: 'Common', w: 1, h: 2, tags: ['Weapon'], icon: '🪶',
    desc: '+15% attack speed.', stats: { as: 0.15 } },
  { kind: 'item', id: 'zephyr_charm', name: 'Zephyr Blade', rarity: 'Rare', w: 2, h: 3, tags: ['Weapon'], icon: '🗡️',
    desc: '+20% attack speed. +18% crit.', stats: { as: 0.2, crit: 0.18 } },
  { kind: 'item', id: 'twinquiver', name: 'Twinblades', rarity: 'Rare', w: 1, h: 4, tags: ['Weapon'], icon: '⚔️',
    desc: '+11 AD. +25% attack speed.', stats: { ad: 11, as: 0.25 } },
  { kind: 'item', id: 'specter_waltz', name: 'Specter Waltz', rarity: 'Epic', w: 2, h: 3, tags: ['Weapon'], icon: '💃',
    desc: '+11 AD. +50% attack speed. +25% crit. Crits deal 2x. Unique.', stats: { ad: 11, as: 0.5, crit: 0.25 }, critMult: 2 },
  { kind: 'item', id: 'tempest_bow', name: 'Tempest Bow', rarity: 'Epic', w: 2, h: 3, tags: ['Weapon'], icon: '🌪️',
    desc: '+60% attack speed. +25% crit. Autoattacks fire a second arrow for 30% damage. Unique.', stats: { as: 0.6, crit: 0.25 }, splitShot: 0.3 },
  { kind: 'item', id: 'leviathan_slayer', name: 'Galeshot Longbow', rarity: 'Epic', w: 2, h: 3, tags: ['Weapon'], icon: '🏹',
    desc: '+16 AD. +70% attack speed. Each autoattack: +5% attack speed, up to 10 times. Unique.', stats: { ad: 16, as: 0.7 }, rampAs: { perAttack: 0.05, max: 10 } },
  { kind: 'item', id: 'fallen_kings_edge', name: "Fallen King's Edge", rarity: 'Epic', w: 2, h: 3, tags: ['Weapon'], icon: '👑',
    desc: '+24 AD. +30% attack speed. +11% lifesteal, autoattacks only. Autoattacks deal +3% of enemy current HP. Up to +50% damage vs bigger enemies.', stats: { ad: 24, as: 0.3, lifesteal: 0.11 }, currentHpOnHit: 0.03, giantSlayer: 0.1 },
  // Burdock's seeds, sprouts and plants (src/data/plants.ts).
  ...PLANT_ITEMS,
];

const BASE_RECIPES: Recipe[] = [
  // Blue (Rare) parts from tier-1 items
  { a: 'wooden_sword', b: 'quill_dagger', result: 'twinquiver' },
  { a: 'quill_dagger', b: 'agility_cloak', result: 'zephyr_charm' },
  { a: 'garnet_shard', b: 'wooden_sword', result: 'war_hammer' },
  { a: 'iron_plate', b: 'glimmer_mote', result: 'rimeguard_buckler' },
  { a: 'null_mantle', b: 'glimmer_mote', result: 'wraith_cowl' },
  { a: 'wooden_sword', b: 'leech_fang', result: 'leech_blade' },
  { a: 'recurve_bow', b: 'quill_dagger', result: 'hunters_recurve' },
  { a: 'iron_plate', b: 'warded_bracer', result: 'chain_hauberk' },
  { a: 'sparkcaster_wand', b: 'primer_tome', result: 'runic_codex' },
  { a: 'sparkcaster_wand', b: 'garnet_shard', result: 'wailing_mask' },
  // Purple (Epic) items: always two blues (Roger, Dec 1)
  { a: 'ga_sword', b: 'zephyr_charm', result: 'boundless_edge' },
  { a: 'ga_sword', b: 'leech_blade', result: 'crimson_drinker' },
  { a: 'ga_sword', b: 'chain_hauberk', result: 'angels_bargain' },
  { a: 'ga_sword', b: 'hunters_recurve', result: 'galeshot_longbow' },
  { a: 'zephyr_charm', b: 'twinquiver', result: 'specter_waltz' },
  { a: 'zephyr_charm', b: 'hunters_recurve', result: 'tempest_bow' },
  { a: 'twinquiver', b: 'hunters_recurve', result: 'leviathan_slayer' },
  { a: 'twinquiver', b: 'leech_blade', result: 'fallen_kings_edge' },
  { a: 'big_staff', b: 'runic_codex', result: 'wizards_overhat' },
  { a: 'big_staff', b: 'wailing_mask', result: 'gloomfire_staff' },
  { a: 'big_staff', b: 'chain_hauberk', result: 'stillstone_hourglass' },
  { a: 'big_staff', b: 'wraith_cowl', result: 'wardveil_scepter' },
  { a: 'big_staff', b: 'zephyr_charm', result: 'boundless_orb' },
  { a: 'zephyr_charm', b: 'rimeguard_buckler', result: 'frostwaltz_fan' },
  { a: 'runic_codex', b: 'wraith_cowl', result: 'echoing_lantern' },
  { a: 'runic_codex', b: 'wailing_mask', result: 'hollowvoid_rod' },
  { a: 'wailing_mask', b: 'ogre_sash', result: 'sorrowveil' },
  { a: 'spiked_shield', b: 'chain_hauberk', result: 'bramble_mail' },
  { a: 'rimeguard_buckler', b: 'spiked_shield', result: 'frostcore_aegis' },
  { a: 'spiked_shield', b: 'troll_hide', result: 'titans_girdle' },
  { a: 'ogre_sash', b: 'troll_hide', result: 'mountainheart_v2' }, // was Mountainheart until Dec 7 (Roger)
  { a: 'ogre_sash', b: 'war_hammer', result: 'colossus_maul' },
  { a: 'warding_cloak', b: 'troll_hide', result: 'spirit_mantle' },
  { a: 'warding_cloak', b: 'wraith_cowl', result: 'natures_bulwark' },
];

/** A recipe takes two parts, or three when `c` is set (Roger, Dec 23: the first three-part item). */
export type Recipe = { a: string; b: string; c?: string; result: string };
/** The parts of a recipe, in order. */
export const partsOf = (r: Recipe): string[] => (r.c ? [r.a, r.b, r.c] : [r.a, r.b]);

/**
 * Every item the game knows. Season items whose season isn't active yet, and items the active season rotated out,
 * are flagged `retired` here (seasons.ts): still loadable from saves, ghosts and replays, but out of shops, bots,
 * recipes and the Item index.
 */
export const ITEMS: ItemDef[] = [...BASE_ITEMS, ...SEASON_ITEMS].map((i) =>
  !i.retired && (!seasonReached(i.season) || isVaulted(i.id)) ? { ...i, retired: true } : i);

export const ITEM_BY_ID: Record<string, ItemDef> = Object.fromEntries(ITEMS.map((i) => [i.id, i]));

/** Every recipe, including ones the active season doesn't offer. Prices use these, so an item out of the pool keeps its worth. */
export const ALL_RECIPES: Recipe[] = [...BASE_RECIPES, ...SEASON_RECIPES];
/** Recipes that work right now: nothing retired on either side. */
const WORKING: Recipe[] = ALL_RECIPES.filter((r) => [...partsOf(r), r.result].every((id) => !ITEM_BY_ID[id]?.retired));
/** A season can give an item a new build path (Echoing Lantern in Season 1): the later recipe for a result replaces the earlier one. */
export const RECIPES: Recipe[] = WORKING.filter((r, i) => !WORKING.some((x, j) => j > i && x.result === r.result));
