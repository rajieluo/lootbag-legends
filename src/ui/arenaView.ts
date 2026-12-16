import Phaser from 'phaser';
import { ALL_ARENA_IDS, ARENA_ART_SIZE, ARENA_IDS, arenaSvg, isArenaId, type ArenaId } from '../art/arenaArt';
import { equipped, pooledFloors } from '../game/cosmetics';

export const arenaKey = (id: ArenaId) => `arena:${id}`;

/**
 * Which floor a fight is fought on (Roger, Dec 8): the plain blue floor (null) or one of the painted ones,
 * each equally likely. It is picked from the
 * fight's own seed, so a replay of the fight shows the same floor, and no game rng is used up.
 * Opening the page with ?arena=<id> forces one floor (for screenshots).
 * A floor the player has equipped as a cosmetic (Roger, Dec 12) replaces the random pick on their device.
 * With none equipped, bought floors the player added to the rotation (Roger, Dec 15) join the free ones there.
 */
const FREE: (ArenaId | null)[] = [null, ...ARENA_IDS];

export function arenaFor(seed: number | undefined): ArenaId | null {
  if (typeof location !== 'undefined') {
    const forced = new URLSearchParams(location.search).get('arena');
    if (isArenaId(forced)) return forced;
  }
  const mine = equipped('floor')?.arena;
  if (isArenaId(mine)) return mine;
  const POOL = [...FREE, ...pooledFloors().map((d) => d.arena).filter(isArenaId)];
  if (seed === undefined) return POOL[Math.floor(Math.random() * POOL.length)];
  // Mix the bits first: fight seeds of neighbouring rounds can be close together.
  let h = (seed ^ 0x9e3779b9) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return POOL[((h ^ (h >>> 16)) >>> 0) % POOL.length];
}

/** Rasterises the floors (src/art/arenaArt.ts) into one texture each in the background; fights use the plain floor until then. */
export function loadArenaArt(game: Phaser.Game) {
  for (const id of ALL_ARENA_IDS) {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = ARENA_ART_SIZE;
      canvas.getContext('2d')!.drawImage(img, 0, 0, ARENA_ART_SIZE, ARENA_ART_SIZE);
      if (!game.textures.exists(arenaKey(id))) game.textures.addCanvas(arenaKey(id), canvas);
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(arenaSvg(id));
  }
}
