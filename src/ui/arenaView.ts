import Phaser from 'phaser';
import { ARENA_ART_SIZE, arenaSvg, isArenaId, type ArenaId } from '../art/arenaArt';

export const arenaKey = (id: ArenaId) => `arena:${id}`;

/**
 * Which arena floor to show. Draft stage: only when the page is opened with ?arena=<id>
 * (sands, sanctum, glade, forge, frost, hall); otherwise the fight keeps its plain floor.
 */
export function chosenArena(): ArenaId | null {
  if (typeof location === 'undefined') return null;
  const id = new URLSearchParams(location.search).get('arena');
  return isArenaId(id) ? id : null;
}

/** Rasterises the chosen floor (src/art/arenaArt.ts) into one texture in the background. */
export function loadArenaArt(game: Phaser.Game) {
  const id = chosenArena();
  if (!id) return;
  const img = new Image();
  img.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = ARENA_ART_SIZE;
    canvas.getContext('2d')!.drawImage(img, 0, 0, ARENA_ART_SIZE, ARENA_ART_SIZE);
    if (!game.textures.exists(arenaKey(id))) game.textures.addCanvas(arenaKey(id), canvas);
  };
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(arenaSvg(id));
}
