/**
 * The run log (Roger, Dec 26): every move a player makes in a run, small enough to save with it. With the run's seed it
 * is the whole run: the server plays it again with the same rules (src/server/engine.ts) and pays what it really won.
 * run.ts adds an entry after each move that worked.
 *
 *   ['b', slot]                buy to the first free spot      ['t', slot, ...to]      buy to a chosen spot
 *   ['s', uid]                 sell                            ['m', uid, ...to]       move
 *   ['r', uid]                 rotate                          ['c', uid, onto]        combine
 *   ['R']                      reroll                          ['l', slot]             lock or unlock
 *   ['u', upgrade]             upgrade pick                    ['e', engine]           the game updated here
 *   ['f', ghost run id or 0 for a bot, champion]   fight       ['a', 1 won / 0 lost]   the fight counted
 *
 * `to`: 'p', x, y, rot (backpack) / 's', rot or -1 for as it is (storage) / 'c', uid (onto a recipe partner).
 */
import type { BuyTarget, Where } from './run';
import type { Rot } from './grid';

export type LogEntry = [kind: string, ...rest: (string | number)[]];

/** The rules this build plays by: a hash of the server's copy of them (tools/engine.mjs), or 'dev'. */
export const ENGINE: string = (import.meta.env?.VITE_ENGINE as string | undefined) || 'dev';

export const whereEntry = (to: Where): (string | number)[] => (to.where === 'board' ? ['p', to.x, to.y, to.rot] : ['s', to.rot ?? -1]);
export const buyEntry = (to: BuyTarget): (string | number)[] => ('combine' in to ? ['c', to.combine] : whereEntry(to));

/** Reads a `to` back, or null if it isn't one. The log is the player's upload, so nothing in it is trusted. */
export function readTarget(e: readonly unknown[]): BuyTarget | null {
  const int = (v: unknown): v is number => Number.isInteger(v);
  const rot = (v: unknown): v is Rot => int(v) && v >= 0 && v <= 3;
  const [kind, a, b, c] = e;
  if (kind === 'c' && int(a)) return { combine: a };
  if (kind === 's' && a === -1) return { where: 'bench' };
  if (kind === 's' && rot(a)) return { where: 'bench', rot: a };
  if (kind === 'p' && int(a) && int(b) && rot(c)) return { where: 'board', x: a, y: b, rot: c };
  return null;
}
