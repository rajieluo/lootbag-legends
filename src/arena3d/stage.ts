import * as THREE from 'three';
import { instance, loadPack, type SkinMap } from './assets';

/**
 * The stage a fight is played on: one of the arena models with the scenery that stands beside it, ground far beyond
 * the model's own edge, and the light. A fight's seed picks one of the three standard arenas (or one of the arena
 * cosmetics the player owns, see looks.ts).
 */
export interface ArenaDef {
  model: string;
  ground: number;
  /** A recolour of the whole arena (an arena that is another one in a different light). */
  skin?: SkinMap;
  skinKey?: string;
}

export const ARENAS: ArenaDef[] = [
  { model: 'ArenaSands', ground: 0x7d6a4a },
  { model: 'ArenaSanctum', ground: 0x181b30 },
  { model: 'ArenaGlade', ground: 0x274f2e },
];

/** The pack file an arena model is in: ArenaSands -> arena-sands. */
export const arenaPack = (modelName: string) => modelName.replace('Arena', 'arena-').toLowerCase();

/** The standard arena for a seed. */
export const arenaForSeed = (seed: number | undefined) => ARENAS[Math.floor(Math.abs(seed ?? 0)) % ARENAS.length];

export interface Stage {
  root: THREE.Group;
  /** The arena's groups by name (Static, Coals, Flames...), for the things that glow and breathe. */
  groups: Record<string, THREE.Mesh>;
  sun: THREE.DirectionalLight;
  sky: THREE.HemisphereLight;
}

export async function buildStage(scene: THREE.Scene, def: ArenaDef): Promise<Stage> {
  await loadPack(arenaPack(def.model));
  const root = new THREE.Group();
  root.name = 'Stage';
  const look = { skin: def.skin, skinKey: def.skinKey };
  const arena = instance(def.model, look);
  const groups: Record<string, THREE.Mesh> = {};
  if (arena) {
    root.add(arena.root);
    Object.assign(groups, arena.groups);
    // what stands on the open ground beside the arena, so a wide screen is not bare ground left and right
    const scenery = instance(def.model.replace('Arena', 'Scenery'), look);
    if (scenery) root.add(scenery.root);
  } else {
    // no model: a plain floor and four walls, so a fight can always be shown
    const floor = new THREE.Mesh(new THREE.BoxGeometry(60, 1, 60), new THREE.MeshLambertMaterial({ color: 0x6e7864 }));
    floor.position.y = -0.5;
    root.add(floor);
    const wall = new THREE.MeshLambertMaterial({ color: 0x50463c });
    for (const [x, z, w, d] of [[0, -30.5, 62, 1], [0, 30.5, 62, 1], [-30.5, 0, 1, 60], [30.5, 0, 1, 60]]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 2, d), wall);
      m.position.set(x, 1, z);
      root.add(m);
    }
  }
  // Ground far beyond the model's own, so the camera never sees past the edge.
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshLambertMaterial({ color: def.ground }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.8;
  root.add(ground);
  scene.background = new THREE.Color(def.ground);

  // One sky light and one sun: flat-coloured Lambert needs no more, and shadows are not drawn.
  const sky = new THREE.HemisphereLight(0xffffff, 0x8a8f9c, 2.1);
  const sun = new THREE.DirectionalLight(0xfff4e0, 2.2);
  sun.position.set(-18, 50, 24);
  root.add(sky, sun, sun.target);
  scene.add(root);
  return { root, groups, sun, sky };
}
