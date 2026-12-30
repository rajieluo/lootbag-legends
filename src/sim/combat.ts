import { ITEM_BY_ID, CHAMPIONS, baseId, copiesOf, priceOf, sellValue, isConsumable, type ItemDef, type ChampionDef, type SkillDef, type PlantDef, type Stats } from '../data';
import { neighbours, areAdjacent, size, BOARD_W, BOARD_H, type Board, type Placed, type Upgrade } from '../game/grid';
import { Rng } from './rng';
import { PORTABLE, type FightMath } from './pmath';

/** Max random turn (radians) when a ball bounces off a wall. */
export const WALL_JITTER = 0.35;
export const TICK = 0.05; // seconds
/** Hair Clone: an enemy skill or ultimate pops clones within this much of the line from the caster to the Great Sage. */
const CLONE_POP_REACH = 40;
/** Arena size in arena units. Champions bounce around inside it. */
export const ARENA = { w: 600, h: 600 };
export const MAX_TIME = 60;
/** Every champion gains this much armor and magic resist each round after the first (keeps late fights from ending too fast). */
export const DEFENSE_PER_ROUND = 3;
export const FATIGUE_START = 30;
export const BASE_CRIT_MULT = 1.75;
/** Attack speed cap, in basic attacks per second. */
export const MAX_ATTACKS_PER_SEC = 2.5;
/** Cooldown (s) on Fallen King's Edge's current-HP damage. */
export const HP_ON_HIT_CD = 1;
/** Blade Recall's slash still lands if the enemy is within the ult's range + this when the last blade gets back. */
export const RECALL_SLASH_LEEWAY = 80;
/** Searra's fire grid: the arena is split into square cells this many units wide; each is on fire or not. */
export const FIRE_CELL = 25;
export const FIRE_COLS = ARENA.w / FIRE_CELL;
export const FIRE_ROWS = ARENA.h / FIRE_CELL;
/** Snare+ (Hektor): how long the tug toward the centre lasts each time the enemy enters the field. */
export const FIELD_PULL_TIME = 0.5;
/** Most extra physical damage giant slayer can give. */
export const GIANT_SLAYER_CAP = 0.5;
/** Haste above this counts half, so stacking lots of haste gives less and less. */
export const HASTE_SOFT_CAP = 40;
/** Haste after the soft cap: full value up to HASTE_SOFT_CAP, half value beyond it. */
export const effectiveHaste = (haste: number) => {
  const h = Math.max(0, haste);
  return h <= HASTE_SOFT_CAP ? h : HASTE_SOFT_CAP + (h - HASTE_SOFT_CAP) / 2;
};
/** Haste with a soft cap: cooldown multiplier for a haste value. 25 haste = 0.8x, 40 = 0.71x, 100 haste = 0.59x. */
export const hasteMult = (haste: number) => 100 / (100 + effectiveHaste(haste));

export interface FighterInput {
  name: string;
  championId: string;
  round: number;
  board: Board;
  /** Gauntlet boons for arriving at a boss with lives to spare: a starting shield (share of max HP), ult charge (share) and a damage bonus. */
  boons?: Boons;
}

export interface Boons { shield?: number; ult?: number; damage?: number }

export type Side = 0 | 1;

/** uid is the item that caused the event, or -1 for the champion itself. */
export type BattleEvent =
  | { t: number; kind: 'hit'; side: Side; uid: number; amount: number; blocked: number; crit: boolean; magic: boolean; skill?: string }
  | { t: number; kind: 'cast'; side: Side; skill: string; slot: 0 | 1; dragon?: boolean }
  | { t: number; kind: 'heal'; side: Side; uid: number; amount: number; lifesteal?: boolean }
  | { t: number; kind: 'armor'; side: Side; uid: number; amount: number; stat?: 'armor' | 'mr' | 'dr' }
  | { t: number; kind: 'shield'; side: Side; uid: number; amount: number }
  | { t: number; kind: 'thorns'; side: Side; amount: number }
  | { t: number; kind: 'stun'; side: Side; uid: number; duration: number }
  | { t: number; kind: 'taunt'; side: Side; duration: number }
  | { t: number; kind: 'slow'; side: Side; duration: number }
  | { t: number; kind: 'ult'; side: Side; amount: number }
  | { t: number; kind: 'revive'; side: Side; uid: number; amount: number }
  | { t: number; kind: 'stasis'; side: Side; uid: number; duration: number }
  | { t: number; kind: 'veil'; side: Side; duration: number }
  | { t: number; kind: 'knock'; side: Side }
  /** Growth (Pebble): side now has `stacks` stacks and body radius `radius`. */
  | { t: number; kind: 'grow'; side: Side; stacks: number; radius: number; hp: number }
  /** A spell shield blocked a hit on `side`; `by` = the burn that popped it (Fire Wall, Burning Ground), if it was one. */
  | { t: number; kind: 'block'; side: Side; by?: string }
  /** Stonewall (Pebble): `side` dropped boulder `id` at x, y with radius r (arena units). */
  | { t: number; kind: 'rock'; side: Side; id: number; x: number; y: number; r: number }
  /** A projectile hit `side`'s boulder `id` and was stopped; `left` more hits before it crumbles. */
  | { t: number; kind: 'rockBlock'; side: Side; id: number; x: number; y: number; left: number }
  /** `side`'s boulder `id` is gone: crumbled from hits (`broke`) or its time ran out. */
  | { t: number; kind: 'rockGone'; side: Side; id: number; x: number; y: number; broke: boolean }
  /** Trapper's Snarebow: `side` laid snare trap `id` at x, y (radius r); it went off (`sprung`) or ran out. */
  | { t: number; kind: 'trap'; side: Side; id: number; x: number; y: number; r: number }
  | { t: number; kind: 'trapGone'; side: Side; id: number; sprung: boolean }
  /** `side`'s trap snared the enemy for `duration` s. */
  | { t: number; kind: 'snare'; side: Side; duration: number }
  /** Berserker's Heart: `side` went Berserk (+amp damage, 0 = it ended). */
  | { t: number; kind: 'berserk'; side: Side; as: number; duration: number }
  /** Nightfall Kris: `side`'s ultimate reset skill `slot`. */
  | { t: number; kind: 'reset'; side: Side; slot: 0 | 1 }
  /** Fizzwick: `side` dropped trap `id` (a Blast Mine or a Tar Pot puddle) at x, y, radius r. */
  | { t: number; kind: 'mine'; side: Side; id: number; x: number; y: number; r: number; look: 'mine' | 'tar' }
  /** `side`'s trap `id` is gone: the enemy set it off (`boom`), the ultimate blew it (`big`), or a newer one popped it (`pop`). */
  | { t: number; kind: 'mineGone'; side: Side; id: number; x: number; y: number; look: 'mine' | 'tar'; how: 'boom' | 'big' | 'pop' }
  /** My Best Weapon (Varrie): `side` swung `weapon` (item id, null = fists) reaching `reach` past its body's edge. */
  | { t: number; kind: 'swing'; side: Side; weapon: string | null; reach: number; counter?: boolean }
  /** Blade Step (Varrie): `side` charges (for `dur` s) from (x0, y0) to (x1, y1). */
  | { t: number; kind: 'dash'; side: Side; x0: number; y0: number; x1: number; y1: number; dur: number }
  /** Gauntlet boss `side` hit its HP threshold and changed (enraged, took flight...); `fly` = can't be hit for that many seconds. */
  | { t: number; kind: 'phase'; side: Side; name: string; fly?: number }
  /** Clockwork Colossus: an armor plate fell off; `left` remain. */
  | { t: number; kind: 'plate'; side: Side; left: number }
  /** Morwen's phylactery (owned by `side`) was smashed at x, y. */
  | { t: number; kind: 'phylGone'; side: Side; x: number; y: number }
  /** A Vyraxis fireball from `side` landed at x, y (blast radius r). */
  | { t: number; kind: 'fireball'; side: Side; x: number; y: number; r: number }
  /** Doom Laser (Hektor): `side` fired a beam from (x0, y0) to (x1, y1); `wall` = it left a fire wall. */
  | { t: number; kind: 'beam'; side: Side; x0: number; y0: number; x1: number; y1: number; wall: boolean }
  /** Orbital Laser (Hektor): `side`'s beam struck x, y (radius r); `hit` = it caught the enemy. */
  | { t: number; kind: 'orbital'; side: Side; x: number; y: number; r: number; hit: boolean }
  /** Scorch (Searra): these cells (index = col + row × FIRE_COLS) of `side`'s fire grid caught fire; they burn until the fight ends. */
  | { t: number; kind: 'fire'; side: Side; cells: number[] }
  /** Demo and Close (Rex): `side` threw item `item` (uid `uid`, null = a coin purse), worth `gold` when sold. */
  | { t: number; kind: 'demo'; side: Side; item: string | null; uid: number; gold: number }
  /** `side` executed the marked enemy, taking its last `amount` HP. */
  | { t: number; kind: 'execute'; side: Side; amount: number }
  /** Leechvine (Burdock): `side`'s vine holds the enemy for `duration` s. */
  | { t: number; kind: 'leech'; side: Side; duration: number }
  /** Photosynthesis (Burdock): `side`'s plant `plant` (item uid `uid`) at x, y fired its active. */
  | { t: number; kind: 'bloom'; side: Side; uid: number; plant: string; x: number; y: number }
  /** Hair Clone / Thousand Hairs (the Great Sage): `side` dropped clone `id` at x, y (radius r); `temp` = an ultimate clone that fades. */
  | { t: number; kind: 'clone'; side: Side; id: number; x: number; y: number; r: number; temp: boolean }
  /** An enemy shot or swing hit `side`'s clone `id` for `amount`; `left` = its HP share left (0 to 1). */
  | { t: number; kind: 'cloneHit'; side: Side; id: number; x: number; y: number; amount: number; left: number }
  /** `side`'s clone `id` is gone: destroyed (`broke`), replaced by a newer one, or faded (ultimate clones). */
  | { t: number; kind: 'cloneGone'; side: Side; id: number; x: number; y: number; broke: boolean }
  /** Ruyi Thrust / Thousand Hairs: a staff shot out from (x0, y0) toward (x1, y1) (a clone's, or the Great Sage's own). */
  /** Seventy-Two Changes: `side` now attacks `as` faster in total for the rest of the fight (`duration`: how long the effect shows). */
  | { t: number; kind: 'buff'; side: Side; as: number; duration: number }
  | { t: number; kind: 'thrust'; side: Side; x0: number; y0: number; x1: number; y1: number }
  /**
   * Bolt (Tilly's clockwork dog) at x, y: ran out on Fetch! (`fetch`), was called home (`recall`) and got back (`home`),
   * shook out Rattle (`rattle`), burst on Overwind (`burst`), Tilly picked up a part (`part`), or he rebuilt (`rebuilt`).
   */
  | { t: number; kind: 'bolt'; side: Side; what: 'fetch' | 'recall' | 'home' | 'rattle' | 'burst' | 'part' | 'rebuilt'; x: number; y: number }
  | { t: number; kind: 'fatigue'; amount: number };

/** Projectile kinds in snapshots: 0 basic attack, 1 skill, 2 ultimate, 3 empowered/special, 4 telephone, 5 skateboard, 6 thrown item (Rex), 7 thorn (Burdock's plants). */
export type ProjKind = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface Snapshot {
  t: number;
  hp: [number, number];
  maxHp: [number, number];
  armor: [number, number];
  mr: [number, number];
  shield: [number, number];
  mana: [number, number];
  pos: [[number, number], [number, number]];
  /** Skill cooldowns left, per side. */
  cd: [[number, number], [number, number]];
  /** Ultimate charge, 0 to 1. */
  ult: [number, number];
  /** Body radius per side (changes when a champion grows). */
  size: [number, number];
  /** Projectiles in flight: x, y, owner side, kind (0 basic attack, 1 skill, 2 ultimate). */
  proj: [number, number, Side, ProjKind][];
  /** Demo and Close's dollar mark on each fighter: the HP share it is executed at (left out when neither is marked). */
  mark?: [number, number];
  /** Boulders on the field (Stonewall): x, y, radius, owner side, hits left before it crumbles. */
  rocks?: [number, number, number, Side, number][];
  /** Snare traps (Trapper's Snarebow): x, y, radius, owner. */
  traps?: [number, number, number, Side][];
  /** Fizzwick's traps: x, y, radius, owner, armed (1) or not yet (0), look (0 mine, 1 tar, 2 bouncing mine). */
  mines?: [number, number, number, Side, 0 | 1, 0 | 1 | 2][];
  /** Tar Pot stacks on each fighter not yet lit by a mine (left out when both are 0). */
  oil?: [number, number];
  /** Tar burn on each fighter: % of max HP per second from every lit set still burning (left out when neither burns). */
  tarFire?: [number, number];
  /** Spinning Galaxy stars (Starcaller's Galaxy): x, y, owner. */
  stars?: [number, number, Side][];
  /** Varrie's blades: x, y, owner, flying back (1) or stuck in the ground (0), id (stable, for drawing). */
  blades?: [number, number, Side, 0 | 1, number][];
  /** Morwen's phylactery while it stands: x, y, radius, owner. */
  phyl?: [number, number, number, Side][];
  /** Fireball target circles (0, still falling) and burning ground (1): x, y, radius, owner, landed. */
  zones?: [number, number, number, Side, 0 | 1][];
  /** Summoned minions (Morwen's skeleton): x, y, radius, owner. */
  minions?: [number, number, number, Side][];
  /**
   * Hektor's zones. beams: x0, y0, x1, y1, owner, 0 = warning line / 1 = firing. walls: fire walls x0, y0, x1, y1, owner.
   * fields: Runic Snares x, y, r, owner. pools: fire pools x, y, r, owner. reticles: Orbital Laser circles x, y, r, owner, share of the countdown gone (0 to 1).
   */
  doom?: {
    beams?: [number, number, number, number, Side, 0 | 1][];
    walls?: [number, number, number, number, Side][];
    fields?: [number, number, number, Side][];
    pools?: [number, number, number, Side][];
    reticles?: [number, number, number, Side, number][];
  };
  /**
   * Searra: lit cells in each side's fire grid (changes whenever more catches fire; the cells come from 'fire' events),
   * burn stacks on each fighter from the enemy's fire, dragon form per side, and Flame Waves rolling (x0, y0, x1, y1, owner).
   */
  scorch?: { cells: [number, number]; burn: [number, number]; dragon: [0 | 1, 0 | 1]; waves?: [number, number, number, number, Side][] };
  /** Poison stacks on each fighter from the enemy's Sporecap (left out when both are 0). */
  spores?: [number, number];
  /**
   * Bolt (Tilly's clockwork dog): x, y, owner, state (0 circling her, 1 parked, 2 running).
   * parts: his scattered parts after Overwind (x, y, owner); rebuild: seconds until he is back, per side (0 = not rebuilding).
   */
  pets?: [number, number, Side, 0 | 1 | 2][];
  parts?: [number, number, Side][];
  rebuild?: [number, number];
  /** Orbiting weapon angle per side in radians, ever increasing (null for champions without one). */
  wpn?: [number | null, number | null];
  /** The Great Sage's clones: x, y, radius, owner, HP share left (0 to 1), staff angle, id, ultimate clone (1) or not (0). */
  clones?: [number, number, number, Side, number, number, number, 0 | 1][];
}

/** Exact per-fighter totals for the end-of-fight review (not rounded tick by tick). */
export interface FightTotals {
  /** Damage this fighter landed on the enemy after the enemy's armor / magic resist (shielded damage included). */
  dealt: { auto: number; skill: number; ult: number; thorns: number; physical: number; magic: number };
  /** Damage this fighter's own armor / magic resist stopped. */
  mitigated: number;
  /** Damage blocked while invulnerable. */
  invulnerable: number;
  /** Damage soaked by this fighter's shields. */
  absorbed: number;
  /** Damage this fighter took to HP or shield, by source. */
  taken: { enemy: number; fatigue: number };
  /** HP restored, by source: `abilities` = champion skills, passives, ultimates and plants; `items` = potions. */
  healed: { regen: number; lifesteal: number; abilities: number; items: number; revive: number };
  shieldGained: number;
}

export interface BattleResult {
  winner: Side;
  duration: number;
  events: BattleEvent[];
  snapshots: Snapshot[];
  totals: [FightTotals, FightTotals];
}

const emptyTotals = (): FightTotals => ({
  dealt: { auto: 0, skill: 0, ult: 0, thorns: 0, physical: 0, magic: 0 },
  mitigated: 0,
  invulnerable: 0,
  absorbed: 0,
  taken: { enemy: 0, fatigue: 0 },
  healed: { regen: 0, lifesteal: 0, abilities: 0, items: 0, revive: 0 },
  shieldGained: 0,
});

interface ItemRt {
  p: Placed;
  def: ItemDef;
  cd: number;
  /** Armor/MR multiplier: champion passive plus neighbour bonuses. */
  armorMult: number;
  used: boolean;
  /** Plants: multiplier on the passive (1 + boosts from booster plants). */
  power: number;
}

/** A grown plant standing in the arena. */
interface PlantRt { it: ItemRt; plant: PlantDef; x: number; y: number; nextAt: number }

/**
 * Where a plant stands in the arena: its backpack cell mapped onto the floor (side 1's garden is turned half a circle,
 * like its start corner). Plants never block or collide with anyone.
 */
export function plantSpot(p: Pick<Placed, 'x' | 'y'>, side: Side): [number, number] {
  const m = 55;
  const x = m + ((p.x + 0.5) / BOARD_W) * (ARENA.w - 2 * m), y = m + ((p.y + 0.5) / BOARD_H) * (ARENA.h - 2 * m);
  return side === 0 ? [Math.round(x), Math.round(y)] : [Math.round(ARENA.w - x), Math.round(ARENA.h - y)];
}

/** Final champion stats after items. */
export interface FighterStats {
  maxHp: number;
  ad: number;
  ap: number;
  as: number; // bonus attack speed
  armor: number;
  mr: number;
  crit: number;
  critMult: number;
  /** Crit damage for skills and the ultimate: the higher of critMult and a skillCritMult item (Frostwaltz Fan, which drops to 1.5x without another ability crit item). */
  skillCritMult: number;
  lifesteal: number;
  regen: number;
  thorns: number;
  startMana: number;
  manaRegen: number;
  /** Haste: skill cooldowns × 100 / (100 + haste). */
  haste: number;
  /** Skills and ultimate can crit. Only items with skillCrit (Boundless Edge, Boundless Orb, Frostwaltz Fan) turn this on. */
  skillCrit: boolean;
  /** Basic attacks roll crit chance. Frostwaltz Fan (critToSkills) turns this off and moves crits to skills. */
  autoCrit: boolean;
  /** Varrie: the strongest Weapon in the bag (My Best Weapon swings it), and how far the swing reaches. */
  weapon?: { id: string; ad: number; ap: number; crit: number; lifesteal: number; cells: number } | null;
  swingReach?: number;
}

interface FighterRt extends FighterStats {
  champ: ChampionDef;
  /** Current body radius and move speed (Growth changes them mid-fight). */
  radius: number;
  speed: number;
  /** Growth stacks, and the max HP / AD they are measured from. */
  growth: number;
  /** Extra body size from ultimates (Pebble's Landslide), as a share of base radius, on top of Growth. */
  ultSize: number;
  growBaseHp: number;
  growBaseAd: number;
  /** Items: extra HP per Growth stack (multiplier), and stacks at the start of battle. */
  growthHpMult: number;
  /** Most Growth stacks this fight (rises with the round). */
  growthCap: number;
  startGrowth: number;
  knockUntil: number;
  /** Orbiting weapon (Brakka): its angle, and the angle at its last hit per end (one hit per end per pass). */
  wpnAngle: number;
  wpnHitAt: [number, number];
  knockSpeed: number;
  knockDur: number;
  ultBoltsLeft: number;
  nextUltBolt: number;
  /** Mana spent on skills since the ultimate last fired. */
  ultCharge: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  shield: number;
  mana: number;
  attackCd: number;
  nextSkill: 0 | 1;
  skillCd: [number, number];
  rampStacks: number;
  rampAs: { perAttack: number; max: number } | null;
  attackStun: number;
  overhealCap: number;
  overhealGiven: number;
  hasteAs: number;
  hasteUntil: number;
  slowPct: number;
  slowUntil: number;
  stunUntil: number;
  /** Taunted until this time (Brakka's ultimate). */
  tauntUntil: number;
  /** Stun that landed during a taunt: it waits and applies when the taunt ends (taunt takes priority). */
  pendingStun: number;
  /** Ultimate Thorns (Brakka) and how much, until this time. */
  ultThornsUntil: number;
  ultThorns: number;
  ultUsed: boolean;
  magicAmp: number;
  echo: { base: number; ap: number } | null;
  burn: { pctMaxHp: number; duration: number } | null;
  magicPen: number;
  armorPen: number;
  chillAura: number;
  spellShieldCd: number;
  spellShieldReadyAt: number;
  /** Burn on this fighter: until when, share of max HP per second, damage not yet reported. */
  burnUntil: number;
  burnPct: number;
  burnAcc: { amount: number; blocked: number };
  execute: { threshold: number; bonus: number } | null;
  revive: ItemRt | null;
  stasis: ItemRt | null;
  stasisUntil: number;
  /** Invulnerable from an item (stasis), not from Kesh's Veil. Fizzwick's traps still hit a Veiled enemy (Roger). */
  itemStasisUntil: number;
  /** Untargetable (Kesh's Veil) until this time: the enemy holds its attacks and skills. */
  veilUntil: number;
  items: ItemRt[];
  /** Basic attacks fired (Wren's Bullseye) and landed (Leviathan Slayer). */
  autosFired: number;
  autosLanded: number;
  /** Quickdraw-style self haste from a skill. */
  skillHasteAs: number;
  skillHasteUntil: number;
  /** Seventy-Two Changes: attack speed stacks gained this fight (each permanent). */
  changesStacks: number;
  splitShot: number;
  nthHit: { every: number; base: number; ad: number } | null;
  currentHpOnHit: number;
  /** War Hammer / Colossus Maul: Crushing Blow (strongest one), and when it last fired. */
  crushingBlow: { maxHpPct: number; stun: number; cooldown: number } | null;
  crushingAt: number;
  /** Last time the current-HP on-hit bonus applied (it has a short cooldown so fast attackers don't multiply it). */
  hpOnHitAt: number;
  giantSlayer: number;
  /** Legendaries (Unique, strongest copy applies). Starcaller's Galaxy: the ultimate lays a ring of spinning stars. */
  starTrap: { stars: number; ring: number; starR: number; revs: number; duration: number; startCharge: number; creep?: number } | null;
  /** Berserker's Heart: the Berserk effect, how much armor/MR it took away, its damage bonus and when it ends. */
  berserk: { share: number; asPer: number; duration: number } | null;
  berserkLost: [number, number];
  berserkAs: number;
  berserkUntil: number;
  /** Worldspine Core: boulders the ultimate drops. */
  ultRocks: number;
  rockBuff: { base: number; maxHp: number } | null;
  /** Trapper's Snarebow: trap left by a dash skill. */
  snareTrap: { radius: number; root: number; duration: number; qBonus: number } | null;
  /** A trap went off: the next basic attack that lands deals this much more damage. */
  /** Trapper's Snarebow: the next first-skill cast is empowered (unlimited range, bonus damage). */
  snareQ: boolean;
  /** Can't move (snared) until this time; can still attack and cast. */
  rootUntil: number;
  /** Nightfall Kris: the ultimate resets both skills; this slot is cast next. */
  ultResetSkill: 0 | 1 | null;
  /** Golden Circlet: clone cap across Hair Clone and Thousand Hairs clones, which no longer fade (null = no Circlet). */
  circletCap: number | null;
  /** Nightfall Kris: the next cast of this skill slot costs no mana. */
  freeSkill: 0 | 1 | null;
  /** Tar Pot on this fighter: moves this much slower until moveSlowUntil, and its next mine hit takes mineAmp more damage. */
  moveSlowPct: number;
  moveSlowUntil: number;
  mineAmp: number;
  /** Tar Pot burn on this fighter: unlit stacks wait for a mine hit; each lit set burns pct of max HP per second until its own `until`. */
  tarStacks: number;
  tarBurn: { pctMaxHp: number; duration: number } | null;
  tarBurns: { pct: number; until: number }[];
  tarBurnAcc: number;
  /** Blast Powder Barrel (Fizzwick legendary): the ultimate's mines bounce around and blast the enemy away. */
  bouncingMines: { speed: number; knock: { speed: number; duration: number } } | null;
  /** Blade Recall: blades are flying back; the slash lands when the last one arrives. */
  recalling: boolean;
  /** Blade Step: charging straight ahead until `until` (ignores the enemy's body), dropping blades along the way. */
  /** Dragonborn (Searra) uses it too: `trail` sets the ground on fire along the path, `stop` ends the charge at the enemy. */
  charge: { until: number; vx: number; vy: number; land: (t: number) => void; hit: boolean; lastX: number; lastY: number; every: number; trail?: number; stop?: boolean; drive?: boolean; carrying?: boolean; foeV?: [number, number]; home?: { speed: number; distance: number; travelled: number; giveUp: number } } | null;
  /** Blade Step: bonus armor and magic resist (already added to armor/mr) and when it comes off. */
  chargeReduce: { amount: number; until: number } | null;
  /** Hundredfold Scabbard (Varrie legendary): more blades allowed, and My Best Weapon drops extra. */
  bladeSheath: { max: number; swing: number; slash?: number } | null;
  /** Gauntlet bosses: the HP phase has happened; armor plates left; orbit spin multiplier; fire rain and when the next fireball drops; revive used. */
  phaseDone: boolean;
  bossPlates: number;
  orbitMult: number;
  fireRain: NonNullable<NonNullable<ChampionDef['boss']>['phase']>['fireRain'] | null;
  nextFire: number;
  phylUsed: boolean;
  boonDamage: number;
  swapDamage: boolean;
  /** Hektor: upgrades taken this run (from the board). */
  up: Set<Upgrade>;
  /** Runic Snare: the next basic attack that lands deals this much more. */
  /** Runic Snare: the next basic attack that lands adds this skill hit (Roger: skill damage with an AP ratio). */
  fieldShot: { base: number; ap: number } | null;
  /** Doomsday Array: Orbital Laser leaves burning ground. */
  /** Doomsday Array: Orbital Laser strikes at once (no countdown, no wait for a Runic Snare). */
  instantOrbital: boolean;
  /** Spare Parts Kit (Tilly): Overwind's part count and mana per pickup. */
  spareParts: { parts: number; mana: number; shield?: boolean } | null;
  /** Orbital Laser: the target circle while it counts down. */
  orbital: { x: number; y: number; start: number; lockAt: number; r: number } | null;
  /** Orbital Laser: holding a full charge for the next Runic Snare until this time (-1 = not holding). */
  orbitalHoldUntil: number;
  /** Burdock: grown plants in the arena. */
  plants: PlantRt[];
  /** Charge the ultimate needs this fight (the champion's, less any plant discount). */
  ultCost: number;
  /** Leechvine: the vine holding the enemy (damage per tick, share healed). */
  leech: { until: number; next: number; every: number; per: number; heal: number; pull: number; name: string; magic: boolean } | null;
  /** Snarevine: extra Leechvine time. */
  pullBonus: number;
  /** Sporecap poison (magic) on this fighter: when each stack runs out, and the damage per second of one stack. */
  spores: number[];
  sporeDps: number;
  sporeAcc: number;
  /** Searra: in dragon form until this time (-1 = not). */
  dragonUntil: number;
  /** Bite (dragon A1): the next basic attack that lands is a bite. */
  biteReady: NonNullable<SkillDef['bite']> | null;
  /** Second burn stack from the breath, until this time. Both stacks burn only while this fighter stands in the enemy's fire. */
  fireUntil2: number;
  /** Cleave knockback: slamming into a wall before the shove ends stuns for this long. */
  wallStun: number;
  /** Legendary (Searra): a pin casts the dragon A2 at once. */
  pinCleave: boolean;
  /** Rex's Legendary: the next basic attack after a skill or ultimate deals pitchAmp times its damage. */
  pitchAmp: number;
  pitchReady: boolean;
  /** Demo and Close's mark on this fighter: executed at or below this share of max HP (0 = not marked). */
  markThr: number;
  /** Tilly: Bolt, her clockwork dog (null for everyone else). */
  pet: PetRt | null;
}

/** Bolt's body radius (arena units); he is never targeted and never collides. */
export const PET_R = 14;
/** How close Tilly must come to one of Bolt's parts to pick it up (past her own edge). */
export const PART_REACH = 34;

/** Bolt's state in a fight. */
interface PetRt {
  x: number;
  y: number;
  /** Angle around Tilly while he circles her. */
  ang: number;
  mode: 'orbit' | 'park' | 'run' | 'broken';
  /** When he last parked at his Fetch! spot (he runs home on his own a while later). */
  parkedAt: number;
  /** When Rattle last went off (Overwind waits a beat after it). */
  rattledAt: number;
  /** Next time his circling can nip the enemy. */
  nipAt: number;
  /** Where a run is headed: a fixed spot (Fetch!) or back home to Tilly. */
  run: {
    to: 'spot' | 'home';
    x: number;
    y: number;
    speed: number;
    /** Fetch!: the skill's landing, the knock aside, and whether it has hit the enemy yet. */
    fetch?: { land: (t: number) => void; knock: { speed: number; duration: number }; past: number; hit: boolean };
    /** Called home: the shield he brings. */
    shield?: number;
  } | null;
  /** Where Fetch! left him, or null when he belongs at Tilly's side. */
  spot: { x: number; y: number } | null;
  rebuildAt: number;
  parts: { x: number; y: number }[];
}

/** Varrie's My Best Weapon weapon: the Weapon in the bag with the highest shop price; ties go to more AD. */
export function strongestWeapon(board: Board): ItemDef | null {
  const ws = board.items.map((p) => ITEM_BY_ID[p.defId]).filter((d) => d?.tags.includes('Weapon'));
  ws.sort((a, b) => priceOf(b.id) - priceOf(a.id) || (b.stats?.ad ?? 0) - (a.stats?.ad ?? 0) || (b.stats?.ap ?? 0) - (a.stats?.ap ?? 0) || a.id.localeCompare(b.id));
  return ws[0] ?? null;
}

/** Champion stats for a board, before the fight starts. Also used by the shop to show totals. */
export function computeStats(championId: string, round: number, board: Board): FighterStats {
  return buildFighter({ name: '', championId, round, board });
}

function buildFighter(f: FighterInput): FighterRt {
  const champ = CHAMPIONS[f.championId];
  // Unique items (Wizard's Overhat): only the first copy counts; extra copies add no stats or effects.
  const seenUnique = new Set<string>();
  // Where only one copy counts, the biggest stack does.
  const placed = f.board.items.some((p) => copiesOf(p.defId) > 1) ? [...f.board.items].sort((a, b) => copiesOf(b.defId) - copiesOf(a.defId)) : f.board.items;
  const items: ItemRt[] = placed
    .filter((p) => !ITEM_BY_ID[p.defId]?.unique || (!seenUnique.has(baseId(p.defId)) && !!seenUnique.add(baseId(p.defId))))
    .map((p) => ({ p, def: ITEM_BY_ID[p.defId], cd: 0, armorMult: champ.armorMult, used: false, power: 1 }));
  // Plants: booster plants (Mirror Orchid, Worldtree Sapling) strengthen the passives of other plants; boosters are never boosted.
  for (const it of items) {
    const pl = it.def.plant;
    if (!pl || pl.boostAdjacent || pl.boostAll) continue;
    const near = neighbours(f.board, it.p).map((q) => ITEM_BY_ID[q.defId]?.plant?.boostAdjacent ?? 0);
    it.power = 1 + near.reduce((a, b) => a + b, 0) + Math.max(0, ...items.map((o) => o.def.plant?.boostAll ?? 0));
  }
  const st: FighterStats = {
    maxHp: champ.baseHp + champ.hpPerRound * (f.round - 1),
    ad: champ.baseAd,
    ap: 0,
    as: 0,
    armor: champ.baseArmor + DEFENSE_PER_ROUND * (f.round - 1),
    mr: champ.baseMr + DEFENSE_PER_ROUND * (f.round - 1),
    crit: 0,
    critMult: BASE_CRIT_MULT,
    skillCritMult: BASE_CRIT_MULT,
    lifesteal: 0,
    regen: 0,
    thorns: 0,
    startMana: champ.mana.start,
    manaRegen: champ.mana.regen,
    haste: 0,
    skillCrit: false,
    autoCrit: true,
  };
  // Neighbour effects are worked out once at the start of battle.
  for (const it of items) {
    for (const n of neighbours(f.board, it.p).map((q) => ITEM_BY_ID[q.defId])) {
      const tags = it.def.tags;
      if (tags.includes('Weapon')) {
        st.ad += n.adjWeaponAd ?? 0;
        st.as += n.adjWeaponAs ?? 0;
        st.lifesteal += n.adjWeaponLifesteal ?? 0;
      }
      if (tags.includes('Magic')) st.ap += n.adjMagicAp ?? 0;
      if (tags.includes('Armor')) it.armorMult += n.adjArmorPct ?? 0;
    }
  }
  // Unique: the HP bonus for non-Growth champions (Mountainheart's +50) counts once, whichever Mountainheart(s) you carry.
  if (!champ.growth) st.maxHp += Math.max(0, ...items.map((i) => i.def.noGrowthHp ?? 0));
  for (const it of items) {
    let s = it.def.stats ?? {};
    if (it.power !== 1) s = Object.fromEntries(Object.entries(s).map(([k, v]) => [k, (v as number) * it.power])) as Stats;
    st.maxHp += Math.round(s.hp ?? 0);
    st.ad += s.ad ?? 0;
    st.ap += (s.ap ?? 0) * (champ.apMult ?? 1);
    st.as += s.as ?? 0;
    st.armor += Math.round((s.armor ?? 0) * it.armorMult);
    st.mr += Math.round((s.mr ?? 0) * it.armorMult);
    st.crit += s.crit ?? 0;
    st.lifesteal += s.lifesteal ?? 0;
    st.regen += s.regen ?? 0;
    st.thorns += s.thorns ?? 0;
    st.startMana += s.mana ?? 0;
    st.manaRegen += s.manaRegen ?? 0;
    st.haste += s.haste ?? 0;
    if (it.def.critMult) st.critMult = Math.max(st.critMult, it.def.critMult);
    if (it.def.skillCrit) st.skillCrit = true;
    if (it.def.critToSkills) st.autoCrit = false;
    if (it.def.skillCritMult) st.skillCritMult = Math.max(st.skillCritMult, it.def.skillCritMult);
  }
  // Skill and ult crits use the best crit damage available (Specter Waltz's 2x applies to them too).
  st.skillCritMult = Math.max(st.skillCritMult, st.critMult);
  // Frostwaltz Fan without a different ability crit item (Boundless Orb, Boundless Edge): lower crit damage, even with Specter Waltz.
  const abilityCrit = items.filter((i) => i.def.skillCrit);
  const alone = abilityCrit[0]?.def.skillCritMultAlone;
  if (alone && abilityCrit.every((i) => baseId(i.def.id) === baseId(abilityCrit[0].def.id))) st.skillCritMult = alone;
  st.ap = Math.round(st.ap);
  // Arsenal (Varrie): AD for each different Weapon in the bag.
  if (champ.arsenal) {
    const kinds = new Set(items.filter((i) => i.def.tags.includes('Weapon')).map((i) => baseId(i.def.id))).size;
    st.ad += champ.arsenal.adPer * Math.min(champ.arsenal.max ?? Infinity, kinds);
  }
  // Clockwork Colossus: armor plates (they fall off during the fight).
  if (champ.boss?.plates) {
    st.armor += champ.boss.plates.armor;
    st.mr += champ.boss.plates.mr;
  }
  // Bloodrose: a share more attack damage.
  st.ad = Math.round(st.ad * (1 + items.reduce((a, i) => a + (i.def.plant?.adPct ?? 0) * i.power, 0)) * 10) / 10;
  // Caps: crit chance tops out at 100%.
  st.crit = Math.min(1, st.crit);
  const ramp = items.find((i) => i.def.rampAs)?.def.rampAs ?? null;
  const haste = items.map((i) => i.def.haste).filter((h) => h).sort((a, b) => b!.as - a!.as)[0];
  return {
    ...st,
    champ,
    radius: champ.body.radius,
    speed: champ.body.speed,
    growth: 0,
    ultSize: 0,
    growBaseHp: st.maxHp,
    growBaseAd: st.ad,
    growthCap: champ.growth ? Math.min(champ.growth.maxStacks, Math.floor(champ.growth.capStart + champ.growth.capPerRound * (f.round - 1))) : 0,
    // Unique: the per-stack HP bonus and the starting Growth of items that have one (old Mountainheart and v2) count once in
    // total, not once per kind (Roger, Dec 7); plain startGrowth items (Garnet Shard) still add up.
    growthHpMult: 1 + Math.max(0, ...items.map((i) => i.def.growthHp ?? 0)),
    startGrowth: Math.max(0, ...items.filter((i) => i.def.growthHp).map((i) => i.def.startGrowth ?? 0))
      + items.filter((i) => !i.def.growthHp).reduce((s, i) => s + (i.def.startGrowth ?? 0), 0),
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    hp: st.maxHp,
    shield: 0,
    mana: Math.min(champ.mana.max, st.startMana),
    attackCd: 1 / champ.attackSpeed,
    nextSkill: 0,
    skillCd: [0, 0],
    rampStacks: 0,
    rampAs: ramp,
    attackStun: Math.max(0, ...items.map((i) => i.def.attackStun ?? 0)),
    overhealCap: Math.max(0, ...items.map((i) => i.def.overhealShieldCap ?? 0)),
    overhealGiven: 0,
    hasteAs: haste?.as ?? 0,
    hasteUntil: haste?.duration ?? 0,
    slowPct: 0,
    slowUntil: -1,
    stunUntil: -1,
    tauntUntil: -1,
    pendingStun: 0,
    ultThornsUntil: -1,
    ultThorns: 0,
    ultUsed: false,
    magicAmp: items.reduce((s, i) => s + (i.def.magicAmp ?? 0), 0),
    echo: items.map((i) => i.def.skillEcho).find((e) => e) ?? null,
    burn: items.map((i) => i.def.skillBurn).find((e) => e) ?? null,
    chillAura: Math.min(0.4, items.reduce((s, i) => s + (i.def.chillAura ?? 0), 0)),
    magicPen: Math.min(0.8, items.reduce((s, i) => s + (i.def.magicPen ?? 0), 0)),
    // Unique (armor pen doesn't stack): highest applies.
    armorPen: Math.max(0, ...items.map((i) => i.def.armorPen ?? 0)),
    spellShieldCd: Math.min(Infinity, ...items.map((i) => i.def.spellShield?.cooldown ?? Infinity)),
    spellShieldReadyAt: 0,
    burnUntil: -1,
    burnPct: 0,
    burnAcc: { amount: 0, blocked: 0 },
    execute: items.map((i) => i.def.executeMagic).filter((e) => e).sort((a, b) => b!.bonus - a!.bonus)[0] ?? null,
    revive: items.find((i) => i.def.revive) ?? null,
    stasis: items.find((i) => i.def.stasis) ?? null,
    stasisUntil: -1,
    itemStasisUntil: -1,
    veilUntil: -1,
    knockUntil: -1,
    wpnAngle: 0,
    wpnHitAt: [-Infinity, -Infinity],
    knockSpeed: 0,
    knockDur: 1,
    ultBoltsLeft: 0,
    nextUltBolt: 0,
    // Starcaller's Galaxy: the ultimate starts part charged.
    ultCharge: champ.ult.charge * Math.max(0, ...items.map((i) => i.def.starTrap?.startCharge ?? 0)),
    items,
    autosFired: 0,
    autosLanded: 0,
    skillHasteAs: 0,
    skillHasteUntil: -1,
    changesStacks: 0,
    splitShot: Math.max(0, ...items.map((i) => i.def.splitShot ?? 0)),
    nthHit: items.map((i) => i.def.nthHit).filter((e) => e).sort((a, b) => b!.base - a!.base)[0] ?? null,
    currentHpOnHit: items.reduce((s, i) => s + (i.def.currentHpOnHit ?? 0), 0),
    crushingBlow: items.map((i) => i.def.crushingBlow).filter((c) => !!c).sort((a, b) => b!.maxHpPct - a!.maxHpPct || b!.stun - a!.stun)[0] ?? null,
    crushingAt: -Infinity,
    hpOnHitAt: -Infinity,
    giantSlayer: Math.max(0, ...items.map((i) => i.def.giantSlayer ?? 0)),
    // Legendaries are Unique: the strongest copy applies.
    starTrap: items.map((i) => i.def.starTrap).find((x) => !!x) ?? null,
    berserk: items.map((i) => i.def.berserk).filter((b) => !!b).sort((a, b) => b!.asPer - a!.asPer)[0] ?? null,
    berserkLost: [0, 0],
    berserkAs: 0,
    berserkUntil: -1,
    ultRocks: Math.max(0, ...items.map((i) => i.def.ultRocks ?? 0)),
    rockBuff: items.map((i) => i.def.rockBuff).find((b) => !!b) ?? null,
    snareTrap: items.map((i) => i.def.snareTrap).filter((b) => !!b).sort((a, b) => b!.root - a!.root)[0] ?? null,
    rootUntil: -1,
    snareQ: false,
    ultResetSkill: items.find((i) => i.def.ultResetSkill !== undefined)?.def.ultResetSkill ?? null,
    circletCap: items.find((i) => i.def.circlet)?.def.circlet?.maxClones ?? null,
    freeSkill: null,
    moveSlowPct: 0,
    moveSlowUntil: -1,
    mineAmp: 0,
    tarStacks: 0,
    tarBurn: null,
    tarBurns: [],
    tarBurnAcc: 0,
    bouncingMines: items.map((i) => i.def.bouncingMines).find((b) => !!b) ?? null,
    ...weaponOf(champ, f.board),
    recalling: false,
    charge: null,
    chargeReduce: null,
    bladeSheath: items.map((i) => i.def.bladeSheath).filter((b) => !!b).sort((a, b) => b!.max - a!.max)[0] ?? null,
    phaseDone: false,
    bossPlates: champ.boss?.plates?.count ?? 0,
    orbitMult: 1,
    fireRain: null,
    nextFire: Infinity,
    phylUsed: false,
    boonDamage: f.boons?.damage ?? 0,
    swapDamage: items.some((i) => i.def.swapDamage),
    up: new Set(champ.upgrades ? (f.board.upgrades ?? []).filter((u) => u === 'a1' || u === 'a2' || u === 'ult') : []),
    fieldShot: null,
    instantOrbital: items.some((i) => !!i.def.instantOrbital),
    spareParts: items.find((i) => i.def.spareParts)?.def.spareParts ?? null,
    orbital: null,
    orbitalHoldUntil: -1,
    dragonUntil: -1,
    biteReady: null,
    fireUntil2: -1,
    wallStun: 0,
    pinCleave: items.some((i) => !!i.def.pinCleave),
    pitchAmp: Math.max(0, ...items.map((i) => i.def.pitchAmp ?? 0)),
    pitchReady: false,
    markThr: 0,
    pet: champ.pet ? { x: 0, y: 0, ang: 0, parkedAt: 0, rattledAt: -99, nipAt: 0, mode: 'orbit', run: null, spot: null, rebuildAt: -1, parts: [] } : null,
    plants: [],
    // Worldtree Sapling: Photosynthesis needs less charge (Unique: the biggest cut applies).
    ultCost: champ.ult.charge * (1 - Math.max(0, ...items.map((i) => i.def.plant?.ultDiscount ?? 0))),
    leech: null,
    pullBonus: items.reduce((a, i) => a + (i.def.plant?.pullBonus ?? 0) * i.power, 0),
    spores: [],
    sporeDps: 0,
    sporeAcc: 0,
  };
}

function weaponOf(champ: ChampionDef, board: Board): { weapon: FighterStats['weapon']; swingReach: number } {
  const sw = champ.skills.find((k) => k.weaponSwing)?.weaponSwing;
  if (!sw) return { weapon: null, swingReach: 0 };
  const w = strongestWeapon(board);
  if (!w) return { weapon: null, swingReach: sw.reach };
  const { w: cw, h: ch } = size(w.id, 0);
  const cells = Math.max(cw, ch);
  const s = w.stats ?? {};
  return { weapon: { id: w.id, ad: s.ad ?? 0, ap: s.ap ?? 0, crit: s.crit ?? 0, lifesteal: s.lifesteal ?? 0, cells }, swingReach: sw.reach + sw.perCell * Math.max(0, Math.min(6, cells) - 2) };
}

/** Starcaller's Galaxy: inner corners of the star sit at this share of the outer points' distance. */
const GALAXY_INNER = 0.45;

const round1 = (n: number) => Math.round(n * 100) / 100;

/** Half-width of the banned starting heading zones (Roger: 15°). */
export const START_BAN = (15 * Math.PI) / 180;

/**
 * Which starting angle rule a fight uses. Fights are re-run for replays and daily leaderboard checks, so each keeps the
 * rule it was fought with (RoundRecord.startRule, dailyStartRule).
 * 1: melee never within START_BAN of horizontal; ranged (projectile autos) never within START_BAN of vertical.
 * 2 (Roger, Dec 22): also melee never within START_BAN of vertical, and ranged never within START_BAN of a diagonal.
 * 3 (Dec 26): the angles of rule 2, and the fight runs on portable maths (sim/pmath.ts), so every browser and the
 *   server get the same result.
 */
export type StartRule = 1 | 2 | 3;
export const START_RULE: StartRule = 3;
/** A stored or shared rule number; anything unknown is rule 1, what fights without one used. */
export const startRuleFrom = (v: unknown): StartRule => (Number(v) === 3 ? 3 : Number(v) === 2 ? 2 : 1);

/** The maths of the fight being simulated: the browser's own up to rule 2, portable from rule 3. */
let M: FightMath = Math;

/** Rule 2's allowed headings in degrees, [from, to]. */
const MELEE_ARCS = [[15, 75], [105, 165], [195, 255], [285, 345]];
const RANGED_ARCS = [[-30, 30], [60, 75], [105, 120], [150, 210], [240, 255], [285, 300]];

/** Starting heading in radians (screen axes, y down) from one roll `u` in [0, 1), uniform over the angles `rule` allows. */
export function startAngle(ranged: boolean, u: number, rule: StartRule = START_RULE): number {
  if (rule === 1) {
    const arc = Math.PI - 2 * START_BAN;
    const a = u * 2 * arc;
    const ang = a < arc ? START_BAN + a : Math.PI + START_BAN + (a - arc);
    return ranged ? ang + Math.PI / 2 : ang;
  }
  const arcs = ranged ? RANGED_ARCS : MELEE_ARCS;
  let left = u * arcs.reduce((sum, [from, to]) => sum + to - from, 0);
  for (const [from, to] of arcs) {
    if (left < to - from) return ((from + left) * Math.PI) / 180;
    left -= to - from;
  }
  return (arcs[arcs.length - 1][1] * Math.PI) / 180;
}

/** Lucky Coin: Rex never throws it, and each one in his bag raises Demo and Close's execute. */
export const LUCKY_COIN = 'lucky_coin';

/**
 * A heading within 90° of (ux, uy) with the most room to travel before a wall (up to `want` units), leaning toward (ux, uy).
 * Rex's Slide Deck uses it so a dash away from the enemy never rides straight into a wall.
 */
export function openHeading(f: { x: number; y: number; radius: number }, ux: number, uy: number, want: number): [number, number] {
  const room = (cx: number, cy: number) => {
    let r = Infinity;
    if (cx > 1e-9) r = Math.min(r, (ARENA.w - f.radius - f.x) / cx);
    if (cx < -1e-9) r = Math.min(r, (f.radius - f.x) / cx);
    if (cy > 1e-9) r = Math.min(r, (ARENA.h - f.radius - f.y) / cy);
    if (cy < -1e-9) r = Math.min(r, (f.radius - f.y) / cy);
    return Math.max(0, r);
  };
  const base = M.atan2(uy, ux);
  let best: [number, number] = [ux, uy], score = -Infinity;
  for (let k = -8; k <= 8; k++) {
    const a = base + (k * Math.PI) / 16;
    const cx = M.cos(a), cy = M.sin(a);
    const s = Math.min(want, room(cx, cy)) + 0.3 * want * M.cos(a - base);
    if (s > score + 1e-9) { score = s; best = [cx, cy]; }
  }
  return best;
}

/**
 * Deterministic battle: the same two boards, seed and starting angle rule always give the same result.
 * Each champion basic-attacks on its attack speed, generates mana every second, and casts its two skills in turn
 * (a skill needs enough mana and must be off cooldown). The ultimate fires on its own condition.
 */
export function simulate(a: FighterInput, b: FighterInput, seed: number, startRule: StartRule = START_RULE): BattleResult {
  M = startRule >= 3 ? PORTABLE : Math;
  const rng = new Rng(seed);
  const F: [FighterRt, FighterRt] = [buildFighter(a), buildFighter(b)];
  const events: BattleEvent[] = [];
  // Start in opposite corners (side 0 bottom-left, side 1 top-right), heading off at a random angle outside
  // the banned zones for melee and ranged (startAngle).
  for (const side of [0, 1] as const) {
    const f = F[side];
    const r = f.radius;
    f.x = side === 0 ? r + 60 : ARENA.w - r - 60;
    f.y = side === 0 ? ARENA.h - r - 60 : r + 60;
    const ang = startAngle(!!f.champ.auto?.projectile, rng.next(), startRule);
    f.vx = M.cos(ang) * f.speed;
    f.vy = M.sin(ang) * f.speed;
    // Grown plants take their places (spread out a little, so their first shots don't all land at once).
    f.plants = f.items.filter((i) => !!i.def.plant).map((it, k) => {
      const [x, y] = plantSpot(it.p, side);
      return { it, plant: it.def.plant!, x, y, nextAt: 1 + 0.3 * (k % 5) };
    });
    // Bolt starts at Tilly's side, toward the middle of the arena.
    if (f.pet) {
      f.pet.ang = M.atan2(ARENA.h / 2 - f.y, ARENA.w / 2 - f.x);
      const d = f.radius + f.champ.pet!.orbit;
      f.pet.x = f.x + M.cos(f.pet.ang) * d;
      f.pet.y = f.y + M.sin(f.pet.ang) * d;
    }
  }
  const gap = () => M.hypot(F[0].x - F[1].x, F[0].y - F[1].y) - F[0].radius - F[1].radius;

  // Hollow King's Shadow Copy: a share of the stats the enemy's own items give it, on top of his own.
  for (const side of [0, 1] as const) {
    const f = F[side];
    const m = f.champ.boss?.mirror;
    if (!m) continue;
    const other = side === 0 ? b : a;
    const mine = side === 0 ? a : b;
    const withItems = buildFighter({ name: '', championId: f.champ.id, round: mine.round, board: other.board });
    const bare = buildFighter({ name: '', championId: f.champ.id, round: mine.round, board: { bags: [], items: [] } });
    const keys = ['maxHp', 'ad', 'ap', 'as', 'armor', 'mr', 'crit', 'lifesteal', 'regen', 'haste', 'manaRegen', 'thorns'] as const;
    for (const k of keys) f[k] += m.share * (withItems[k] - bare[k]);
    f.maxHp = Math.round(f.maxHp);
    f.ad = Math.round(f.ad);
    f.ap = Math.round(f.ap);
    f.armor = Math.round(f.armor);
    f.mr = Math.round(f.mr);
    f.crit = Math.min(1, f.crit);
    f.hp = f.maxHp;
    f.growBaseHp = f.maxHp;
    f.growBaseAd = f.ad;
  }

  /** Morwen's phylactery: sits in one of the two empty corners; the enemy ball touching it smashes it. */
  interface Phyl { side: Side; x: number; y: number; r: number }
  let phyls: Phyl[] = [];
  for (const side of [0, 1] as const) {
    const ph = F[side].champ.boss?.phylactery;
    if (!ph) continue;
    const corner = rng.next() < 0.5;
    phyls.push({ side, r: ph.radius, x: ARENA.w * (corner ? 0.2 : 0.8), y: ARENA.h * (corner ? 0.2 : 0.8) });
  }
  /** Vyraxis's fireballs: a target circle until `landAt`, then burning ground until `until`. */
  interface Zone { side: Side; x: number; y: number; r: number; landAt: number; until: number; landed: boolean; impact: number; dps: number; acc: { amount: number; blocked: number } }
  let zones: Zone[] = [];
  /** Summoned minions (Morwen's skeleton): chase the enemy and hurt it on touch. */
  interface Minion { side: Side; x: number; y: number; vx: number; vy: number; r: number; speed: number; until: number; every: number; lastHit: number; dmg: number; name: string }
  let minions: Minion[] = [];

  /** Stonewall boulders: static obstacles. Champions bounce off them; they stop the other side's projectiles. */
  /** `sturdy` boulders (Worldspine Core) never break from projectiles; `bounce` overrides the skill's bounce damage. */
  interface Rock { id: number; side: Side; x: number; y: number; r: number; until: number; hits: number; sturdy?: boolean; bounce?: { base: number; maxHp: number } }
  let rocks: Rock[] = [];
  /** The Great Sage's clones (Hair Clone, Thousand Hairs). One touch pops them: an enemy bump, shot or ability. */
  interface Clone { id: number; side: Side; x: number; y: number; r: number; hp: number; maxHp: number; ang: number; hitAt: [number, number]; until: number; temp: boolean; granted: boolean }
  let clones: Clone[] = [];
  let cloneIds = 1;
  let rockIds = 0;
  /** Trapper's Snarebow traps: the enemy touching one is snared (can't move) and the trap is used up. */
  interface Trap { id: number; side: Side; x: number; y: number; r: number; until: number }
  let traps: Trap[] = [];
  let trapIds = 0;
  /** Trapper's Snarebow: Volley drops a snare trap where Wren stands (Roger). */
  const dropTrap = (side: Side, t: number) => {
    const f = F[side];
    if (!f.snareTrap) return;
    const k: Trap = { id: trapIds++, side, x: f.x, y: f.y, r: f.snareTrap.radius, until: t + f.snareTrap.duration };
    traps.push(k);
    events.push({ t, kind: 'trap', side, id: k.id, x: Math.round(k.x), y: Math.round(k.y), r: k.r });
  };
  const checkTraps = (t: number) => {
    for (const k of [...traps]) {
      if (t >= k.until - 1e-9) {
        traps = traps.filter((q) => q !== k);
        events.push({ t, kind: 'trapGone', side: k.side, id: k.id, sprung: false });
        continue;
      }
      const foe = F[1 - k.side];
      if (foe.hp <= 0 || t <= foe.stasisUntil) continue;
      if (M.hypot(foe.x - k.x, foe.y - k.y) > foe.radius + k.r) continue;
      const root = F[k.side].snareTrap?.root ?? 0;
      // Snaring resets Piercing Arrow and lines it up next, empowered (Roger).
      const own = F[k.side];
      own.skillCd[0] = 0;
      own.nextSkill = 0;
      own.snareQ = true;
      own.freeSkill = 0; // and costs no mana, so it is never stuck waiting
      events.push({ t, kind: 'reset', side: k.side, slot: 0 });
      foe.rootUntil = Math.max(foe.rootUntil, t + root);
      foe.vx *= 0.001;
      foe.vy *= 0.001;
      traps = traps.filter((q) => q !== k);
      events.push({ t, kind: 'trapGone', side: k.side, id: k.id, sprung: true });
      events.push({ t, kind: 'snare', side: k.side, duration: root });
    }
  };

  /** Fizzwick's traps (Blast Mine, Tar Pot): hidden until the enemy touches an armed one, then the skill lands. */
  /** vx/vy: Blast Powder Barrel's bouncing mines roll around the arena. */
  interface Mine { id: number; side: Side; x: number; y: number; r: number; armAt: number; look: 'mine' | 'tar'; vx?: number; vy?: number; land: (t: number, mult?: number, src?: 'skill' | 'ult', name?: string) => void }
  let mines: Mine[] = [];
  let mineIds = 0;
  const removeMine = (m: Mine, t: number, how: 'boom' | 'big' | 'pop') => {
    mines = mines.filter((q) => q !== m);
    events.push({ t, kind: 'mineGone', side: m.side, id: m.id, x: Math.round(m.x), y: Math.round(m.y), look: m.look, how });
  };
  const placeMine = (side: Side, sk: SkillDef, t: number, x: number, y: number, armed: boolean, land: Mine['land']) => {
    const tr = sk.trap!;
    const f = F[side];
    const max = tr.max;
    const mine = mines.filter((m) => m.side === side && m.look === tr.look);
    // Volatile: a new trap pops the oldest of its kind once the limit is reached.
    for (let n = mine.length; n >= max; n--) removeMine(mine[mine.length - n], t, 'pop');
    const m: Mine = {
      id: mineIds++, side, look: tr.look, r: tr.radius, land,
      x: Math.min(ARENA.w - tr.radius, Math.max(tr.radius, x)), y: Math.min(ARENA.h - tr.radius, Math.max(tr.radius, y)),
      armAt: armed ? t : t + tr.arm,
    };
    // Blast Powder Barrel: Big Boom's mines roll off away from the enemy and bounce around the arena.
    if (armed && tr.look === 'mine' && f.bouncingMines) {
      const foe = F[1 - side];
      const a = M.atan2(m.y - foe.y, m.x - foe.x);
      m.vx = M.cos(a) * f.bouncingMines.speed;
      m.vy = M.sin(a) * f.bouncingMines.speed;
    }
    mines.push(m);
    events.push({ t, kind: 'mine', side, id: m.id, x: Math.round(m.x), y: Math.round(m.y), r: m.r, look: m.look });
  };
  /** The enemy touching an armed trap sets it off. */
  const checkMines = (t: number) => {
    for (const m of mines) {
      if (m.vx === undefined || m.vy === undefined) continue;
      m.x += m.vx * TICK;
      m.y += m.vy * TICK;
      if (m.x < m.r || m.x > ARENA.w - m.r) { m.vx = -m.vx; m.x = Math.min(ARENA.w - m.r, Math.max(m.r, m.x)); }
      if (m.y < m.r || m.y > ARENA.h - m.r) { m.vy = -m.vy; m.y = Math.min(ARENA.h - m.r, Math.max(m.r, m.y)); }
    }
    for (const m of [...mines]) {
      if (t < m.armAt - 1e-9) continue;
      const foe = F[1 - m.side];
      if (foe.hp <= 0 || F[m.side].hp <= 0 || t <= foe.itemStasisUntil) continue;
      if (M.hypot(foe.x - m.x, foe.y - m.y) > foe.radius + m.r) continue;
      removeMine(m, t, 'boom');
      m.land(t);
      // Blast Powder Barrel: a bouncing mine blasts the enemy away from it.
      const bm = F[m.side].bouncingMines;
      if (bm && m.vx !== undefined && foe.hp > 0 && t > foe.itemStasisUntil) {
        const dx = foe.x - m.x, dy = foe.y - m.y;
        const d = M.hypot(dx, dy) || 1;
        const kb = bm.knock.speed * (foe.champ.body.radius / foe.radius);
        foe.vx = (dx / d) * kb;
        foe.vy = (dy / d) * kb;
        foe.knockSpeed = kb;
        foe.knockUntil = t + bm.knock.duration;
        foe.knockDur = bm.knock.duration;
        events.push({ t, kind: 'knock', side: m.side });
      }
      checkSaves(0, t);
      checkSaves(1, t);
    }
  };

  /** Varrie's blades: stuck in the ground past the enemy until Blade Recall pulls them back through it. */
  interface Blade { id: number; side: Side; x: number; y: number; flying: boolean; hit: boolean; since: number }
  let blades: Blade[] = [];
  let bladeIds = 0;
  /** Drop `n` blades a little past the enemy (seen from the caster), so the recall line crosses it. */
  /** Blade Step: a blade stuck exactly at (x, y). */
  const dropBladeAt = (side: Side, x: number, y: number) => {
    const f = F[side];
    const bd = f.champ.blades;
    if (!bd) return;
    blades.push({ id: bladeIds++, side, flying: false, hit: false, since: 0, x: Math.min(ARENA.w - 14, Math.max(14, x)), y: Math.min(ARENA.h - 14, Math.max(14, y)) });
    const grounded = blades.filter((b) => b.side === side && !b.flying);
    if (grounded.length > (f.bladeSheath?.max ?? bd.max)) blades = blades.filter((b) => b !== grounded[0]);
  };
  const dropBlades = (side: Side, n: number) => {
    const f = F[side], foe = F[1 - side];
    const bd = f.champ.blades;
    if (!bd || n <= 0) return;
    for (let i = 0; i < n; i++) {
      const base = M.atan2(foe.y - f.y, foe.x - f.x);
      const a = base + (rng.next() - 0.5) * 1.2;
      const d = foe.radius + bd.past[0] + rng.next() * (bd.past[1] - bd.past[0]);
      const m = 14;
      blades.push({
        id: bladeIds++, side, flying: false, hit: false, since: 0,
        x: Math.min(ARENA.w - m, Math.max(m, foe.x + M.cos(a) * d)),
        y: Math.min(ARENA.h - m, Math.max(m, foe.y + M.sin(a) * d)),
      });
      const grounded = blades.filter((b) => b.side === side && !b.flying);
      if (grounded.length > (f.bladeSheath?.max ?? bd.max)) blades = blades.filter((b) => b !== grounded[0]);
    }
  };
  /** Blade Recall: flying blades home in on Varrie, hitting the enemy once each on the way; the slash follows the last one. */
  const stepBlades = (t: number) => {
    for (const side of [0, 1] as const) {
      const f = F[side], foe = F[1 - side];
      const ult = f.champ.ult;
      if (ult.kind !== 'recall') continue;
      for (const b of blades.filter((q) => q.side === side && q.flying)) {
        const dx = f.x - b.x, dy = f.y - b.y;
        const d = M.hypot(dx, dy);
        const step = ult.speed * TICK;
        const len = Math.min(step, d);
        const ex = b.x + (dx / (d || 1)) * len, ey = b.y + (dy / (d || 1)) * len;
        if (!b.hit && foe.hp > 0 && f.hp > 0 && segmentHitsCircle(b.x, b.y, ex, ey, foe.x, foe.y, foe.radius + 16)) {
          b.hit = true;
          const crit = ultCrit(f);
          const dmg = Math.round((ult.perBlade.base + ult.perBlade.ad * f.ad) * (crit ? f.skillCritMult : 1));
          const { blocked } = takeDamage(foe, dmg, t, false, 'ult');
          events.push({ t, kind: 'hit', side, uid: -1, amount: dmg, blocked, crit, magic: false, skill: ult.name });
          reflectThorns(side, t);
          checkSaves((1 - side) as Side, t);
          checkSaves(side, t);
        }
        b.x = ex;
        b.y = ey;
        // Back in Varrie's hand (or a safety cut-off so a recall never hangs).
        if (d - len <= f.radius || t - b.since > 1.5) blades = blades.filter((q) => q !== b);
      }
      if (f.recalling && !blades.some((q) => q.side === side && q.flying)) {
        f.recalling = false;
        recallSlash(side, t);
      }
    }
  };
  const recallSlash = (side: Side, t: number) => {
    const f = F[side], foe = F[1 - side];
    const ult = f.champ.ult;
    if (ult.kind !== 'recall' || f.hp <= 0 || foe.hp <= 0) return;
    // The slash follows the last blade home, so the enemy gets a little leeway to have drifted out of the trigger range.
    if (gap() > ult.range + RECALL_SLASH_LEEWAY || t <= foe.veilUntil) return;
    const crit = ultCrit(f);
    const dmg = Math.round((ult.slash.base + (f.bladeSheath?.slash ?? 0) + ult.slash.ad * f.ad) * (crit ? f.skillCritMult : 1));
    const { blocked } = takeDamage(foe, dmg, t, false, 'ult');
    events.push({ t, kind: 'hit', side, uid: -1, amount: dmg, blocked, crit, magic: false, skill: 'Recall Slash' });
    reflectThorns(side, t);
    checkSaves((1 - side) as Side, t);
    checkSaves(side, t);
  };

  /**
   * One My Best Weapon hit from `side`: physical from AD and the weapon's AD,
   * plus a magic hit from a staff's AP. Rolls the weapon's crit chance and heals by sw.lifesteal × its lifesteal.
   */
  const swingHit = (side: Side, t: number, name: string) => {
    const f = F[side], foeSide = (1 - side) as Side, foe = F[foeSide];
    const sw = f.champ.skills.find((k) => k.weaponSwing)?.weaponSwing;
    if (!sw || foe.hp <= 0) return;
    const w = f.weapon;
    const crit = !!w && w.crit > 0 && rng.next() < Math.min(1, w.crit);
    const phys = Math.round((sw.base + sw.ad * f.ad + sw.wpnAd * (w?.ad ?? 0)) * (crit ? f.critMult : 1));
    const { blocked, dealt } = takeDamage(foe, phys, t, false, 'skill');
    events.push({ t, kind: 'hit', side, uid: -1, amount: phys, blocked, crit, magic: false, skill: name });
    if (w && w.lifesteal > 0 && dealt > 0) {
      const healed = heal(f, dealt * w.lifesteal * sw.lifesteal, 'lifesteal');
      if (healed > 0) events.push({ t, kind: 'heal', side, uid: -1, amount: round1(healed), lifesteal: true });
    }
    // Magic part: a share of her total AP on every swing, plus a share of a swung staff's own AP.
    if ((sw.ap ?? 0) * f.ap > 0 || (w && w.ap > 0)) {
      // A crit swing crits its magic part too.
      const mag = Math.round(((sw.ap ?? 0) * f.ap + sw.wpnAp * (w?.ap ?? 0)) * magicMult(f, foe) * (crit ? f.critMult : 1));
      if (mag > 0) {
        const r = takeDamage(foe, mag, t, true, 'skill');
        events.push({ t, kind: 'hit', side, uid: -1, amount: mag, blocked: r.blocked, crit, magic: true, skill: name });
      }
    }
    reflectThorns(side, t);
  };

  /** Starcaller's Galaxy: stars spinning around a centre that creeps toward the enemy (Roger, Dec 8); each hits the enemy once on touch. */
  interface Galaxy {
    id: number; side: Side; x: number; y: number; ring: number; starR: number; spin: number; start: number; until: number; creep: number; movedAt: number;
    alive: boolean[]; dmg: { base: number; ap: number }; name: string;
  }
  let galaxies: Galaxy[] = [];
  let galaxyIds = 0;
  /** The balls sit on a spinning 5-point star (Roger): even ones on the points (`ring`), odd ones in the inner corners. */
  const starPos = (o: Galaxy, i: number, t: number): [number, number] => {
    const a = (i / o.alive.length) * 2 * Math.PI + o.spin * (t - o.start);
    const rr = i % 2 ? o.ring * GALAXY_INNER : o.ring;
    return [o.x + M.cos(a) * rr, o.y + M.sin(a) * rr];
  };
  const stepOrreries = (t: number) => {
    for (const o of [...galaxies]) {
      if (t >= o.until - 1e-9 || !o.alive.some((a) => a)) {
        galaxies = galaxies.filter((q) => q !== o);
        continue;
      }
      const f = F[o.side], foe = F[1 - o.side];
      if (foe.hp <= 0 || f.hp <= 0) continue;
      // The centre drifts toward the enemy at `creep` units/s, carrying the spinning stars with it.
      const dx = foe.x - o.x, dy = foe.y - o.y, d = M.hypot(dx, dy), step = Math.min(d, o.creep * (t - o.movedAt));
      o.movedAt = t;
      if (d > 1e-6 && step > 0) { o.x += (dx / d) * step; o.y += (dy / d) * step; }
      o.alive.forEach((alive, i) => {
        if (!alive) return;
        const [x, y] = starPos(o, i, t);
        if (M.hypot(foe.x - x, foe.y - y) > foe.radius + o.starR) return;
        o.alive[i] = false;
        const crit = ultCrit(f);
        const dmg = Math.round((o.dmg.base + o.dmg.ap * f.ap) * magicMult(f, foe) * (crit ? f.skillCritMult : 1));
        const { blocked } = takeDamage(foe, dmg, t, true, 'ult');
        events.push({ t, kind: 'hit', side: o.side, uid: -1, amount: dmg, blocked, crit, magic: true, skill: o.name });
        reflectThorns(o.side, t);
        checkSaves((1 - o.side) as Side, t);
      });
    }
  };

  /** Hektor's zones: Doom Laser beams (warning, then firing), fire walls and pools, Runic Snares. */
  interface Beam { side: Side; x0: number; y0: number; x1: number; y1: number; fireAt: number; shots: number; firedAt: number; land: (t: number) => void; wall: boolean; dps: number; wallFor: number; width: number }
  interface Burner { side: Side; kind: 'wall' | 'pool'; x0: number; y0: number; x1: number; y1: number; r: number; until: number; dps: number; name: string }
  interface Field { side: Side; x: number; y: number; r: number; until: number; slow: number; pull: number; caught: boolean; inside: boolean; pullUntil: number; land: (t: number) => void }
  let beams: Beam[] = [];
  let burners: Burner[] = [];
  let fields: Field[] = [];
  /** How long a fired beam stays drawn. */
  const BEAM_FLASH = 0.2;
  /** Is `side`'s enemy standing in one of `side`'s Runic Snares? */
  const inField = (side: Side) => {
    const foe = F[1 - side];
    return fields.some((z) => z.side === side && M.hypot(foe.x - z.x, foe.y - z.y) <= z.r);
  };
  const touchesBurner = (z: Burner, foe: FighterRt) =>
    z.kind === 'pool' ? M.hypot(foe.x - z.x0, foe.y - z.y0) <= z.r + foe.radius : segmentHitsCircle(z.x0, z.y0, z.x1, z.y1, foe.x, foe.y, foe.radius + z.r);
  /** Doom Mark: `side`'s enemy is standing in one of `side`'s zones. */
  const inDoomZone = (side: Side) => {
    const foe = F[1 - side];
    return inField(side) || burners.some((z) => z.side === side && touchesBurner(z, foe));
  };
  /** Burn from fire walls and pools, reported twice a second (the strongest one burning counts, they don't stack). */
  const burnAcc: [{ amount: number; blocked: number; name: string }, { amount: number; blocked: number; name: string }] = [
    { amount: 0, blocked: 0, name: '' }, { amount: 0, blocked: 0, name: '' },
  ];
  const stepZones = (t: number) => {
    // Beams: the warning line, then the shot(s).
    for (const b of [...beams]) {
      const f = F[b.side], foe = F[1 - b.side];
      if (f.hp <= 0) { beams = beams.filter((q) => q !== b); continue; }
      if (b.shots > 0 && t >= b.fireAt - 1e-9) {
        b.shots--;
        b.firedAt = t;
        events.push({ t, kind: 'beam', side: b.side, x0: Math.round(b.x0), y0: Math.round(b.y0), x1: Math.round(b.x1), y1: Math.round(b.y1), wall: b.wall });
        // Laser+ (Roger): no second shot any more, the line just catches fire; the wall lasts until the next Doom Laser's wall replaces it.
        if (b.wall) burners = burners.filter((z) => !(z.side === b.side && z.kind === 'wall'));
        if (b.wall) burners.push({ side: b.side, kind: 'wall', x0: b.x0, y0: b.y0, x1: b.x1, y1: b.y1, r: b.width / 2, until: t + b.wallFor, dps: b.dps, name: 'Fire Wall' });
        if (foe.hp > 0 && segmentHitsCircle(b.x0, b.y0, b.x1, b.y1, foe.x, foe.y, foe.radius + b.width / 2)) {
          b.land(t);
          checkSaves((1 - b.side) as Side, t);
          checkSaves(b.side, t);
        }
      }
      if (b.shots <= 0 && t >= b.firedAt + BEAM_FLASH - 1e-9) beams = beams.filter((q) => q !== b);
    }
    burners = burners.filter((z) => t < z.until - 1e-9);
    fields = fields.filter((z) => t < z.until - 1e-9);
    for (const side of [0, 1] as const) {
      const f = F[side], foe = F[1 - side];
      if (f.hp <= 0 || foe.hp <= 0) continue;
      for (const z of fields.filter((q) => q.side === side)) {
        const d = M.hypot(foe.x - z.x, foe.y - z.y);
        if (d > z.r) { z.inside = false; continue; }
        // Snare+ (Roger): only the enemy's first step into each field gets the tug.
        if (!z.inside) { if (!z.caught) z.pullUntil = t + FIELD_PULL_TIME; z.inside = true; }
        // Inside: slowed (the slow lingers a moment after it steps out).
        foe.moveSlowPct = Math.max(t <= foe.moveSlowUntil ? foe.moveSlowPct : 0, z.slow);
        foe.moveSlowUntil = Math.max(foe.moveSlowUntil, t + 0.2);
        if (!z.caught) {
          z.caught = true;
          z.land(t);
        }
        // Snare+: pulled toward the centre.
        if (z.pull > 0 && t <= z.pullUntil && d > 1 && t > foe.itemStasisUntil) {
          const step = Math.min(d, z.pull * TICK);
          foe.x += ((z.x - foe.x) / d) * step;
          foe.y += ((z.y - foe.y) / d) * step;
        }
      }
      const burning = burners.filter((z) => z.side === side && touchesBurner(z, foe)).sort((a, b) => b.dps - a.dps)[0];
      const acc = burnAcc[side];
      // A burn tick pops a ready spell shield (Wardveil Scepter) like a skill hit does (Roger): that tick is blocked, the next ones burn.
      if (burning && t > foe.itemStasisUntil && Number.isFinite(foe.spellShieldCd) && t >= foe.spellShieldReadyAt) {
        foe.spellShieldReadyAt = t + foe.spellShieldCd;
        events.push({ t, kind: 'block', side: (1 - side) as Side, by: burning.name });
      } else if (burning && t > foe.itemStasisUntil) {
        const raw = burning.dps * TICK * magicMult(f, foe);
        const { blocked } = takeDamage(foe, raw, t, true, burning.kind === 'pool' ? 'ult' : 'skill', true);
        acc.amount += raw;
        acc.blocked += blocked;
        acc.name = burning.name;
        checkSaves((1 - side) as Side, t);
      }
      if (acc.amount > 0 && (Math.round(t / TICK) % 10 === 0 || !burning)) {
        events.push({ t, kind: 'hit', side, uid: -1, amount: round1(acc.amount), blocked: round1(acc.blocked), crit: false, magic: true, skill: acc.name });
        burnAcc[side] = { amount: 0, blocked: 0, name: '' };
      }
    }
  };
  /** One orbital beam (Orbital Laser) strikes a circle at x, y. */
  const strikeAt = (side: Side, t: number, x: number, y: number, r: number, mult: number, name: string) => {
    const f = F[side], foe = F[1 - side];
    const ult = f.champ.ult;
    if (ult.kind !== 'orbital' || f.hp <= 0) return;
    const hit = foe.hp > 0 && t > foe.itemStasisUntil && M.hypot(foe.x - x, foe.y - y) <= r + foe.radius;
    events.push({ t, kind: 'orbital', side, x: Math.round(x), y: Math.round(y), r, hit });
    if (hit) {
      const crit = ultCrit(f);
      const dmg = Math.round((ult.damage.base + ult.damage.ap * f.ap) * mult * magicMult(f, foe) * (crit ? f.skillCritMult : 1));
      const { blocked } = takeDamage(foe, dmg, t, true, 'ult', true);
      events.push({ t, kind: 'hit', side, uid: -1, amount: dmg, blocked, crit, magic: true, skill: name });
      reflectThorns(side, t);
      checkSaves((1 - side) as Side, t);
      checkSaves(side, t);
    }
  };
  /** Orbital Laser strikes x, y. */
  const orbitalStrike = (side: Side, t: number, x: number, y: number) => {
    const f = F[side];
    const ult = f.champ.ult;
    if (ult.kind !== 'orbital') return;
    const r = f.orbital?.r ?? ult.radius;
    f.orbital = null;
    strikeAt(side, t, x, y, r, 1, ult.name);
    // Orbital+ (Roger, Dec 5): the strike burns the ground underneath (moved here from Doomsday Array).
    const p = f.up.has('ult') ? ult.upgrade?.pool : undefined;
    if (p) burners.push({ side, kind: 'pool', x0: x, y0: y, x1: x, y1: y, r: p.radius, until: t + p.duration, dps: p.base + p.ap * f.ap, name: 'Burning Ground' });
  };

  /**
   * Scorch (Searra): each side's fire grid. A cell is on fire (1) or not (0), and stays on fire for the rest of the fight.
   * Standing in fire is one cell lookup under the fighter's centre, so a fully painted arena costs no more than an empty one.
   */
  const hasScorch = F.some((f) => !!f.champ.scorch);
  const fire = [new Uint8Array(FIRE_COLS * FIRE_ROWS), new Uint8Array(FIRE_COLS * FIRE_ROWS)];
  const fireCount: [number, number] = [0, 0];
  const cellOf = (x: number, y: number) =>
    Math.min(FIRE_COLS - 1, Math.max(0, Math.floor(x / FIRE_CELL))) + Math.min(FIRE_ROWS - 1, Math.max(0, Math.floor(y / FIRE_CELL))) * FIRE_COLS;
  const onFire = (side: Side, f: FighterRt) => fire[side][cellOf(f.x, f.y)] === 1;
  /** Set every cell whose centre is within r of (x, y) on fire; with `half`, only the half facing (nx, ny). */
  const ignite = (side: Side, t: number, x: number, y: number, r: number, half?: { nx: number; ny: number }) => {
    const lit: number[] = [];
    const c0 = Math.max(0, Math.floor((x - r) / FIRE_CELL)), c1 = Math.min(FIRE_COLS - 1, Math.floor((x + r) / FIRE_CELL));
    const r0 = Math.max(0, Math.floor((y - r) / FIRE_CELL)), r1 = Math.min(FIRE_ROWS - 1, Math.floor((y + r) / FIRE_CELL));
    const grid = fire[side];
    for (let row = r0; row <= r1; row++) {
      for (let col = c0; col <= c1; col++) {
        const k = col + row * FIRE_COLS;
        if (grid[k]) continue;
        const cx = (col + 0.5) * FIRE_CELL - x, cy = (row + 0.5) * FIRE_CELL - y;
        if (cx * cx + cy * cy > r * r) continue;
        if (half && cx * half.nx + cy * half.ny < -FIRE_CELL * 0.5) continue;
        grid[k] = 1;
        lit.push(k);
      }
    }
    if (lit.length) {
      fireCount[side] += lit.length;
      events.push({ t, kind: 'fire', side, cells: lit });
    }
  };
  /** Burn stacks on `side` from the enemy's fire. It burns only while standing in it: stepping out stops every stack at once (Roger, Dec 21). */
  const burnStacks = (side: Side, t: number) => {
    const f = F[side], foeSide = (1 - side) as Side;
    if (!F[foeSide].champ.scorch || f.hp <= 0 || t <= f.itemStasisUntil || !onFire(foeSide, f)) return 0;
    return t <= f.fireUntil2 ? 2 : 1;
  };
  /** Flame Waves rolling out: a wall of fire moving straight ahead. */
  interface Wave { side: Side; x: number; y: number; ux: number; uy: number; half: number; depth: number; speed: number; left: number; hit: boolean; land: (t: number) => void }
  let waves: Wave[] = [];
  const stepWaves = (t: number) => {
    for (const w of [...waves]) {
      const f = F[w.side], foe = F[1 - w.side];
      const step = Math.min(w.left, w.speed * TICK);
      w.x += w.ux * step;
      w.y += w.uy * step;
      w.left -= step;
      // Light the cells under the wave front: a row of small circles across it.
      const px = -w.uy, py = w.ux;
      const n = Math.ceil((2 * w.half) / (FIRE_CELL * 0.8));
      for (let i = 0; i <= n; i++) {
        const o = -w.half + (2 * w.half * i) / n;
        const x = w.x + px * o, y = w.y + py * o;
        if (x < -FIRE_CELL || y < -FIRE_CELL || x > ARENA.w + FIRE_CELL || y > ARENA.h + FIRE_CELL) continue;
        ignite(w.side, t, x, y, Math.max(FIRE_CELL * 0.6, w.depth / 2));
      }
      if (!w.hit && f.hp > 0 && foe.hp > 0) {
        const dx = foe.x - w.x, dy = foe.y - w.y;
        const along = dx * w.ux + dy * w.uy, across = dx * px + dy * py;
        if (Math.abs(along) <= w.depth / 2 + foe.radius && Math.abs(across) <= w.half + foe.radius) {
          w.hit = true;
          w.land(t);
          checkSaves((1 - w.side) as Side, t);
          checkSaves(w.side, t);
        }
      }
      if (w.left <= 1e-6 || f.hp <= 0) waves = waves.filter((q) => q !== w);
    }
  };
  /** Burn and heal reported twice a second: [burn dealt, dragon heal from it, healing from standing in fire]. */
  const scorchAcc: [{ burn: number; blocked: number; landed: number; burnHeal: number; standHeal: number }, { burn: number; blocked: number; landed: number; burnHeal: number; standHeal: number }] = [
    { burn: 0, blocked: 0, landed: 0, burnHeal: 0, standHeal: 0 }, { burn: 0, blocked: 0, landed: 0, burnHeal: 0, standHeal: 0 },
  ];
  const stepScorch = (t: number) => {
    const tickN = Math.round(t / TICK);
    for (const side of [0, 1] as const) {
      const f = F[side], foe = F[1 - side];
      const sc = f.champ.scorch;
      const acc = scorchAcc[side];
      if (sc) {
        // Dragon form ends: back to her normal size.
        if (f.dragonUntil >= 0 && t >= f.dragonUntil - 1e-9) {
          f.dragonUntil = -1;
          f.radius = f.champ.body.radius;
        }
        const stacks = burnStacks((1 - side) as Side, t);
        if (stacks > 0 && f.hp > 0) {
          const raw = ((sc.pctMaxHp + ((sc.pctPer100Ap ?? 0) * f.ap) / 100) * foe.maxHp + sc.ap * f.ap) * stacks * TICK * magicMult(f, foe);
          const { dealt, blocked } = takeDamage(foe, raw, t, true, 'skill', true);
          acc.burn += raw;
          acc.blocked += blocked;
          acc.landed += dealt;
          const ult = f.champ.ult;
          if (ult.kind === 'dragon' && t <= f.dragonUntil && dealt > 0) acc.burnHeal += heal(f, dealt * ult.healOnBurn, 'abilities');
          checkSaves((1 - side) as Side, t);
        }
        // She heals standing in her own fire.
        if (f.hp > 0 && onFire(side, f)) acc.standHeal += heal(f, f.maxHp * sc.heal * TICK, 'abilities');
        // Dragon form: a fire trail follows just behind her as she moves (never under her, Roger).
        const ult = f.champ.ult;
        if (ult.kind === 'dragon' && t <= f.dragonUntil && !f.charge && f.hp > 0) {
          const v = M.hypot(f.vx, f.vy);
          if (v > 1) {
            const back = f.radius + ult.walkTrail * 0.6;
            ignite(side, t, f.x - (f.vx / v) * back, f.y - (f.vy / v) * back, ult.walkTrail);
          }
        }
      }
      if (tickN % 10 === 0) {
        // Every burn tick deals at least 1 damage (Roger): low-HP, high-MR targets like Varrie otherwise took under 0.5 and showed 0.
        // Only in the fire: under 1 damage from a quick crossing waits here until the enemy burns again.
        const small = !!sc && acc.landed > 0 && acc.landed < 1 && foe.hp > 0;
        const inFire = burnStacks((1 - side) as Side, t) > 0;
        if (small && inFire) {
          const top = ((1 - acc.landed) * acc.burn) / acc.landed;
          const { dealt, blocked } = takeDamage(foe, top, t, true, 'skill', true);
          acc.burn += top;
          acc.blocked += blocked;
          const ult = f.champ.ult;
          if (ult.kind === 'dragon' && t <= f.dragonUntil && dealt > 0) acc.burnHeal += heal(f, dealt * ult.healOnBurn, 'abilities');
          checkSaves((1 - side) as Side, t);
        }
        const wait = small && !inFire;
        if (acc.burn > 0 && !wait) events.push({ t, kind: 'hit', side, uid: -1, amount: round1(acc.burn), blocked: round1(acc.blocked), crit: false, magic: true, skill: 'Scorched Earth' });
        const healed = acc.burnHeal + acc.standHeal;
        if (healed >= 0.5) events.push({ t, kind: 'heal', side, uid: -1, amount: round1(healed) });
        scorchAcc[side] = { burn: wait ? acc.burn : 0, blocked: wait ? acc.blocked : 0, landed: wait ? acc.landed : 0, burnHeal: 0, standHeal: 0 };
      }
    }
  };

  /** Push a ball out of every boulder it overlaps and reflect its velocity, like a wall bounce. */
  const bounceOffRocks = (f: FighterRt, t: number) => {
    const side = F.indexOf(f) as Side;
    for (const k of [...rocks]) {
      const dx = f.x - k.x, dy = f.y - k.y;
      const d = M.hypot(dx, dy);
      const overlap = f.radius + k.r - d;
      if (overlap <= 0) continue;
      // Exactly on the centre (rare): push straight up.
      const nx = d > 1e-6 ? dx / d : 0, ny = d > 1e-6 ? dy / d : -1;
      f.x += nx * overlap;
      f.y += ny * overlap;
      const dot = f.vx * nx + f.vy * ny;
      if (dot < 0) { f.vx -= 2 * dot * nx; f.vy -= 2 * dot * ny; }
      // Like a wall: a shove ends when it slams into the boulder, and the ball rebounds at its normal speed.
      if (t <= f.knockUntil) {
        f.knockUntil = t;
        const v = M.hypot(f.vx, f.vy) || 1;
        f.vx = (f.vx / v) * f.speed;
        f.vy = (f.vy / v) * f.speed;
      }
      f.x = Math.min(ARENA.w - f.radius, Math.max(f.radius, f.x));
      f.y = Math.min(ARENA.h - f.radius, Math.max(f.radius, f.y));
      // An enemy bouncing off the boulder takes a knock and the boulder is used up.
      if (k.side !== side && f.hp > 0) {
        const rockSkill = F[k.side].champ.skills.find((sk) => sk.rock);
        const bd = k.bounce ?? rockSkill?.rock?.bounceDamage;
        if (bd) {
          // Same damage type as the skill that dropped the boulder (Stonewall is magic).
          const magic = !!rockSkill?.damage?.magic;
          // The AP ratio always comes from Stonewall, also when Worldspine Core raises the base and max HP parts.
          let raw = bd.base + bd.maxHp * F[k.side].maxHp + (rockSkill?.rock?.bounceDamage?.ap ?? 0) * F[k.side].ap;
          if (magic) raw *= magicMult(F[k.side], f);
          const dmg = Math.round(raw);
          const { blocked } = takeDamage(f, dmg, t, magic, 'skill');
          events.push({ t, kind: 'hit', side: k.side, uid: -1, amount: dmg, blocked, crit: false, magic, skill: 'Rock Bounce' });
          checkSaves(side, t);
        }
        removeRock(k, t, true);
      }
    }
  };

  /** Move both balls one tick: steer toward the enemy by `chase` (0 = free bounce), bounce off walls and each other. */
  const physics = (t: number) => {
    for (const side of [0, 1] as const) {
      const f = F[side];
      const foe = F[1 - side];
      // Blade Step: a straight charge that passes through the enemy's body.
      if (f.charge) {
        const c = f.charge;
        const x0 = f.x, y0 = f.y;
        // Dragonborn (Roger: the ult never misses): until it catches the enemy, the charge steers straight at it.
        if (c.home && !c.hit && !c.carrying) {
          const dx = foe.x - f.x, dy = foe.y - f.y, d = M.hypot(dx, dy) || 1;
          c.vx = (dx / d) * c.home.speed;
          c.vy = (dy / d) * c.home.speed;
          c.home.travelled += c.home.speed * TICK;
        }
        f.x += c.vx * TICK;
        f.y += c.vy * TICK;
        const r = f.radius;
        const wall = f.x < r || f.x > ARENA.w - r || f.y < r || f.y > ARENA.h - r;
        f.x = Math.min(ARENA.w - r, Math.max(r, f.x));
        f.y = Math.min(ARENA.h - r, Math.max(r, f.y));
        if (c.trail) ignite(side, t, f.x, f.y, c.trail);
        let stopped = false;
        // Dragonborn drive (Roger): the caught enemy is carried just in front of her for the rest of the charge,
        // then pinned where it ends (a wall stops it early).
        if (c.carrying) {
          const v = M.hypot(c.vx, c.vy) || 1;
          const gap = foe.radius + r + 2;
          const fx = f.x + (c.vx / v) * gap, fy = f.y + (c.vy / v) * gap;
          const rr = foe.radius;
          const cx = Math.min(ARENA.w - rr, Math.max(rr, fx)), cy = Math.min(ARENA.h - rr, Math.max(rr, fy));
          foe.x = cx; foe.y = cy;
          if (f.hp <= 0 || foe.hp <= 0 || wall || Math.abs(cx - fx) > 1e-6 || Math.abs(cy - fy) > 1e-6 || t >= c.until - 1e-9) {
            f.x = Math.min(ARENA.w - r, Math.max(r, foe.x - (c.vx / v) * gap));
            f.y = Math.min(ARENA.h - r, Math.max(r, foe.y - (c.vy / v) * gap));
            c.carrying = false;
            stopped = true;
            // Let go with the heading it had when caught, so it bounces on once the pin ends (Roger: it sat stuck on the wall).
            if (c.foeV) { foe.vx = c.foeV[0]; foe.vy = c.foeV[1]; }
            if (f.hp > 0) c.land(t);
            checkSaves((1 - side) as Side, t);
            checkSaves(side, t);
          }
        } else if (!c.hit && f.hp > 0 && !(c.home && (t <= foe.stasisUntil || foe.hp <= 0)) && segmentHitsCircle(x0, y0, f.x, f.y, foe.x, foe.y, foe.radius + r)) {
          c.hit = true;
          const v = M.hypot(c.vx, c.vy) || 1;
          // A homing charge drives the enemy for what is left of its distance (a short shove at least).
          if (c.home) c.until = t + Math.max(0.15, (c.home.distance - c.home.travelled) / c.home.speed);
          if (c.drive && t > foe.stasisUntil && foe.hp > 0) {
            // Caught: held helpless while she drives it along.
            f.x = Math.min(ARENA.w - r, Math.max(r, foe.x - (c.vx / v) * (foe.radius + r + 2)));
            f.y = Math.min(ARENA.h - r, Math.max(r, foe.y - (c.vy / v) * (foe.radius + r + 2)));
            c.carrying = true;
            c.foeV = [foe.vx, foe.vy];
            stunFoe(foe, Math.max(0, c.until - t) + TICK, t);
            events.push({ t, kind: 'stun', side, uid: -1, duration: round1(Math.max(0, c.until - t)) });
            continue;
          }
          // Dragonborn: the charge stops at the enemy, pinning it just in front of her.
          if (c.stop) {
            const v = M.hypot(c.vx, c.vy) || 1;
            f.x = Math.min(ARENA.w - r, Math.max(r, foe.x - (c.vx / v) * (foe.radius + r + 2)));
            f.y = Math.min(ARENA.h - r, Math.max(r, foe.y - (c.vy / v) * (foe.radius + r + 2)));
            stopped = true;
          }
          c.land(t);
          checkSaves((1 - side) as Side, t);
          checkSaves(side, t);
        }
        while (M.hypot(f.x - c.lastX, f.y - c.lastY) >= c.every) {
          const k = c.every / M.hypot(f.x - c.lastX, f.y - c.lastY);
          c.lastX += (f.x - c.lastX) * k;
          c.lastY += (f.y - c.lastY) * k;
          dropBladeAt(side, c.lastX, c.lastY);
        }
        // A homing charge keeps chasing until it catches the enemy (walls don't stop it; gives up only if the enemy is dead
        // or the chase somehow runs past its safety limit).
        const chasing = !!c.home && !c.hit && !c.carrying && foe.hp > 0 && t < c.home.giveUp;
        if (chasing) continue;
        if (wall || stopped || t >= c.until - 1e-9) {
          // Back to bouncing at normal speed, same heading.
          const v = M.hypot(c.vx, c.vy) || 1;
          f.vx = (c.vx / v) * f.speed;
          f.vy = (c.vy / v) * f.speed;
          f.charge = null;
        }
        continue;
      }
      const knocked = t <= f.knockUntil;
      // Stunned or snared (Trapper's Snarebow's trap): can't move.
      const frozen = !knocked && (t <= f.stunUntil || t <= f.rootUntil);
      // Knockback starts fast and eases off, so the shove reads as a push rather than a launch.
      // Tar Pot: moves slower for a while.
      const tarred = t <= f.moveSlowUntil ? 1 - f.moveSlowPct : 1;
      // Scorch (Searra): she moves at half speed in her own fire, except in dragon form.
      const scorched = f.champ.scorch && t > f.dragonUntil && onFire(side, f) ? 1 - f.champ.scorch.slow : 1;
      if (!knocked) f.wallStun = 0;
      const sp = knocked ? f.knockSpeed * Math.max(0.2, (f.knockUntil - t) / f.knockDur) : f.speed * (frozen ? 0 : tarred * scorched);
      if (sp > 0) {
        const dx = foe.x - f.x, dy = foe.y - f.y;
        const d = M.hypot(dx, dy) || 1;
        // Taunted: charge straight at the taunter.
        const taunted = !knocked && t < f.tauntUntil;
        const c = knocked ? 0 : taunted ? 1e6 : f.champ.body.chase * TICK * 4;
        let vx = f.vx + (dx / d) * sp * c, vy = f.vy + (dy / d) * sp * c;
        const v = M.hypot(vx, vy) || 1;
        f.vx = (vx / v) * sp;
        f.vy = (vy / v) * sp;
        f.x += f.vx * TICK;
        f.y += f.vy * TICK;
      }
      const r = f.radius;
      let hitWall = false;
      if (f.x < r) { f.x = r; f.vx = Math.abs(f.vx); hitWall = true; }
      if (f.x > ARENA.w - r) { f.x = ARENA.w - r; f.vx = -Math.abs(f.vx); hitWall = true; }
      if (f.y < r) { f.y = r; f.vy = Math.abs(f.vy); hitWall = true; }
      if (f.y > ARENA.h - r) { f.y = ARENA.h - r; f.vy = -Math.abs(f.vy); hitWall = true; }
      // Small random kick off walls so free bouncers never lock into a loop that misses the enemy.
      // A knocked-back ball that hits a wall stops being shoved and rebounds at its normal speed.
      if (hitWall && t <= f.knockUntil) {
        // Fury Wing: slammed into a wall, stunned.
        if (f.wallStun > 0 && f.hp > 0) {
          stunFoe(f, f.wallStun, t);
          events.push({ t, kind: 'stun', side: (1 - side) as Side, uid: -1, duration: f.wallStun });
          f.wallStun = 0;
        }
        f.knockUntil = t;
        const v = M.hypot(f.vx, f.vy) || 1;
        f.vx = (f.vx / v) * f.speed;
        f.vy = (f.vy / v) * f.speed;
      }
      if (hitWall && sp > 0) {
        const a = (rng.next() - 0.5) * WALL_JITTER;
        const c = M.cos(a), s = M.sin(a);
        [f.vx, f.vy] = [f.vx * c - f.vy * s, f.vx * s + f.vy * c];
      }
    }
    for (const f of F) bounceOffRocks(f, t);
    if (clones.length) for (const f of F) bounceOffClones(f, t);
    const [A, B] = F;
    const dx = B.x - A.x, dy = B.y - A.y;
    const d = M.hypot(dx, dy) || 1;
    const overlap = A.radius + B.radius - d;
    // A Blade Step charge passes straight through the other ball.
    if (overlap > 0 && !A.charge && !B.charge) {
      const nx = dx / d, ny = dy / d;
      A.x -= (nx * overlap) / 2; A.y -= (ny * overlap) / 2;
      B.x += (nx * overlap) / 2; B.y += (ny * overlap) / 2;
      // Bounce apart: reflect each velocity off the contact normal.
      const da = A.vx * nx + A.vy * ny, db = B.vx * nx + B.vy * ny;
      if (da > 0) { A.vx -= 2 * da * nx; A.vy -= 2 * da * ny; }
      if (db < 0) { B.vx -= 2 * db * nx; B.vy -= 2 * db * ny; }
      // Boulders are solid: a ball shoved into one by the other ball is pushed back out.
      if (rocks.length) for (const f of F) bounceOffRocks(f, t);
      if (clones.length) for (const f of F) bounceOffClones(f, t);
    }
  };
  /** Homing projectiles: they always reach their target, and their effects apply on impact. */
  /** `via` (Gear Toss): fly to this point first (Bolt, as he moves), then home on the enemy. */
  interface Projectile { side: Side; x: number; y: number; speed: number; kind: ProjKind; land: (t: number) => void; via?: () => [number, number] }
  let projs: Projectile[] = [];
  const launch = (side: Side, speed: number, kind: ProjKind, land: (t: number) => void, from?: { x: number; y: number }, via?: () => [number, number]) => {
    const f = from ?? F[side];
    projs.push({ side, x: f.x, y: f.y, speed, kind, land, ...(via ? { via } : {}) });
  };
  const stepProjectiles = (t: number) => {
    const keep: Projectile[] = [];
    for (const q of projs) {
      const target = F[1 - q.side];
      // Gear Toss: on its way to Bolt, then it bends off him toward the enemy.
      if (q.via) {
        const [vx, vy] = q.via();
        const d = M.hypot(vx - q.x, vy - q.y);
        const step = q.speed * TICK;
        if (d <= step) { q.x = vx; q.y = vy; q.via = undefined; }
        else { q.x += ((vx - q.x) / d) * step; q.y += ((vy - q.y) / d) * step; }
        keep.push(q);
        continue;
      }
      const dx = target.x - q.x, dy = target.y - q.y;
      const d = M.hypot(dx, dy);
      const step = q.speed * TICK;
      // The path this tick: up to the target's edge if it lands, else one step.
      const len = Math.min(step, Math.max(0, d - target.radius));
      const ex = q.x + (dx / (d || 1)) * len, ey = q.y + (dy / (d || 1)) * len;
      const wall = rocks.find((k) => k.side !== q.side && segmentHitsCircle(q.x, q.y, ex, ey, k.x, k.y, k.r));
      if (wall) {
        // Any enemy projectile (basic attack, skill shot or ultimate bolt) is stopped, and chips the boulder.
        if (!wall.sturdy) wall.hits--;
        events.push({ t, kind: 'rockBlock', side: wall.side, id: wall.id, x: Math.round(q.x), y: Math.round(q.y), left: wall.hits });
        if (wall.hits <= 0) removeRock(wall, t, true);
        continue;
      }
      // A clone in the way stops the shot and pops (Roger, Dec 22): the enemy never aims at clones, but they stand in the line of fire.
      const body = clones.find((c) => c.side !== q.side && segmentHitsCircle(q.x, q.y, ex, ey, c.x, c.y, c.r));
      if (body) {
        removeClone(body, t, !body.temp, true);
        continue;
      }
      if (d - target.radius <= step) {
        q.land(t);
        checkSaves(0, t);
        checkSaves(1, t);
      } else {
        q.x += (dx / d) * step;
        q.y += (dy / d) * step;
        keep.push(q);
      }
    }
    projs = keep;
  };
  /**
   * An enemy skill or ultimate pops the Great Sage's clones in its way (Roger, Dec 22): any clone near the line from the caster to him,
   * which also covers clones standing next to him when an area hits him. Checks the casts since the last tick.
   */
  let castScan = 0;
  const popClonesOnCasts = (t: number) => {
    for (; castScan < events.length; castScan++) {
      const e = events[castScan];
      if (e.kind !== 'cast' && e.kind !== 'ult') continue;
      const caster = F[e.side], owner = F[1 - e.side];
      for (const c of clones.filter((k) => k.side !== e.side)) {
        if (segmentHitsCircle(caster.x, caster.y, owner.x, owner.y, c.x, c.y, c.r + CLONE_POP_REACH)) removeClone(c, t, !c.temp, true);
      }
    }
  };
  /** Seventy-Two Changes: +`as` attack speed for the rest of the fight, stacking (Roger, Dec 22). */
  const changesStack = (side: Side, t: number) => {
    const f = F[side], ch = f.champ.changes;
    if (!ch || f.hp <= 0) return;
    f.changesStacks++;
    events.push({ t, kind: 'buff', side, as: round1(ch.as * f.changesStacks * 100) / 100, duration: 1 });
  };
  /**
   * A clone goes. `broke`: the enemy popped a Hair Clone (he heals). `popped`: the enemy popped it (bump, shot or ability),
   * which gives an attack speed stack, ult clones included (Roger, Dec 22), unless Golden Circlet already gave it when it appeared.
   * Fading or being replaced gives nothing.
   */
  const removeClone = (c: Clone, t: number, broke: boolean, popped = false) => {
    if (!clones.includes(c)) return;
    clones = clones.filter((k) => k !== c);
    events.push({ t, kind: 'cloneGone', side: c.side, id: c.id, x: Math.round(c.x), y: Math.round(c.y), broke });
    const f = F[c.side], ch = f.champ.changes;
    if (!ch || f.hp <= 0) return;
    if (broke && !c.temp) {
      const healed = heal(f, ch.heal * f.maxHp, 'abilities');
      if (healed > 0) events.push({ t, kind: 'heal', side: c.side, uid: -1, amount: round1(healed) });
    }
    if (popped && !c.granted) changesStack(c.side, t);
  };
  /** Drops a clone of `side` at x, y. Hair Clone's clones stay until destroyed (a new one past the cap replaces the oldest). */
  const dropClone = (side: Side, x: number, y: number, t: number, temp: boolean, life = Infinity) => {
    const f = F[side];
    const cd = f.champ.skills.find((k) => k.clone)?.clone;
    if (!cd) return null;
    if (f.circletCap !== null) {
      // Golden Circlet: one shared cap for both kinds; past it the oldest clone goes (replaced, not popped).
      const mine = clones.filter((c) => c.side === side);
      for (let n = mine.length; n >= f.circletCap; n--) removeClone(mine[mine.length - n], t, false);
    } else if (!temp) {
      const mine = clones.filter((c) => c.side === side && !c.temp);
      for (let n = mine.length; n >= cd.max; n--) removeClone(mine[mine.length - n], t, false);
    }
    const r = f.champ.body.radius;
    x = Math.min(ARENA.w - r, Math.max(r, x));
    y = Math.min(ARENA.h - r, Math.max(r, y));
    // One touch pops a clone, so it has no real HP pool (kept at 1 for the drawn ring).
    const hp = 1;
    const c: Clone = { id: cloneIds++, side, x, y, r, hp, maxHp: hp, ang: f.wpnAngle + Math.PI / 2, hitAt: [-Infinity, -Infinity], until: t + life, temp, granted: false };
    clones.push(c);
    events.push({ t, kind: 'clone', side, id: c.id, x: Math.round(x), y: Math.round(y), r, temp });
    // Golden Circlet (Roger, Dec 22): every clone gives its Seventy-Two Changes stack as soon as it appears.
    if (f.circletCap !== null) {
      c.granted = true;
      changesStack(side, t);
    }
    return c;
  };
  /** A clone of `side` shoots its staff at the enemy for `amount` physical damage. */
  const cloneThrust = (c: Clone, amount: number, t: number, src: 'skill' | 'ult', name: string) => {
    const side = c.side, foe = F[1 - side];
    events.push({ t, kind: 'thrust', side, x0: Math.round(c.x), y0: Math.round(c.y), x1: Math.round(foe.x), y1: Math.round(foe.y) });
    if (t <= foe.stasisUntil || foe.hp <= 0) return;
    const { blocked } = takeDamage(foe, amount, t, false, src);
    events.push({ t, kind: 'hit', side, uid: -1, amount, blocked, crit: false, magic: false, skill: name });
  };
  /** The enemy bounces off the Great Sage's clones (no damage), popping them; he walks through his own. */
  const bounceOffClones = (f: FighterRt, t: number) => {
    const side = F.indexOf(f) as Side;
    for (const c of [...clones]) {
      if (c.side === side) continue;
      const dx = f.x - c.x, dy = f.y - c.y;
      const d = M.hypot(dx, dy);
      const overlap = f.radius + c.r - d;
      if (overlap <= 0) continue;
      // Thousand Hairs (Roger, Dec 22): a clone the enemy touches bounces it back, then vanishes, so the ring can't trap it
      // (it isn't destroyed, so no Seventy-Two Changes).
      // Roger, Dec 22: a clone the enemy bumps into bounces it back and pops. Hair Clone's counts as destroyed (Seventy-Two Changes);
      // a Thousand Hairs clone just vanishes.
      removeClone(c, t, !c.temp, true);
      const nx = d > 1e-6 ? dx / d : 0, ny = d > 1e-6 ? dy / d : -1;
      f.x += nx * overlap;
      f.y += ny * overlap;
      const dot = f.vx * nx + f.vy * ny;
      if (dot < 0) { f.vx -= 2 * dot * nx; f.vy -= 2 * dot * ny; }
      if (t <= f.knockUntil) {
        f.knockUntil = t;
        const v = M.hypot(f.vx, f.vy) || 1;
        f.vx = (f.vx / v) * f.speed;
        f.vy = (f.vy / v) * f.speed;
      }
      f.x = Math.min(ARENA.w - f.radius, Math.max(f.radius, f.x));
      f.y = Math.min(ARENA.h - f.radius, Math.max(f.radius, f.y));
    }
  };
  const removeRock = (k: Rock, t: number, broke: boolean) => {
    rocks = rocks.filter((r) => r !== k);
    events.push({ t, kind: 'rockGone', side: k.side, id: k.id, x: Math.round(k.x), y: Math.round(k.y), broke });
  };
  /** Stonewall: drop a boulder just in front of the caster, toward the enemy. */
  const dropRock = (side: Side, sk: SkillDef, t: number, scatter = false) => {
    const rk = sk.rock!;
    const f = F[side], foe = F[1 - side];
    const r = rk.radius * (1 + rk.growthSize * f.growth);
    let dx = foe.x - f.x, dy = foe.y - f.y;
    const d = M.hypot(dx, dy) || 1;
    dx /= d; dy /= d;
    const off = f.radius + r + 6;
    // Always leave a lane wide enough for either ball between the boulder and every wall, so nobody gets wedged
    // in behind it (a ball under the boulder is pushed out into open space).
    const ball = Math.max(F[0].radius, F[1].radius);
    const lane = 2 * ball * 1.3 + 8;
    let x = Math.min(ARENA.w - r - lane, Math.max(r + lane, f.x + dx * off));
    let y = Math.min(ARENA.h - r - lane, Math.max(r + lane, f.y + dy * off));
    // Worldspine Core (Roger): the ultimate's boulders land at random open spots, clear of both champions and of
    // other boulders by a ball's width, so nobody gets boxed in. No open spot found: no boulder.
    if (scatter) {
      let found = false;
      for (let tries = 0; tries < 80 && !found; tries++) {
        // Anywhere in the arena; a boulder too close to a wall for a ball to slip past is pushed flush against it.
        const snap = (v: number, max: number) => (v - r < 2 * ball + 4 ? r : max - v - r < 2 * ball + 4 ? max - r : v);
        const cx = snap(r + rng.next() * (ARENA.w - 2 * r), ARENA.w), cy = snap(r + rng.next() * (ARENA.h - 2 * r), ARENA.h);
        const clearOfBalls = F.every((b) => M.hypot(b.x - cx, b.y - cy) >= b.radius + r + ball * 1.2);
        const clearOfRocks = rocks.every((k) => M.hypot(k.x - cx, k.y - cy) >= k.r + r + 2 * ball + 4);
        if (clearOfBalls && clearOfRocks) { x = cx; y = cy; found = true; }
      }
      if (!found) return false;
    }
    // Worldspine Core raises the limit by the boulders its ultimate drops.
    const mine = rocks.filter((k) => k.side === side);
    for (let n = mine.length; n >= rk.max + f.ultRocks; n--) removeRock(mine[mine.length - n], t, true);
    // Worldspine Core: every boulder is sturdy (projectiles never break it) and hits harder on a bounce.
    const k: Rock = { id: rockIds++, side, x, y, r, until: t + rk.duration, hits: rk.hits, ...(f.rockBuff ? { sturdy: true, bounce: f.rockBuff } : {}) };
    rocks.push(k);
    events.push({ t, kind: 'rock', side, id: k.id, x: Math.round(x), y: Math.round(y), r: round1(r) });
    // Did it land on (or right next to) the enemy?
    return M.hypot(foe.x - x, foe.y - y) - foe.radius - r <= rk.impact;
  };

  const snapshots: Snapshot[] = [];
  const totals: [FightTotals, FightTotals] = [emptyTotals(), emptyTotals()];
  let fatigueDmg = 0;
  let nextFatigue = FATIGUE_START;

  const snap = (t: number) =>
    snapshots.push({
      t: round1(t),
      hp: [Math.max(0, Math.ceil(F[0].hp)), Math.max(0, Math.ceil(F[1].hp))],
      maxHp: [F[0].maxHp, F[1].maxHp],
      armor: [Math.round(F[0].armor), Math.round(F[1].armor)],
      mr: [Math.round(F[0].mr), Math.round(F[1].mr)],
      shield: [Math.round(F[0].shield), Math.round(F[1].shield)],
      mana: [Math.floor(F[0].mana), Math.floor(F[1].mana)],
      pos: [[Math.round(F[0].x), Math.round(F[0].y)], [Math.round(F[1].x), Math.round(F[1].y)]],
      cd: [[round1(F[0].skillCd[0]), round1(F[0].skillCd[1])], [round1(F[1].skillCd[0]), round1(F[1].skillCd[1])]],
      ult: [Math.min(1, round1(F[0].ultCharge / F[0].ultCost)), Math.min(1, round1(F[1].ultCharge / F[1].ultCost))],
      size: [round1(F[0].radius), round1(F[1].radius)],
      proj: projs.map((q) => [Math.round(q.x), Math.round(q.y), q.side, q.kind]),
      ...(F[0].markThr || F[1].markThr ? { mark: [F[0].markThr, F[1].markThr] as [number, number] } : {}),
      ...(F[0].pet || F[1].pet
        ? {
            pets: F.flatMap((f, i) => {
              const p = f.pet;
              if (!p || p.mode === 'broken') return [];
              const st = p.mode === 'orbit' ? 0 : p.mode === 'park' ? 1 : 2;
              return [[Math.round(p.x), Math.round(p.y), i as Side, st] as [number, number, Side, 0 | 1 | 2]];
            }),
            parts: F.flatMap((f, i) => (f.pet?.parts ?? []).map((p) => [Math.round(p.x), Math.round(p.y), i as Side] as [number, number, Side])),
            rebuild: F.map((f) => (f.pet?.mode === 'broken' ? round1(Math.max(0, f.pet.rebuildAt - t)) : 0)) as [number, number],
          }
        : {}),
      ...(F[0].champ.auto?.orbit || F[1].champ.auto?.orbit
        ? { wpn: F.map((f) => (f.champ.auto?.orbit ? round1(f.wpnAngle) : null)) as [number | null, number | null] }
        : {}),
      ...(galaxies.length
        ? { stars: galaxies.flatMap((o) => o.alive.flatMap((a, i) => (a ? [[...starPos(o, i, t).map(Math.round), o.side] as [number, number, Side]] : []))) }
        : {}),
      ...(F[0].spores.length || F[1].spores.length ? { spores: [F[0].spores.length, F[1].spores.length] as [number, number] } : {}),
      ...(F[0].tarStacks || F[1].tarStacks ? { oil: [F[0].tarStacks, F[1].tarStacks] as [number, number] } : {}),
      ...(F[0].tarBurns.length || F[1].tarBurns.length
        ? (() => {
            const fire = F.map((f) => Math.round(100 * f.tarBurns.reduce((a, b) => a + (t <= b.until ? b.pct : 0), 0) * 10) / 10) as [number, number];
            return fire[0] || fire[1] ? { tarFire: fire } : {};
          })()
        : {}),
      ...(mines.length ? { mines: mines.map((m) => [Math.round(m.x), Math.round(m.y), m.r, m.side, t >= m.armAt - 1e-9 ? 1 : 0, m.look === 'tar' ? 1 : m.vx !== undefined ? 2 : 0] as [number, number, number, Side, 0 | 1, 0 | 1 | 2]) } : {}),
      ...(blades.length ? { blades: blades.map((b) => [Math.round(b.x), Math.round(b.y), b.side, b.flying ? 1 : 0, b.id] as [number, number, Side, 0 | 1, number]) } : {}),
      ...(phyls.length ? { phyl: phyls.map((p) => [Math.round(p.x), Math.round(p.y), p.r, p.side] as [number, number, number, Side]) } : {}),
      ...(zones.length ? { zones: zones.map((z) => [Math.round(z.x), Math.round(z.y), z.r, z.side, z.landed ? 1 : 0] as [number, number, number, Side, 0 | 1]) } : {}),
      ...(minions.length ? { minions: minions.map((m) => [Math.round(m.x), Math.round(m.y), m.r, m.side] as [number, number, number, Side]) } : {}),
      ...(traps.length ? { traps: traps.map((k) => [Math.round(k.x), Math.round(k.y), round1(k.r), k.side] as [number, number, number, Side]) } : {}),
      ...(clones.length ? { clones: clones.map((c) => [Math.round(c.x), Math.round(c.y), c.r, c.side, round1(Math.max(0, c.hp / c.maxHp)), round1(c.ang), c.id, c.temp ? 1 : 0] as [number, number, number, Side, number, number, number, 0 | 1]) } : {}),
      ...(rocks.length ? { rocks: rocks.map((k) => [Math.round(k.x), Math.round(k.y), round1(k.r), k.side, k.hits] as [number, number, number, Side, number]) } : {}),
      ...(hasScorch
        ? {
            scorch: {
              cells: [fireCount[0], fireCount[1]] as [number, number],
              burn: [burnStacks(0, t), burnStacks(1, t)] as [number, number],
              dragon: [t <= F[0].dragonUntil ? 1 : 0, t <= F[1].dragonUntil ? 1 : 0] as [0 | 1, 0 | 1],
              ...(waves.length ? { waves: waves.map((w) => [Math.round(w.x - w.uy * w.half), Math.round(w.y + w.ux * w.half), Math.round(w.x + w.uy * w.half), Math.round(w.y - w.ux * w.half), w.side] as [number, number, number, number, Side]) } : {}),
            },
          }
        : {}),
      ...(beams.length || burners.length || fields.length || F[0].orbital || F[1].orbital
        ? {
            doom: {
              ...(beams.length ? { beams: beams.map((b) => [Math.round(b.x0), Math.round(b.y0), Math.round(b.x1), Math.round(b.y1), b.side, t - b.firedAt < BEAM_FLASH - 1e-9 ? 1 : 0] as [number, number, number, number, Side, 0 | 1]) } : {}),
              ...(burners.some((z) => z.kind === 'wall') ? { walls: burners.filter((z) => z.kind === 'wall').map((z) => [Math.round(z.x0), Math.round(z.y0), Math.round(z.x1), Math.round(z.y1), z.side] as [number, number, number, number, Side]) } : {}),
              ...(burners.some((z) => z.kind === 'pool') ? { pools: burners.filter((z) => z.kind === 'pool').map((z) => [Math.round(z.x0), Math.round(z.y0), z.r, z.side] as [number, number, number, Side]) } : {}),
              ...(fields.length ? { fields: fields.map((z) => [Math.round(z.x), Math.round(z.y), z.r, z.side] as [number, number, number, Side]) } : {}),
              ...(F[0].orbital || F[1].orbital
                ? { reticles: F.flatMap((f, i) => (f.orbital ? [[Math.round(f.orbital.x), Math.round(f.orbital.y), f.orbital.r, i as Side, round1(Math.min(1, (t - f.orbital.start) / Math.max(0.01, f.orbital.lockAt - f.orbital.start)))] as [number, number, number, Side, number]] : [])) }
                : {}),
            },
          }
        : {}),
    });

  /**
   * Percentage mitigation: armor cuts physical damage and magic resist cuts magic damage
   * by 100 / (100 + stat). What's left hits shield first, then HP.
   */
  const takeDamage = (f: FighterRt, amount: number, t: number, magic = false, src: 'auto' | 'skill' | 'ult' | 'thorns' = 'auto', pierceVeil = false) => {
    const me = totals[F.indexOf(f)];
    const them = totals[1 - F.indexOf(f)];
    if (t <= (pierceVeil ? f.itemStasisUntil : f.stasisUntil)) {
      me.invulnerable += amount;
      return { dealt: 0, hpLost: 0, blocked: amount };
    }
    const attacker = F[1 - F.indexOf(f)];
    // Damage Switcher: the attacker's physical damage lands as magic and its magic as physical (not Thorns).
    if (attacker.swapDamage && src !== 'thorns') magic = !magic;
    // Kesh: bonus damage against ranged champions.
    if (src !== 'thorns' && attacker.champ.bonusVsRanged && f.champ.auto?.projectile) amount *= 1 + attacker.champ.bonusVsRanged;
    // Fallen King's Edge: physical damage grows against enemies with more max HP than you (answers Pebble's HP stacking).
    if (src !== 'thorns' && !magic && attacker.giantSlayer > 0 && f.maxHp > attacker.maxHp)
      amount *= 1 + Math.min(GIANT_SLAYER_CAP, (attacker.giantSlayer * (f.maxHp - attacker.maxHp)) / 100);
    // Gauntlet boon: more damage for arriving at the boss with lives to spare.
    if (attacker.boonDamage) amount *= 1 + attacker.boonDamage;
    // Doom Mark (Hektor): skills and the ultimate hit harder on an enemy standing in his zones.
    if (attacker.champ.doomMark && (src === 'skill' || src === 'ult') && inDoomZone(F.indexOf(attacker) as Side)) amount *= 1 + attacker.champ.doomMark;
    const pen = magic ? attacker.magicPen : src === 'thorns' ? 0 : attacker.armorPen;
    const stat = Math.max(0, (magic ? f.mr : f.armor) * (1 - pen));
    // Blade Step (Varrie): less damage taken during the charge and a little after.
    const landed = ((amount * 100) / (100 + stat)) * (f.chargeReduce ? 1 - f.chargeReduce.amount : 1);
    const fromShield = Math.min(f.shield, landed);
    f.shield -= fromShield;
    const hpLost = landed - fromShield;
    f.hp -= hpLost;
    me.mitigated += amount - landed;
    me.absorbed += fromShield;
    me.taken.enemy += landed;
    them.dealt[src] += landed;
    them.dealt[magic ? 'magic' : 'physical'] += landed;
    return { dealt: landed, hpLost, blocked: amount - landed };
  };

  const heal = (f: FighterRt, amount: number, src: 'regen' | 'lifesteal' | 'abilities' | 'items') => {
    const before = f.hp;
    f.hp = Math.min(f.maxHp, f.hp + amount);
    totals[F.indexOf(f)].healed[src] += f.hp - before;
    return f.hp - before;
  };
  const addShield = (f: FighterRt, amount: number) => {
    f.shield += amount;
    totals[F.indexOf(f)].shieldGained += amount;
  };

  /** Thorns: the defender hurts `side` back for each basic attack, skill hit and ultimate hit it lands (Roger, Dec 1). Not burns, boulder bounces or Split Shot. */
  const reflectThorns = (side: Side, t: number) => {
    const f = F[side];
    const foeSide = (1 - side) as Side;
    const foe = F[foeSide];
    // Thorns loses ties to damage (Roger, Dec 1): a hit that kills the defender (with no revive left) reflects nothing.
    if (foe.hp <= 0 && !(foe.revive && !foe.revive.used)) return;
    const thorns = foe.thorns + (t <= foe.ultThornsUntil ? foe.ultThorns : 0);
    if (thorns > 0 && t > foe.stasisUntil && f.hp > 0) {
      takeDamage(f, thorns, t, false, 'thorns');
      events.push({ t, kind: 'thorns', side: foeSide, amount: thorns });
    }
  };

  /** Once-per-battle saves: stasis at low HP, revive at 0 HP. */
  const checkSaves = (side: Side, t: number) => {
    const f = F[side];
    if (f.stasis && !f.stasis.used && f.hp > 0 && f.hp <= f.maxHp * f.stasis.def.stasis!.threshold) {
      f.stasis.used = true;
      const d = f.stasis.def.stasis!.duration;
      f.stasisUntil = t + d;
      f.itemStasisUntil = t + d;
      events.push({ t, kind: 'stasis', side, uid: f.stasis.p.uid, duration: d });
    }
    // Morwen: back once while her phylactery stands.
    if (f.hp <= 0 && !f.phylUsed && f.champ.boss?.phylactery && phyls.some((p) => p.side === side)) {
      f.phylUsed = true;
      const before = Math.max(0, f.hp);
      f.hp = Math.round(f.maxHp * f.champ.boss.phylactery.hpPct);
      totals[side].healed.revive += f.hp - before;
      events.push({ t, kind: 'revive', side, uid: -1, amount: f.hp });
      return;
    }
    if (f.revive && !f.revive.used && f.hp <= 0) {
      f.revive.used = true;
      const before = Math.max(0, f.hp);
      const { hpPct, maxHp } = f.revive.def.revive!;
      f.hp = Math.round(Math.min(f.maxHp * hpPct, maxHp));
      totals[side].healed.revive += f.hp - before;
      events.push({ t, kind: 'revive', side, uid: f.revive.p.uid, amount: f.hp });
    }
  };

  const magicMult = (f: FighterRt, foe: FighterRt) => {
    let amp = 1 + f.magicAmp;
    if (f.execute && foe.hp <= foe.maxHp * f.execute.threshold) amp += f.execute.bonus;
    return amp;
  };

  const basicAttack = (side: Side, t: number) => {
    const f = F[side];
    const auto = f.champ.auto;
    f.autosFired++;
    // Bullseye (Wren): every Nth basic attack is a sure crit.
    const crit = (f.champ.critEvery ? f.autosFired % f.champ.critEvery === 0 : false) || (f.autoCrit && rng.next() < f.crit);
    // Rex's Legendary: the first basic attack after an ability hits harder.
    const pitch = f.pitchReady && f.pitchAmp > 0 ? f.pitchAmp : 1;
    f.pitchReady = false;
    const dmg = Math.round(((auto?.adRatio ?? 1) * f.ad + (auto?.apRatio ?? 0) * f.ap) * (crit ? f.critMult : 1) * pitch);
    // Gear Toss (Tilly): a gear whose path to the enemy passes near Bolt flies to him and bends off him, harder (drawn as kind 3).
    const pet = f.pet, pd = f.champ.pet;
    let bent = false;
    if (auto?.projectile && pet && pd && (pet.mode === 'orbit' || pet.mode === 'park')) {
      const foe = F[1 - side];
      const toPet = M.hypot(pet.x - f.x, pet.y - f.y), toFoe = M.hypot(foe.x - f.x, foe.y - f.y);
      if (toPet < toFoe && segmentHitsCircle(f.x, f.y, foe.x, foe.y, pet.x, pet.y, pd.bend + PET_R)) {
        const amped = Math.round(dmg * (1 + pd.bendAmp));
        launch(side, auto.projectile.speed, 3, (t2) => landAuto(side, t2, amped, crit, !!auto.magic), undefined, () => [pet.x, pet.y]);
        bent = true;
      }
    }
    // Kind 3 on a non-Wren bolt: Hektor's charged Snare Shot (drawn in its own colour, Roger).
    if (bent) { /* Gear Toss: already thrown */ }
    else if (auto?.projectile) launch(side, auto.projectile.speed, f.fieldShot || pitch > 1 ? 3 : 0, (t2) => landAuto(side, t2, dmg, crit, !!auto.magic));
    else landAuto(side, t, dmg, crit, !!auto?.magic);
    // Tempest Bow: a second arrow for a share of the damage (no further on-hit effects).
    if (f.splitShot > 0) {
      const extra = Math.round(dmg * f.splitShot);
      launch(side, auto?.projectile?.speed ?? 800, 0, (t2) => {
        const { blocked } = takeDamage(F[1 - side], extra, t2, !!auto?.magic);
        events.push({ t: t2, kind: 'hit', side, uid: -1, amount: extra, blocked, crit, magic: !!auto?.magic, skill: 'Split Shot' });
      });
    }
  };

  /** A basic attack lands: on-hit effects, lifesteal, Thorns and ult charge. */
  const landAuto = (side: Side, t: number, dmg: number, crit: boolean, magic: boolean) => {
    const f = F[side];
    const foeSide = (1 - side) as Side;
    const foe = F[foeSide];
    // On-hit bonus physical damage from items (Leviathan Slayer, Fallen King's Edge).
    f.autosLanded++;
    // Fallen King's Edge: current-HP damage at most once every HP_ON_HIT_CD s, so fast attackers don't stack it.
    let bonus = 0;
    if (f.currentHpOnHit > 0 && t - f.hpOnHitAt >= HP_ON_HIT_CD - 1e-9) {
      bonus = Math.max(0, foe.hp) * f.currentHpOnHit;
      f.hpOnHitAt = t;
    }
    // War Hammer / Colossus Maul: Crushing Blow, bonus damage from your own max HP (grows with Pebble's Growth) plus a stun, once per cooldown.
    // The stun is melee only (Roger): ranged champions (projectile autos) keep the bonus damage but never stun.
    const melee = !f.champ.auto?.projectile;
    let crushStun = 0;
    if (f.crushingBlow && t - f.crushingAt >= f.crushingBlow.cooldown - 1e-9) {
      bonus += f.maxHp * f.crushingBlow.maxHpPct;
      if (melee) crushStun = f.crushingBlow.stun;
      f.crushingAt = t;
    }
    if (f.nthHit && f.autosLanded % f.nthHit.every === 0) bonus += f.nthHit.base + f.nthHit.ad * f.ad;
    dmg = Math.round(dmg + bonus);
    const { blocked, dealt } = takeDamage(foe, dmg, t, magic);
    events.push({ t, kind: 'hit', side, uid: -1, amount: dmg, blocked, crit, magic });
    // Runic Snare: the next basic attack after the enemy is caught adds a skill hit (Roger: skill damage, AP ratio, Doom Mark applies).
    if (f.fieldShot && foe.hp > 0) {
      const fs = f.fieldShot;
      f.fieldShot = null;
      const extra = Math.round((fs.base + fs.ap * f.ap) * magicMult(f, foe));
      const r = takeDamage(foe, extra, t, true, 'skill');
      events.push({ t, kind: 'hit', side, uid: -1, amount: extra, blocked: r.blocked, crit: false, magic: true, skill: 'Snare Shot' });
    }
    // Bite (Searra): this basic attack bites, harder and healing double on a burning enemy, and sets a big patch of fire under it.
    if (f.biteReady && foe.hp > 0) {
      const b = f.biteReady;
      f.biteReady = null;
      const burning = burnStacks((1 - side) as Side, t) > 0;
      const extra = Math.round((b.base + b.ap * f.ap) * magicMult(f, foe) * (burning ? b.burningDamage : 1));
      const r = takeDamage(foe, extra, t, true, 'skill');
      events.push({ t, kind: 'hit', side, uid: -1, amount: extra, blocked: r.blocked, crit: false, magic: true, skill: 'Gorge' });
      const healed = heal(f, (b.heal.base + b.heal.ap * f.ap) * (burning ? b.burningHeal : 1), 'abilities');
      if (healed > 0) events.push({ t, kind: 'heal', side, uid: -1, amount: round1(healed) });
      ignite(side, t, foe.x, foe.y, b.ignite);
    }
    // Berserker's Heart: hits while Berserk don't charge the ultimate (Roger).
    if (t > f.berserkUntil && ultCharging(f, t)) f.ultCharge += f.champ.ult.chargePerAuto + (crit ? f.champ.critCharge ?? 0 : 0);
    if (f.rampAs && f.rampStacks < f.rampAs.max) f.rampStacks++;
    if (f.lifesteal > 0 && dealt > 0) {
      const want = dealt * f.lifesteal;
      const healed = heal(f, want, 'lifesteal');
      if (healed > 0) events.push({ t, kind: 'heal', side, uid: -1, amount: round1(healed), lifesteal: true });
      const extra = Math.min(want - healed, f.overhealCap - f.overhealGiven);
      if (extra > 0.5) {
        f.overhealGiven += extra;
        addShield(f, Math.round(extra));
        events.push({ t, kind: 'shield', side, uid: -1, amount: Math.round(extra) });
      }
    }
    reflectThorns(side, t);
    // Wind-Up (Tilly): each basic attack that lands gives her mana.
    if (f.champ.pet?.manaOnHit) f.mana = Math.min(f.champ.mana.max, f.mana + f.champ.pet.manaOnHit);
    // Varrie: every few basic attacks drop a blade past the enemy.
    if (f.champ.blades && f.autosLanded % f.champ.blades.perAutos === 0) dropBlades(side, 1);
    const stun = Math.max(melee ? f.attackStun : 0, crushStun);
    if (stun > 0) {
      stunFoe(foe, stun, t);
      events.push({ t, kind: 'stun', side, uid: -1, duration: stun });
    }
  };

  // ---- Burdock's plants ----
  const hasPlants = F.some((f) => f.plants.length > 0);
  /** A Sporecap poison stack on `foe` (at most `max`; a full set refreshes its oldest stack). */
  const addSpore = (f: FighterRt, foe: FighterRt, pl: PlantRt, t: number, n = 1) => {
    const sp = pl.plant.spore ?? f.plants.map((q) => q.plant.spore).find((x) => !!x);
    if (!sp || t <= foe.itemStasisUntil) return;
    foe.spores = foe.spores.filter((u) => t <= u);
    for (let k = 0; k < n; k++) {
      if (foe.spores.length >= sp.max) foe.spores.shift();
      foe.spores.push(t + sp.duration);
    }
    foe.sporeDps = Math.max(foe.sporeDps, (sp.base + sp.ad * f.ad) * pl.it.power);
  };
  /** Plant passives that act in the arena: Thornbush shots and Sporecap poison, each only while the enemy is near the plant. */
  const stepPlants = (t: number) => {
    for (const side of [0, 1] as const) {
      const f = F[side], foe = F[1 - side];
      if (f.hp <= 0 || foe.hp <= 0) continue;
      for (const pl of f.plants) {
        const every = pl.plant.thorn?.every ?? pl.plant.spore?.every;
        if (!every || t < pl.nextAt - 1e-9 || t <= foe.veilUntil) continue;
        const d = M.hypot(foe.x - pl.x, foe.y - pl.y) - foe.radius;
        if (pl.plant.thorn && d <= pl.plant.thorn.range) {
          pl.nextAt = t + every;
          const th = pl.plant.thorn;
          const dmg = Math.round((th.base + th.ad * f.ad) * pl.it.power * 10) / 10;
          launch(side, 700, 7, (t2) => {
            if (foe.hp <= 0) return;
            const { blocked } = takeDamage(foe, dmg, t2, false, 'skill');
            events.push({ t: t2, kind: 'hit', side, uid: pl.it.p.uid, amount: dmg, blocked, crit: false, magic: false, skill: pl.it.def.name });
          }, pl);
        } else if (pl.plant.spore && d <= pl.plant.spore.range) {
          pl.nextAt = t + every;
          addSpore(f, foe, pl, t);
        }
      }
    }
  };
  /** Photosynthesis: one plant fires its active. `echo` = fired again by a booster plant (boosters never re-fire each other). */
  const bloom = (side: Side, pl: PlantRt, t: number, echo = false) => {
    const f = F[side], foeSide = (1 - side) as Side, foe = F[foeSide];
    const a = pl.plant.active;
    const uid = pl.it.p.uid, name = pl.it.def.name;
    if (a.kind === 'echo') {
      if (echo) return;
      events.push({ t, kind: 'bloom', side, uid, plant: pl.it.def.id, x: pl.x, y: pl.y });
      for (const o of f.plants)
        {
        if (o === pl || o.plant.active.kind === 'echo') continue;
        // 'column': only the plants in the cells directly above and directly below this one.
        const hit = a.scope === 'all' || (a.scope === 'column' ? o.it.p.x === pl.it.p.x && Math.abs(o.it.p.y - pl.it.p.y) === 1 : areAdjacent(pl.it.p, o.it.p));
        if (hit) bloom(side, o, t, true);
      }
      return;
    }
    events.push({ t, kind: 'bloom', side, uid, plant: pl.it.def.id, x: pl.x, y: pl.y });
    if (a.kind === 'thorns') {
      const dmg = Math.round((a.base + a.ad * f.ad) * 10) / 10;
      for (let k = 0; k < a.count; k++)
        launch(side, 520 + 70 * k, 7, (t2) => {
          if (foe.hp <= 0) return;
          const { blocked } = takeDamage(foe, dmg, t2, false, 'ult');
          events.push({ t: t2, kind: 'hit', side, uid, amount: dmg, blocked, crit: false, magic: false, skill: name });
        }, pl);
    } else if (a.kind === 'shield') {
      const amt = Math.round(a.base + a.ad * f.ad + (a.maxHp ?? 0) * f.maxHp);
      addShield(f, amt);
      events.push({ t, kind: 'shield', side, uid, amount: amt });
      if (a.thorns) {
        f.ultThorns = a.thorns.amount;
        f.ultThornsUntil = t + a.thorns.duration;
      }
      if (a.cleanse && t < f.stunUntil) f.stunUntil = t;
    } else if (a.kind === 'heal') {
      const healed = heal(f, a.base + a.ad * f.ad, 'abilities');
      if (healed > 0) events.push({ t, kind: 'heal', side, uid, amount: round1(healed) });
    } else if (a.kind === 'poison') {
      addSpore(f, foe, pl, t, pl.plant.spore?.max ?? 1);
    } else if (a.kind === 'root') {
      if (t > foe.stasisUntil && foe.hp > 0) {
        foe.rootUntil = Math.max(foe.rootUntil, t + a.duration);
        events.push({ t, kind: 'snare', side, duration: a.duration });
      }
    } else if (a.kind === 'beam') {
      if (foe.hp <= 0) return;
      const dmg = Math.round(a.base + a.ad * f.ad);
      const { blocked, dealt } = takeDamage(foe, dmg, t, false, 'ult');
      events.push({ t, kind: 'hit', side, uid, amount: dmg, blocked, crit: false, magic: false, skill: name });
      reflectThorns(side, t);
      const healed = heal(f, dealt * a.heal, 'abilities');
      if (healed > 0) events.push({ t, kind: 'heal', side, uid, amount: round1(healed) });
    }
  };
  /** Leechvine: drag the held enemy toward the caster and drain it, tick by tick. */
  const stepLeech = (side: Side, t: number) => {
    const f = F[side], foe = F[1 - side];
    const l = f.leech;
    if (!l) return;
    if (f.hp <= 0 || foe.hp <= 0) { f.leech = null; return; }
    if (t > foe.stasisUntil && !foe.charge && !f.charge) {
      const dx = f.x - foe.x, dy = f.y - foe.y;
      const d = M.hypot(dx, dy) || 1;
      const step = Math.min(l.pull * TICK, Math.max(0, d - f.radius - foe.radius - 2));
      foe.x = Math.min(ARENA.w - foe.radius, Math.max(foe.radius, foe.x + (dx / d) * step));
      foe.y = Math.min(ARENA.h - foe.radius, Math.max(foe.radius, foe.y + (dy / d) * step));
    }
    while (f.leech && t >= l.next - 1e-9) {
      l.next += l.every;
      const { blocked, dealt } = takeDamage(foe, l.per, t, l.magic, 'skill');
      events.push({ t, kind: 'hit', side, uid: -1, amount: l.per, blocked, crit: false, magic: l.magic, skill: l.name });
      const healed = heal(f, dealt * l.heal, 'abilities');
      if (healed > 0) events.push({ t, kind: 'heal', side, uid: -1, amount: round1(healed) });
      checkSaves((1 - side) as Side, t);
      if (l.next > l.until + 1e-9) f.leech = null;
    }
  };

  /** `drop` (Big Boom's reseed): place this trap skill's trap at x, y, already armed, without a cast. */
  // ---- Tilly's clockwork dog, Bolt ----
  const hasPets = F.some((f) => !!f.pet);
  /** Where Bolt belongs at Tilly's side, on his circle around her, at angle `ang`. */
  const petHome = (f: FighterRt, ang: number): [number, number] => {
    const d = f.radius + f.champ.pet!.orbit;
    return [f.x + M.cos(ang) * d, f.y + M.sin(ang) * d];
  };
  /** Where Bolt runs when parked: a circle of radius park around his Fetch! spot (kept inside the walls), at angle `ang`. */
  const parkPoint = (f: FighterRt, ang: number): [number, number] => {
    const pet = f.pet!, r = f.champ.pet!.park, m = PET_R + 4;
    return [Math.min(ARENA.w - m, Math.max(m, pet.spot!.x + M.cos(ang) * r)), Math.min(ARENA.h - m, Math.max(m, pet.spot!.y + M.sin(ang) * r))];
  };
  /** Is the enemy's body within `r` of Bolt (he is in one piece)? */
  // Where Fetch! sends Bolt: just past the enemy, on the line from him through it.
  const fetchSpot = (px: number, py: number, foe: FighterRt, past: number) => {
    const dx = foe.x - px, dy = foe.y - py, d = M.hypot(dx, dy) || 1, m = PET_R + 4, k = foe.radius + PET_R + past;
    return { x: Math.min(ARENA.w - m, Math.max(m, foe.x + (dx / d) * k)), y: Math.min(ARENA.h - m, Math.max(m, foe.y + (dy / d) * k)) };
  };
  const fetchShield = (f: FighterRt) => {
    const fe = f.champ.skills.find((k) => k.fetch)?.fetch;
    return fe ? Math.round(fe.shield.base + fe.shield.ap * f.ap) : 0;
  };
  // Tilly: Bolt can Rattle when he is circling (her or his spot) or has just run through the enemy on Fetch!.
  const canRattle = (pet: PetRt | null) =>
    !!pet && (pet.mode === 'orbit' || pet.mode === 'park' || (pet.mode === 'run' && !!pet.run?.fetch?.hit));
  // ...and Rattle could go off right now (off cooldown, mana for it).
  const rattleReady = (f: FighterRt) => {
    const k = f.champ.skills[1];
    return !!k.rattle && canRattle(f.pet) && f.skillCd[1] <= 1e-9 && f.mana >= k.cost;
  };
  // Circling (her or his spot) or running home, Bolt nips an enemy he runs into (`from`: where he was a tick ago, for a run).
  const nip = (side: Side, t: number, from?: [number, number]) => {
    const f = F[side], pet = f.pet!, pd = f.champ.pet!, foe = F[1 - side];
    if (t < pet.nipAt - 1e-9 || foe.hp <= 0 || f.hp <= 0 || t <= foe.stasisUntil) return;
    const touch = from
      ? segmentHitsCircle(from[0], from[1], pet.x, pet.y, foe.x, foe.y, foe.radius + PET_R)
      : M.hypot(foe.x - pet.x, foe.y - pet.y) <= foe.radius + PET_R;
    if (!touch) return;
    pet.nipAt = t + pd.nip.every;
    const dmg = Math.round((pd.nip.base + pd.nip.ap * f.ap) * magicMult(f, foe));
    const { blocked } = takeDamage(foe, dmg, t, true, 'skill');
    events.push({ t, kind: 'hit', side, uid: -1, amount: dmg, blocked, crit: false, magic: true, skill: 'Nip' });
    reflectThorns(side, t);
    checkSaves((1 - side) as Side, t);
    checkSaves(side, t);
  };
  const nearPet = (f: FighterRt, foe: FighterRt, r: number) =>
    !!f.pet && f.pet.mode !== 'broken' && M.hypot(foe.x - f.pet.x, foe.y - f.pet.y) - foe.radius <= r;
  /** Send Bolt running home to Tilly (bringing `shield`, if any). */
  const runHome = (f: FighterRt, shield?: number) => {
    const pet = f.pet!;
    pet.spot = null;
    pet.mode = 'run';
    pet.run = { to: 'home', x: pet.x, y: pet.y, speed: f.champ.pet!.speed, ...(shield ? { shield } : {}) };
  };
  /** Shove the enemy sideways off Bolt's path (Fetch!). */
  const knockAside = (side: Side, t: number, ux: number, uy: number, knock: { speed: number; duration: number }) => {
    const pet = F[side].pet!, foe = F[1 - side];
    // Sideways to his run, toward whichever side of the path the enemy is on.
    let nx = -uy, ny = ux;
    if ((foe.x - pet.x) * nx + (foe.y - pet.y) * ny < 0) { nx = -nx; ny = -ny; }
    const kb = knock.speed * (foe.champ.body.radius / foe.radius);
    foe.vx = nx * kb;
    foe.vy = ny * kb;
    foe.knockSpeed = kb;
    foe.knockUntil = t + knock.duration;
    foe.knockDur = knock.duration;
    events.push({ t, kind: 'knock', side });
  };
  const stepPets = (t: number) => {
    for (const side of [0, 1] as const) {
      const f = F[side], pet = f.pet, pd = f.champ.pet;
      if (!pet || !pd) continue;
      const fetchSk = f.champ.skills.find((k) => k.fetch);
      const foe = F[1 - side];
      if (pet.mode === 'broken') {
        // Tilly picks up any part she touches; each one cuts the rebuild.
        const ult = f.champ.ult;
        for (const p of [...pet.parts]) {
          if (f.hp <= 0 || M.hypot(p.x - f.x, p.y - f.y) > f.radius + PART_REACH) continue;
          pet.parts = pet.parts.filter((q) => q !== p);
          if (ult.kind === 'overwind') pet.rebuildAt -= ult.perPart;
          if (f.spareParts) f.mana = Math.min(f.champ.mana.max, f.mana + f.spareParts.mana);
          events.push({ t, kind: 'bolt', side, what: 'part', x: Math.round(p.x), y: Math.round(p.y) });
        }
        if (t >= pet.rebuildAt - 1e-9) {
          pet.mode = 'orbit';
          pet.parts = [];
          pet.spot = null;
          pet.ang = M.atan2(foe.y - f.y, foe.x - f.x);
          [pet.x, pet.y] = petHome(f, pet.ang);
          events.push({ t, kind: 'bolt', side, what: 'rebuilt', x: Math.round(pet.x), y: Math.round(pet.y) });
        }
        continue;
      }
      if (pet.mode === 'orbit') {
        pet.ang += 2 * Math.PI * pd.spin * TICK;
        [pet.x, pet.y] = petHome(f, pet.ang);
        nip(side, t);
        continue;
      }
      // Parked (Roger, Dec 22): he runs circles around the spot Fetch! sent him to.
      // Tilly walks into his circle: she scoops him up there and then, shield and all (Roger, Dec 22).
      if (pet.mode === 'park' && pet.spot && f.hp > 0 && M.hypot(f.x - pet.spot.x, f.y - pet.spot.y) <= pd.park + f.radius) {
        pet.spot = null;
        pet.run = null;
        pet.mode = 'orbit';
        pet.ang = M.atan2(pet.y - f.y, pet.x - f.x);
        [pet.x, pet.y] = petHome(f, pet.ang);
        const sh = fetchShield(f);
        if (sh > 0) {
          addShield(f, sh);
          events.push({ t, kind: 'shield', side, uid: -1, amount: sh });
        }
        events.push({ t, kind: 'bolt', side, what: 'home', x: Math.round(pet.x), y: Math.round(pet.y) });
        continue;
      }
      // Parked long enough: home on his own, with Fetch!'s shield (Roger, Dec 22: out and back a lot).
      if (pet.mode === 'park' && pet.spot && fetchSk?.fetch && t - pet.parkedAt >= fetchSk.fetch.recallAfter - 1e-9) {
        runHome(f, fetchShield(f));
        events.push({ t, kind: 'bolt', side, what: 'recall', x: Math.round(pet.x), y: Math.round(pet.y) });
      }
      if (pet.mode === 'park' && pet.spot) {
        pet.ang += 2 * Math.PI * pd.spin * TICK;
        [pet.x, pet.y] = parkPoint(f, pet.ang);
        nip(side, t);
        continue;
      }
      if (pet.mode === 'park' || !pet.run) continue;
      const run = pet.run;
      if (run.to === 'home') [run.x, run.y] = petHome(f, M.atan2(pet.y - f.y, pet.x - f.x));
      // Out to his spot: he heads for the nearest point of his circle around it.
      // Fetch! tracks the enemy until he has run through it, so he no longer misses a target that moved; his spot ends up just past it.
      if (run.fetch && !run.fetch.hit && foe.hp > 0 && pet.spot) pet.spot = fetchSpot(pet.x, pet.y, foe, run.fetch.past);
      if (run.to === 'spot' && pet.spot) [run.x, run.y] = parkPoint(f, M.atan2(pet.y - pet.spot.y, pet.x - pet.spot.x));
      const x0 = pet.x, y0 = pet.y;
      const dx = run.x - pet.x, dy = run.y - pet.y;
      const d = M.hypot(dx, dy);
      const step = run.speed * TICK;
      const ux = dx / (d || 1), uy = dy / (d || 1);
      const reach = d;
      const arrived = reach <= step;
      pet.x += ux * Math.min(step, reach);
      pet.y += uy * Math.min(step, reach);
      // Fetch!: running through the enemy knocks it aside (once per run).
      if (run.fetch && !run.fetch.hit && foe.hp > 0 && segmentHitsCircle(x0, y0, pet.x, pet.y, foe.x, foe.y, foe.radius + PET_R)) {
        run.fetch.hit = true;
        const guarded = t <= foe.stasisUntil;
        const shielded = Number.isFinite(foe.spellShieldCd) && t >= foe.spellShieldReadyAt && !guarded;
        run.fetch.land(t);
        if (!guarded && !shielded) knockAside(side, t, ux, uy, run.fetch.knock);
        checkSaves((1 - side) as Side, t);
        checkSaves(side, t);
      }
      // Running home through the enemy: a nip on the way (Roger, Dec 22).
      if (run.to === 'home') nip(side, t, [x0, y0]);
      if (!arrived) continue;
      if (run.to === 'spot') {
        pet.mode = 'park';
        pet.parkedAt = t;
        if (pet.spot) pet.ang = M.atan2(pet.y - pet.spot.y, pet.x - pet.spot.x);
        pet.run = null;
      } else {
        pet.mode = 'orbit';
        pet.ang = M.atan2(pet.y - f.y, pet.x - f.x);
        pet.run = null;
        if (run.shield && f.hp > 0) {
          addShield(f, run.shield);
          events.push({ t, kind: 'shield', side, uid: -1, amount: run.shield });
        }
        events.push({ t, kind: 'bolt', side, what: 'home', x: Math.round(pet.x), y: Math.round(pet.y) });
      }
    }
  };

  const castSkill = (side: Side, slot: 0 | 1, sk: SkillDef, t: number, drop?: { x: number; y: number }) => {
    const f = F[side];
    const foeSide = (1 - side) as Side;
    const foe = F[foeSide];
    if (!drop) events.push({ t, kind: 'cast', side, skill: sk.name, slot, ...(f.champ.dragonSkills?.includes(sk) ? { dragon: true } : {}) });
    if (!drop) f.pitchReady = true;
    // Damage is worked out when cast; it applies when the skill lands.
    let dmg = 0;
    if (sk.damage) {
      const d = sk.damage;
      dmg = d.base + (d.ad ?? 0) * f.ad + (d.ap ?? 0) * f.ap + (d.armor ?? 0) * f.armor + (d.mr ?? 0) * f.mr + (d.maxHp ?? 0) * f.maxHp;
      if (d.magic) dmg *= magicMult(f, foe);
      dmg = Math.round(dmg);
    }
    // Skills crit only with a skillCrit item (Boundless Edge, Boundless Orb, Frostwaltz Fan).
    const skillCrit = !!sk.damage && f.skillCrit && rng.next() < f.crit;
    if (skillCrit) dmg = Math.round(dmg * f.skillCritMult);
    // Trapper's Snarebow: the arrow after a snare hits harder (and flew from any range).
    const empowered = slot === 0 && f.snareQ && !!f.snareTrap;
    if (empowered) {
      dmg = Math.round(dmg * (1 + f.snareTrap!.qBonus));
      f.snareQ = false;
    }
    // Quickdraw: attack faster for a while, and the next basic attack is ready now.
    if (sk.selfHaste) {
      f.skillHasteAs = sk.selfHaste.as;
      f.skillHasteUntil = t + sk.selfHaste.duration;
      f.attackCd = 0;
    }
    // Leechvine (Burdock): the vine catches the enemy; the pull and the drain run tick by tick (stepLeech).
    if (sk.leech) {
      if (t <= foe.stasisUntil) return;
      if (Number.isFinite(foe.spellShieldCd) && t >= foe.spellShieldReadyAt) {
        foe.spellShieldReadyAt = t + foe.spellShieldCd;
        events.push({ t, kind: 'block', side: foeSide });
        return;
      }
      const lc = sk.leech;
      const dur = lc.duration + f.pullBonus;
      const every = lc.duration / lc.ticks;
      const per = Math.round((dmg / lc.ticks) * 10) / 10;
      f.leech = { until: t + dur, next: t + every, every, per, heal: lc.heal, pull: lc.pull, name: sk.name, magic: !!sk.damage?.magic };
      foe.moveSlowPct = Math.max(t <= foe.moveSlowUntil ? foe.moveSlowPct : 0, lc.slow);
      foe.moveSlowUntil = Math.max(foe.moveSlowUntil, t + dur);
      events.push({ t, kind: 'leech', side, duration: round1(dur) });
      if (f.burn) { foe.burnUntil = t + f.burn.duration; foe.burnPct = f.burn.pctMaxHp; }
      return;
    }
    // My Best Weapon: one full circle with the best weapon in the bag.
    if (sk.weaponSwing) {
      events.push({ t, kind: 'swing', side, weapon: f.weapon?.id ?? null, reach: f.swingReach ?? 0 });
      if (t <= foe.stasisUntil) return;
      if (Number.isFinite(foe.spellShieldCd) && t >= foe.spellShieldReadyAt) {
        foe.spellShieldReadyAt = t + foe.spellShieldCd;
        events.push({ t, kind: 'block', side: foeSide });
        return;
      }
      const sw = sk.weaponSwing;
      swingHit(side, t, sk.name);
      dropBlades(side, sw.blades + (f.bladeSheath?.swing ?? 0));
      return;
    }
    // Quickdraw's tumble: dash away from the enemy to keep the distance.
    if (sk.dash) {
      const dx = f.x - foe.x, dy = f.y - foe.y;
      const d = M.hypot(dx, dy) || 1;
      let [ux, uy] = [dx / d, dy / d];
      // Slide Deck (Rex): never ride into a wall. Of the headings within 90° of straight away, take the one with the most room.
      if (sk.dash.smart) [ux, uy] = openHeading(f, ux, uy, 200);
      f.vx = ux * sk.dash.speed;
      f.vy = uy * sk.dash.speed;
      f.knockSpeed = sk.dash.speed;
      f.knockUntil = t + sk.dash.duration;
      f.knockDur = sk.dash.duration;
    }
    const isMine = sk.trap?.look === 'mine';
    const land = (t: number, mult = 1, src: 'skill' | 'ult' = 'skill', name = sk.name) => {
      // Traps go off under a Veiled enemy too (Roger): only item stasis protects from them.
      const guardUntil = sk.trap ? foe.itemStasisUntil : foe.stasisUntil;
      // A spell shield (Wardveil Scepter) eats the whole skill.
      if (Number.isFinite(foe.spellShieldCd) && t >= foe.spellShieldReadyAt && t > guardUntil) {
        foe.spellShieldReadyAt = t + foe.spellShieldCd;
        events.push({ t, kind: 'block', side: foeSide });
        return;
      }
      if (f.echo) {
        const e = f.echo;
        const echoDmg = Math.round((e.base + e.ap * f.ap) * magicMult(f, foe));
        launch(side, 800, 1, (t2) => {
          const { blocked } = takeDamage(foe, echoDmg, t2, true, 'skill');
          events.push({ t: t2, kind: 'hit', side, uid: -1, amount: echoDmg, blocked, crit: false, magic: true, skill: 'Echo' });
          reflectThorns(side, t2);
        });
      }
      if (f.burn && t > guardUntil) {
        foe.burnUntil = t + f.burn.duration;
        foe.burnPct = f.burn.pctMaxHp;
      }
      if (sk.damage) {
        // Tar Pot: the next mine hit on a tarred enemy is stronger.
        if (isMine && foe.mineAmp > 0) {
          mult *= 1 + foe.mineAmp;
          foe.mineAmp = 0;
        }
        // A mine hit lights the tar stacks as one set with its own timer; sets still burning add up (Roger).
        if (isMine && foe.tarStacks > 0 && foe.tarBurn) {
          foe.tarBurns = foe.tarBurns.filter((b) => t <= b.until);
          foe.tarBurns.push({ pct: foe.tarStacks * foe.tarBurn.pctMaxHp, until: t + foe.tarBurn.duration });
          foe.tarStacks = 0;
        }
        const amount = Math.round(dmg * mult);
        const { blocked } = takeDamage(foe, amount, t, sk.damage.magic, src, !!sk.trap);
        events.push({ t, kind: 'hit', side, uid: -1, amount, blocked, crit: skillCrit, magic: !!sk.damage.magic, skill: name });
        reflectThorns(side, t);
        if (skillCrit && ultCharging(f, t)) f.ultCharge += f.champ.critCharge ?? 0;
      }
      if (sk.stun && t > guardUntil) {
        stunFoe(foe, sk.stun, t);
        events.push({ t, kind: 'stun', side, uid: -1, duration: sk.stun });
      }
      if (sk.moveSlow && t > guardUntil) {
        foe.moveSlowPct = Math.max(t <= foe.moveSlowUntil ? foe.moveSlowPct : 0, sk.moveSlow.pct);
        foe.moveSlowUntil = t + sk.moveSlow.duration;
      }
      // Tar stacks (Roger): each puddle the enemy steps in adds its bonus until a mine hit uses them all up.
      if (sk.mineAmp) foe.mineAmp += sk.mineAmp;
      // Tar burn (Roger, Dec 6): each puddle adds an unlit stack; the next mine hit lights them all.
      if (sk.tarBurn && t > guardUntil) {
        foe.tarStacks++;
        foe.tarBurn = sk.tarBurn;
      }
      if (sk.slow) {
        foe.slowPct = Math.max(foe.slowPct, sk.slow.pct);
        foe.slowUntil = t + sk.slow.duration;
        events.push({ t, kind: 'slow', side, duration: sk.slow.duration });
      }
      // Scorch (Searra): the skill sets the ground around the enemy on fire, and it burns while it stands there.
      if (sk.ignite && foe.hp > 0) {
        ignite(side, t, foe.x, foe.y, sk.ignite);
      }
      // Fury Wing: fire breath on a half circle in front of her; an enemy already burning gets a second stack.
      if (sk.cleave && f.champ.scorch) {
        const dx = foe.x - f.x, dy = foe.y - f.y;
        const d = M.hypot(dx, dy) || 1;
        if (t > guardUntil && burnStacks((1 - side) as Side, t) > 0) foe.fireUntil2 = t + f.champ.scorch.breathDuration;
        ignite(side, t, f.x, f.y, f.radius + sk.cleave.breath, { nx: dx / d, ny: dy / d });
      }
      const knock = sk.knockback ?? sk.cleave?.knock;
      if (knock && t > guardUntil) {
        const dx = foe.x - f.x, dy = foe.y - f.y;
        const d = M.hypot(dx, dy) || 1;
        // Bigger bodies are heavier: a grown Pebble is shoved less far.
        const kb = knock.speed * (foe.champ.body.radius / foe.radius);
        foe.vx = (dx / d) * kb;
        foe.vy = (dy / d) * kb;
        foe.knockSpeed = kb;
        foe.knockUntil = t + knock.duration;
        foe.knockDur = knock.duration;
        foe.wallStun = sk.cleave?.wallStun ?? 0;
        // The caster recoils the other way at its normal speed, so the two separate instead of the caster following.
        // Not Searra's cleave (Roger): the dragon stands her ground and only the enemy flies.
        if (t > f.stunUntil && !sk.cleave) {
          f.vx = (-dx / d) * f.speed;
          f.vy = (-dy / d) * f.speed;
        }
        events.push({ t, kind: 'knock', side });
      }
    };
    // Fetch! (Tilly): send Bolt out past the enemy, or call him home if he is out there.
    if (sk.fetch && f.pet) {
      const pet = f.pet, fe = sk.fetch;
      if (pet.mode === 'broken') {
        // In pieces: the cast only speeds his rebuild.
        pet.rebuildAt -= fe.rebuildCut;
        return;
      }
      if (pet.spot) {
        runHome(f, fetchShield(f));
        events.push({ t, kind: 'bolt', side, what: 'recall', x: Math.round(pet.x), y: Math.round(pet.y) });
        return;
      }
      pet.spot = fetchSpot(pet.x, pet.y, foe, fe.past);
      pet.mode = 'run';
      pet.run = { to: 'spot', x: pet.spot.x, y: pet.spot.y, speed: fe.speed, fetch: { land, knock: fe.knock, past: fe.past, hit: false } };
      events.push({ t, kind: 'bolt', side, what: 'fetch', x: Math.round(pet.x), y: Math.round(pet.y) });
      return;
    }
    // Rattle (Tilly): a burst around Bolt that pulls the enemy toward him and slows it.
    if (sk.rattle && f.pet) {
      const pet = f.pet, rt = sk.rattle;
      events.push({ t, kind: 'bolt', side, what: 'rattle', x: Math.round(pet.x), y: Math.round(pet.y) });
      if (pet.mode === 'broken') return;
      pet.rattledAt = t;
      if (!nearPet(f, foe, rt.radius)) return;
      const guarded = t <= foe.stasisUntil;
      const shielded = Number.isFinite(foe.spellShieldCd) && t >= foe.spellShieldReadyAt && !guarded;
      land(t);
      if (!guarded && !shielded && foe.hp > 0) {
        const dx = pet.x - foe.x, dy = pet.y - foe.y;
        const d = M.hypot(dx, dy);
        // Pulled toward him (never past him: the pull fades out as it reaches him).
        const sp = rt.pull.speed * (foe.champ.body.radius / foe.radius);
        const dur = Math.min(rt.pull.duration, Math.max(0, d - foe.radius - PET_R) / Math.max(1, sp));
        if (dur > TICK / 2) {
          foe.vx = (dx / (d || 1)) * sp;
          foe.vy = (dy / (d || 1)) * sp;
          foe.knockSpeed = sp;
          foe.knockUntil = t + dur;
          foe.knockDur = dur;
          events.push({ t, kind: 'knock', side });
        }
      }
      return;
    }
    // Bite (Searra, dragon form): the next basic attack bites, and it is ready now.
    if (sk.bite) {
      f.biteReady = sk.bite;
      f.attackCd = 0;
      return;
    }
    // Flame Wave (Searra): a wide wall of fire rolls out toward the enemy.
    if (sk.flameWave) {
      const fw = sk.flameWave;
      const dx = foe.x - f.x, dy = foe.y - f.y;
      const d = M.hypot(dx, dy) || 1;
      const ux = dx / d, uy = dy / d;
      waves.push({ side, x: f.x + ux * f.radius, y: f.y + uy * f.radius, ux, uy, half: fw.width / 2, depth: fw.depth, speed: fw.speed, left: fw.distance, hit: false, land });
      return;
    }
    // Doom Laser (Hektor): a warning line from the enemy along (roughly) its heading, then the beam.
    if (sk.beam) {
      const bm = sk.beam;
      const heading = M.hypot(foe.vx, foe.vy) > 1 ? M.atan2(foe.vy, foe.vx) : rng.next() * 2 * Math.PI;
      const a = heading + (rng.next() * 2 - 1) * bm.spread;
      // Starts a little behind the enemy so a turn or a bounce doesn't slip off the end (Roger: it should land).
      const x0 = Math.min(ARENA.w, Math.max(0, foe.x - M.cos(a) * bm.back)), y0 = Math.min(ARENA.h, Math.max(0, foe.y - M.sin(a) * bm.back));
      const x1 = Math.min(ARENA.w, Math.max(0, foe.x + M.cos(a) * bm.length)), y1 = Math.min(ARENA.h, Math.max(0, foe.y + M.sin(a) * bm.length));
      const upg = f.up.has(slot === 0 ? 'a1' : 'a2');
      beams.push({
        side, x0, y0, x1, y1, fireAt: t + bm.delay, shots: 1, firedAt: -Infinity, land, wall: upg,
        dps: bm.wall.base + bm.wall.ap * f.ap, wallFor: bm.wall.duration, width: bm.width,
      });
      return;
    }
    // Runic Snare (Hektor): lands on the enemy; catching it primes the next basic attack.
    if (sk.field) {
      const fd = sk.field;
      const upg = f.up.has(slot === 0 ? 'a1' : 'a2');
      // Each Runic Snare lasts until the next one replaces it (Roger).
      fields = fields.filter((z) => z.side !== side);
      // It lands a little ahead of the enemy along its path, so the enemy walks through more of it (Roger).
      const sp = M.hypot(foe.vx, foe.vy);
      const lead = sp > 1 ? fd.lead ?? 0 : 0;
      // ...and never pokes into a wall: the whole circle stays inside the arena (Roger).
      const fx = Math.max(fd.radius, Math.min(ARENA.w - fd.radius, foe.x + (foe.vx / Math.max(sp, 1)) * lead));
      const fy = Math.max(fd.radius, Math.min(ARENA.h - fd.radius, foe.y + (foe.vy / Math.max(sp, 1)) * lead));
      fields.push({
        side, x: fx, y: fy, r: fd.radius, until: t + fd.duration, slow: fd.slow, pull: upg ? fd.pull : 0, caught: false, inside: false, pullUntil: -1,
        land: (t2) => {
          if (t2 <= foe.itemStasisUntil) return;
          f.fieldShot = fd.shot;
          events.push({ t: t2, kind: 'slow', side, duration: Math.min(fd.duration, MAX_TIME) });
          land(t2);
        },
      });
      return;
    }
    if (sk.trap) {
      // Volatile (Fizzwick): the skill waits in a trap at the caster's feet until the enemy walks into it.
      placeMine(side, sk, t, drop?.x ?? f.x, drop?.y ?? f.y, !!drop, land);
      return;
    }
    // Blade Step (Varrie): charge through the enemy, leaving a line of blades; the damage lands as the charge passes it.
    if (sk.dashThrough) {
      const ds = sk.dashThrough;
      const dx = foe.x - f.x, dy = foe.y - f.y;
      const d = M.hypot(dx, dy) || 1;
      const ux = dx / d, uy = dy / d;
      const travel = d + foe.radius + f.radius + ds.past;
      const dur = travel / ds.speed;
      // Where the charge really ends: along its line, stopping at a wall (so the drawn wake matches the path).
      let reachT = travel;
      if (ux > 1e-9) reachT = Math.min(reachT, (ARENA.w - f.radius - f.x) / ux);
      if (ux < -1e-9) reachT = Math.min(reachT, (f.radius - f.x) / ux);
      if (uy > 1e-9) reachT = Math.min(reachT, (ARENA.h - f.radius - f.y) / uy);
      if (uy < -1e-9) reachT = Math.min(reachT, (f.radius - f.y) / uy);
      reachT = Math.max(0, reachT);
      const x1 = f.x + ux * reachT, y1 = f.y + uy * reachT;
      events.push({ t, kind: 'dash', side, x0: Math.round(f.x), y0: Math.round(f.y), x1: Math.round(x1), y1: Math.round(y1), dur: round1(dur) });
      dropBladeAt(side, f.x, f.y);
      // Toughen up for the charge: takes less damage until a little after it ends (a re-cast refreshes, never stacks).
      f.chargeReduce = { amount: ds.reduce, until: t + dur + ds.reduceFor };
      events.push({ t, kind: 'armor', side, uid: -1, amount: Math.round(ds.reduce * 100), stat: 'dr' });
      f.charge = { until: t + dur, vx: ux * ds.speed, vy: uy * ds.speed, land, hit: false, lastX: f.x, lastY: f.y, every: ds.every };
      return;
    }
    // Hair Clone: a clone drops where he stands (nothing lands on the enemy, so a spell shield isn't spent).
    if (sk.clone) {
      dropClone(side, f.x, f.y, t, false);
      return;
    }
    // Ruyi Thrust: the staff shoots out, and every clone near the enemy thrusts with it.
    if (sk.cloneThrust) {
      events.push({ t, kind: 'thrust', side, x0: Math.round(f.x), y0: Math.round(f.y), x1: Math.round(foe.x), y1: Math.round(foe.y) });
      land(t);
      const ct = sk.cloneThrust;
      // Each extra clone thrusts for less (Roger, Dec 22): nearest first at `mult`, then each one `falloff` times the one before.
      const near = clones
        .filter((k) => k.side === side && M.hypot(foe.x - k.x, foe.y - k.y) - foe.radius - k.r <= ct.range)
        .sort((a, b) => M.hypot(foe.x - a.x, foe.y - a.y) - M.hypot(foe.x - b.x, foe.y - b.y));
      near.forEach((c, i) => cloneThrust(c, Math.round(dmg * ct.mult * ct.falloff ** i), t, 'skill', 'Clone Thrust'));
      return;
    }
    if (sk.blink && t > foe.stasisUntil) blinkBehind(side, t);
    // Stonewall: the boulder always drops; its crush (damage and on-land effects) only if the enemy is close to it.
    if (sk.rock) {
      if (dropRock(side, sk, t)) land(t);
    } else if (sk.projectile) launch(side, sk.projectile.speed, empowered ? 3 : sk.projectile.look === 'phone' ? 4 : sk.projectile.look === 'board' ? 5 : 1, land);
    else land(t);
  };

  /**
   * Demo and Close (Rex): throw the lowest-rarity item in the bag (never a Lucky Coin or a Legendary; ties at random), or a coin
   * purse if there is none. The hit marks the enemy: executed at or below `per` × Lucky Coins (up to maxCoins) of its max HP.
   */
  const demoAndClose = (side: Side, t: number) => {
    const f = F[side], foeSide = (1 - side) as Side, foe = F[foeSide];
    const ult = f.champ.ult;
    if (ult.kind !== 'demo') return;
    const RANK: Record<string, number> = { Common: 0, Rare: 1, Epic: 2, Legendary: 3 };
    const pool = f.items.filter((i) => baseId(i.def.id) !== LUCKY_COIN && i.def.rarity !== 'Legendary' && !isConsumable(i.def.id));
    const low = Math.min(...pool.map((i) => RANK[i.def.rarity]));
    const ties = pool.filter((i) => RANK[i.def.rarity] === low);
    const it = ties.length ? ties[Math.floor(rng.next() * ties.length)] : null;
    const coins = Math.min(ult.execute.maxCoins, f.items.filter((i) => baseId(i.def.id) === LUCKY_COIN).reduce((n, i) => n + copiesOf(i.def.id), 0));
    events.push({ t, kind: 'ult', side, amount: coins });
    events.push({ t, kind: 'demo', side, item: it?.def.id ?? null, uid: it?.p.uid ?? -1, gold: it ? sellValue(it.def.id) : 0 });
    const crit = ultCrit(f);
    const dmg = Math.round((ult.damage.base + ult.damage.ad * f.ad + (it ? ult.rarityBonus[it.def.rarity] : 0)) * (crit ? f.skillCritMult : 1));
    f.pitchReady = true;
    launch(side, ult.speed, 6, (t2) => {
      if (foe.hp <= 0) return;
      const { blocked } = takeDamage(foe, dmg, t2, false, 'ult');
      events.push({ t: t2, kind: 'hit', side, uid: -1, amount: dmg, blocked, crit, magic: false, skill: ult.name });
      reflectThorns(side, t2);
      if (t2 > foe.stasisUntil) foe.markThr = Math.max(foe.markThr, ult.execute.per * coins);
    });
  };

  /** Stun `foe`; while it is taunted the stun waits and applies in full when the taunt ends. */
  const stunFoe = (foe: FighterRt, duration: number, t: number) => {
    if (t < foe.tauntUntil - 1e-9) foe.pendingStun += duration;
    else foe.stunUntil = Math.max(foe.stunUntil, t + duration);
  };
  /** Shadowstep-style blink: appear just past the enemy (inside the walls) and keep moving away from it. */
  const blinkBehind = (side: Side, t: number) => {
    const f = F[side];
    // Veil: untargetable for a moment after the blink (no damage, no stuns), while Kesh slips away.
    const veil = f.champ.blinkVeil ?? 0;
    if (veil > 0) {
      f.stasisUntil = Math.max(f.stasisUntil, t + veil);
      f.veilUntil = Math.max(f.veilUntil, t + veil);
      events.push({ t, kind: 'veil', side, duration: veil });
    }
    const foe = F[1 - side];
    let dx = foe.x - f.x, dy = foe.y - f.y;
    const d = M.hypot(dx, dy) || 1;
    dx /= d; dy /= d;
    const reach = foe.radius + f.radius + 6;
    f.x = Math.min(ARENA.w - f.radius, Math.max(f.radius, foe.x + dx * reach));
    f.y = Math.min(ARENA.h - f.radius, Math.max(f.radius, foe.y + dy * reach));
    f.vx = dx * f.speed;
    f.vy = dy * f.speed;
  };
  /** Ultimate crits need a skillCrit item. */
  const ultCrit = (f: FighterRt) => f.skillCrit && rng.next() < f.crit;

  /** Growth (Pebble): add stacks; each makes the body bigger, adds max HP (healed too) and AD, and slows it a little. */
  const grow = (side: Side, n: number, t: number, extraSize = 0) => {
    const f = F[side];
    const g = f.champ.growth;
    if (!g || n <= 0 || f.hp <= 0) return;
    const add = Math.min(n, f.growthCap - f.growth);
    if (add <= 0 && extraSize <= 0) return;
    f.growth += Math.max(0, add);
    f.ultSize = Math.min(g.maxUltSize ?? 0, f.ultSize + extraSize);
    const hpGain = Math.round(f.growBaseHp * g.hp * f.growthHpMult * Math.max(0, add));
    f.maxHp += hpGain;
    f.hp += hpGain;
    f.ad = f.growBaseAd * (1 + g.ad * f.growth);
    f.radius = f.champ.body.radius * (1 + g.size * f.growth + f.ultSize);
    f.speed = f.champ.body.speed * (1 - g.speed * f.growth);
    // Keep the new, bigger body inside the walls.
    f.x = Math.min(ARENA.w - f.radius, Math.max(f.radius, f.x));
    f.y = Math.min(ARENA.h - f.radius, Math.max(f.radius, f.y));
    const v = M.hypot(f.vx, f.vy);
    if (v > 0 && t > f.knockUntil) {
      f.vx = (f.vx / v) * f.speed;
      f.vy = (f.vy / v) * f.speed;
    }
    events.push({ t, kind: 'grow', side, stacks: f.growth, radius: round1(f.radius), hp: hpGain });
  };

  /** Ironclad Challenge (Brakka): no ult charge from autos, skills or crits while it is active; charging resumes when it ends (Roger). */
  function ultCharging(f: FighterRt, t: number): boolean {
    if (f.recalling) return false;
    // Dragonborn: no charge while she is a dragon (the ultimate is greyed out).
    if (t <= f.dragonUntil) return false;
    // Demo and Close fires once per fight: no more charge after it.
    if (f.champ.ult.kind === 'demo' && f.ultUsed) return false;
    // Overwind: no charge while Bolt is in pieces.
    if (f.pet?.mode === 'broken') return false;
    return !(f.champ.ult.kind === 'taunt' && t <= f.ultThornsUntil);
  }

  /** Berserker's Heart: give back the armor and magic resist Berserk took. */
  const endBerserk = (side: Side, t: number) => {
    const f = F[side];
    f.armor += f.berserkLost[0];
    f.mr += f.berserkLost[1];
    f.berserkLost = [0, 0];
    f.berserkAs = 0;
    f.berserkUntil = -1;
    events.push({ t, kind: 'berserk', side, as: 0, duration: 0 });
  };

  /** Gauntlet boss mechanics for `side` each tick: the HP phase, falling armor plates and fire rain. */
  const bossTick = (side: Side, t: number) => {
    const f = F[side], foe = F[1 - side];
    const kit = f.champ.boss!;
    if (f.hp <= 0) return;
    // Clockwork Colossus: a plate falls off for each 1/count of max HP lost (healing doesn't bring them back).
    if (kit.plates && f.bossPlates > 0) {
      const left = Math.max(0, Math.ceil((f.hp / f.maxHp) * kit.plates.count - 1e-9));
      if (left < f.bossPlates) {
        const n = f.bossPlates - left;
        f.armor -= (kit.plates.armor / kit.plates.count) * n;
        f.mr -= (kit.plates.mr / kit.plates.count) * n;
        f.bossPlates = left;
        events.push({ t, kind: 'plate', side, left });
      }
    }
    const ph = kit.phase;
    if (ph && !f.phaseDone && f.hp <= f.maxHp * ph.at) {
      f.phaseDone = true;
      f.as += ph.as ?? 0;
      f.ad += ph.ad ?? 0;
      f.armor += ph.armor ?? 0;
      f.mr += ph.armor ?? 0;
      f.lifesteal += ph.lifesteal ?? 0;
      f.orbitMult *= ph.orbitSpeed ?? 1;
      if (ph.speed) {
        f.speed *= ph.speed;
        const v = M.hypot(f.vx, f.vy) || 1;
        f.vx = (f.vx / v) * f.speed;
        f.vy = (f.vy / v) * f.speed;
      }
      if (ph.heal) heal(f, f.maxHp * ph.heal, 'abilities');
      if (ph.fly) {
        // Up in the air: can't be hit or targeted.
        f.stasisUntil = Math.max(f.stasisUntil, t + ph.fly);
        f.itemStasisUntil = Math.max(f.itemStasisUntil, t + ph.fly);
        f.veilUntil = Math.max(f.veilUntil, t + ph.fly);
      }
      if (ph.fireRain) {
        f.fireRain = ph.fireRain;
        f.nextFire = t + (ph.fly ?? 0);
      }
      events.push({ t, kind: 'phase', side, name: ph.name, ...(ph.fly ? { fly: ph.fly } : {}) });
    }
    // Fire rain: aim a fireball where the enemy stands now; it lands a moment later.
    const fr = f.fireRain;
    if (fr && t >= f.nextFire - 1e-9 && foe.hp > 0) {
      f.nextFire = t + fr.every;
      zones.push({
        side, x: foe.x, y: foe.y, r: fr.radius, landAt: t + fr.delay, until: t + fr.delay + fr.duration, landed: false,
        impact: Math.round((fr.impact.base + fr.impact.ap * f.ap) * magicMult(f, foe)),
        dps: (fr.dps.base + fr.dps.ap * f.ap) * magicMult(f, foe), acc: { amount: 0, blocked: 0 },
      });
    }
  };

  /** Fireballs landing and burning ground; phylacteries being smashed; minions chasing. */
  const stepBossStuff = (t: number) => {
    for (const z of [...zones]) {
      const owner = F[z.side], foeSide = (1 - z.side) as Side, foe = F[foeSide];
      if (t >= z.until - 1e-9 || owner.hp <= 0) {
        zones = zones.filter((q) => q !== z);
        continue;
      }
      const inside = foe.hp > 0 && M.hypot(foe.x - z.x, foe.y - z.y) <= z.r + foe.radius * 0.5;
      if (!z.landed && t >= z.landAt - 1e-9) {
        z.landed = true;
        events.push({ t, kind: 'fireball', side: z.side, x: Math.round(z.x), y: Math.round(z.y), r: z.r });
        if (inside) {
          const { blocked } = takeDamage(foe, z.impact, t, true, 'skill');
          events.push({ t, kind: 'hit', side: z.side, uid: -1, amount: z.impact, blocked, crit: false, magic: true, skill: 'Fireball' });
          checkSaves(foeSide, t);
        }
      } else if (z.landed && inside) {
        const raw = z.dps * TICK;
        const { blocked } = takeDamage(foe, raw, t, true, 'skill');
        z.acc.amount += raw;
        z.acc.blocked += blocked;
        if (z.acc.amount >= 5) {
          events.push({ t, kind: 'hit', side: z.side, uid: -1, amount: round1(z.acc.amount), blocked: round1(z.acc.blocked), crit: false, magic: true, skill: 'Burning Ground' });
          z.acc = { amount: 0, blocked: 0 };
        }
        checkSaves(foeSide, t);
      }
    }
    for (const p of [...phyls]) {
      const foe = F[1 - p.side];
      if (foe.hp <= 0 || M.hypot(foe.x - p.x, foe.y - p.y) > foe.radius + p.r) continue;
      phyls = phyls.filter((q) => q !== p);
      events.push({ t, kind: 'phylGone', side: p.side, x: Math.round(p.x), y: Math.round(p.y) });
    }
    for (const m of [...minions]) {
      const owner = F[m.side], foeSide = (1 - m.side) as Side, foe = F[foeSide];
      if (t >= m.until - 1e-9 || owner.hp <= 0) {
        minions = minions.filter((q) => q !== m);
        continue;
      }
      const dx = foe.x - m.x, dy = foe.y - m.y;
      const d = M.hypot(dx, dy) || 1;
      // Steers hard at the enemy, so it reads as chasing.
      let vx = m.vx + (dx / d) * m.speed * 0.25, vy = m.vy + (dy / d) * m.speed * 0.25;
      const v = M.hypot(vx, vy) || 1;
      vx = (vx / v) * m.speed;
      vy = (vy / v) * m.speed;
      m.x = Math.min(ARENA.w - m.r, Math.max(m.r, m.x + vx * TICK));
      m.y = Math.min(ARENA.h - m.r, Math.max(m.r, m.y + vy * TICK));
      m.vx = vx;
      m.vy = vy;
      if (foe.hp > 0 && d <= foe.radius + m.r + 2 && t - m.lastHit >= m.every - 1e-9 && t > foe.stasisUntil) {
        m.lastHit = t;
        const { blocked } = takeDamage(foe, m.dmg, t, true, 'ult');
        events.push({ t, kind: 'hit', side: m.side, uid: -1, amount: m.dmg, blocked, crit: false, magic: true, skill: m.name });
        // Bounce off after the hit.
        m.vx = -(dx / d) * m.speed;
        m.vy = -(dy / d) * m.speed;
        checkSaves(foeSide, t);
      }
    }
  };

  // Items that start a Growth champion bigger (Garnet Shard, Mountainheart).
  for (const side of [0, 1] as const) grow(side, F[side].startGrowth, 0);
  // Gauntlet boons: a starting shield and ult charge.
  for (const side of [0, 1] as const) {
    const bo = (side === 0 ? a : b).boons;
    if (!bo) continue;
    const f = F[side];
    if (bo.shield) {
      const amt = Math.round(f.maxHp * bo.shield);
      addShield(f, amt);
      events.push({ t: 0, kind: 'shield', side, uid: -1, amount: amt });
    }
    if (bo.ult) f.ultCharge = Math.max(f.ultCharge, f.champ.ult.charge * bo.ult);
  }
  snap(0);

  let t = 0;
  let winner: Side | null = null;
  while (t < MAX_TIME - 1e-9 && winner === null) {
    t = round1(t + TICK);
    for (const k of rocks.filter((r) => t >= r.until - 1e-9)) removeRock(k, t, false);
    for (const c of clones.filter((k) => t >= k.until - 1e-9)) removeClone(c, t, false);
    if (clones.length) popClonesOnCasts(t);
    else castScan = events.length;
    physics(t);
    if (traps.length) checkTraps(t);
    if (mines.length) checkMines(t);
    if (galaxies.length) stepOrreries(t);
    stepProjectiles(t);
    if (hasPets) stepPets(t);
    if (blades.length) stepBlades(t);
    if (zones.length || phyls.length || minions.length) stepBossStuff(t);
    if (beams.length || burners.length || fields.length || burnAcc[0].amount || burnAcc[1].amount) stepZones(t);
    if (waves.length) stepWaves(t);
    if (hasScorch) stepScorch(t);
    if (hasPlants) stepPlants(t);
    stepLeech(0, t);
    stepLeech(1, t);
    const g = gap();
    for (const side of [0, 1] as Side[]) {
      const f = F[side];
      const foeSide = (1 - side) as Side;
      // Taunt takes priority over stuns: stuns that land during it wait and apply in full once it ends.
      const taunted = t < f.tauntUntil - 1e-9;
      if (!taunted && f.pendingStun > 0) {
        f.stunUntil = Math.max(f.stunUntil, t + f.pendingStun);
        f.pendingStun = 0;
      }
      const stunned = t <= f.stunUntil;

      f.mana = Math.min(f.champ.mana.max, f.mana + f.manaRegen * TICK);
      f.skillCd[0] = Math.max(0, f.skillCd[0] - TICK);
      f.skillCd[1] = Math.max(0, f.skillCd[1] - TICK);

      // An untargetable enemy (Veil) can't be attacked or targeted by skills; the swing and skills wait.
      const canTarget = t > F[foeSide].veilUntil;
      if (!stunned) {
        // Basic attacks
        let as = 1 + f.as * (f.champ.asRatio ?? 1) + f.rampStacks * (f.rampAs?.perAttack ?? 0);
        if (t <= f.hasteUntil) as += f.hasteAs;
        if (t <= f.skillHasteUntil) as += f.skillHasteAs;
        as += f.changesStacks * (f.champ.changes?.as ?? 0);
        // Berserker's Heart: bonus attack speed while Berserk, from the armor it took.
        if (t <= f.berserkUntil) as += f.berserkAs;
        // Cap: at most MAX_ATTACKS_PER_SEC basic attacks per second.
        as = Math.min(as, MAX_ATTACKS_PER_SEC / f.champ.attackSpeed);
        if (t <= f.slowUntil) as *= 1 - f.slowPct;
        as *= 1 - F[foeSide].chillAura;
        const orbit = f.champ.auto?.orbit;
        if (orbit) {
          // Orbiting weapon: spins faster with attack speed and hits whenever it sweeps over the enemy.
          // A staff (2 ends) turns at half the rate, so attack speed still counts hits per second.
          const ends = orbit.ends ?? 1;
          const a0 = f.wpnAngle;
          f.wpnAngle += (2 * Math.PI * f.champ.attackSpeed * as * f.orbitMult * TICK) / ends;
          // One hit per end per pass: each end keeps its own timer and can hit again half a turn after its last hit,
          // so the back end of a staff is never blocked by a front-end hit just before it (Roger, Dec 22).
          const gate = Math.PI;
          const foeF = F[foeSide];
          const e0 = weaponEnd(f, foeF, f.wpnAngle, orbit);
          if (canTarget && weaponHits(f, foeF, a0, f.wpnAngle, orbit) && a0 - f.wpnHitAt[e0] >= gate) {
            f.wpnHitAt[e0] = f.wpnAngle;
            basicAttack(side, t);
            checkSaves(foeSide, t);
            checkSaves(side, t);
          }
          // Spinning melee weapons pass through enemy clones (Roger, Dec 22: spinners cleared them too easily).
          // Hair Clone: each of his clones spins its own staff, slower, for a share of his AD.
          const cd = f.champ.skills.find((k) => k.clone)?.clone;
          if (cd) {
            for (const c of clones) {
              if (c.side !== side) continue;
              const c0 = c.ang;
              c.ang += (2 * Math.PI * f.champ.attackSpeed * as * cd.spin * TICK) / ends;
              const he = weaponEnd(c, F[foeSide], c.ang, orbit);
              if (canTarget && F[foeSide].hp > 0 && weaponHits(c, F[foeSide], c0, c.ang, orbit) && c0 - c.hitAt[he] >= gate) {
                c.hitAt[he] = c.ang;
                const dmg = Math.round(cd.autoAd * f.ad);
                const { blocked } = takeDamage(F[foeSide], dmg, t, false, 'auto');
                events.push({ t, kind: 'hit', side, uid: -1, amount: dmg, blocked, crit: false, magic: false, skill: 'Clone Staff' });
                checkSaves(foeSide, t);
              }
            }
          }
        }
        // The swing timer charges, then waits until the enemy is in reach.
        // Rex's envelopes: past his attack range they still fly, just less often (soft range).
        else f.attackCd = Math.max(0, f.attackCd - TICK * as * (g > f.champ.body.attackRange ? f.champ.auto?.far ?? 1 : 1));
        if (!orbit && f.attackCd <= 1e-9 && canTarget && (g <= f.champ.body.attackRange || !!f.champ.auto?.far)) {
          f.attackCd += 1 / f.champ.attackSpeed;
          basicAttack(side, t);
          checkSaves(foeSide, t);
          checkSaves(side, t);
        }
        // Skills, cast in turn
        let slot = f.nextSkill;
        // Tilly: no Rattle while Bolt is in pieces; Fetch! (which then only speeds his rebuild) goes instead.
        if (f.pet?.mode === 'broken' && slot === 1) slot = 0;
        // Tilly: Overwind full and Rattle ready, Rattle goes first (the burst follows a beat later).
        if (f.champ.ult.kind === 'overwind' && f.ultCharge >= f.ultCost - 1e-9 && rattleReady(f)) slot = 1;
        // Dragonborn (Searra): dragon skills while the form lasts.
        const sk = t <= f.dragonUntil && f.champ.dragonSkills ? f.champ.dragonSkills[slot] : f.champ.skills[slot];
        // Nightfall Kris: the next cast of the reset skill is free.
        const cost = f.freeSkill === slot ? 0 : sk.cost;
        // My Best Weapon reaches as far as the weapon is long.
        const reach = sk.weaponSwing ? f.swingReach ?? sk.range : sk.range;
        // Tilly: Rattle reaches from Bolt, not from her; calling Bolt home (or speeding his rebuild) needs no range.
        const inReach = sk.rattle ? canRattle(f.pet) : sk.fetch && f.pet && (f.pet.spot || f.pet.mode === 'broken') ? true : g <= reach;
        if (!taunted && f.skillCd[slot] <= 1e-9 && canTarget && f.mana >= cost && (inReach || (slot === 0 && f.snareQ))) {
          if (f.freeSkill === slot) f.freeSkill = null;
          f.mana -= cost;
          if (ultCharging(f, t)) f.ultCharge += cost;
          f.skillCd[slot] = sk.cooldown * hasteMult(f.haste);
          f.nextSkill = (1 - slot) as 0 | 1;
          // Fizzwick: the other skill waits a beat so mine and tar don't stack on one spot.
          if (f.champ.skillGap) f.skillCd[1 - slot] = Math.max(f.skillCd[1 - slot], f.champ.skillGap);
          castSkill(side, slot, sk, t);
          checkSaves(foeSide, t);
          grow(side, f.champ.growth?.perSkill ?? 0, t);
        }
      }

      // Blade Step: the charge's damage reduction wears off.
      if (f.chargeReduce && t >= f.chargeReduce.until - 1e-9) f.chargeReduce = null;
      // Berserker's Heart: Berserk ends, the armor and magic resist come back.
      if (f.berserkUntil >= 0 && t >= f.berserkUntil - 1e-9) endBerserk(side, t);

      // Item passives
      for (const it of f.items) {
        const def = it.def;
        if (def.lowHpHeal && !it.used && f.hp > 0 && f.hp <= f.maxHp * def.lowHpHeal.threshold) {
          it.used = true;
          const amt = heal(f, def.lowHpHeal.amount, 'items');
          events.push({ t, kind: 'heal', side, uid: it.p.uid, amount: round1(amt) });
        }
      }

      if (f.regen > 0 && f.hp > 0) heal(f, f.regen * TICK, 'regen');

      // Burn from the enemy's Sorrowveil: magic damage every tick, shown twice a second.
      if (t <= f.burnUntil && f.hp > 0) {
        const raw = f.burnPct * f.maxHp * TICK * magicMult(F[foeSide], f);
        const { blocked } = takeDamage(f, raw, t, true, 'skill');
        f.burnAcc.amount += raw;
        f.burnAcc.blocked += blocked;
        if (Math.round(t / TICK) % 10 === 0 || t + TICK > f.burnUntil) {
          events.push({ t, kind: 'hit', side: foeSide, uid: -1, amount: round1(f.burnAcc.amount), blocked: round1(f.burnAcc.blocked), crit: false, magic: true, skill: 'Burn' });
          f.burnAcc = { amount: 0, blocked: 0 };
        }
        checkSaves(side, t);
      }

      if (f.champ.boss) bossTick(side, t);
      // Tar burn from the enemy's Tar Pot stacks: magic damage every tick, shown twice a second.
      const tarPct = f.tarBurns.reduce((a, b) => a + (t <= b.until ? b.pct : 0), 0);
      if (tarPct > 0 && f.hp > 0) {
        const raw = tarPct * f.maxHp * TICK * magicMult(F[foeSide], f);
        takeDamage(f, raw, t, true, 'skill', true);
        f.tarBurnAcc += raw;
        const last = Math.max(...f.tarBurns.map((b) => b.until));
        if (Math.round(t / TICK) % 10 === 0 || t + TICK > last) {
          events.push({ t, kind: 'hit', side: foeSide, uid: -1, amount: round1(f.tarBurnAcc), blocked: 0, crit: false, magic: true, skill: 'Tar Burn' });
          f.tarBurnAcc = 0;
        }
        checkSaves(side, t);
      }

      // Poison from the enemy's Sporecap: magic damage every tick per stack, shown twice a second.
      if (f.spores.length) {
        f.spores = f.spores.filter((u) => t <= u);
        if (f.spores.length && f.hp > 0) {
          const raw = f.spores.length * f.sporeDps * TICK * magicMult(F[foeSide], f);
          takeDamage(f, raw, t, true, 'skill', true);
          f.sporeAcc += raw;
          checkSaves(side, t);
        }
        if (f.sporeAcc > 0 && (Math.round(t / TICK) % 10 === 0 || !f.spores.length)) {
          events.push({ t, kind: 'hit', side: foeSide, uid: -1, amount: round1(f.sporeAcc), blocked: 0, crit: false, magic: true, skill: 'Poison' });
          f.sporeAcc = 0;
        }
      }

      // Champion ultimate
      const ult = f.champ.ult;
      // Fills from mana spent on skills; fires every time it is full.
      // Ironclad Challenge (Brakka) waits, fully charged, until the enemy is within its range (Roger).
      // Blade Recall (Varrie) also waits for the enemy to come close, and never overlaps itself.
      // Orbital Laser (Roger): with the enemy outside every Runic Snare and the next Runic Snare due soon, a full charge
      // waits for that field (never longer than waitForField) so the strike lands on a slowed enemy.
      let ultHold = false;
      if (ult.kind === 'orbital' && ult.waitForField && !f.instantOrbital && f.hp > 0 && f.ultCharge >= f.ultCost - 1e-9 && !f.orbital) {
        const fs = f.champ.skills.findIndex((s) => !!s.field);
        let soon = false;
        if (fs >= 0 && f.nextSkill === fs && !inField(side)) {
          const cost = f.freeSkill === fs ? 0 : f.champ.skills[fs].cost;
          const manaWait = f.mana >= cost ? 0 : (cost - f.mana) / Math.max(f.manaRegen, 1e-6);
          soon = Math.max(f.skillCd[fs], manaWait) <= ult.waitForField + 1e-9;
        }
        if (!soon) f.orbitalHoldUntil = -1;
        else {
          if (f.orbitalHoldUntil < 0) f.orbitalHoldUntil = t + ult.waitForField;
          ultHold = t < f.orbitalHoldUntil - 1e-9;
        }
      }
      const ultReady = !ultHold && f.hp > 0 && f.ultCharge >= f.ultCost - 1e-9 && ((ult.kind !== 'taunt' && ult.kind !== 'recall' && ult.kind !== 'dragon' && ult.kind !== 'hairs' && ult.kind !== 'nova') || g <= ult.range) && !f.recalling && !f.orbital && t > f.dragonUntil && !(ult.kind === 'demo' && f.ultUsed)
        // Overwind (Tilly) waits, fully charged, for the enemy to come within the burst around Bolt.
        && (ult.kind !== 'overwind' || (nearPet(f, F[foeSide], ult.radius)
          // ...and not while he is still running out on Fetch! (it used to blow him up before he reached the enemy)
          && !(f.pet?.run?.fetch && !f.pet.run.fetch.hit)
          // ...and Rattle first: if it is ready it goes now, and the burst comes `afterRattle` s after it.
          && !rattleReady(f) && t >= (f.pet?.rattledAt ?? -99) + ult.afterRattle - 1e-9));
      if (ultReady) {
        f.ultCharge -= f.ultCost;
        f.ultUsed = true;
      }
      if (ult.kind === 'hairs') {
        // Thousand Hairs (placeholder ult): clones pop up in a ring around the enemy, all thrust at once, and box it in.
        if (ultReady) {
          const foe = F[foeSide];
          events.push({ t, kind: 'ult', side, amount: ult.count });
          // Spread out (Roger, Dec 22): the ring sits well clear of the enemy, with room to move before it hits a clone.
          const dist = foe.radius + f.champ.body.radius + ult.spread;
          const a0 = M.atan2(f.y - foe.y, f.x - foe.x) + Math.PI / ult.count;
          const crit = ultCrit(f);
          const amount = Math.round((ult.damage.base + ult.damage.ad * f.ad) * (crit ? f.skillCritMult : 1));
          for (let k = 0; k < ult.count; k++) {
            const a = a0 + (k * 2 * Math.PI) / ult.count;
            const c = dropClone(side, foe.x + M.cos(a) * dist, foe.y + M.sin(a) * dist, t, true, f.circletCap !== null ? Infinity : ult.life);
            if (c) cloneThrust(c, amount, t, 'ult', ult.name);
          }
          checkSaves(foeSide, t);
          checkSaves(side, t);
        }
      } else if (ult.kind === 'overwind') {
        // Overwind (Tilly): Bolt bursts where he stands and breaks into parts scattered around the arena.
        if (ultReady && f.pet) {
          const pet = f.pet, foe = F[foeSide];
          events.push({ t, kind: 'ult', side, amount: ult.parts });
          events.push({ t, kind: 'bolt', side, what: 'burst', x: Math.round(pet.x), y: Math.round(pet.y) });
          if (foe.hp > 0 && M.hypot(foe.x - pet.x, foe.y - pet.y) - foe.radius <= ult.radius) {
            const crit = ultCrit(f);
            const dmg = Math.round((ult.damage.base + ult.damage.ap * f.ap) * magicMult(f, foe) * (crit ? f.skillCritMult : 1));
            const { blocked } = takeDamage(foe, dmg, t, true, 'ult');
            events.push({ t, kind: 'hit', side, uid: -1, amount: dmg, blocked, crit, magic: true, skill: ult.name });
            reflectThorns(side, t);
            checkSaves(foeSide, t);
            checkSaves(side, t);
          }
          // Parts fly out at even-ish angles from the burst, each a random distance away, kept inside the arena.
          const m = 30, a0 = rng.next() * 2 * Math.PI;
          const count = f.spareParts?.parts ?? ult.parts;
          pet.parts = Array.from({ length: count }, (_, n) => {
            const a = a0 + ((n + 0.25 + rng.next() * 0.5) / count) * 2 * Math.PI;
            const r = ult.scatter[0] + rng.next() * (ult.scatter[1] - ult.scatter[0]);
            return { x: Math.min(ARENA.w - m, Math.max(m, pet.x + M.cos(a) * r)), y: Math.min(ARENA.h - m, Math.max(m, pet.y + M.sin(a) * r)) };
          });
          // Spare Parts Kit: the burst also shields her like Bolt's homecoming (hers to keep, he is in pieces).
          if (f.spareParts?.shield && f.hp > 0) {
            const sh = fetchShield(f);
            if (sh > 0) {
              addShield(f, sh);
              events.push({ t, kind: 'shield', side, uid: -1, amount: sh });
            }
          }
          pet.mode = 'broken';
          pet.run = null;
          pet.spot = null;
          pet.rebuildAt = t + ult.rebuild;
        }
      } else if (ult.kind === 'bloom') {
        // Photosynthesis (Burdock): a heal, then every grown plant fires its active (boosters last, so they re-fire the rest).
        if (ultReady) {
          events.push({ t, kind: 'ult', side, amount: f.plants.length });
          const healed = heal(f, ult.heal.base + ult.heal.ad * f.ad, 'abilities');
          if (healed > 0) events.push({ t, kind: 'heal', side, uid: -1, amount: round1(healed) });
          for (const pl of f.plants) if (pl.plant.active.kind !== 'echo') bloom(side, pl, t);
          for (const pl of f.plants) if (pl.plant.active.kind === 'echo') bloom(side, pl, t);
          checkSaves(foeSide, t);
          checkSaves(side, t);
        }
      } else if (ult.kind === 'dragon') {
        // Dragonborn (Searra): charge at the enemy (pinning it if she reaches it), and become a dragon for a while.
        if (ultReady) {
          const foe = F[foeSide];
          f.dragonUntil = t + ult.duration;
          f.radius = f.champ.body.radius * ult.size;
          f.x = Math.min(ARENA.w - f.radius, Math.max(f.radius, f.x));
          f.y = Math.min(ARENA.h - f.radius, Math.max(f.radius, f.y));
          events.push({ t, kind: 'ult', side, amount: 1 });
          // A Flame Wave cast right before the ult rolls farther, so the drive doesn't carry the enemy out of its reach (Roger).
          const reachBonus = f.champ.skills.find((s) => s.flameWave)?.flameWave?.ultReach ?? 0;
          if (reachBonus > 0) for (const w of waves) if (w.side === side && !w.hit) w.left += reachBonus;
          const dx = foe.x - f.x, dy = foe.y - f.y;
          const d = M.hypot(dx, dy) || 1;
          const ux = dx / d, uy = dy / d;
          const dur = ult.distance / ult.speed;
          // Where the charge would end if it misses: along its line, stopped by a wall.
          let reach = ult.distance;
          if (ux > 1e-9) reach = Math.min(reach, (ARENA.w - f.radius - f.x) / ux);
          if (ux < -1e-9) reach = Math.min(reach, (f.radius - f.x) / ux);
          if (uy > 1e-9) reach = Math.min(reach, (ARENA.h - f.radius - f.y) / uy);
          if (uy < -1e-9) reach = Math.min(reach, (f.radius - f.y) / uy);
          // The dash streak shows the full charge line: she drives a caught enemy along it.
          events.push({ t, kind: 'dash', side, x0: Math.round(f.x), y0: Math.round(f.y), x1: Math.round(f.x + ux * reach), y1: Math.round(f.y + uy * reach), dur: round1(reach / ult.speed) });
          f.charge = {
            until: t + dur, vx: ux * ult.speed, vy: uy * ult.speed, hit: false, lastX: f.x, lastY: f.y, every: Infinity, trail: ult.trail, stop: true, drive: true,
            home: { speed: ult.speed, distance: ult.distance, travelled: 0, giveUp: t + 4 },
            land: (t2) => {
              if (t2 <= foe.stasisUntil || foe.hp <= 0) return;
              const crit = ultCrit(f);
              const dmg = Math.round((ult.damage.base + ult.damage.ap * f.ap) * magicMult(f, foe) * (crit ? f.skillCritMult : 1));
              const { blocked } = takeDamage(foe, dmg, t2, true, 'ult');
              events.push({ t: t2, kind: 'hit', side, uid: -1, amount: dmg, blocked, crit, magic: true, skill: ult.name });
              reflectThorns(side, t2);
              stunFoe(foe, ult.pin, t2);
              events.push({ t: t2, kind: 'stun', side, uid: -1, duration: ult.pin });
              // She holds the pin (Roger): she stays put in front of the enemy instead of bouncing off it.
              f.rootUntil = Math.max(f.rootUntil, t2 + ult.pin);
              // Legendary: straight into Fury Wing, free, while the enemy is pinned in front of her.
              const ds = f.champ.dragonSkills?.[1];
              if (f.pinCleave && ds && foe.hp > 0) castSkill(side, 1, ds, t2);
            },
          };
        }
      } else if (ult.kind === 'orbital') {
        // Orbital Laser (Hektor): a target circle drifts after the enemy, then the beam strikes.
        const foe = F[foeSide];
        if (ultReady) {
          f.orbitalHoldUntil = -1;
          f.orbital = { x: foe.x, y: foe.y, start: t, lockAt: t + (f.instantOrbital ? 0 : ult.lock), r: ult.radius };
          events.push({ t, kind: 'ult', side, amount: 1 });
        }
        const o = f.orbital;
        if (o && f.hp > 0) {
          // It always charges up and only ever drifts after the enemy (Roger: a Runic Snare never re-centres it); slowed enemies just can't outrun it.
          const dx = foe.x - o.x, dy = foe.y - o.y;
          const d = M.hypot(dx, dy);
          const step = Math.min(d, ult.follow * TICK);
          if (d > 1e-6) { o.x += (dx / d) * step; o.y += (dy / d) * step; }
          if (t >= o.lockAt - 1e-9) orbitalStrike(side, t, o.x, o.y);
        }
      } else if (ult.kind === 'taunt') {
        // Taunt (Brakka): the enemy charges in and swings into the thorns.
        if (ultReady) {
          const foe = F[foeSide];
          if (t > foe.stasisUntil) {
            // A stun already running is paused, not lost: it resumes once the taunt ends.
            if (t < foe.stunUntil) {
              foe.pendingStun += foe.stunUntil - t;
              foe.stunUntil = t;
            }
            foe.tauntUntil = Math.max(foe.tauntUntil, t + ult.taunt);
            events.push({ t, kind: 'taunt', side, duration: ult.taunt });
          }
          f.ultThorns = Math.round(ult.thorns.base + ult.thorns.armor * f.armor);
          f.ultThornsUntil = t + ult.thorns.duration;
          const amt = Math.round(f.maxHp * ult.shieldMaxHp);
          addShield(f, amt);
          events.push({ t, kind: 'ult', side, amount: amt });
          // Berserker's Heart: trade armor and magic resist for attack speed while the ultimate lasts.
          if (f.berserk) {
            if (f.berserkUntil >= 0) endBerserk(side, t);
            const lostA = Math.round(Math.max(0, f.armor) * f.berserk.share);
            const lostM = Math.round(Math.max(0, f.mr) * f.berserk.share);
            f.armor -= lostA;
            f.mr -= lostM;
            f.berserkLost = [lostA, lostM];
            f.berserkAs = (lostA + lostM) * f.berserk.asPer;
            f.berserkUntil = t + f.berserk.duration;
            events.push({ t, kind: 'berserk', side, as: round1(f.berserkAs), duration: f.berserk.duration });
          }
        }
      } else if (ult.kind === 'grow') {
        if (ultReady) {
          grow(side, ult.stacks, t, ult.extraSize ?? 0);
          const healed = heal(f, f.maxHp * ult.healPct, 'abilities');
          events.push({ t, kind: 'ult', side, amount: Math.round(healed) });
          // Worldspine Core: boulders at random open spots.
          const rockSkill = f.champ.skills.find((k) => k.rock);
          if (rockSkill) for (let n = 0; n < f.ultRocks; n++) dropRock(side, rockSkill, t, true);
          if (g <= ult.range) {
            const crit = ultCrit(f);
            const dmg = Math.round((ult.damage.base + ult.damage.maxHp * f.maxHp) * (crit ? f.skillCritMult : 1));
            const { blocked } = takeDamage(F[foeSide], dmg, t, false, 'ult');
            events.push({ t, kind: 'hit', side, uid: -1, amount: dmg, blocked, crit, magic: false, skill: ult.name });
            reflectThorns(side, t);
            checkSaves(foeSide, t);
          }
        }
      } else if (ult.kind === 'volley') {
        // Volley (Wren): rapid physical arrows that hit like a skill (crit only with a skillCrit item).
        if (ultReady) {
          if (f.ultBoltsLeft === 0) f.nextUltBolt = t;
          f.ultBoltsLeft += ult.arrows;
          events.push({ t, kind: 'ult', side, amount: ult.arrows });
          dropTrap(side, t);
        }
        if (f.ultBoltsLeft > 0 && f.hp > 0 && t >= f.nextUltBolt - 1e-9) {
          f.ultBoltsLeft--;
          f.nextUltBolt += ult.interval;
          const crit = ultCrit(f);
          const dmg = Math.round((ult.damage.base + ult.damage.ad * f.ad) * (crit ? f.skillCritMult : 1));
          // Volley arrows are skill hits (Roger, Dec 1): no on-hit effects, lifesteal or attack counters, but they do trigger Thorns.
          launch(side, ult.speed, 2, (t2) => {
            const { blocked } = takeDamage(F[foeSide], dmg, t2, false, 'ult');
            events.push({ t: t2, kind: 'hit', side, uid: -1, amount: dmg, blocked, crit, magic: false, skill: ult.name });
            reflectThorns(side, t2);
          });
        }
      } else if (ult.kind === 'boom') {
        // Big Boom (Fizzwick): every mine blows at once (the ones near the enemy hit it harder), then fresh armed mines land around the enemy.
        if (ultReady) {
          const foe = F[foeSide];
          events.push({ t, kind: 'ult', side, amount: mines.filter((m) => m.side === side && m.look === 'mine').length });
          let caught = false;
          for (const m of mines.filter((q) => q.side === side && q.look === 'mine')) {
            removeMine(m, t, 'big');
            if (foe.hp > 0 && t > foe.itemStasisUntil && M.hypot(foe.x - m.x, foe.y - m.y) <= ult.blast + foe.radius) {
              m.land(t, ult.mult, 'ult', ult.name);
              caught = true;
            }
          }
          // The blasts stun (Roger): once per ultimate, however many mines caught the enemy.
          if (caught && ult.stun > 0 && foe.hp > 0) {
            stunFoe(foe, ult.stun, t);
            events.push({ t, kind: 'stun', side, uid: -1, duration: ult.stun });
          }
          checkSaves(foeSide, t);
          checkSaves(side, t);
          const slot = f.champ.skills.findIndex((k) => k.trap?.look === 'mine');
          if (slot >= 0 && foe.hp > 0) {
            const a0 = rng.next() * 2 * Math.PI;
            for (let n = 0; n < ult.reseed; n++) {
              const a = a0 + (n / ult.reseed) * 2 * Math.PI;
              const d = foe.radius + ult.ring;
              castSkill(side, slot as 0 | 1, f.champ.skills[slot], t, { x: foe.x + M.cos(a) * d, y: foe.y + M.sin(a) * d });
            }
          }
        }
      } else if (ult.kind === 'recall') {
        // Blade Recall (Varrie): every grounded blade flies home through the enemy; the slash follows the last one.
        if (ultReady) {
          const mine = blades.filter((b) => b.side === side && !b.flying);
          for (const b of mine) { b.flying = true; b.since = t; }
          events.push({ t, kind: 'ult', side, amount: mine.length });
          if (mine.length) f.recalling = true;
          else recallSlash(side, t);
        }
      } else if (ult.kind === 'nova') {
        // Boss ultimates: one big hit with the enemy in reach, plus a stun, slow, self heal or a summoned minion.
        if (ultReady) {
          const foe = F[foeSide];
          events.push({ t, kind: 'ult', side, amount: 0 });
          if (t > foe.stasisUntil) {
            const d = ult.damage;
            const crit = ultCrit(f);
            let raw = d.base + (d.ad ?? 0) * f.ad + (d.ap ?? 0) * f.ap + (d.maxHp ?? 0) * f.maxHp;
            if (d.magic) raw *= magicMult(f, foe);
            const dmg = Math.round(raw * (crit ? f.skillCritMult : 1));
            const { blocked } = takeDamage(foe, dmg, t, !!d.magic, 'ult');
            events.push({ t, kind: 'hit', side, uid: -1, amount: dmg, blocked, crit, magic: !!d.magic, skill: ult.name });
            reflectThorns(side, t);
            if (ult.stun) {
              stunFoe(foe, ult.stun, t);
              events.push({ t, kind: 'stun', side, uid: -1, duration: ult.stun });
            }
            if (ult.moveSlow) {
              foe.moveSlowPct = Math.max(t <= foe.moveSlowUntil ? foe.moveSlowPct : 0, ult.moveSlow.pct);
              foe.moveSlowUntil = t + ult.moveSlow.duration;
            }
            checkSaves(foeSide, t);
            checkSaves(side, t);
          }
          if (ult.heal && f.hp > 0) {
            const amt = heal(f, f.maxHp * ult.heal, 'abilities');
            if (amt > 0) events.push({ t, kind: 'heal', side, uid: -1, amount: round1(amt) });
          }
          if (ult.summon) {
            const sm = ult.summon;
            const a0 = M.atan2(foe.y - f.y, foe.x - f.x);
            const d0 = f.radius + sm.radius + 4;
            minions.push({
              side, r: sm.radius, speed: sm.speed, until: t + sm.duration, every: sm.every, lastHit: -Infinity, name: 'Skeleton',
              x: Math.min(ARENA.w - sm.radius, Math.max(sm.radius, f.x + M.cos(a0) * d0)),
              y: Math.min(ARENA.h - sm.radius, Math.max(sm.radius, f.y + M.sin(a0) * d0)),
              vx: M.cos(a0) * sm.speed, vy: M.sin(a0) * sm.speed,
              dmg: Math.round((sm.dmg.base + sm.dmg.ap * f.ap) * magicMult(f, foe)),
            });
          }
        }
      } else if (ult.kind === 'demo') {
        if (ultReady) demoAndClose(side, t);
      } else if (ult.kind === 'flurry') {
        // Flurry (Kesh): blink past the enemy, then a quick run of magic strikes that crit with a skillCrit item.
        if (ultReady) {
          if (t > F[foeSide].stasisUntil) blinkBehind(side, t);
          // Nightfall Kris: the ultimate resets both skills (so the rotation never sticks on the second one), Shadowstep first.
          if (f.ultResetSkill !== null) {
            f.skillCd = [0, 0];
            f.nextSkill = f.ultResetSkill;
            f.freeSkill = f.ultResetSkill;
            events.push({ t, kind: 'reset', side, slot: f.ultResetSkill });
          }
          if (f.ultBoltsLeft === 0) f.nextUltBolt = t;
          f.ultBoltsLeft += ult.strikes;
          events.push({ t, kind: 'ult', side, amount: ult.strikes });
        }
        if (f.ultBoltsLeft > 0 && f.hp > 0 && t >= f.nextUltBolt - 1e-9) {
          f.ultBoltsLeft--;
          f.nextUltBolt += ult.interval;
          const crit = ultCrit(f);
          const dmg = Math.round((ult.damage.base + ult.damage.ap * f.ap) * magicMult(f, F[foeSide]) * (crit ? f.skillCritMult : 1));
          const { blocked } = takeDamage(F[foeSide], dmg, t, true, 'ult');
          events.push({ t, kind: 'hit', side, uid: -1, amount: dmg, blocked, crit, magic: true, skill: ult.name });
          reflectThorns(side, t);
          checkSaves(foeSide, t);
        }
      } else {
        if (ultReady && f.starTrap) {
          // Starcaller's Galaxy: a ring of spinning stars around where Lyra stands, instead of the homing bolts; it creeps toward the enemy.
          const st = f.starTrap;
          galaxies.push({
            // Centred where Lyra stands, snapped into the middle 4 of the arena's 4x4 squares (Roger).
            id: galaxyIds++, side, x: Math.min(ARENA.w * 0.75, Math.max(ARENA.w * 0.25, f.x)), y: Math.min(ARENA.h * 0.75, Math.max(ARENA.h * 0.25, f.y)), ring: st.ring, starR: st.starR, spin: 2 * Math.PI * st.revs,
            start: t, until: t + st.duration, creep: st.creep ?? 0, movedAt: t, alive: Array.from({ length: st.stars }, () => true),
            dmg: { base: ult.damage.base, ap: ult.damage.ap }, name: ult.name,
          });
          events.push({ t, kind: 'ult', side, amount: st.stars });
        } else if (ultReady) {
          if (f.ultBoltsLeft === 0) f.nextUltBolt = t;
          f.ultBoltsLeft += ult.bolts;
          events.push({ t, kind: 'ult', side, amount: ult.bolts });
        }
        if (f.ultBoltsLeft > 0 && f.hp > 0 && t >= f.nextUltBolt - 1e-9) {
          f.ultBoltsLeft--;
          f.nextUltBolt += ult.interval;
          const crit = ultCrit(f);
          const dmg = Math.round((ult.damage.base + ult.damage.ap * f.ap) * magicMult(f, F[foeSide]) * (crit ? f.skillCritMult : 1));
          launch(side, ult.speed, 2, (t2) => {
            const { blocked } = takeDamage(F[foeSide], dmg, t2, true, 'ult');
            events.push({ t: t2, kind: 'hit', side, uid: -1, amount: dmg, blocked, crit, magic: true, skill: ult.name });
            reflectThorns(side, t2);
          });
        }
      }
    }

    // Demo and Close's mark: an enemy at or below the threshold is executed (not while invulnerable; a revive still saves it).
    for (const side of [0, 1] as Side[]) {
      const foe = F[1 - side];
      if (!foe.markThr || foe.hp <= 0 || F[side].hp <= 0 || t <= foe.stasisUntil) continue;
      if (foe.hp > foe.maxHp * foe.markThr + 1e-9) continue;
      const amount = foe.hp;
      foe.hp = 0;
      totals[1 - side].taken.enemy += amount;
      totals[side].dealt.ult += amount;
      events.push({ t, kind: 'execute', side, amount: Math.ceil(amount) });
      checkSaves((1 - side) as Side, t);
    }

    if (t >= nextFatigue - 1e-9) {
      fatigueDmg += 2;
      nextFatigue += 1;
      for (const sd of [0, 1] as Side[]) {
        if (t > F[sd].stasisUntil) {
          F[sd].hp -= fatigueDmg;
          totals[sd].taken.fatigue += fatigueDmg;
        } else totals[sd].invulnerable += fatigueDmg;
      }
      checkSaves(0, t);
      checkSaves(1, t);
      events.push({ t, kind: 'fatigue', amount: fatigueDmg });
    }

    snap(t);
    const dead0 = F[0].hp <= 0;
    const dead1 = F[1].hp <= 0;
    if (dead0 && dead1) winner = F[0].hp > F[1].hp ? 0 : 1;
    else if (dead0) winner = 1;
    else if (dead1) winner = 0;
  }

  if (winner === null) winner = F[0].hp / F[0].maxHp > F[1].hp / F[1].maxHp ? 0 : 1;
  // Damage Switcher: hits were worked out with swapped damage types; show them that way too.
  for (const e of events) if (e.kind === 'hit' && F[e.side].swapDamage) e.magic = !e.magic;
  return { winner, duration: t, events, snapshots, totals };
}

/**
 * Did an orbiting weapon, turning from angle a0 to a1 around `f`, sweep over `foe`? The weapon is a spoke from the
 * centre out to the body's edge + `length`; it hits if the enemy's body is in reach and the turn crosses its angular width.
 */
export function orbitSweepHits(
  f: { x: number; y: number; radius: number },
  foe: { x: number; y: number; radius: number },
  a0: number,
  a1: number,
  length: number,
): boolean {
  const dx = foe.x - f.x, dy = foe.y - f.y;
  const d = M.hypot(dx, dy);
  if (d - foe.radius > f.radius + length) return false;
  const TAU = 2 * Math.PI;
  // Half the angle the enemy body covers as seen from the centre (all of it when they overlap).
  const hw = d <= foe.radius ? Math.PI : M.asin(Math.min(1, foe.radius / d));
  const start = (((M.atan2(dy, dx) - hw - a0) % TAU) + TAU) % TAU;
  return start <= a1 - a0 || start + 2 * hw >= TAU;
}

/** The ends of a tangent rod (OrbitDef.tangent) on body `f` at angle `ang`, `half` long each way from where it meets the body. */
export function tangentRod(f: { x: number; y: number; radius?: number; r?: number }, ang: number, half: number): [number, number, number, number] {
  const R = f.radius ?? f.r ?? 0;
  const px = f.x + M.cos(ang) * R, py = f.y + M.sin(ang) * R;
  const tx = -M.sin(ang) * half, ty = M.cos(ang) * half;
  return [px - tx, py - ty, px + tx, py + ty];
}

/** Does an orbiting weapon, turning from a0 to a1 around `f`, hit `foe`? A tangent rod hits when it touches the enemy's body. */
export function weaponHits(
  f: { x: number; y: number; radius?: number; r?: number },
  foe: { x: number; y: number; radius?: number; r?: number },
  a0: number,
  a1: number,
  orbit: { length: number; ends?: number; tangent?: boolean },
): boolean {
  if (!orbit.tangent) return staffSweepHits(f, foe, a0, a1, orbit.length, orbit.ends ?? 1);
  const fr = foe.radius ?? foe.r ?? 0;
  // Checked at both ends of the tick's turn and halfway, so a fast rod can't skip over a small body.
  for (const a of [a0, (a0 + a1) / 2, a1]) {
    const [x0, y0, x1, y1] = tangentRod(f, a, orbit.length);
    if (segmentHitsCircle(x0, y0, x1, y1, foe.x, foe.y, fr)) return true;
  }
  return false;
}

/** Which end of a two-ended weapon (0 or 1) is the one on the enemy's side; a one-ended weapon is always 0. */
export function weaponEnd(
  f: { x: number; y: number },
  foe: { x: number; y: number },
  ang: number,
  orbit: { ends?: number; tangent?: boolean },
): 0 | 1 {
  if ((orbit.ends ?? 1) < 2) return 0;
  const x = M.atan2(foe.y - f.y, foe.x - f.x) - ang;
  // A tangent rod's two halves lie either side of the grip; a staff through the body points each end the opposite way.
  return (orbit.tangent ? M.sin(x) : M.cos(x)) >= 0 ? 0 : 1;
}

/** orbitSweepHits for a weapon with `ends` evenly spaced ends (a staff through the body has 2). */
export function staffSweepHits(
  f: { x: number; y: number; radius?: number; r?: number },
  foe: { x: number; y: number; radius?: number; r?: number },
  a0: number,
  a1: number,
  length: number,
  ends: number,
): boolean {
  const me = { x: f.x, y: f.y, radius: f.radius ?? f.r ?? 0 };
  const them = { x: foe.x, y: foe.y, radius: foe.radius ?? foe.r ?? 0 };
  for (let k = 0; k < ends; k++) {
    const off = (k * 2 * Math.PI) / ends;
    if (orbitSweepHits(me, them, a0 + off, a1 + off, length)) return true;
  }
  return false;
}

/** Does the segment (x0,y0)-(x1,y1) pass within r of (cx,cy)? */
export function segmentHitsCircle(x0: number, y0: number, x1: number, y1: number, cx: number, cy: number, r: number): boolean {
  const vx = x1 - x0, vy = y1 - y0;
  const l2 = vx * vx + vy * vy;
  const u = l2 > 0 ? Math.max(0, Math.min(1, ((cx - x0) * vx + (cy - y0) * vy) / l2)) : 0;
  return M.hypot(x0 + vx * u - cx, y0 + vy * u - cy) <= r;
}

