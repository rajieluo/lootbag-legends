/**
 * Doom's arrival (Roger, Dec 5): how Hektor Van Doom is unlocked once he is released.
 *
 * After any finished run (win or lose; never the tutorial) an Orbital Laser hits the results screen, Doom's portrait
 * appears and he says "I. Am. Doom." The player then fights Hektor with their final board. Doom carries 4, 5 or 6
 * Epic/Legendary items, matching how many the player's final board had (clamped to 4-6), and has all three upgrades.
 * Win or lose, Hektor is unlocked for this player afterwards, and the game returns to the run's results screen.
 *
 * While Hektor is still unreleased (src/data/release.ts) none of this runs for players: dev-unlocked devices keep
 * playing him as before. `?doom` in the URL forces the event after every run, for testing.
 */
import { ITEM_BY_ID, isReleased } from '../data';
import { BOARD_H, BOARD_W, ROTS, cellCount, shapeCells, type Board, type Placed } from './grid';
import { simulate } from '../sim/combat';
import { hashSeed } from '../sim/rng';
import type { BattleSetup, RunState } from './run';

export const DOOM_ID = 'hektor';
export { DOOM_LINE } from '../data/voiceLines';
const KEY = 'backpack-battler:doom-unlocked';

/** Testing (Roger): `?doom` runs the event after every finished run, even before release or once unlocked. */
export const DOOM_TEST = import.meta.env.VITE_DOOM_TEST === '1' || typeof location !== 'undefined' && new URLSearchParams(location.search).has('doom');

/**
 * Doom's items by tier: how many Epic/Legendary items he brings. Each list is in placement order.
 * Roger, Dec 5: Gloomfire leads at 4, Sorrowveil joins at 5, his Legendary only at 6 (no Stillstone). DRAFT otherwise, until setups from real runs are in.
 */
export const DOOM_PRESETS: Record<4 | 5 | 6, string[]> = {
  4: ['gloomfire_staff', 'wizards_overhat', 'hollowvoid_rod', 'echoing_lantern'],
  5: ['sorrowveil', 'wizards_overhat', 'hollowvoid_rod', 'echoing_lantern', 'gloomfire_staff'],
  6: ['sorrowveil', 'wizards_overhat', 'hollowvoid_rod', 'echoing_lantern', 'gloomfire_staff', 'doomsday_array'],
};

/** Roger, Dec 5: Doom also starts every fight with an Apple, a Stamina Tonic and a Healing Draught (not counted in his tier). */
export const DOOM_CONSUMABLES = ['apple', 'stamina_tonic', 'health_potion'];

export function doomEarned(): boolean {
  try { return localStorage.getItem(KEY) === '1'; } catch { return false; }
}

export function markDoomEarned(): void {
  try { localStorage.setItem(KEY, '1'); } catch { /* storage blocked: the event comes back after the next run */ }
}

/** Hektor is locked behind the event: released, but this player hasn't met Doom yet. */
export const doomLocked = () => isReleased(DOOM_ID) && !doomEarned();

/** Does Doom arrive after this finished run? */
export function doomDue(run: RunState | null | undefined): boolean {
  // Daily challenges end on their leaderboard; Doom waits for a normal run.
  if (!run || run.tutorial || run.daily) return false;
  return DOOM_TEST || doomLocked();
}

const isBig = (id: string) => {
  const r = ITEM_BY_ID[id]?.rarity;
  return r === 'Epic' || r === 'Legendary';
};

/** Epic and Legendary items on a board. */
export const bigItemCount = (board: Board | undefined) => (board?.items ?? []).filter((i) => isBig(i.defId)).length;

/** Doom's tier for a player board: its Epic/Legendary count, clamped to 4-6. */
export const doomTier = (board: Board | undefined): 4 | 5 | 6 => Math.max(4, Math.min(6, bigItemCount(board))) as 4 | 5 | 6;

/**
 * Doom's board: four backpacks and three pouches fill the whole 9x6 grid (a boss gets the full vault), and the items
 * are packed with a small backtracking search, largest first.
 */
export const doomBoard = (tier: 4 | 5 | 6): Board => bossBoard(`doom${tier}`, DOOM_PRESETS[tier], DOOM_CONSUMABLES);

/** A boss's full-vault board holding `ids` and then the 1x1 `consumables`, with all three upgrades (Searra's arrival uses it too). */
export function bossBoard(cacheKey: string, ids: string[], consumables: string[]): Board {
  let uid = 1;
  const bags: Placed[] = [
    { uid: uid++, defId: 'backpack', x: 0, y: 0, rot: 0 },
    { uid: uid++, defId: 'backpack', x: 4, y: 0, rot: 0 },
    { uid: uid++, defId: 'backpack', x: 0, y: 3, rot: 0 },
    { uid: uid++, defId: 'backpack', x: 4, y: 3, rot: 0 },
    { uid: uid++, defId: 'pouch', x: 8, y: 0, rot: 0 },
    { uid: uid++, defId: 'pouch', x: 8, y: 2, rot: 0 },
    { uid: uid++, defId: 'pouch', x: 8, y: 4, rot: 0 },
  ];
  const hit = boardCache.get(cacheKey);
  if (hit) return structuredClone(hit);
  // Exact cover with holes: walk the cells in reading order; each free cell is either the first cell of one of the
  // remaining items or left empty (as many empties as the items leave over). Fast even for six awkward Epics.
  const used = new Set<string>();
  const placed: Placed[] = [];
  const free = (x: number, y: number) => x >= 0 && y >= 0 && x < BOARD_W && y < BOARD_H && !used.has(`${x},${y}`);
  const left = ids.map(() => true);
  const go = (pos: number, holes: number): boolean => {
    if (!left.includes(true)) return true;
    while (pos < BOARD_W * BOARD_H && used.has(`${pos % BOARD_W},${Math.floor(pos / BOARD_W)}`)) pos++;
    if (pos >= BOARD_W * BOARD_H) return false;
    const px = pos % BOARD_W, py = Math.floor(pos / BOARD_W);
    const tried = new Set<string>();
    for (let k = 0; k < ids.length; k++) {
      if (!left[k] || tried.has(ids[k])) continue;
      tried.add(ids[k]);
      for (const rot of ROTS) {
        const cells = shapeCells(ids[k], rot);
        // the shape's first cell in reading order sits on (px, py)
        const [fx, fy] = cells.reduce((m, c) => (c[1] < m[1] || (c[1] === m[1] && c[0] < m[0]) ? c : m));
        const x = px - fx, y = py - fy;
        if (!cells.every(([cx, cy]) => free(x + cx, y + cy))) continue;
        const keys = cells.map(([cx, cy]) => `${x + cx},${y + cy}`);
        keys.forEach((c) => used.add(c));
        left[k] = false;
        placed.push({ defId: ids[k], x, y, rot, uid: 100 + k });
        if (go(pos + 1, holes)) return true;
        placed.pop();
        left[k] = true;
        keys.forEach((c) => used.delete(c));
      }
    }
    return holes > 0 && go(pos + 1, holes - 1);
  };
  const spare = BOARD_W * BOARD_H - ids.reduce((n, id) => n + cellCount(id), 0);
  if (!go(0, spare)) throw new Error(`${cacheKey}: the items don't fit the board`);
  // The 1x1 consumables go in the first free cells afterwards (packing them in the search above is far slower).
  consumables.forEach((defId, k) => {
    const pos = [...Array(BOARD_W * BOARD_H).keys()].find((i) => !used.has(`${i % BOARD_W},${Math.floor(i / BOARD_W)}`));
    if (pos === undefined) throw new Error(`${cacheKey}: no room for ${defId}`);
    const x = pos % BOARD_W, y = Math.floor(pos / BOARD_W);
    used.add(`${x},${y}`);
    placed.push({ defId, x, y, rot: 0, uid: 200 + k });
  });
  const board: Board = { bags, items: placed, upgrades: ['a1', 'a2', 'ult'] };
  boardCache.set(cacheKey, board);
  return structuredClone(board);
}
const boardCache = new Map<string, Board>();

/** The board the player ends the run with: the last fight's board (consumables included), else the current one. */
export const finalBoard = (run: RunState): Board => structuredClone(run.history[run.history.length - 1]?.board ?? run.board);

/** Sets up the Doom fight: the player's final board against Hektor at the run's last round. */
export function doomBattle(run: RunState): BattleSetup {
  const playerBoard = finalBoard(run);
  const tier = doomTier(playerBoard);
  const enemyBoard = doomBoard(tier);
  const round = run.history[run.history.length - 1]?.round ?? run.round;
  const name = 'Doom';
  const result = simulate(
    { name: 'You', championId: run.championId, round, board: structuredClone(playerBoard) },
    { name, championId: DOOM_ID, round, board: enemyBoard },
    hashSeed(run.seed, 'doom', round),
  );
  return {
    enemyName: name, enemySource: 'bot', champions: [run.championId, DOOM_ID],
    enemyBoard, playerBoard, result, merged: [], doom: { tier, round },
  };
}
