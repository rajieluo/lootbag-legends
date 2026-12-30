import type { ChampionDef } from './types';
import { BOSS_CHAMPIONS } from './bossChampions';

export const BRAKKA: ChampionDef = {
  id: 'brakka',
  name: 'Brakka',
  title: 'the Ironhide',
  role: 'Fighter',
  damage: 'physical',
  baseHp: 105,
  hpPerRound: 10,
  baseAd: 5,
  attackSpeed: 0.9,
  body: { radius: 40, speed: 260, attackRange: 130, chase: 0 },
  icon: '🛡️',
  passive: 'Armor items give 20% more armor and magic resist. Basic attack: a long sword spins around Brakka and hits the enemy each time it sweeps over them. Attack speed makes it spin faster.',
  ultimate: 'Ironclad Challenge: charges as you spend mana on skills and land basic attacks (not while active). Each time it fills with the enemy within 220, taunt it for 1.5s (basic attacks only), gain a 4% max HP shield and Thorns 3 + 3% armor for 4s. Stuns wait until the taunt ends.',
  armorMult: 1.2,
  baseArmor: 10,
  baseMr: 10,
  mana: { start: 20, regen: 8, max: 100 },
  skills: [
    {
      name: 'Shield Bash',
      desc: 'Shield Bash (30 mana, 5s cooldown): deal 6 + 60% AD + 15% armor physical damage and stun for 0.5s.',
      cost: 30,
      cooldown: 5,
      range: 140,
      fx: 'bash',
      damage: { base: 6, ad: 0.6, armor: 0.15 },
      stun: 0.5,
    },
    {
      name: 'Seismic Slam',
      desc: 'Seismic Slam (40 mana, 7s cooldown): deal 8 + 100% AP + 15% magic resist magic damage. Enemy attacks 25% slower for 3s.',
      cost: 40,
      cooldown: 7,
      range: 220,
      fx: 'ring',
      damage: { base: 8, ap: 1, mr: 0.15, magic: true },
      slow: { pct: 0.25, duration: 3 },
    },
  ],
  ult: {
    kind: 'taunt', name: 'Ironclad Challenge', icon: '⛓️', charge: 75, chargePerAuto: 8,
    range: 220, taunt: 1.5, shieldMaxHp: 0.04, thorns: { base: 3, armor: 0.03, duration: 4 },
  },
  starter: ['iron_plate', 'wooden_sword'],
  auto: { orbit: { length: 130 } },
};

export const LYRA: ChampionDef = {
  id: 'lyra',
  name: 'Lyra Vex',
  title: 'the Starcaller',
  role: 'Mage',
  damage: 'magic',
  baseHp: 92,
  hpPerRound: 10,
  baseAd: 4,
  attackSpeed: 0.5,
  body: { radius: 30, speed: 240, attackRange: 240, chase: 0 },
  icon: '🔮',
  passive: 'Ability power from items is 10% higher. Basic attacks are star bolts that deal magic damage (AD + 5% AP).',
  ultimate: 'Starfall: charges as you spend mana on skills and land basic attacks. Each time it fills, call down 5 homing stars over 2 seconds. Each deals 3 + 8% AP magic damage.',
  armorMult: 1,
  apMult: 1.1,
  baseArmor: 16,
  baseMr: 20,
  mana: { start: 30, regen: 5, max: 100 },
  auto: { projectile: { speed: 650 }, apRatio: 0.05, magic: true },
  skills: [
    {
      name: 'Arcane Lance',
      desc: 'Arcane Lance (25 mana, 8s cooldown): fire a fast bolt that deals 20 + 30% AP magic damage.',
      cost: 25,
      cooldown: 8,
      range: 380,
      fx: 'bolt',
      projectile: { speed: 900 },
      damage: { base: 20, ap: 0.3, magic: true },
    },
    {
      name: 'Repulse',
      desc: 'Repulse (20 mana, 9s cooldown): a blast that deals 6 + 12% AP magic damage, stuns for 0.25s and shoves the enemy away.',
      cost: 20,
      cooldown: 9,
      range: 200,
      fx: 'push',
      damage: { base: 6, ap: 0.12, magic: true },
      stun: 0.25,
      knockback: { speed: 450, duration: 0.8 },
    },
  ],
  ult: { kind: 'barrage', name: 'Starfall', icon: '🌠', charge: 90, chargePerAuto: 8, bolts: 5, interval: 0.5, speed: 700, damage: { base: 3, ap: 0.08 } },
  starter: ['primer_tome', 'garnet_shard'],
};

export const PEBBLE: ChampionDef = {
  id: 'pebble',
  name: 'Pebble',
  title: 'the Rising Mountain',
  role: 'Juggernaut',
  baseHp: 82,
  hpPerRound: 6,
  baseAd: 5,
  attackSpeed: 1.1,
  body: { radius: 22, speed: 290, attackRange: 120, chase: 0 },
  icon: '🪨',
  passive: 'Growth: each skill adds 1 stack and each ultimate 5 (cap 5 in round 1, rising to 15). Per stack: 7% bigger, +1% max HP, +2.5% AD, 1.5% slower. Basic attack: a chained boulder swings around Pebble for AD magic damage.',
  ultimate: 'Landslide: charges as you spend mana on skills and land basic attacks. Each time it fills, gain 5 Growth stacks and 20% extra size (max +80%), heal 10% max HP and slam nearby enemies for 4 + 5% max HP physical damage.',
  armorMult: 1,
  baseArmor: 10,
  baseMr: 8,
  mana: { start: 25, regen: 8, max: 100 },
  growth: { maxStacks: 15, maxUltSize: 0.8, capStart: 5, capPerRound: 1, perSkill: 1, size: 0.07, hp: 0.01, ad: 0.025, speed: 0.015 },
  skills: [
    {
      name: 'Rockfist',
      desc: 'Rockfist (25 mana, 4s cooldown): punch for 4 + 60% AD + 3% max HP physical damage.',
      cost: 25,
      cooldown: 4,
      range: 140,
      fx: 'fist',
      damage: { base: 4, ad: 0.6, maxHp: 0.03 },
    },
    {
      name: 'Stonewall',
      desc: 'Stonewall (35 mana, 6s cooldown): slam for 3 + 50% AD + 3% max HP magic damage (enemy attacks 20% slower for 2s) and drop a boulder toward the enemy. It blocks one enemy projectile, or deals 1 + 3% max HP + 15% AP magic damage when the enemy bounces off it. Max 2.',
      cost: 35,
      cooldown: 6,
      range: 240,
      fx: 'rock',
      damage: { base: 3, ad: 0.5, maxHp: 0.03, magic: true },
      slow: { pct: 0.2, duration: 2 },
      rock: { radius: 30, duration: Infinity, hits: 1, impact: Infinity, growthSize: 0.05, max: 2, bounceDamage: { base: 1, maxHp: 0.03, ap: 0.15 } },
    },
  ],
  ult: { kind: 'grow', name: 'Landslide', icon: '⛰️', charge: 70, chargePerAuto: 6, stacks: 5, extraSize: 0.2, healPct: 0.1, range: 160, damage: { base: 4, maxHp: 0.05 } },
  starter: ['garnet_shard', 'glimmer_mote'],
  auto: { orbit: { length: 120, look: 'boulder' }, magic: true },
};

export const WREN: ChampionDef = {
  id: 'wren',
  name: 'Wren Woodcrest',
  title: 'the Far-Sight',
  role: 'Marksman',
  damage: 'physical',
  baseHp: 74,
  hpPerRound: 8,
  baseAd: 21,
  attackSpeed: 0.6,
  body: { radius: 28, speed: 250, attackRange: 340, chase: 0 },
  icon: '🏹',
  passive: 'Bullseye: every 4th basic attack is a guaranteed crit. Basic attacks are long-range arrows that deal 34% AD physical damage and can crit.',
  ultimate: 'Volley: charges as you spend mana on skills and land basic attacks. Each time it fills, loose 6 rapid arrows. Each deals 2 + 20% AD physical damage. Volley arrows are skill hits: no on-hit effects or lifesteal.',
  armorMult: 1,
  baseArmor: 35,
  baseMr: 25,
  mana: { start: 10, regen: 6, max: 100 },
  auto: { projectile: { speed: 800 }, adRatio: 0.34 },
  critEvery: 4,
  autoBuild: true,
  skills: [
    {
      name: 'Piercing Arrow',
      desc: 'Piercing Arrow (30 mana, 4s cooldown): a fast long-range arrow that deals 10 + 70% AD physical damage and knocks the enemy back.',
      cost: 30,
      cooldown: 4,
      range: 400,
      fx: 'arrow',
      projectile: { speed: 1000 },
      damage: { base: 10, ad: 0.7 },
      knockback: { speed: 400, duration: 0.7 },
    },
    {
      name: 'Quickdraw',
      desc: 'Quickdraw (35 mana, 8s cooldown): tumble away from the enemy. Your next basic attack is ready at once, and you attack 60% faster for 3s.',
      cost: 35,
      cooldown: 8,
      range: 400,
      fx: 'buff',
      selfHaste: { as: 0.6, duration: 3 },
      dash: { speed: 600, duration: 0.6 },
    },
  ],
  ult: { kind: 'volley', name: 'Volley', icon: '🎯', charge: 90, chargePerAuto: 5, arrows: 6, interval: 0.15, speed: 950, damage: { base: 2, ad: 0.2 } },
  starter: ['quill_dagger', 'warded_bracer'],
};

export const KESH: ChampionDef = {
  id: 'kesh',
  name: 'Kesh',
  title: 'the Veilblade',
  role: 'Assassin',
  damage: 'magic',
  baseHp: 90,
  hpPerRound: 10,
  baseAd: 7,
  attackSpeed: 0.7,
  body: { radius: 26, speed: 300, attackRange: 120, chase: 0 },
  icon: '🗡️',
  passive: 'Veilblade: basic attacks deal 60% AD + 10% AP magic damage. All damage is 25% higher against ranged champions. Untargetable for 1s after each blink. Each attack or skill crit adds 10 ultimate charge.',
  ultimate: 'Veil Flurry: charges as you spend mana on skills and land basic attacks. Each time it fills, blink past the enemy and strike 4 times in 0.6s. Each strike deals 3 + 6% AP magic damage.',
  armorMult: 1,
  apMult: 1,
  baseArmor: 10,
  baseMr: 10,
  mana: { start: 20, regen: 6, max: 100 },
  auto: { adRatio: 0.6, apRatio: 0.1, magic: true, look: 'dagger' },
  critCharge: 10,
  bonusVsRanged: 0.25,
  blinkVeil: 1,
  skills: [
    {
      name: 'Shadowstep',
      desc: 'Shadowstep (25 mana, 5s cooldown): blink past the enemy and slash for 12 + 12% AP magic damage. Kesh is untargetable for 1s after the blink.',
      cost: 25,
      cooldown: 5,
      range: 170,
      fx: 'blink',
      blink: true,
      damage: { base: 12, ap: 0.12, magic: true },
    },
    {
      name: 'Twin Fangs',
      desc: 'Twin Fangs (30 mana, 10s cooldown): throw a pair of daggers that deal 12 + 15% AP magic damage. Enemy attacks 25% slower for 2s.',
      cost: 30,
      cooldown: 10,
      range: 260,
      fx: 'bolt',
      projectile: { speed: 950 },
      damage: { base: 12, ap: 0.15, magic: true },
      slow: { pct: 0.25, duration: 2 },
    },
  ],
  ult: { kind: 'flurry', name: 'Veil Flurry', icon: '🌒', charge: 80, chargePerAuto: 8, strikes: 4, interval: 0.15, damage: { base: 3, ap: 0.06 } },
  starter: ['sparkcaster_wand', 'agility_cloak'],
};

export const FIZZWICK: ChampionDef = {
  id: 'fizzwick',
  name: 'Fizzwick',
  title: 'the Sapper Gnome',
  role: 'Trapper',
  damage: 'magic',
  baseHp: 110,
  hpPerRound: 10,
  baseAd: 9,
  attackSpeed: 0.7,
  body: { radius: 24, speed: 270, attackRange: 230, chase: 0 },
  icon: '💣',
  passive: 'Volatile: skills drop hidden traps at his feet. They arm after 0.5s and last all fight, up to 6 mines and 2 tar pots. Blowdarts deal 60% AD + 10% AP magic damage.',
  ultimate: 'Big Boom: every mine goes off at once with a huge blast for its 8 + 15% AP magic damage, stunning for 1.5s. Then 3 armed mines land around the enemy.',
  armorMult: 1,
  apMult: 1,
  baseArmor: 14,
  baseMr: 18,
  mana: { start: 30, regen: 7, max: 100 },
  auto: { projectile: { speed: 700 }, adRatio: 0.6, apRatio: 0.1, magic: true },
  skills: [
    {
      name: 'Blast Mine',
      desc: 'Blast Mine (20 mana, 3s cooldown): drop a mine that blows up when the enemy touches it, for 8 + 15% AP magic damage.',
      cost: 20,
      cooldown: 3,
      range: 9999,
      fx: 'mine',
      damage: { base: 8, ap: 0.15, magic: true },
      trap: { radius: 55, arm: 0.5, max: 6, look: 'mine' },
    },
    {
      name: 'Tar Pot',
      desc: 'Tar Pot (15 mana, 3s cooldown): drop hidden tar that slows the enemy for 2.5s. Its next mine hit deals 25% more and lights the tar, burning 2% max HP per second for 3s. Stacks per puddle.',
      cost: 15,
      cooldown: 3,
      range: 9999,
      fx: 'tar',
      trap: { radius: 50, arm: 0.5, max: 2, look: 'tar' },
      slow: { pct: 0.2, duration: 2.5 },
      moveSlow: { pct: 0.4, duration: 2.5 },
      mineAmp: 0.25,
      tarBurn: { pctMaxHp: 0.02, duration: 3 },
    },
  ],
  skillGap: 1,
  ult: { kind: 'boom', name: 'Big Boom', icon: '💥', charge: 120, chargePerAuto: 6, blast: 250, mult: 1, reseed: 3, ring: 90, stun: 1.5 },
  starter: ['sparkcaster_wand', 'glimmer_mote'],
};

/**
 * Balance (Dec 3, scripts/varro.ts vs bots, N=60): ~52% overall (r1 48, r5 56, r9 51, r13 46). She came in far too strong
 * (r1 80%), so base HP/AD, Arsenal and the swing were cut and HP moved into per-round growth.
 * Roger then felt her damage was still too high (Dec 3): Arsenal +1/weapon, swing 15% AD, recall 1/blade + 8 slash,
 * Blade Step 15% damage reduction instead of armor/MR. HP 95 + 10/round (Roger). Swing flattened to 8 + 35% AD + 50% weapon AD and
 * Blade Step 30% (Roger, so Crimson Drinker isn't everything): ~50% after range 120 / swing reach 120-160 (r1 62, r5 53, r9 44, r13 42).
 */
/** Varrie, the Hundred Blades (Roger, Dec 3): melee weaponmaster (made a woman, Roger Dec 3). Swings the best weapon in her bag, dashes through the enemy (Blade Step won over Riposte in Roger's test), and leaves blades to recall. */
const VARRO: ChampionDef = {
  id: 'varro',
  name: 'Varrie',
  title: 'the Hundred Blades',
  role: 'Fighter',
  damage: 'physical',
  baseHp: 90, // was 95 (Roger, Dec 6: still strong after the swing lifesteal cut)
  hpPerRound: 10,
  baseAd: 5,
  attackSpeed: 0.75,
  body: { radius: 30, speed: 280, attackRange: 120, chase: 0 },
  icon: '⚔️',
  passive: 'Arsenal: +1 AD per different Weapon in your bag. Every 2nd autoattack and each skill drops a blade past the enemy, up to 8.',
  ultimate: 'Blade Recall: every blade flies back through the enemy for 1 + 15% AD each, then Varrie slashes it for 8 + 80% AD physical damage.',
  armorMult: 1,
  baseArmor: 15,
  baseMr: 15,
  mana: { start: 20, regen: 7, max: 100 },
  skills: [
    {
      name: 'My Best Weapon',
      desc: 'My Best Weapon (30 mana, 5s cooldown): spin your strongest Weapon in a full circle. Longer weapons reach further. Deals 8 + 40% AD + 35% of the weapon\'s AD physical, plus 25% AP magic. Uses its crit and half its lifesteal. Drops 2 blades.',
      cost: 30,
      cooldown: 5,
      range: 120,
      fx: 'swing',
      weaponSwing: { base: 8, ad: 0.4, ap: 0.25, wpnAd: 0.35, wpnAp: 0, reach: 120, perCell: 10, blades: 2, lifesteal: 0.5 }, // swing heals at half the weapon's lifesteal (Roger, Dec 6: Crimson Drinker swings were too strong)
    },
    {
      name: 'Blade Step',
      desc: 'Blade Step (20 mana, 7s cooldown): charge through the enemy for 5 + 30% AD physical damage, leaving a trail of blades. Take 30% less damage until 2s after.',
      cost: 20,
      cooldown: 7,
      range: 200,
      fx: 'dash',
      damage: { base: 5, ad: 0.3 },
      dashThrough: { speed: 900, past: 70, every: 110, reduce: 0.3, reduceFor: 2 },
    },
  ],
  blades: { max: 8, perAutos: 2, past: [40, 90] },
  arsenal: { adPer: 1 },
  ult: { kind: 'recall', name: 'Blade Recall', icon: '🗡️', charge: 110, chargePerAuto: 6, range: 120, speed: 1100, perBlade: { base: 1, ad: 0.15 }, slash: { base: 8, ad: 0.8 } },
  auto: { look: 'slash' },
  starter: ['wooden_sword', 'warded_bracer'],
};

/**
 * Balance (Dec 4, scripts/hektor.ts vs bots, N=40), Roger: weak early, stronger once the upgrades land.
 * AD 4, Laser 5s cooldown, 8 + 15% AP, skill range 280; Snare Shot 4 + 10% AP; Orbital 30 + 30% AP, +8 charge per basic attack; Orbital+ (ult upgrade, one of the three picks; variant build): burning ground.
 * Sim: r1 46, r3 48, r5 56, r7 58, r9 53, r11 51, r13 42 (avg 51).
 */
/**
 * Hektor Van Doom, the Doomcaller (Roger, Dec 3): ranged AP zone mage. Doom Laser lines up beams on the enemy's path,
 * Runic Snare holds it in place, and Orbital Laser's circle catches an enemy slowed by a field. Upgrades (Roger): pick
 * one of Laser+, Snare+ and Orbital+ after rounds 4, 7 and 10 (Roger, Dec 5 variant).
 */
export const HEKTOR: ChampionDef = {
  id: 'hektor',
  name: 'Hektor Van Doom',
  title: 'the Doomcaller',
  role: 'Mage',
  damage: 'magic',
  baseHp: 90,
  hpPerRound: 10,
  baseAd: 4,
  attackSpeed: 0.65,
  body: { radius: 28, speed: 250, attackRange: 260, chase: 0 },
  icon: '🛰️',
  passive: 'Doom Mark: enemies in his fire or Runic Snares take 10% more skill damage. Picks an upgrade after rounds 4, 7 and 10.',
  ultimate: 'Orbital Laser: a target locks onto the enemy and follows it, then a sky beam strikes after 1.5s for 30 + 30% AP magic damage.',
  armorMult: 1,
  apMult: 1,
  baseArmor: 14,
  baseMr: 20,
  mana: { start: 30, regen: 6, max: 100 },
  auto: { projectile: { speed: 750 }, adRatio: 0.6, apRatio: 0.1, magic: true },
  skills: [
    {
      name: 'Doom Laser',
      desc: 'Doom Laser (25 mana, 5s cooldown): a warning line along the enemy\'s path, then a beam for 8 + 15% AP magic damage.',
      upgradeDesc: 'Laser+: the beam leaves a fire wall until the next Doom Laser, burning for 2 + 3% AP magic damage per second.',
      cost: 25,
      cooldown: 5,
      range: 280,
      fx: 'beam',
      damage: { base: 8, ap: 0.15, magic: true },
      beam: { length: 260, width: 30, delay: 0.3, spread: Math.PI / 12, back: 40, wall: { duration: Infinity, base: 2, ap: 0.03 } },
    },
    {
      name: 'Runic Snare',
      desc: 'Runic Snare (20 mana, 6s cooldown): a rune circle ahead of the enemy slows it 50%. Your next autoattack on it adds 4 + 10% AP magic damage.',
      upgradeDesc: 'Snare+: the enemy is yanked to the centre the first time it steps in.',
      cost: 20,
      cooldown: 6,
      range: 280,
      fx: 'field',
      field: { radius: 90, duration: Infinity, slow: 0.5, shot: { base: 4, ap: 0.1 }, pull: 220, lead: 60 },
    },
  ],
  doomMark: 0.1,
  upgrades: { first: 5, second: 8, ult: 11 },
  ult: {
    kind: 'orbital', name: 'Orbital Laser', icon: '🛰️', charge: 100, chargePerAuto: 8, lock: 1.5, follow: 120, radius: 90, waitForField: 1.5,
    damage: { base: 30, ap: 0.3 },
    upgrade: { pool: { radius: 110, duration: 6, base: 2, ap: 0.03 } },
  },
  starter: ['sparkcaster_wand', 'sparkcaster_wand'],
};

/**
 * Searra, the Hearthwyrm (Roger, Dec 6): melee fire dragon. Every ability sets cells of the arena on fire for the rest of the
 * fight, so the longer a fight goes, the more of the floor burns: enemies burn in it, she heals in it. Dragonborn turns her into
 * a dragon for 10s with melee skills that bite, cleave and breathe more fire.
 * Balance (Dec 7, scripts/searra.ts vs bots, N=30): ~54% overall (r1 55, r3 56, r5 58, r7 53, r9 56, r11 48, r13 50).
 * Roger (Dec 7): Fireblast fire radius 55 -> 70, Flame Wave 240 -> 200 wide and 260 -> 220 long. About a quarter of the arena
 * burns by 10s and about 40% by the end of a fight. Kesh is her worst matchup (she wins ~80%).
 * Roger (Dec 9): a little tankier, base HP 105 -> 110. Sim N=30: 52% -> 54% (gain mostly in early rounds).
 * Roger (Dec 16): a Flame Wave still rolling when Dragonborn fires travels 360 farther (the drive used to carry the enemy out of
 * it). Waves cast just before the ult now land 59% (was 20%); bot sim 57% -> 61%.
 * Roger (Dec 21): the burn stops as soon as the enemy leaves the fire (it lingered 1.5s). Bot sim N=30: 62% -> 54%.
 */
export const SEARRA: ChampionDef = {
  id: 'searra',
  name: 'Searra',
  title: 'the Hearthwyrm',
  role: 'Fighter',
  damage: 'magic',
  baseHp: 110, // was 105 (Roger, Dec 9: a little tankier)
  hpPerRound: 8,
  baseAd: 6,
  attackSpeed: 0.75,
  body: { radius: 30, speed: 270, attackRange: 110, chase: 0 },
  icon: '🐉',
  auto: { look: 'claw' },
  passive: 'Scorched Earth: her abilities set the ground on fire for the rest of the fight. Enemies burn only while standing in it. She heals while standing in it, but moves at half speed there.',
  ultimate: 'Dragonborn: charges as you spend mana on skills and land basic attacks. When it fills with the enemy close, she charges down the enemy, drives it along and pins it, and becomes a dragon for 10s. Dragon skills bite and breathe fire, and a fire trail follows her.',
  armorMult: 1,
  apMult: 1,
  baseArmor: 16,
  baseMr: 14,
  mana: { start: 20, regen: 7, max: 100 },
  skills: [
    {
      name: 'Fireblast',
      desc: 'Fireblast (20 mana, 4s cooldown): a fireball that cannot miss deals 5 + 20% AP magic damage and sets the ground around the enemy on fire.',
      cost: 20,
      cooldown: 4,
      range: 300,
      fx: 'fireball',
      damage: { base: 5, ap: 0.2, magic: true },
      projectile: { speed: 650 },
      ignite: 70,
    },
    {
      name: 'Flame Wave',
      desc: 'Flame Wave (30 mana, 7s cooldown): a slow, wide wave of fire rolls toward the enemy, setting everything it crosses on fire. It deals 8 + 25% AP magic damage if it reaches the enemy.',
      cost: 30,
      cooldown: 7,
      range: 260,
      fx: 'flamewave',
      damage: { base: 8, ap: 0.25, magic: true },
      flameWave: { width: 200, depth: 30, speed: 180, distance: 220, ultReach: 360 },
    },
  ],
  dragonSkills: [
    {
      name: 'Gorge',
      desc: 'Gorge (20 mana, 3s cooldown): her next basic attack is a savage bite for 6 + 30% AP magic damage that heals her 4 + 10% AP and sets a big patch of fire under the enemy. A burning enemy takes 1.5x damage and she heals double.',
      cost: 20,
      cooldown: 3,
      range: 110,
      fx: 'bite',
      bite: { base: 6, ap: 0.3, heal: { base: 4, ap: 0.1 }, ignite: 60, burningDamage: 1.5, burningHeal: 2 },
    },
    {
      name: 'Fury Wing',
      desc: 'Fury Wing (30 mana, 6s cooldown): a half-circle cleave and fire breath for 10 + 40% AP magic damage. It knocks the enemy back into the flames and stuns it for 1s if it hits a wall. A burning enemy gets a second burn stack.',
      cost: 30,
      cooldown: 6,
      range: 110,
      fx: 'cleave',
      damage: { base: 10, ap: 0.4, magic: true },
      cleave: { knock: { speed: 520, duration: 0.5 }, wallStun: 1, breath: 190 },
    },
  ],
  // Burn (Roger, Dec 7): 0.75% of the target's max HP per second per 100 AP, per stack; at least 1 per 0.5s tick.
  // Only while the target stands in the fire (Roger, Dec 21; it used to linger 1.5s after leaving).
  scorch: { pctMaxHp: 0, pctPer100Ap: 0.0075, ap: 0, breathDuration: 1.5, heal: 0.01, slow: 0.5 },
  ult: {
    kind: 'dragon', name: 'Dragonborn', icon: '🐲', charge: 100, chargePerAuto: 6, range: 260, speed: 750, distance: 360, trail: 40, pin: 1,
    damage: { base: 8, ap: 0.3 }, duration: 10, size: 1.3, walkTrail: 28, healOnBurn: 0.5,
  },
  starter: ['sparkcaster_wand', 'warded_bracer'],
};

/**
 * Balance (Dec 7, scripts/rex.ts vs bots, N=40). His bots always buy one item into debt each round (Roger: Lucky Coin,
 * else the priciest item left) and pay the interest. HP 72 +8, AD 16, envelopes 41% AD, half attack speed past 280,
 * move speed 250 like the other ranged champs (Roger). Small damage nerf (Roger, Dec 7) from AD 17 / 43%.
 * Sim: r1 62, r3 47, r5 34, r7 42, r9 37, r11 51, r13 58 (avg 47). Brakka's Thorns is his hard counter.
 */
/**
 * Rex Revenue, the Returner (Roger, Dec 7): a skateboarding salesman. Buy Now, Pay Later lets him shop into debt; envelope
 * autos fly from anywhere (slower past his range); Cold Call slows, Slide Deck rides away and throws the board; Demo and Close
 * throws his cheapest item once per fight and marks the enemy for an execute that grows with his Lucky Coins.
 */
export const REX: ChampionDef = {
  id: 'rex',
  name: 'Rex Revenue',
  title: 'the Returner',
  role: 'Marksman',
  damage: 'physical',
  baseHp: 72,
  hpPerRound: 8,
  baseAd: 16,
  attackSpeed: 0.65,
  body: { radius: 26, speed: 250, attackRange: 280, chase: 0 },
  icon: '🛹',
  passive: 'Buy Now, Pay Later: shop with any gold above 0 and go into debt. Interest is half the debt, rounded up, charged when you fight. No buying while in debt. Envelopes reach any range, but fly half as often past 280.',
  ultimate: 'Demo and Close: once per fight, throw your lowest-rarity item at the enemy and sell it. The enemy is marked, and dies at 5% HP per Lucky Coin you own, up to 25%.',
  armorMult: 1,
  baseArmor: 22,
  baseMr: 18,
  mana: { start: 10, regen: 6, max: 100 },
  auto: { projectile: { speed: 750 }, adRatio: 0.41, far: 0.5, look: 'envelope' },
  debt: true,
  autoBuild: true,
  skills: [
    {
      name: 'Cold Call',
      desc: 'Cold Call (25 mana, 5s cooldown): throw a telephone for 8 + 60% AD physical damage. It slows the enemy 50% for 1s.',
      cost: 25,
      cooldown: 5,
      range: 400,
      fx: 'phone',
      projectile: { speed: 600, look: 'phone' },
      damage: { base: 8, ad: 0.6 },
      moveSlow: { pct: 0.5, duration: 1 },
    },
    {
      name: 'Slide Deck',
      desc: 'Slide Deck (30 mana, 7s cooldown): ride away from the enemy and fling the skateboard for 12 + 100% AD physical damage.',
      cost: 30,
      cooldown: 7,
      range: 280,
      fx: 'skate',
      projectile: { speed: 1000, look: 'board' },
      damage: { base: 12, ad: 1 },
      dash: { speed: 720, duration: 0.5, smart: true },
    },
  ],
  ult: {
    kind: 'demo', name: 'Demo and Close', icon: '💲', charge: 60, chargePerAuto: 6, speed: 600,
    damage: { base: 10, ad: 0.8 },
    rarityBonus: { Common: 10, Rare: 20, Epic: 35, Legendary: 0 },
    execute: { per: 0.05, maxCoins: 5 },
  },
  starter: ['lucky_coin'],
};

/**
 * Burdock, the Seedkeeper (Roger, Dec 8): his shop sells seeds (src/data/plants.ts). A seed is a plant after two fights in the
 * backpack; plants stand in the arena where they sit in the bag. Leechvine drags the enemy in and drains it, Flytrap chomps,
 * and Photosynthesis fires every plant's active. Short range, magic damage.
 */
export const BURDOCK: ChampionDef = {
  id: 'burdock',
  name: 'Burdock',
  title: 'the Seedkeeper',
  role: 'Fighter',
  damage: 'physical',
  baseHp: 104,
  hpPerRound: 7,
  baseAd: 9,
  attackSpeed: 0.7,
  body: { radius: 30, speed: 260, attackRange: 120, chase: 0 },
  icon: '🌱',
  auto: { look: 'whip' },
  passive: 'Green Thumb: one in five shop slots offers a seed. A seed grows into a plant after 2 fights in your bag. Plants stand in the arena where they sit in the bag, each with its own passive.',
  ultimate: 'Photosynthesis: charges as you spend mana on skills and land basic attacks. When it fills, Burdock heals and every grown plant fires its active.',
  armorMult: 1,
  baseArmor: 18,
  baseMr: 16,
  mana: { start: 20, regen: 7, max: 100 },
  seeds: { chance: 0.2 },
  skills: [
    {
      name: 'Leechvine',
      desc: 'Leechvine (25 mana, 7s cooldown): a vine drags the enemy toward Burdock for 1s, dealing 11 + 35% AD physical damage over that time. He heals 60% of the damage dealt.',
      cost: 25,
      cooldown: 7,
      range: 260,
      fx: 'vine',
      damage: { base: 11, ad: 0.35 },
      leech: { duration: 1, pull: 200, slow: 0.6, ticks: 4, heal: 0.6 },
    },
    {
      name: 'Flytrap',
      desc: 'Flytrap (30 mana, 6s cooldown): a giant flytrap chomps the enemy for 16 + 60% AD physical damage.',
      cost: 30,
      cooldown: 6,
      range: 150,
      fx: 'chomp',
      damage: { base: 16, ad: 0.6 },
    },
  ],
  ult: { kind: 'bloom', name: 'Photosynthesis', icon: '🌞', charge: 80, chargePerAuto: 6, heal: { base: 6, ad: 0.25 } },
  starter: ['warded_bracer', 'thornbush'],
};

/**
 * Tilly Cogsworth, the Tinker (Roger, Dec 15): a ranged mage with Bolt, a brass clockwork dog. Bolt is a second body in the
 * arena that is never targeted: he circles her, bends her gears toward the enemy,
 * runs out and stays on Fetch!, bursts on Rattle, and blows apart on Overwind, after which she gathers his parts.
 * All numbers are placeholders (Roger, Dec 15: tune later).
 */
export const TILLY: ChampionDef = {
  id: 'tilly',
  name: 'Tilly Cogsworth',
  title: 'the Tinker',
  role: 'Mage',
  baseHp: 88,
  hpPerRound: 9,
  baseAd: 5,
  attackSpeed: 0.6,
  body: { radius: 28, speed: 240, attackRange: 230, chase: 0 },
  icon: '⚙️',
  auto: { projectile: { speed: 600 }, apRatio: 0.1, magic: true, look: 'gear' },
  passive: 'Wind-Up: Bolt, her clockwork dog, circles her and nips enemies he runs into, circling or running home, and each of her basic attacks that lands winds her up for 5 mana. Gear Toss: gears that pass near Bolt bend off him toward the enemy and hit harder.',
  ultimate: 'Overwind: charges as you spend mana on skills and land basic attacks. When it fills with the enemy near Bolt, he bursts for big damage and breaks into 3 parts. Tilly fights alone until he rebuilds; each part she picks up speeds it.',
  armorMult: 1,
  baseArmor: 16,
  baseMr: 20,
  mana: { start: 25, regen: 6, max: 100 },
  pet: { orbit: 34, spin: 0.5, speed: 420, manaOnHit: 5, park: 55, nip: { base: 4, ap: 0.1, every: 0.5 }, bend: 40, bendAmp: 0.25 },
  skills: [
    {
      name: 'Fetch!',
      desc: 'Fetch! (25 mana, 6s cooldown): Bolt runs out past the enemy, knocking it aside for 7 + 25% AP magic damage, and runs circles there. He comes home after 4s, when cast again, or at once if Tilly walks into his circle, and shields Tilly for 10 + 20% AP.',
      cost: 25,
      cooldown: 6,
      range: 300,
      fx: 'fetch',
      damage: { base: 7, ap: 0.25, magic: true },
      fetch: { speed: 620, past: 60, knock: { speed: 380, duration: 0.3 }, shield: { base: 10, ap: 0.2 }, rebuildCut: 1.5, recallAfter: 4 },
    },
    {
      name: 'Rattle',
      desc: 'Rattle (25 mana, 4s cooldown): Bolt shakes out a burst around himself for 18 + 22% AP magic damage. It pulls the enemy toward him and slows it by 50% for 1.5s.',
      cost: 25,
      cooldown: 4,
      range: 130,
      fx: 'rattle',
      damage: { base: 18, ap: 0.22, magic: true },
      rattle: { radius: 130, pull: { speed: 420, duration: 0.3 } },
      moveSlow: { pct: 0.5, duration: 1.5 },
    },
  ],
  ult: {
    kind: 'overwind', name: 'Overwind', icon: '💥', charge: 90, chargePerAuto: 7, radius: 150,
    damage: { base: 22, ap: 0.35 }, parts: 3, scatter: [120, 240], rebuild: 8, perPart: 2, afterRattle: 0.4,
  },
  starter: ['primer_tome', 'null_mantle'],
};

/**
 * The Great Sage (Roger, Dec 15; name, passive, ult and Legendary still to pick): a monkey king from Journey to the West.
 * His staff runs through his body and both ends hit as it spins. Ruyi Thrust shoots the staff out at the enemy and every
 * clone nearby thrusts too; Hair Clone drops a stationary clone that pops on one enemy bump, shot or ability and spins its own staff.
 * Roger picked Seventy-Two Changes and Thousand Hairs to try (Dec 22). Sim vs bots (scripts/sage.ts, N=10): r1 63, r5 60, r9 50,
 * r13 45 (54% overall), down from 61% with HP 95, AD 7 and attack speed 0.85. Dec 22 playtest (Roger): the staff became a tangent rod
 * and Thousand Hairs clones vanish when touched (36%), so Hair Clone went 30 mana / 8s -> 20 mana / 5s (Roger: cooldown too long)
 * and the rod 130 each way: r1 68, r5 ~55, r13 ~45 (55% overall, N=8), about 2 clones a fight (was 1.4).
 */
export const SAGE: ChampionDef = {
  id: 'sage',
  name: 'Jinhou',
  title: 'the Great Sage',
  role: 'Fighter',
  damage: 'physical',
  baseHp: 90,
  hpPerRound: 9,
  baseAd: 6,
  attackSpeed: 0.9,
  body: { radius: 32, speed: 270, attackRange: 100, chase: 0 },
  icon: '🐒',
  auto: { orbit: { length: 130, look: 'staff', ends: 2, tangent: true }, adRatio: 0.8 },
  passive: 'Seventy-Two Changes: when an enemy pops one of his Hair Clones, Jinhou heals 4% max HP. Each clone the enemy pops, ult clones too, makes him attack 10% faster for the rest of the fight. Basic attack: a staff lies against his side and both ends hit for 80% AD as it circles him.',
  changes: { heal: 0.04, as: 0.1 },
  ultimate: 'Thousand Hairs: charges as you spend mana on skills and land basic attacks. When it fills with the enemy within 200, four clones pop up around the enemy and thrust their staffs at it, then stand for 5s. A clone the enemy touches bounces it back and vanishes.',
  armorMult: 1,
  baseArmor: 10,
  baseMr: 8,
  mana: { start: 20, regen: 8, max: 100 },
  skills: [
    {
      name: 'Ruyi Thrust',
      desc: 'Ruyi Thrust (25 mana, 5s cooldown): the staff shoots out at the enemy for 6 + 70% AD physical damage. Every clone near the enemy thrusts too: the nearest for 40% of that, each extra one for half the one before.',
      cost: 25,
      cooldown: 5,
      range: 200,
      fx: 'thrust',
      damage: { base: 6, ad: 0.7 },
      cloneThrust: { range: 200, mult: 0.4, falloff: 0.5 },
    },
    {
      name: 'Hair Clone',
      desc: 'Hair Clone (20 mana, 5s cooldown): drop a clone where Jinhou stands, up to 2. It spins its own staff for 35% AD. Enemies never aim at it, but it pops when the enemy bumps into it or an enemy shot or ability hits it. Spinning weapons pass through.',
      cost: 20,
      cooldown: 5,
      range: 320,
      fx: 'clone',
      clone: { max: 2, autoAd: 0.35, spin: 0.5 },
    },
  ],
  ult: { kind: 'hairs', name: 'Thousand Hairs', icon: '🌀', charge: 90, chargePerAuto: 6, range: 200, count: 4, spread: 60, life: 5, damage: { base: 4, ad: 0.4 } },
  starter: ['wooden_sword', 'null_mantle'],
};


/** Every fighter by id, Gauntlet bosses included (they are not in CHAMPION_LIST, so never playable). */
export const CHAMPIONS: Record<string, ChampionDef> = {
  brakka: BRAKKA, lyra: LYRA, pebble: PEBBLE, wren: WREN, kesh: KESH, fizzwick: FIZZWICK, varro: VARRO, hektor: HEKTOR, rex: REX, searra: SEARRA, burdock: BURDOCK, tilly: TILLY, sage: SAGE,
  ...Object.fromEntries(BOSS_CHAMPIONS.map((c) => [c.id, c])),
};
export const CHAMPION_LIST: ChampionDef[] = [BRAKKA, LYRA, PEBBLE, WREN, KESH, FIZZWICK, VARRO, HEKTOR, REX, SEARRA, BURDOCK, TILLY, SAGE];
