export type Tag = 'Weapon' | 'Magic' | 'Armor' | 'Potion' | 'Food' | 'Gem' | 'Trinket';
export type Rarity = 'Common' | 'Rare' | 'Epic' | 'Legendary';

/** Champion stats. Items add to these. */
export interface Stats {
  hp?: number;
  /** Attack damage: basic attacks and physical skills. */
  ad?: number;
  /** Ability power: magic skills. */
  ap?: number;
  /** Bonus attack speed (0.2 = 20% faster). */
  as?: number;
  /** Cuts physical damage by 100 / (100 + armor). */
  armor?: number;
  /** Cuts magic damage by 100 / (100 + mr). */
  mr?: number;
  crit?: number;
  /** Basic attacks heal this share of damage dealt. */
  lifesteal?: number;
  /** HP per second. */
  regen?: number;
  /** Attackers take this much damage per basic attack. */
  thorns?: number;
  /** Mana at the start of each battle. */
  mana?: number;
  /** Mana generated per second. */
  manaRegen?: number;
  /** Haste: skill cooldowns become base × 100 / (100 + haste). Soft cap: haste above 40 counts half (hasteMult in combat.ts). */
  haste?: number;
}

/** A shop-buyable piece that goes inside the backpack. */
export interface ItemDef {
  kind: 'item';
  id: string;
  name: string;
  rarity: Rarity;
  w: number;
  h: number;
  tags: Tag[];
  icon: string;
  desc: string;
  champion?: string;
  /** Sold only in Gauntlet shops (Roger, Dec 3); never in normal runs or bot boards. */
  gauntletOnly?: boolean;
  /** Damage Switcher: your physical damage lands as magic and your magic as physical (Thorns unchanged). */
  swapDamage?: boolean;
  /** Kept only so old saves and ghosts still load: never offered in shops, bot builds or the Item index (old Mountainheart, Dec 7). */
  retired?: boolean;
  // ---- combat behaviour (all optional, read by the sim) ----
  /** Stats this item gives your champion. */
  stats?: Stats;
  /** Overrides the rarity price (big bases and finished items). */
  price?: number;
  /** Your basic attacks crit for this multiplier instead of 1.75x. */
  critMult?: number;
  /** Healing from lifesteal above max HP becomes shield, up to this cap. */
  overhealShieldCap?: number;
  /** Each basic attack gives this much attack speed, up to `max` stacks. */
  rampAs?: { perAttack: number; max: number };
  /** Your basic attacks stun for this long. */
  attackStun?: number;
  /** Once per battle: when you would die, come back with this share of max HP. */
  revive?: { hpPct: number };
  /** Once per battle at this HP share: invulnerable for `duration` s (keeps attacking and casting). */
  stasis?: { threshold: number; duration: number };
  /** Your skills and ultimate can crit (using your crit chance and crit damage). Without one of these items they never crit. */
  skillCrit?: boolean;
  /** Your skill and ultimate crits deal this multiplier (instead of 1.75x). Basic attacks are unaffected. Highest applies. */
  skillCritMult?: number;
  /** Converted crit: your basic attacks no longer roll crit chance; all of it goes to skills and the ultimate instead. */
  critToSkills?: boolean;
  /** All your magic damage is multiplied by (1 + magicAmp). */
  magicAmp?: number;
  /** Unique item: only one copy counts. Extra copies give no stats and no effects, and bots never get a second one. */
  unique?: boolean;
  /** Your magic damage +bonus against an enemy below the HP threshold. */
  executeMagic?: { threshold: number; bonus: number };
  /** Each skill that lands fires an extra homing echo bolt: base + ap × AP magic damage. */
  skillEcho?: { base: number; ap: number };
  /** Skills that land burn the enemy for this share of its max HP per second, for `duration` s (refreshes). */
  skillBurn?: { pctMaxHp: number; duration: number };
  /** The enemy attacks this much slower for the whole fight (0.15 = 15%). */
  chillAura?: number;
  /** Your magic damage ignores this share of the enemy's magic resist. */
  magicPen?: number;
  /** Your physical damage ignores this share of the enemy's armor. Unique: highest applies. */
  armorPen?: number;
  /** Blocks the first enemy skill, then again every `cooldown` s. */
  spellShield?: { cooldown: number };
  /** Once per battle at this HP share: heal. */
  lowHpHeal?: { threshold: number; amount: number };
  /** Start of battle: bonus attack speed for `duration` s. */
  haste?: { as: number; duration: number };
  goldPerRound?: number;
  /** Legendary (Rex): after each skill or ultimate, the next basic attack deals this many times its damage. */
  pitchAmp?: number;
  /** Growth champions (Pebble): start each battle with this many Growth stacks. */
  startGrowth?: number;
  /** Extra max HP for champions without Growth (so Growth items still do something for them). */
  noGrowthHp?: number;
  /** Growth champions (Pebble): each Growth stack gives this much more max HP (0.5 = +50%). */
  growthHp?: number;
  /**
   * Legendary (Lyra): the bolt ultimate (Starfall) starts each battle with `startCharge` of its charge (0 = none), and instead of launching
   * its bolts lays a trap where the caster stands: `stars` balls (radius starR) spin around it at distance `ring`, `revs` turns per s,
   * for `duration` s. Each hits the enemy once on touch, for the ultimate's bolt damage.
   */
  starTrap?: { stars: number; ring: number; starR: number; revs: number; duration: number; startCharge: number; creep?: number };
  /** Legendary (Brakka): each taunt ultimate, lose `share` of your armor and MR for `duration` s; meanwhile +asPer attack speed per point of armor and MR lost (Roger, Dec 4: was a damage amp + max attack speed). */
  berserk?: { share: number; asPer: number; duration: number };
  /** Legendary (Pebble): the Growth ultimate also drops this many boulders (the Stonewall skill's) around the caster, on top of its usual limit. */
  ultRocks?: number;
  /** All the caster's boulders (Stonewall and ultimate) never break from projectiles (they still stop them) and hit an enemy bouncing off them for base + maxHp × caster's max HP. */
  rockBuff?: { base: number; maxHp: number };
  /** Legendary (Wren): the volley ultimate drops a trap where the caster stands; the enemy touching it can't move for `root` s,
   * resets the caster's first skill (Piercing Arrow) and makes it next; that cast has unlimited range and deals `qBonus` more damage. Lasts `duration` s. */
  snareTrap?: { radius: number; root: number; duration: number; qBonus: number };
  /** Legendary (Fizzwick): the mines the ultimate drops roll around the arena at `speed`, bouncing off walls, and the one that hits the enemy
   * blasts it away (knockback at `knock.speed` for `knock.duration` s) on top of its damage. */
  bouncingMines?: { speed: number; knock: { speed: number; duration: number } };
  /** Legendary (Searra): when Dragonborn's charge pins the enemy, she casts her dragon A2 at once, free (cooldowns and turn order untouched). */
  pinCleave?: boolean;
  /** Legendary (Hektor, Roger Dec 5 variant): Orbital Laser strikes at once, with no countdown and no wait for a Slow Field. */
  instantOrbital?: boolean;
  /** Legendary (Varrie): blades on the field can number `max` instead of the champion's limit, and My Best Weapon drops `swing` more. */
  bladeSheath?: { max: number; swing: number; slash?: number };
  /** Legendary (Kesh): the ultimate resets both skill cooldowns and makes this slot the next skill, free of mana. */
  ultResetSkill?: 0 | 1;
  /** Each basic attack also fires a second arrow for this share of its damage (no further on-hit effects). */
  splitShot?: number;
  /** Every `every`-th basic attack that lands deals base + ad × AD bonus physical damage. */
  nthHit?: { every: number; base: number; ad: number };
  /** Basic attacks deal this share of the enemy's current HP as bonus physical damage. */
  currentHpOnHit?: number;
  /** Crushing Blow (War Hammer, Colossus Maul): at most once per `cooldown` s, a basic attack deals `maxHpPct` of YOUR max HP as bonus physical damage and stuns for `stun` s (melee holders only). Highest applies. */
  crushingBlow?: { maxHpPct: number; stun: number; cooldown: number };
  /** Giant slayer: your physical damage +this share for every 100 max HP the enemy has above yours (up to +30%). */
  giantSlayer?: number;
  // ---- neighbour effects: each adjacent item of the right tag adds this to your champion ----
  adjWeaponAd?: number;
  adjWeaponAs?: number;
  adjWeaponLifesteal?: number;
  adjMagicAp?: number;
  /** Adjacent Armor items give this much more armor and magic resist (0.15 = 15%). */
  adjArmorPct?: number;
  /** For balance scoring: which neighbours this item needs, and the most it can usefully have. */
  synergy?: { needs: 'weapon' | 'magic' | 'armor'; max: number };
  // ---- seeds and plants (Burdock) ----
  /** A seed as the shop sells it (the first growth stage). */
  seed?: boolean;
  /** Seeds and sprouts: the item this turns into after a fight spent in the backpack. */
  growsInto?: string;
  /** Seed, sprout and plant all carry the grown plant's id. */
  family?: string;
  /** A grown plant: its passive runs all fight, its active fires with the Photosynthesis ultimate. */
  plant?: PlantDef;
}

/**
 * A grown plant. It stands in the arena where it sits in the backpack (sim/combat.ts plantSpot) and never blocks anyone.
 * Plain stat passives use ItemDef.stats. Every passive number is multiplied by the plant's power
 * (1, plus boosts from neighbouring or global booster plants).
 */
export interface PlantDef {
  /** Passive: shoots a thorn at an enemy within `range` of the plant every `every` s for base + ad × AD physical damage. */
  thorn?: { every: number; range: number; base: number; ad: number };
  /** Passive: every `every` s an enemy within `range` of the plant gets a poison stack (at most `max`): base + ad × AD physical damage per second for `duration` s. */
  spore?: { every: number; range: number; base: number; ad: number; duration: number; max: number };
  /** Passive: Leechvine lasts this many seconds longer. */
  pullBonus?: number;
  /** Passive: +this share of attack damage. */
  adPct?: number;
  /** Passive: plants next to this one in the backpack are this much stronger (passives). */
  boostAdjacent?: number;
  /** Passive: every other plant is this much stronger (passives). */
  boostAll?: number;
  /** Passive: the ultimate needs this share less charge (0.2 = 20%). Unique: the biggest applies. */
  ultDiscount?: number;
  /** What it does when Photosynthesis fires. */
  active:
    | { kind: 'thorns'; count: number; base: number; ad: number }
    | { kind: 'shield'; base: number; ad: number; maxHp?: number; thorns?: { amount: number; duration: number }; cleanse?: boolean }
    | { kind: 'heal'; base: number; ad: number }
    | { kind: 'poison' }
    | { kind: 'root'; duration: number }
    | { kind: 'beam'; base: number; ad: number; heal: number }
    | { kind: 'echo'; scope: 'adjacent' | 'all' | 'column' };
}

/** A bag adds backpack cells. Bags sit on the board, items sit on bags. */
export interface BagDef {
  kind: 'bag';
  id: string;
  name: string;
  rarity: Rarity;
  w: number;
  h: number;
  icon: string;
  desc: string;
  price: number;
  sellable: boolean;
}

/** A skill the champion casts when it has the mana and the skill is off cooldown. */
export interface SkillDef {
  name: string;
  desc: string;
  cost: number;
  cooldown: number;
  /** Casts only when the enemy is within this gap (edge to edge, arena units). */
  range: number;
  /** How the battle screen draws it. */
  fx: 'bash' | 'ring' | 'bolt' | 'push' | 'arrow' | 'buff' | 'blink' | 'rock' | 'fist' | 'mine' | 'tar' | 'swing' | 'dash' | 'beam' | 'field' | 'fireball' | 'flamewave' | 'bite' | 'cleave' | 'phone' | 'skate' | 'vine' | 'chomp';
  /** maxHp is a share of the caster's current max HP (grows with Pebble's Growth). */
  damage?: { base: number; ad?: number; ap?: number; armor?: number; mr?: number; maxHp?: number; magic?: boolean };
  stun?: number;
  /** Enemy attacks this much slower for `duration` s. */
  slow?: { pct: number; duration: number };
  /** Fired as a homing projectile (units/s); effects apply when it lands. */
  projectile?: { speed: number; /** How the battle screen draws it (Rex): a telephone or a skateboard. */ look?: 'phone' | 'board' };
  /** Shoves the enemy straight away from the caster at `speed` for `duration` s. */
  knockback?: { speed: number; duration: number };
  /** On cast, the caster blinks to the far side of the enemy before the skill lands. */
  blink?: boolean;
  /** Self buff on cast: bonus attack speed for `duration` s, and the next basic attack is ready at once. */
  selfHaste?: { as: number; duration: number };
  /** The caster dashes straight away from the enemy at `speed`, easing off over `duration` s (like a knockback on itself). */
  dash?: { speed: number; duration: number; /** Rex: never dash into a wall; slide off along it toward open space instead. */ smart?: boolean };
  /**
   * Drops a boulder just in front of the caster, toward the enemy (Pebble's Stonewall). It stays `duration` s (Infinity = until used),
   * stops enemy projectiles (it crumbles after blocking `hits` of them) and both champions bounce off it.
   * radius grows by `growthSize` per Growth stack. At most `max` boulders per caster; a new one crumbles the oldest.
   * `damage` (and other on-land effects) apply only if the enemy is within `impact` of the boulder's edge where it lands (Infinity = always).
   */
  /**
   * Fizzwick: instead of landing at once, the skill drops a hidden trap where the caster stands. It arms after `arm` s and lasts
   * the whole fight; the enemy touching an armed trap sets it off and the skill lands then (damage and effects worked out at drop).
   * At most `max` of this skill's traps per caster: a new one pops the oldest (harmlessly). `look` is how the battle screen draws it.
   */
  trap?: { radius: number; arm: number; max: number; look: 'mine' | 'tar' };
  /** The enemy moves this much slower for `duration` s (0.4 = 40%). */
  moveSlow?: { pct: number; duration: number };
  /**
   * My Best Weapon (Varrie): swing the strongest Weapon in the bag (highest shop price, ties go to more AD) in a full circle.
   * Reaches `reach` + `perCell` per cell of the weapon's long side beyond 2, up to 6 cells (edge to edge; casts only when the enemy is that close), and deals
   * base + ad × AD + wpnAd × the weapon's own AD physical, plus wpnAp × the weapon's own AP as a separate magic hit.
   * Rolls the weapon's own crit chance and heals by `lifesteal` × its own lifesteal. No weapon: fists, reach `reach`. Drops `blades` blades.
   */
  weaponSwing?: { base: number; ad: number; ap?: number; wpnAd: number; wpnAp: number; reach: number; perCell: number; blades: number; lifesteal: number };
  /**
   * Blade Step (Varrie): a visible charge at `speed` straight through the enemy, ending `past` units beyond its far edge
   * (stopped early by a wall). A blade drops where the charge starts and every `every` units along the path, so the
   * line of steel crosses the enemy for Blade Recall. The skill's `damage` lands once, as the charge passes through.
   * Varrie takes `reduce` (fraction) less damage from the start of the charge until `reduceFor` s after it ends.
   */
  dashThrough?: { speed: number; past: number; every: number; reduce: number; reduceFor: number };
  /**
   * Doom Laser (Hektor): a warning line runs from `back` behind the enemy to a point `length` ahead (aimed at a random angle within
   * `spread` radians of the enemy's heading), and after `delay` s a beam `width` wide fires along it; the skill's damage
   * lands if the enemy's body touches the line then. Upgraded: the line burns as a fire wall for `wall.duration` s (until the next Doom Laser's wall) (wall.base + wall.ap × AP magic damage per second while the enemy touches it).
   */
  beam?: { length: number; width: number; delay: number; spread: number; back: number; wall: { duration: number; base: number; ap: number } };
  /**
   * Slow Field (Hektor): a field of radius `radius` lands on the enemy and stays `duration` s (Infinity = until the caster's next field replaces it). While inside, the enemy moves
   * `slow` slower; the first time a field catches it, the caster's next basic attack that lands adds `shot.base + shot.ap × AP` magic skill damage.
   * Upgraded: the first time the enemy steps in, it is pulled toward the field's centre at `pull` units/s for FIELD_PULL_TIME s (then it can walk out).
   */
  field?: { radius: number; duration: number; slow: number; shot: { base: number; ap: number }; pull: number; /** Lands this far ahead of the enemy along its movement. */ lead?: number };
  /** Searra: sets the arena on fire in a circle of this radius where the skill lands (on the enemy). */
  ignite?: number;
  /**
   * Flame Wave (Searra): a wall of fire `width` wide (`depth` thick) rolls out from her toward the enemy at `speed`, for `distance`
   * units, setting every cell it crosses on fire. The skill's damage lands once, the first time the wave touches the enemy.
   * `ultReach`: a wave still rolling when her ult fires travels this much farther (Roger: the ult's drive used to carry the
   * enemy out of its path).
   */
  flameWave?: { width: number; depth: number; speed: number; distance: number; ultReach?: number };
  /**
   * Bite (Searra, dragon form): the next basic attack is a bite. It adds base + ap × AP magic skill damage, heals heal.base + heal.ap × AP
   * and sets a circle of `ignite` on fire under the enemy. Against a burning enemy: damage × burningDamage, healing × burningHeal.
   */
  bite?: { base: number; ap: number; heal: { base: number; ap: number }; ignite: number; burningDamage: number; burningHeal: number };
  /**
   * Fury Wing (Searra, dragon form): the skill's damage lands in a half circle in front of her, the enemy is knocked away
   * (knock.speed for knock.duration s; slamming into a wall stuns it for wallStun s), and fire breath sets a half circle of radius
   * `breath` (past her edge) on fire. A burning enemy hit by it gets a second burn stack (double burn).
   */
  cleave?: { knock: { speed: number; duration: number }; wallStun: number; breath: number };
  /**
   * Leechvine (Burdock): a vine holds the enemy for `duration` s, dragging it toward the caster at `pull` units/s and slowing its own
   * movement by `slow`. The skill's damage is spread over `ticks` hits during that time, and the caster heals `heal` of what they deal.
   */
  leech?: { duration: number; pull: number; slow: number; ticks: number; heal: number };
  /** Hektor: what the upgraded version adds, shown once the upgrade is taken. */
  upgradeDesc?: string;
  /** Tar Pot: the enemy's next hit from a mine (Blast Mine or the ultimate) deals this much more damage (0.2 = +20%); stacks per puddle until used. */
  mineAmp?: number;
  /** Tar Pot (Roger, Dec 6): each puddle stepped in adds a stack; the next mine hit lights them all, burning pctMaxHp per stack of the enemy's max HP per second as magic damage for `duration` s on its own timer; sets still burning add up. */
  tarBurn?: { pctMaxHp: number; duration: number };
  rock?: {
    radius: number; duration: number; hits: number; impact: number; growthSize: number; max: number;
    /** An enemy that bounces off the boulder takes base + maxHp × caster's max HP + ap × caster's AP damage, and the boulder is used up. */
    bounceDamage?: { base: number; maxHp: number; ap?: number };
  };
}

/**
 * Taunt-style (Brakka): taunt the enemy for `taunt` s (it charges straight at the caster, can't cast skills, and keeps
 * basic attacking), gain a shield of shieldMaxHp × max HP, and Thorns (thorns.base + thorns.armor × Armor) for thorns.duration s.
 * Taunt takes priority over stuns: a running stun pauses, and stuns that land during the taunt wait; both apply in full when it ends.
 * Fires every time the ult charge fills.
 */
export interface UltTauntDef {
  kind: 'taunt';
  name: string;
  icon: string;
  /** Charge needed to fill the ultimate: 1 per mana spent on skills, plus chargePerAuto per basic attack that lands. */
  charge: number;
  chargePerAuto: number;
  /** Reach (edge to edge, arena units): a full charge is held until the enemy is this close. */
  range: number;
  taunt: number;
  shieldMaxHp: number;
  thorns: { base: number; armor: number; duration: number };
}

/** Barrage-style: fire `bolts` homing projectiles, one every `interval` s. Fires every time the ult charge fills. */
export interface UltBarrageDef {
  kind: 'barrage';
  name: string;
  icon: string;
  /** Charge needed to fill the ultimate: 1 per mana spent on skills, plus chargePerAuto per basic attack that lands. */
  charge: number;
  chargePerAuto: number;
  bolts: number;
  interval: number;
  speed: number;
  damage: { base: number; ap: number };
}

/** Grow-style: gain Growth stacks at once, heal a share of max HP and slam everything in range. Fires every time the ult charge fills. */
export interface UltGrowDef {
  kind: 'grow';
  name: string;
  icon: string;
  /** Charge needed to fill the ultimate: 1 per mana spent on skills, plus chargePerAuto per basic attack that lands. */
  charge: number;
  chargePerAuto: number;
  /** Growth stacks gained. */
  stacks: number;
  /** Extra body size per cast on top of the stacks (share of base radius, lasts the fight; capped by growth.maxUltSize). */
  extraSize?: number;
  /** Heal this share of max HP (after growing). */
  healPct: number;
  /** Slam reach (edge to edge, arena units) and damage, worked out after growing. */
  range: number;
  damage: { base: number; maxHp: number };
}

/** Volley-style: fire `arrows` physical arrows, one every `interval` s. Each deals base + ad × AD as a skill hit: no on-hit effects, lifesteal or Thorns (crits only with a skillCrit item). */
export interface UltVolleyDef {
  kind: 'volley';
  name: string;
  icon: string;
  /** Charge needed to fill the ultimate: 1 per mana spent on skills, plus chargePerAuto per basic attack that lands. */
  charge: number;
  chargePerAuto: number;
  arrows: number;
  interval: number;
  speed: number;
  damage: { base: number; ad: number };
}

/** Flurry-style (Kesh): blink to the far side of the enemy, then strike `strikes` times, one every `interval` s, for base + ap × AP magic damage each. Fires every time the ult charge fills. */
export interface UltFlurryDef {
  kind: 'flurry';
  name: string;
  icon: string;
  /** Charge needed to fill the ultimate: 1 per mana spent on skills, plus chargePerAuto per basic attack that lands. */
  charge: number;
  chargePerAuto: number;
  strikes: number;
  interval: number;
  damage: { base: number; ap: number };
}

/**
 * Boom-style (Fizzwick's Big Boom): every one of the caster's mines goes off at once; each within `blast` of the enemy (centre to
 * enemy edge) hits it for Blast Mine's damage × mult. Then `reseed` fresh, already armed mines land in a ring `ring` past the
 * enemy's edge, so a repeat ultimate never leaves the field empty. Fires every time the ult charge fills.
 */
export interface UltBoomDef {
  kind: 'boom';
  name: string;
  icon: string;
  /** Charge needed to fill the ultimate: 1 per mana spent on skills, plus chargePerAuto per basic attack that lands. */
  charge: number;
  chargePerAuto: number;
  blast: number;
  mult: number;
  reseed: number;
  ring: number;
  /** Stun on the enemy if any mine's blast catches it (once per ultimate, not per mine). */
  stun: number;
}

/**
 * Recall-style (Varrie's Blade Recall): held, fully charged, until the enemy is within `range`. Every blade on the field flies
 * back to the caster at `speed`; each one that passes through the enemy hits it for perBlade (physical, once per blade).
 * When the last blade is back, a slash hits the enemy for slash damage if it is still within `range` (+ a little leeway).
 */
export interface UltRecallDef {
  kind: 'recall';
  name: string;
  icon: string;
  /** Charge needed to fill the ultimate: 1 per mana spent on skills, plus chargePerAuto per basic attack that lands. */
  charge: number;
  chargePerAuto: number;
  range: number;
  speed: number;
  perBlade: { base: number; ad: number };
  slash: { base: number; ad: number };
}

/**
 * Orbital-style (Hektor's Orbital Laser): a target circle of `radius` appears on the enemy and drifts after it at `follow`
 * units/s; after `lock` s a beam strikes the circle for base + ap × AP magic damage if the enemy's body is in it. If the
 * enemy is inside one of the caster's Slow Fields, the circle sticks to it (it still counts down: Roger). A full charge waits while a circle is up.
 * Upgraded: the circle locks after `upgrade.lock` s and the strike leaves a fire pool (radius `radius`) for `upgrade.pool.duration` s
 * burning for pool.base + pool.ap × AP magic damage per second while the enemy touches it.
 */
export interface UltOrbitalDef {
  kind: 'orbital';
  name: string;
  icon: string;
  /** Charge needed to fill the ultimate: 1 per mana spent on skills, plus chargePerAuto per basic attack that lands. */
  charge: number;
  chargePerAuto: number;
  lock: number;
  follow: number;
  radius: number;
  damage: { base: number; ap: number };
  /**
   * Roger: a full charge holds (at most this many seconds) while the enemy is outside every Slow Field and the next
   * Slow Field is due within this many seconds, so the strike lands on a slowed enemy.
   */
  waitForField?: number;
  /** Orbital+ (Roger Dec 5): every strike burns the ground underneath, a circle of `radius` for `duration` s, base + ap × AP magic damage per second. */
  upgrade?: { pool: { radius: number; duration: number; base: number; ap: number } };
}

/**
 * Dragon-style (Searra's Dragonborn): held, fully charged, until the enemy is within `range`. She charges at it at `speed` for up to
 * `distance` units, leaving a fire trail `trail` wide; if she reaches it, it takes base + ap × AP magic damage and is pinned (stunned)
 * for `pin` s. Charge or miss, she becomes a dragon for `duration` s: `size` times bigger, her skills become her dragon skills,
 * she is not slowed by fire, a fire trail (radius walkTrail) follows just behind her, and she heals `healOnBurn` of her burn damage.
 * No ult charge while in dragon form.
 */
export interface UltDragonDef {
  kind: 'dragon';
  name: string;
  icon: string;
  /** Charge needed to fill the ultimate: 1 per mana spent on skills, plus chargePerAuto per basic attack that lands. */
  charge: number;
  chargePerAuto: number;
  range: number;
  speed: number;
  distance: number;
  trail: number;
  pin: number;
  damage: { base: number; ap: number };
  duration: number;
  size: number;
  walkTrail: number;
  healOnBurn: number;
}

/**
 * Demo-style (Rex's Demo and Close): once per fight. Throws the lowest-rarity item in the bag at the enemy (never a Lucky Coin or
 * a Legendary; ties picked at random) for base + ad × AD + rarityBonus physical damage. With nothing to throw, a coin purse
 * flies instead (no rarity bonus). The hit marks the enemy for the rest of the fight: at or below `execute.per` × Lucky Coins
 * in the bag (at most `execute.maxCoins` count) of its max HP, it is executed. After the fight the thrown item is gone from
 * the player's run and pays its sell value (game/run.ts); ghosts keep it.
 */
export interface UltDemoDef {
  kind: 'demo';
  name: string;
  icon: string;
  /** Charge needed to fill the ultimate: 1 per mana spent on skills, plus chargePerAuto per basic attack that lands. */
  charge: number;
  chargePerAuto: number;
  speed: number;
  damage: { base: number; ad: number };
  rarityBonus: Record<Rarity, number>;
  execute: { per: number; maxCoins: number };
}

/** Bloom-style (Burdock's Photosynthesis): heal base + ad × AD, then every grown plant in the backpack fires its active. Fires every time the ult charge fills. */
export interface UltBloomDef {
  kind: 'bloom';
  name: string;
  icon: string;
  /** Charge needed to fill the ultimate: 1 per mana spent on skills, plus chargePerAuto per basic attack that lands. */
  charge: number;
  chargePerAuto: number;
  heal: { base: number; ad: number };
}

/**
 * Nova-style (Gauntlet bosses): held, fully charged, until the enemy is within `range` (edge to edge), then one big hit:
 * base + ad × AD + ap × AP + maxHp × the caster's max HP, plus an optional stun, move slow, self heal (share of max HP)
 * and a summoned minion that chases the enemy for a while, hurting it on touch. `look` is how the battle screen draws it.
 */
export interface UltNovaDef {
  kind: 'nova';
  name: string;
  icon: string;
  /** Charge needed to fill the ultimate: 1 per mana spent on skills, plus chargePerAuto per basic attack that lands. */
  charge: number;
  chargePerAuto: number;
  range: number;
  damage: { base: number; ad?: number; ap?: number; maxHp?: number; magic?: boolean };
  stun?: number;
  moveSlow?: { pct: number; duration: number };
  heal?: number;
  /** A minion ball (Morwen's skeleton): `radius`, `speed`, lasts `duration` s, hits the enemy for dmg (magic) at most every `every` s while touching. */
  summon?: { radius: number; speed: number; duration: number; every: number; dmg: { base: number; ap: number } };
  look: 'beam' | 'crown' | 'raise' | 'inferno';
}

export type UltDef = UltBloomDef | UltDragonDef | UltDemoDef | UltOrbitalDef | UltTauntDef | UltBarrageDef | UltGrowDef | UltVolleyDef | UltFlurryDef | UltBoomDef | UltRecallDef | UltNovaDef;

/**
 * Gauntlet boss mechanics (Roger, Dec 3): bosses are their own characters, not champion boards.
 */
export interface BossKit {
  /** Shown on the scouting card: one line per mechanic. */
  traits: string[];
  /** Clockwork Colossus: starts with `count` armor plates worth `armor` armor and `mr` magic resist in all; one falls off for each 1/count of max HP lost. */
  plates?: { count: number; armor: number; mr: number };
  /** Morwen: a phylactery sits in the arena (radius `radius`). While it is whole she revives once at `hpPct` of max HP; the enemy ball touching it smashes it. */
  phylactery?: { radius: number; hpPct: number };
  /** Hollow King: gains `share` of the stats the enemy's own items give (HP, AD, AP, attack speed, armor, MR, crit, lifesteal, haste...). */
  mirror?: { share: number };
  /** Once, when HP first drops to `at` of max: the boss changes (enrages, takes flight...). */
  phase?: BossPhase;
}

export interface BossPhase {
  at: number;
  /** Banner on the battle screen, e.g. "ENRAGED". */
  name: string;
  /** Bonus attack speed, AD, armor and MR, lifesteal; `orbitSpeed` multiplies an orbiting weapon's spin; `speed` multiplies move speed. */
  as?: number;
  ad?: number;
  armor?: number;
  lifesteal?: number;
  orbitSpeed?: number;
  speed?: number;
  /** Heal this share of max HP. */
  heal?: number;
  /** Takes flight: can't be hit or targeted for this many seconds. */
  fly?: number;
  /**
   * Rains fireballs for the rest of the fight: every `every` s one is aimed where the enemy stands, lands `delay` s later
   * (its target circle shows meanwhile), hits for impact damage within `radius`, and leaves a burning zone for `duration` s
   * that deals `dps` magic damage per second while the enemy stands in it.
   */
  fireRain?: { every: number; delay: number; radius: number; duration: number; impact: { base: number; ap: number }; dps: { base: number; ap: number } };
}

/**
 * Growth (Pebble): each skill cast and each ultimate adds stacks for the rest of the fight.
 * Each stack: body radius +size × base, max HP +hp × base max HP (healed too), AD +ad × base AD, move speed −speed × base.
 */
export interface GrowthDef {
  /** Most stacks in a fight: capStart at round 1, +capPerRound each round, never above maxStacks. */
  maxStacks: number;
  /** Most extra size ultimates can add in a fight (share of base radius), see UltGrowDef.extraSize. */
  maxUltSize?: number;
  capStart: number;
  capPerRound: number;
  perSkill: number;
  size: number;
  hp: number;
  ad: number;
  speed: number;
}

/**
 * Orbiting weapon (Brakka's sword, Pebble's boulder): instead of swinging on a timer, the weapon circles the champion and hits the enemy
 * whenever it sweeps over it, at most once per pass. It turns `attackSpeed` times per second (one hit per turn), and bonus
 * attack speed scales the spin like the swing timer, so the listed attack speed is the real hit rate.
 */
export interface OrbitDef {
  /** How far the weapon reaches past the body's edge. */
  length: number;
  /** How it is drawn: a long sword (default, Brakka) or a boulder on a chain (Pebble; grows with Growth). */
  look?: 'sword' | 'boulder' | 'gears' | 'tail';
}

export interface ChampionDef {
  id: string;
  name: string;
  title: string;
  role: string;
  baseHp: number;
  hpPerRound: number;
  baseAd: number;
  /** Basic attacks per second before bonuses. For an orbiting weapon, turns (and hits) per second. */
  attackSpeed: number;
  /** Arena body: radius, speed (units/s), basic attack reach (edge to edge), and how hard it steers at the enemy (0 = pure bounce). */
  body: { radius: number; speed: number; attackRange: number; chase: number };
  icon: string;
  passive: string;
  ultimate: string;
  /** Multiplier on armor and magic resist granted by items. */
  armorMult: number;
  baseArmor: number;
  baseMr: number;
  /** Mana: starting amount, generated per second, and the cap. Items add to start and regen. */
  mana: { start: number; regen: number; max: number };
  /** Cast in turn: skills[0], skills[1], skills[0], ... */
  skills: [SkillDef, SkillDef];
  ult: UltDef;
  /** Basic attacks: melee swing by default, or a homing projectile. Damage is AD (+ apRatio × AP), physical unless magic.
   *  `look: 'dagger'` draws a melee hit as a quick dagger jab (Kesh); `'slash'` as a sweeping sword slash (Varrie); visual only. */
  auto?: {
    projectile?: { speed: number }; apRatio?: number; magic?: boolean; adRatio?: number; orbit?: OrbitDef; look?: 'dagger' | 'slash' | 'claw' | 'envelope' | 'whip';
    /** Rex: basic attacks also reach an enemy beyond attackRange, at this share of the attack speed (soft range). */
    far?: number;
  };
  /** Multiplier on ability power granted by items. */
  apMult?: number;
  /** Grows during the fight (see GrowthDef). */
  growth?: GrowthDef;
  /** Minimum seconds between any two skill casts (Fizzwick: mine and tar never land on the same spot). */
  skillGap?: number;
  /**
   * Blades (Varrie): every `perAutos`-th basic attack that lands drops a blade, and skills drop more. Blades stick in the floor
   * `past` (min, max) units beyond the enemy's far edge, seen from the caster, and stay until recalled; at most `max`
   * (a new one pushes out the oldest).
   */
  blades?: { max: number; perAutos: number; past: [number, number] };
  /** Arsenal (Varrie): +adPer AD for each different Weapon item in the bag, counting at most `max` of them (no limit if unset). */
  arsenal?: { adPer: number; max?: number };
  /** Every `critEvery`-th basic attack is a guaranteed crit (Wren's Bullseye). */
  critEvery?: number;
  /** Attack speed ratio: bonus attack speed from items counts this much (default 1). */
  asRatio?: number;
  /** All your damage is this much higher against ranged champions (ones whose basic attacks are projectiles) (Kesh). */
  bonusVsRanged?: number;
  /** After each blink (Shadowstep, Veil Flurry): untargetable for this many seconds, so melee enemies can't hit back at once (Kesh). */
  blinkVeil?: number;
  /** Each crit you land (basic attack, skill or ultimate) adds this much ultimate charge (Kesh). */
  critCharge?: number;
  /** Bots favour attack damage, attack speed and crit items (marksmen). */
  autoBuild?: boolean;
  /** Gauntlet bosses only (never playable): extra mechanics. */
  boss?: BossKit;
  /**
   * Upgrades (Hektor, Roger Dec 3): from round `first` the player picks one skill to upgrade, from round `second` the other
   * one is upgraded too, and from round `ult` the ultimate. Picks are kept on the board (Board.upgrades), so ghosts fight with them.
   */
  upgrades?: { first: number; second: number; ult: number };
  /** Doom Mark (Hektor): an enemy standing in one of the caster's fire walls, fire pools or Slow Fields takes this much more damage from the caster's skills and ultimate. */
  doomMark?: number;
  /**
   * Scorch (Searra): her abilities set cells of the arena on fire for the rest of the fight. An enemy standing in her fire is
   * checked every `tick` s and burns for `duration` s (pctMaxHp of its max HP + ap × her AP magic damage per second, per stack).
   * She heals `heal` of her max HP per second while standing in it, and moves `slow` slower there (not in dragon form).
   */
  scorch?: { pctMaxHp: number; /** Extra % of the target's max HP per 100 AP. */ pctPer100Ap?: number; ap: number; duration: number; tick: number; heal: number; slow: number };
  /** Searra's dragon-form skills, used in place of `skills` while her dragon ultimate lasts. */
  dragonSkills?: [SkillDef, SkillDef];
  /** Buy Now, Pay Later (Rex): may buy with any gold above 0 and go into debt; interest is charged when the fight starts (game/run.ts). */
  debt?: boolean;
  /** Seeds (Burdock): each shop slot has this chance to offer a seed instead of an item. */
  seeds?: { chance: number };
  /** Starting bag id (default 'backpack', 4x3). */
  startBag?: string;
  /** Items you start a run with. */
  starter: string[];
}

export const PRICE: Record<Rarity, number> = { Common: 3, Rare: 6, Epic: 10, Legendary: 15 };
/** Seeds are cheaper than items of their rarity (Roger, Dec 8); a Legendary seed costs what any Legendary does. */
export const SEED_PRICE: Record<Rarity, number> = { Common: 2, Rare: 4, Epic: 7, Legendary: 15 };
export const RARITY_MIN_ROUND: Record<Rarity, number> = { Common: 1, Rare: 3, Epic: 6, Legendary: 9 };
