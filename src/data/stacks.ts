/**
 * Stacking (Roger, Dec 30, experiment): two of the same item merge into one item in the same space that is
 * STACK_POWER times as strong. Off in normal runs; a run plays with it when RunState.stacking is set.
 *
 * A stacked item is its own def, `<item>@<copies>` (wooden_sword@2), made here from the plain one. So the fight, the
 * backpack, saves and replays need no special case. Stacks are in ITEM_BY_ID but never in ITEMS: shops, bots' pools and
 * the Item index only know plain items.
 */
import { ITEMS, ITEM_BY_ID, RECIPES } from './items';
import type { ItemDef, Stats } from './types';

/** How strong one stacked item is, compared with a single one. A second step multiplies again. */
export const STACK_POWER = 1.5;
/** Copies in the biggest stack there are defs for: 2 = one step, 4 = a stack of two stacks. */
export const MAX_COPIES = 4;

export const baseId = (id: string): string => { const i = id.indexOf('@'); return i < 0 ? id : id.slice(0, i); };
/** Copies in an item: 1 for a plain one. */
export const copiesOf = (id: string): number => { const i = id.indexOf('@'); return i < 0 ? 1 : Number(id.slice(i + 1)); };
export const stackId = (base: string, copies: number): string => (copies > 1 ? `${base}@${copies}` : base);

/** Legendaries are one per run and plants are grown, so neither stacks. The Damage Switcher only switches, so a second copy would add nothing. */
export const canStack = (d: ItemDef): boolean => d.rarity !== 'Legendary' && !d.family && !d.retired && !d.swapDamage;

/** Stats the fight only uses in whole points, so a stack shows and gives whole points. */
const WHOLE = new Set<keyof Stats>(['hp', 'armor', 'mr', 'mana', 'haste', 'ap']);
const round = (v: number) => Math.round(v * 1000) / 1000;
/** Numbers as the game writes them: at most one decimal. */
const show = (v: number) => String(Math.round(v * 10) / 10);

/**
 * The stacked def: every stat and every effect that has a size grows by `k`. Whole things (gold, Growth) round up,
 * cooldowns shrink, and on/off effects (skills can crit, crit damage) stay as they are.
 */
export function stackedDef(d: ItemDef, copies: number, power = STACK_POWER): ItemDef {
  const k = power ** Math.log2(copies);
  const x = (v: number) => round(v * k);
  const whole = (v: number) => Math.round(round(v * k));
  const up = (v: number) => Math.ceil(round(v * k));
  const s: ItemDef = { ...d, id: stackId(d.id, copies), name: `${d.name} ×${copies}` };
  if (d.stats) s.stats = Object.fromEntries(Object.entries(d.stats).map(([n, v]) => [n, WHOLE.has(n as keyof Stats) ? whole(v as number) : x(v as number)])) as Stats;
  for (const n of ['adjWeaponAd', 'adjWeaponAs', 'adjWeaponLifesteal', 'adjMagicAp', 'adjArmorPct', 'overhealShieldCap', 'magicAmp', 'chillAura', 'splitShot', 'currentHpOnHit', 'growthHp', 'giantSlayer'] as const)
    if (d[n] !== undefined) s[n] = x(d[n]!);
  for (const n of ['magicPen', 'armorPen'] as const) if (d[n] !== undefined) s[n] = Math.min(0.9, x(d[n]!));
  for (const n of ['goldPerRound', 'startGrowth'] as const) if (d[n] !== undefined) s[n] = up(d[n]!);
  if (d.noGrowthHp) s.noGrowthHp = whole(d.noGrowthHp);
  if (d.lowHpHeal) s.lowHpHeal = { ...d.lowHpHeal, amount: whole(d.lowHpHeal.amount) };
  if (d.haste) s.haste = { ...d.haste, as: x(d.haste.as) };
  if (d.revive) s.revive = { hpPct: Math.min(1, x(d.revive.hpPct)), maxHp: whole(d.revive.maxHp) };
  if (d.stasis) s.stasis = { ...d.stasis, duration: x(d.stasis.duration) };
  if (d.executeMagic) s.executeMagic = { ...d.executeMagic, bonus: x(d.executeMagic.bonus) };
  if (d.skillEcho) s.skillEcho = { base: x(d.skillEcho.base), ap: x(d.skillEcho.ap) };
  if (d.skillBurn) s.skillBurn = { ...d.skillBurn, pctMaxHp: x(d.skillBurn.pctMaxHp) };
  if (d.spellShield) s.spellShield = { cooldown: round(d.spellShield.cooldown / k) };
  if (d.rampAs) s.rampAs = { ...d.rampAs, perAttack: x(d.rampAs.perAttack) };
  if (d.nthHit) s.nthHit = { ...d.nthHit, base: x(d.nthHit.base), ad: x(d.nthHit.ad) };
  if (d.crushingBlow) s.crushingBlow = { ...d.crushingBlow, maxHpPct: x(d.crushingBlow.maxHpPct), stun: x(d.crushingBlow.stun) };
  s.desc = stackedDesc(d, k);
  return s;
}

/** The item's text with the numbers that grew. */
function stackedDesc(d: ItemDef, k: number): string {
  const grow = (re: RegExp, f = (v: number) => show(round(v * k))) => (t: string) => t.replace(re, (_m, a: string, n: string) => a + f(Number(n)));
  const N = '(\\d+(?:\\.\\d+)?)';
  const up = (v: number) => String(Math.ceil(round(v * k)));
  const whole = (v: number) => String(Math.round(round(v * k)));
  return [
    // Whole numbers first; the marker keeps the general "+N" rule off them.
    grow(new RegExp(`(\\+)${N}(?= gold per round| Growth at the start)`, 'g'), (v) => `~${up(v)}`),
    grow(new RegExp(`(\\+)${N}(?= HP(?! regen)| armor| MR| haste| start mana| AP\\.)`, 'g'), (v) => `~${whole(v)}`),
    grow(new RegExp(`((?<!Up to )\\+)${N}`, 'g')), // a cap ("Up to +50%") stays
    grow(new RegExp(`(Thorns |take |shield, up to |second arrow for |[Bb]urn |[Ss]tuns? |invulnerable for )${N}`, 'g')),
    grow(new RegExp(`(Revive once at )${N}`, 'g'), (v) => show(Math.min(100, round(v * k)))),
    grow(new RegExp(`(heal |HP, up to )${N}`, 'g'), whole),
    grow(new RegExp(`(Ignore )${N}`, 'g'), (v) => show(Math.min(90, round(v * k)))),
    grow(new RegExp(`(Enemy attacks )${N}`, 'g')),
    grow(new RegExp(`(Blocks an enemy skill every )${N}`, 'g'), (v) => show(v / k)),
  ].reduce((t, f) => f(t), d.desc).replace(/~/g, '');
}

/** Builds the stacked defs. Scripts call it again to try another `power` (scripts/stacking.ts). */
export function buildStacks(power = STACK_POWER): void {
  for (const d of ITEMS) if (canStack(d)) for (let c = 2; c <= MAX_COPIES; c *= 2) {
    const s = stackedDef(d, c, power);
    ITEM_BY_ID[s.id] = s;
  }
}
buildStacks();

export interface Combo {
  result: string;
  /** Spare copies handed back (a stacked part with a smaller partner). */
  refund: string[];
}

const plainRecipe = (a: string, b: string) => RECIPES.find((r) => (r.a === a && r.b === b) || (r.a === b && r.b === a))?.result;

/**
 * What two items make, in either order, or null.
 * - Two the same: a stack, up to `maxCopies` (1 = stacking is off).
 * - Recipe partners: the recipe's result, stacked as much as the smaller of the two; the copies left over come back.
 *   Two stacked parts make a stacked result; a stacked and a plain part make a plain one and refund a copy (Roger).
 */
export function comboFor(a: string, b: string, maxCopies = 1): Combo | null {
  const A = baseId(a), B = baseId(b), na = copiesOf(a), nb = copiesOf(b);
  if (A === B) {
    const id = stackId(A, na * 2);
    return na === nb && na * 2 <= maxCopies && ITEM_BY_ID[id] ? { result: id, refund: [] } : null;
  }
  const made = plainRecipe(A, B);
  if (!made) return null;
  const n = Math.min(na, nb), most = Math.max(na, nb), big = na > nb ? A : B;
  const refund: string[] = [];
  for (let c = n; c < most; c *= 2) refund.push(stackId(big, c));
  return { result: stackId(made, n), refund };
}
