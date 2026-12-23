import type { BattleResult } from '../sim/combat';
import { Arena3D } from './arena3d';
import { canLoad, loadChampions, loadPack } from './assets';
import { fightLooks, type SideLooks } from './looks';

/**
 * Builds the 3D arena for a fight on BattleScene's behalf: what the player has equipped (arena, gear), then the
 * stage. This module is the one BattleScene imports lazily, so Three.js stays out of the menu's way.
 */
export interface Start3D {
  canvas: HTMLCanvasElement;
  size: { w: number; h: number };
  rect: { x: number; y: number; w: number; h: number };
  champions: [string, string];
  result: BattleResult;
  seed?: number;
  /** The arena cosmetic's id, if the fight is staged in one. */
  arena?: string | null;
  /** What each side shows: gear, frame, trail. */
  looks: [SideLooks, SideLooks];
  portraits: [TexImageSource | undefined, TexImageSource | undefined];
}

export async function startArena3D(o: Start3D): Promise<Arena3D> {
  if (!canLoad()) throw new Error('this browser cannot unpack the models');
  const looks = await fightLooks(o.champions, o.seed, o.arena, o.looks);
  return Arena3D.create({
    canvas: o.canvas, size: o.size, rect: o.rect, champions: o.champions, result: o.result, seed: o.seed,
    arena: looks.arena,
    fighters: [{ ...looks.fighters[0], portrait: o.portraits[0] }, { ...looks.fighters[1], portrait: o.portraits[1] }],
    onStage: looks.onStage,
  });
}

/** Fetch and unpack the models every fight needs, ahead of the first fight. */
export function preload3D() {
  if (!canLoad()) return;
  void loadChampions();
  void loadPack('props');
}
