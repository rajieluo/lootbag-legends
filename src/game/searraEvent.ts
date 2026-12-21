/**
 * Searra's arrival (Roger, Dec 21): how Searra is unlocked once she is released. Like Doom's arrival
 * (game/doomEvent.ts) she turns up on the results of a finished run, but not on a player's first: she waits for
 * the third finished run on a fresh account. A player who already has three or more runs behind them meets her
 * after their next one, which is the same rule: she is due once the run that just ended is at least the third.
 *
 * Only normal runs count (never the tutorial or a daily challenge, as with Doom). One arrival per results screen:
 * while Hektor is still locked, Doom comes first and Searra waits for the run after.
 */
import { loadStats } from './playerStats';
import type { RunState } from './run';
import { bossBoard, doomTier } from './doomEvent';
import type { Board } from './grid';

export const SEARRA_ID = 'searra';
/** She arrives on the results of this finished run (counting every champion). */
export const SEARRA_RUNS = 3;
const KEY = 'backpack-battler:searra-unlocked';

export function searraEarned(): boolean {
  try { return localStorage.getItem(KEY) === '1'; } catch { return false; }
}

export function markSearraEarned(): void {
  try { localStorage.setItem(KEY, '1'); } catch { /* storage blocked: she comes back after the next run */ }
}

/** Normal runs this player has finished, on this device's lifetime stats (dailies are not in them). */
export const runsFinished = (): number => Object.values(loadStats().champs).reduce((n, c) => n + c.runs, 0);

/**
 * Does Searra arrive after this finished run? `finished` counts the run that just ended (call after it is
 * recorded); `doomFirst` is true when Doom arrives on this same screen.
 */
export function searraArrives(run: Pick<RunState, 'tutorial' | 'daily'> | null | undefined, finished: number, earned: boolean, doomFirst: boolean): boolean {
  if (!run || run.tutorial || run.daily) return false;
  return !earned && !doomFirst && finished >= SEARRA_RUNS;
}

/**
 * Searra's items by tier (Roger, Dec 21: 4, 5 and 6 item builds like Doom's, with the same three consumables). The
 * tier is how many Epic/Legendary items the player's final board had, clamped to 4-6 (doomTier). Placement order.
 * She is built as Roger describes her, a tanky mage: AP, then HP, then resists. Sorrowveil, her recommended item,
 * leads (a second burn and the most HP); Gloomfire Staff is the AP; Wardveil Scepter and Frostcore Aegis are the
 * magic resist and armor. Hollowvoid Rod joins at 5 and her Legendary, Emberwing Crest, only at 6.
 * DRAFT until Roger has fought them.
 */
export const SEARRA_PRESETS: Record<4 | 5 | 6, string[]> = {
  4: ['sorrowveil', 'gloomfire_staff', 'wardveil_scepter', 'frostcore_aegis'],
  5: ['sorrowveil', 'gloomfire_staff', 'wardveil_scepter', 'hollowvoid_rod', 'frostcore_aegis'],
  6: ['sorrowveil', 'gloomfire_staff', 'wardveil_scepter', 'hollowvoid_rod', 'frostcore_aegis', 'emberheart_crest'],
};

/** Like Doom, she starts every fight with an Apple, a Stamina Tonic and a Healing Draught (not counted in her tier). */
export const SEARRA_CONSUMABLES = ['apple', 'stamina_tonic', 'health_potion'];

export const searraTier = doomTier;

/** Her board for a tier: the full vault, all three upgrades. */
export const searraBoard = (tier: 4 | 5 | 6): Board => bossBoard(`searra${tier}`, SEARRA_PRESETS[tier], SEARRA_CONSUMABLES);
