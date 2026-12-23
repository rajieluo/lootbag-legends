import * as THREE from 'three';
import type { CosmeticDef } from '../data/cosmetics';
import type { Emblem, MasteryFrame } from '../data/masteryCosmetics';
import type { GearDef } from '../data/gear';
import type { Arena3D } from './arena3d';
import { instance, loadPack, model, NEON, SOLID, type Inst, type SkinMap } from './assets';
import type { PetLook } from './dog';
import type { Batches } from './batch';
import { CHAMP_MODEL, type Fighter, type FighterOpts } from './fighter';
import { ARENAS, arenaForSeed, type ArenaDef, type Stage } from './stage';

/**
 * Everything cosmetic about a 3D fight (ports of the Roblox version's ArenaLooks and Gear): the arena cosmetics and
 * what lives in their air, the frame as a ring on the floor, the trail, and the gear a champion wears. Looks only:
 * nothing here touches a fight.
 */

type V3 = THREE.Vector3;
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const P = v3(), P2 = v3(), S = v3();
const Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion();
const E = new THREE.Euler();
const M = new THREE.Matrix4(), M2 = new THREE.Matrix4();
const C = new THREE.Color(), C2 = new THREE.Color();
const UP = v3(0, 1, 0);
const WHITE = new THREE.Color(0xffffff);
const rnd = Math.random;
/** Roblox's CFrame.Angles(x, y, z). */
const angles = (x: number, y: number, z: number) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'XYZ'));
const setAngles = (q: THREE.Quaternion, x: number, y: number, z: number) => q.setFromEuler(E.set(x, y, z, 'XYZ'));
/** Arena coordinates as the Roblox code writes them (x to the right, y toward the far wall, z up) to world. */
const at = (out: V3, x: number, y: number, z: number) => out.set(x, z, -y);

// ---------------------------------------------------------------- arenas

type Tone = (c: THREE.Color) => THREE.Color;

/** HSV as Roblox counts it (h, s, v in 0..1). */
function toHsv(c: THREE.Color): [number, number, number] {
  const max = Math.max(c.r, c.g, c.b), min = Math.min(c.r, c.g, c.b), d = max - min;
  let h = 0;
  if (d > 0) {
    if (max === c.r) h = ((c.g - c.b) / d + 6) % 6;
    else if (max === c.g) h = (c.b - c.r) / d + 2;
    else h = (c.r - c.g) / d + 4;
    h /= 6;
  }
  return [h, max === 0 ? 0 : d / max, max];
}
function fromHsv(out: THREE.Color, h: number, s: number, v: number): THREE.Color {
  const i = Math.floor(h * 6), f = h * 6 - i, p = v * (1 - s), q = v * (1 - f * s), t = v * (1 - (1 - f) * s);
  const [r, g, b] = [[v, t, p], [q, v, p], [p, v, t], [p, q, v], [t, p, v], [v, p, q]][((i % 6) + 6) % 6];
  return out.setRGB(r, g, b);
}
// Colours here are the Roblox version's sRGB values: do the colour maths there, as it does.
const srgb = (c: THREE.Color) => c.convertLinearToSRGB();
const linear = (c: THREE.Color) => c.convertSRGBToLinear();

/** The forge on the night shift: its fire turns blue-white and everything else cools toward slate. */
const foundryTone: Tone = (c) => {
  srgb(c);
  const [h, s, v] = toHsv(c);
  if (s > 0.45 && v > 0.3 && (h < 0.17 || h > 0.95)) {
    const warm = h > 0.5 ? 0 : h / 0.17;
    return linear(fromHsv(c, 0.62 - 0.12 * warm, s * (0.95 - 0.45 * warm), Math.min(1, v * 1.05)));
  }
  return linear(c.lerp(fromHsv(C2, 0.62, 0.35, v), 0.45));
};

interface Light { sky: number; floor: number; skyPower: number; sun: number; sunPower: number; fog: number; fogNear: number; fogFar: number }
interface ArenaLook extends ArenaDef { like?: string; tone?: Tone; light: Light }

const FORGE_LIGHT: Light = { sky: 0xffc9a0, floor: 0x5a3a30, skyPower: 1.7, sun: 0xff9a5a, sunPower: 1.5, fog: 0x3a1c14, fogNear: 70, fogFar: 300 };
export const ARENA: Record<string, ArenaLook> = {
  forge: { model: 'ArenaForge', ground: 0x1b181e, light: FORGE_LIGHT },
  frost: { model: 'ArenaFrost', ground: 0xe3eef6, light: { sky: 0xe6f1ff, floor: 0x9db4d0, skyPower: 2.0, sun: 0xcfe6ff, sunPower: 1.7, fog: 0xdcebf7, fogNear: 70, fogFar: 260 } },
  hall: { model: 'ArenaHall', ground: 0x2f2b38, light: { sky: 0xfff0d8, floor: 0x7a6652, skyPower: 1.7, sun: 0xffe2b0, sunPower: 1.6, fog: 0x6b5540, fogNear: 80, fogFar: 340 } },
  foundry: { model: 'ArenaForge', like: 'forge', ground: 0x12151c, tone: foundryTone, light: { sky: 0x9fc0f0, floor: 0x2c3a58, skyPower: 1.6, sun: 0x8fc8ff, sunPower: 1.2, fog: 0x101828, fogNear: 70, fogFar: 300 } },
};
const STANDARD: Record<string, ArenaDef> = { sands: ARENAS[0], sanctum: ARENAS[1], glade: ARENAS[2] };

/** A recolour of every part of an arena model and its scenery, as a skin (part colour -> new colour). */
function toneSkin(modelName: string, tone: Tone): SkinMap {
  const map: SkinMap = {};
  for (const name of [modelName, modelName.replace('Arena', 'Scenery')]) {
    for (const g of model(name)?.groups.values() ?? []) {
      for (const [hex] of g.parts) map[hex] ??= srgb(tone(C.set(`#${hex}`))).getHexString();
    }
  }
  return map;
}

/** The arena for a cosmetic's `arena` id (forge, frost, hall, foundry, or one of the standard three), if it has a 3D model. */
export async function arenaById(id: string | null | undefined): Promise<ArenaDef | undefined> {
  if (!id) return undefined;
  const look = ARENA[id];
  if (!look) return STANDARD[id];
  if (!look.tone) return look;
  await loadPack('arena-forge');
  return { ...look, skin: toneSkin(look.model, look.tone), skinKey: id };
}

/** A pool of small shapes that live in an arena's air. */
function drift<T extends { t: number; life: number }>(n: number, make: () => T, spawn: (q: T, first: boolean) => void, draw: (q: T, dt: number, clock: number, b: Batches) => void) {
  const items: T[] = [];
  for (let i = 0; i < n; i++) {
    const q = make();
    spawn(q, true);
    q.t = rnd() * q.life;
    items.push(q);
  }
  return (b: Batches, clock: number, dt: number) => {
    for (const q of items) {
      q.t += dt;
      if (q.t >= q.life) {
        q.t = 0;
        spawn(q, false);
      }
      draw(q, dt, clock, b);
    }
  };
}
interface Mote { t: number; life: number; pos: V3; vel: V3; ph: number; s: number; a: number }
const mote = (): Mote => ({ t: 0, life: 1, pos: v3(), vel: v3(), ph: 0, s: 1, a: 1 });

/** Dresses a themed arena: its light, the parts that glow and breathe, and what drifts in its air. */
/** Lights a stage the way its arena is lit in a fight (a themed arena has its own sky, sun and haze). */
export function lightArena(scene: THREE.Scene, stage: Stage, id: string | null | undefined) {
  const L = id ? ARENA[id]?.light : undefined;
  if (!L) return;
  stage.sky.color.set(L.sky);
  stage.sky.groundColor.set(L.floor);
  stage.sky.intensity = L.skyPower;
  stage.sun.color.set(L.sun);
  stage.sun.intensity = L.sunPower;
  scene.fog = new THREE.Fog(L.fog, L.fogNear, L.fogFar);
}

function ambience(a: Arena3D, stage: Stage, id: string) {
  const look = ARENA[id];
  if (!look) return;
  const kind = look.like ?? id;
  const tone = (hex: number) => (look.tone ? look.tone(new THREE.Color(hex)) : new THREE.Color(hex));
  lightArena(a.scene, stage, id);
  const steps: ((b: Batches, clock: number, dt: number) => void)[] = [];

  // Everything in one of the model's groups glows between its own colour and a tint, slowly (breathe) or in jumps (flicker).
  const own = (name: string): THREE.Material[] => {
    const mesh = stage.groups[name];
    if (!mesh) return [];
    const mats = (mesh.material as THREE.Material[]).map((m) => m.clone());
    mesh.material = mats;
    return mats;
  };
  const tint = (mats: THREE.Material[], to: THREE.Color, k: number) => {
    for (const m of mats) (m as THREE.MeshBasicMaterial).color.copy(WHITE).lerp(to, k);
  };
  const breathe = (name: string, to: number, amount: number, speed: number) => {
    const mats = own(name), col = tone(to);
    // a colour as a multiplier: toward white brightens (a multiplier above 1), toward anything else darkens to it
    const up = to === 0xffffff;
    steps.push((_b, clock) => {
      const q = 0.5 + 0.5 * Math.sin(clock * speed);
      if (up) for (const m of mats) (m as THREE.MeshBasicMaterial).color.setScalar(1 + amount * q);
      else tint(mats, col, amount * q);
    });
  };
  const flicker = (name: string, to: number) => {
    const mats = own(name), col = tone(to);
    let nextAt = 0;
    steps.push((_b, clock) => {
      if (clock < nextAt) return;
      nextAt = clock + 0.06 + rnd() * 0.08;
      tint(mats, col, 0.45 * rnd());
    });
  };

  if (kind === 'forge') {
    breathe('Coals', 0xb8340f, 0.55, 1.6);
    breathe('Seams', 0x6e1f0a, 0.7, 1.6);
    // embers: most rise off the lava channels, the furnace and the gate, a few off the floor's seams
    const hot = tone(0xffd27a), cool = tone(0xd2401a);
    steps.push(drift(54, mote, (q, first) => {
      const r = rnd();
      let x: number, y: number;
      if (r < 0.5) { x = (rnd() < 0.5 ? -1 : 1) * (40.5 + (rnd() - 0.5) * 5); y = -34 + rnd() * 76; }
      else if (r < 0.72) { x = (rnd() - 0.5) * 28; y = 31 + rnd() * 12; }
      else { x = (rnd() - 0.5) * 58; y = (rnd() - 0.5) * 58; }
      at(q.pos, x, y, first ? rnd() * 12 : 0.2);
      q.vel.set((rnd() - 0.5) * 1.2, 2.2 + rnd() * 3.2, (rnd() - 0.5) * 1.2);
      q.life = 2.5 + rnd() * 3;
      q.ph = rnd() * 6.28;
      q.s = 0.16 + rnd() * 0.22;
    }, (q, dt, clock, b) => {
      q.pos.addScaledVector(q.vel, dt);
      const k = q.t / q.life;
      P.set(q.pos.x + Math.sin(clock * 1.7 + q.ph) * 0.5, q.pos.y, q.pos.z + Math.cos(clock * 1.3 + q.ph) * 0.5);
      b.add('box', P, setAngles(Q, clock * 2 + q.ph, q.ph, clock * 3), q.s, q.s, q.s, C.copy(hot).lerp(cool, k), k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1);
    }));
    // smoke from the four stacks
    const STACKS = [[-31.6, 31.6, 14], [31.6, 31.6, 14], [-8.5, 39.6, 17.6], [8.5, 39.6, 17.6]];
    let nextStack = 0;
    const soot = tone(0x2a262c);
    steps.push(drift(16, mote, (q) => {
      const s = STACKS[nextStack++ % STACKS.length];
      at(q.pos, s[0], s[1], s[2]);
      q.vel.set(0.5 + rnd() * 0.6, 2.2 + rnd(), -0.3 - rnd() * 0.5);
      q.life = 3.6 + rnd() * 1.4;
      q.s = 1.6 + rnd() * 0.8;
    }, (q, dt, _clock, b) => {
      q.pos.addScaledVector(q.vel, dt);
      const k = q.t / q.life;
      b.ball(q.pos, q.s * (0.7 + 1.9 * k), soot, 0.65 * (1 - k), true);
    }));
  } else if (kind === 'frost') {
    breathe('Glow', 0xffffff, 0.4, 1.1);
    flicker('Flames', 0xffa040);
    // snow, falling on a light wind
    steps.push(drift(110, mote, (q, first) => {
      at(q.pos, (rnd() - 0.5) * 120, -40 + rnd() * 100, first ? rnd() * 24 : 22 + rnd() * 4);
      q.vel.set(1.4 + rnd() * 0.8, -(3 + rnd() * 2.5), 0.4);
      q.life = q.pos.y / -q.vel.y;
      q.ph = rnd() * 6.28;
      q.s = 0.2 + rnd() * 0.2;
      q.a = 0.95 - rnd() * 0.25;
    }, (q, dt, clock, b) => {
      q.pos.addScaledVector(q.vel, dt);
      P.set(q.pos.x + Math.sin(clock * 1.4 + q.ph) * 0.8, q.pos.y, q.pos.z + Math.cos(clock * 1.1 + q.ph) * 0.6);
      b.add('box', P, setAngles(Q, q.ph + clock, q.ph, clock * 0.7), q.s, q.s, q.s, 0xe6f1ff, q.a, true);
    }));
  } else {
    flicker('Flames', 0xffe19a);
    breathe('Glass', 0xffffff, 0.3, 0.7);
    // the stained glass throws its colours down long shafts of light and onto the far end of the floor
    const PANES: [number, number][] = [[-26, 0x6fb8ff], [-13, 0x7de3c8], [0, 0xffe19a], [13, 0xe19aff], [26, 0xff9a7a]];
    const shafts = PANES.map(([x, color], i) => ({ from: at(v3(), x, 42.6, i === 2 ? 15.5 : 12), to: at(v3(), x * 0.8, 24.5, 0.1), pool: at(v3(), x * 0.8, 25, 0.06), color, wide: i === 2, i: i + 1 }));
    steps.push((b, clock) => {
      for (const s of shafts) {
        const q = 0.5 + 0.5 * Math.sin(clock * 0.5 + s.i * 1.3);
        b.beam(s.from, s.to, s.wide ? 6 : 4.6, 0.3, s.color, 0.12 - 0.07 * q);
        b.add('box', s.pool, null, s.wide ? 6.4 : 5, 0.02, 6.5, s.color, 0.2 - 0.1 * q);
      }
    });
    // gold dust turning in the light
    steps.push(drift(46, mote, (q) => {
      at(q.pos, (rnd() - 0.5) * 84, -34 + rnd() * 76, 1 + rnd() * 15);
      q.vel.set((rnd() - 0.5) * 0.5, (rnd() - 0.5) * 0.3, (rnd() - 0.5) * 0.5);
      q.life = 5 + rnd() * 4;
      q.ph = rnd() * 6.28;
      q.s = 0.1 + rnd() * 0.12;
    }, (q, dt, clock, b) => {
      q.pos.addScaledVector(q.vel, dt);
      const k = q.t / q.life;
      const edge = Math.min(1, k / 0.15, (1 - k) / 0.15);
      b.add('box', q.pos, setAngles(Q, Math.PI / 4, clock + q.ph, Math.PI / 4), q.s, q.s, q.s, 0xffe19a, edge * (0.45 + 0.4 * (0.5 + 0.5 * Math.sin(clock * 3 + q.ph))));
    }));
  }
  a.tickers.push((clock, dt) => { for (const s of steps) s(a.batches, clock, dt); });
}

// ---------------------------------------------------------------- the frame, as a ring on the floor

interface Piece { a: number; rf: number; h: number; sx: number; sy: number; sz: number; color: THREE.Color; lit: boolean; tilt: THREE.Quaternion | null; spins: boolean; bob: number; ball: boolean }
type Finish = 'neon' | 'metal' | 'plain';

/**
 * The mastery emblems (data/masteryCosmetics.ts) as little standing figures. Each part: sideways along the ring, height
 * of its middle, width, height, turn, whether it is the frame's metal (else the champion's colour) and whether it is a ball.
 */
const EMBLEM_3D: Record<Emblem, [number, number, number, number, number, (0 | 1)?, (0 | 1)?][]> = {
  shield: [[0, 0.24, 0.3, 0.26, 0], [0, 0.09, 0.2, 0.12, 0], [0, 0.24, 0.07, 0.3, 0, 1]],
  star: [[0, 0.24, 0.2, 0.1, Math.PI / 4], [0, 0.24, 0.08, 0.44, 0], [0, 0.24, 0.4, 0.045, 0]],
  rock: [[0, 0.12, 0.17, 0, 0, 0, 1], [0.14, 0.07, 0.11, 0, 0, 1, 1], [-0.13, 0.06, 0.09, 0, 0, 0, 1]],
  arrow: [[0, 0.16, 0.05, 0.32, 0, 1], [0.06, 0.34, 0.07, 0.17, 0.6], [-0.06, 0.34, 0.07, 0.17, -0.6]],
  fangs: [[0.09, 0.17, 0.09, 0.34, 0.22], [-0.09, 0.17, 0.09, 0.34, -0.22]],
  bomb: [[0, 0.13, 0.17, 0, 0, 0, 1], [0.04, 0.36, 0.04, 0.12, -0.4, 1]],
  sword: [[0, 0.32, 0.09, 0.34, 0], [0, 0.13, 0.28, 0.05, 0, 1], [0, 0.06, 0.05, 0.12, 0, 1]],
  reticle: [[0, 0.4, 0.2, 0.045, 0], [0, 0.08, 0.2, 0.045, 0], [0.14, 0.24, 0.05, 0.24, 0], [-0.14, 0.24, 0.05, 0.24, 0], [0, 0.24, 0.08, 0.05, 0, 1]],
  flame: [[0, 0.2, 0.15, 0.36, 0], [0.12, 0.12, 0.1, 0.22, 0.25], [-0.12, 0.14, 0.1, 0.26, -0.25]],
  coin: [[0, 0.2, 0.3, 0.16, 0, 1], [0, 0.2, 0.19, 0.25, 0, 1], [0, 0.2, 0.08, 0.3, 0]],
  leaf: [[0, 0.1, 0.04, 0.2, 0, 1], [0.12, 0.24, 0.13, 0.2, -0.8], [-0.12, 0.24, 0.13, 0.2, 0.8]],
  gem: [[0, 0.2, 0.2, 0.12, Math.PI / 4]],
};

/** Returns draw(b, ground, rs, clock, dead): call it every frame with the champion's floor position and radius. */
export function makeRing(def: CosmeticDef) {
  const c1 = new THREE.Color(def.color ?? 0xe8c170), c2 = new THREE.Color(def.color2 ?? 0x8a6420);
  const pieces: Piece[] = [];
  // Each piece: its angle, its place relative to the ring (radius factor, height), its size at radius 1 (tangent,
  // up, radial), a tilt, and whether it turns with the spin.
  const add = (a: number, rf: number, h: number, size: [number, number, number], color: THREE.Color, finish: Finish = 'plain', tilt: THREE.Quaternion | null = null, spins = false, bob = 0, ball = false) => {
    pieces.push({ a, rf, h, sx: size[0], sy: size[1], sz: size[2], color: color.clone(), lit: finish !== 'neon', tilt, spins, bob, ball });
  };
  const band = (n: number, rf: number, h: number, width: number, thick: number, colorAt: (i: number) => THREE.Color, finish: Finish = 'plain') => {
    const seg = ((2 * Math.PI * rf) / n) * 1.06;
    for (let i = 0; i < n; i++) add((i / n) * 2 * Math.PI, rf, h, [seg, thick, width], colorAt(i), finish);
  };
  const mix = (a: THREE.Color, b: number | THREE.Color, k: number) => a.clone().lerp(b instanceof THREE.Color ? b : C.set(b), k);
  let spin = 0;
  const style = def.style;
  if (style === 'runes') {
    band(20, 1, 0.1, 0.16, 0.1, () => c2, 'neon');
    // rune stones standing on the band, turning slowly and bobbing
    for (let i = 0; i < 8; i++) add((i / 8) * 2 * Math.PI, 1, 0.55, [0.22, i % 2 === 0 ? 0.5 : 0.34, 0.07], c1, 'neon', angles(0, 0, i % 2 === 0 ? 0.2 : -0.2), true, 0.12);
    spin = 0.5;
  } else if (style === 'mastery') {
    // a champion's own frame: a metal band inlaid with its colour, its emblem standing on it (one, four or eight)
    const { emblem, tier } = def as MasteryFrame;
    const gold = tier === 'gold';
    band(24, 1, 0.12, gold ? 0.3 : 0.24, 0.18, (i) => (i % 3 === 0 ? mix(c2, 0xffffff, 0.35) : c2), 'metal');
    band(24, 1, 0.2, 0.09, 0.08, () => c1, tier === 'bronze' ? 'plain' : 'neon');
    if (gold) band(24, 1.2, 0.08, 0.07, 0.08, () => c1, 'neon');
    const n = gold ? 8 : tier === 'silver' ? 4 : 1;
    // the first faces the viewer
    for (let i = 0; i < n; i++) {
      const k = gold && i % 2 === 1 ? 0.7 : 1, a = Math.PI / 2 + (i / n) * 2 * Math.PI;
      for (const [dx, h, w, tall, turn, metal, ball] of EMBLEM_3D[emblem]) {
        add(a - dx * k, 1.05, 0.24 + h * 1.9 * k, [w * k, tall * (ball ? 1 : 1.9) * k, ball ? w * k : 0.09], metal ? mix(c2, 0xffffff, 0.2) : c1, metal ? 'metal' : 'neon', turn ? angles(0, 0, turn) : null, gold, 0, !!ball);
      }
    }
    spin = gold ? 0.35 : 0;
  } else if (style === 'halo') {
    // a thin glowing band hung with little stars that turn the other way
    band(24, 1, 0.5, 0.1, 0.08, () => c1, 'neon');
    for (let i = 0; i < 8; i++) add((i / 8) * 2 * Math.PI, 1.12, 0.75, [0.16, 0.16, 0.16], c2, 'neon', angles(Math.PI / 4, 0, Math.PI / 4), true, 0.16);
    spin = -0.6;
  } else if (style === 'thorns') {
    band(20, 1, 0.12, 0.2, 0.16, (i) => (i % 2 === 0 ? c1 : mix(c1, 0x1f3d1d, 0.5)));
    // thorns pointing out and up
    for (let i = 0; i < 14; i++) add((i / 14) * 2 * Math.PI + 0.1, 1.1, 0.3, [0.1, 0.1, 0.42], mix(c1, 0x3b2a17, 0.5), 'plain', angles(-0.6, 0, 0.78));
    for (let i = 0; i < 5; i++) add((i / 5) * 2 * Math.PI, 1.02, 0.34, [0.22, 0.22, 0.22], c2, 'plain', null, false, 0, true);
  } else if (style === 'scales') {
    // shingles: each plate leans on the next
    const n = 22;
    for (let i = 0; i < n; i++) add((i / n) * 2 * Math.PI, 1.04, 0.16, [((2 * Math.PI) / n) * 1.5, 0.07, 0.42], i % 2 === 0 ? c1 : c2, 'metal', angles(0, 0, 0.42));
    band(20, 0.86, 0.08, 0.07, 0.08, () => c2, 'metal');
  } else if (style === 'forge' || style === 'flames') {
    // a riveted iron band with tongues of flame standing on it, flickering
    band(20, 1, 0.12, 0.3, 0.2, (i) => new THREE.Color(i % 5 === 0 ? 0x5a5058 : 0x2e2a30), 'metal');
    for (let i = 0; i < 16; i++) add((i / 16) * 2 * Math.PI + 0.1, 1.06, 0.45, [0.14, i % 2 === 0 ? 0.6 : 0.38, 0.1], i % 2 === 0 ? c1 : c2, 'neon', angles(-0.3, 0, 0), false, 0.1);
    band(20, 0.86, 0.07, 0.06, 0.06, () => c1, 'neon');
  } else {
    band(24, 1, 0.12, 0.26, 0.18, (i) => (i % 6 === 0 ? mix(c1, 0xffffff, 0.45) : c1), 'metal');
    if (style === 'gems') {
      // cut stones set into the band
      for (let i = 0; i < 6; i++) add((i / 6) * 2 * Math.PI + 0.26, 1, 0.3, [0.2, 0.2, 0.2], c2, 'neon', angles(Math.PI / 4, 0, Math.PI / 4));
    } else band(24, 1.16, 0.08, 0.08, 0.1, () => c2, 'metal');
  }
  const QUARTER = angles(0, Math.PI / 2, 0);
  return (b: Batches, ground: V3, rs: number, clock: number, dead: boolean) => {
    // outside the team-coloured rim
    const R = rs * 1.42 + 0.35;
    const hk = 0.6 + (0.4 * R) / 4;
    const alpha = dead ? 0.4 : 1;
    for (const q of pieces) {
      const a = q.a + (q.spins ? clock * spin : 0);
      const h = q.h * hk + (q.bob > 0 ? Math.sin(clock * 2 + q.a * 3) * q.bob : 0);
      P.set(ground.x + R * q.rf * Math.cos(a), ground.y + h, ground.z + R * q.rf * Math.sin(a));
      if (q.ball) {
        b.ball(P, q.sx * R, q.color, alpha, q.lit);
        continue;
      }
      // tangent along local X, outward along local Z
      Q.setFromAxisAngle(UP, -a).multiply(QUARTER);
      if (q.tilt) Q.multiply(q.tilt);
      b.add('box', P, Q, q.sx * R, q.sy * hk, q.sz * R, q.color, alpha, q.lit);
    }
  };
}

// ---------------------------------------------------------------- trails

interface Chunk { t: number; pos: V3; vel: V3; color: THREE.Color; s: number; spin: V3; ph: number }

/** Returns draw(b, ground, rs, speed, clock, dt, dead): call it every frame. speed is in studs per second. */
export function makeTrail3D(def: CosmeticDef) {
  const c1 = new THREE.Color(def.color ?? 0xffffff), c2 = new THREE.Color(def.color2 ?? 0xffffff);
  const style = def.style ?? 'sparks';

  if (style === 'ribbon') {
    // a ribbon: where the champion has been for the last moments, as a strip that narrows and fades
    const LIFE = 0.9;
    const pts: { p: V3; t: number }[] = [];
    return (b: Batches, ground: V3, rs: number, _speed: number, clock: number, _dt: number, dead: boolean) => {
      const head = pts[pts.length - 1];
      if (!dead && (!head || head.p.distanceToSquared(ground) > 0.09)) pts.push({ p: ground.clone(), t: clock });
      while (pts.length && clock - pts[0].t > LIFE) pts.shift();
      for (let i = 1; i < pts.length; i++) {
        const k = (clock - pts[i].t) / LIFE;
        const y = rs * 0.9;
        P.copy(pts[i - 1].p).setY(ground.y + y);
        P2.copy(pts[i].p).setY(ground.y + y);
        b.beam(P, P2, 0.08, rs * 1.1 * (1 - 0.75 * k), C.copy(c1).lerp(c2, k), k < 0.7 ? 0.9 - 0.57 * k : 0.5 * (1 - (k - 0.7) / 0.3));
      }
    };
  }

  // The rest are loose chunks: each is born at the champion while it moves, drifts, and fades.
  const RATE: Record<string, number> = { sparks: 0.035, mist: 0.09, petals: 0.07, stars: 0.08, cinders: 0.05, coins: 0.09, bubbles: 0.08, hearts: 0.1 };
  const LIFE: Record<string, number> = { sparks: 0.5, mist: 1.0, petals: 1.2, stars: 0.9, cinders: 1.3, coins: 0.9, bubbles: 1.3, hearts: 1.1 };
  const rate = RATE[style] ?? 0.06, life = LIFE[style] ?? 0.6;
  const live: Chunk[] = [];
  let since = 0;
  const MAX = 48;
  const spawn = (ground: V3, rs: number) => {
    const a = rnd() * 2 * Math.PI, d = rs * (0.2 + 0.6 * rnd());
    const c: Chunk = { t: 0, pos: v3(ground.x + Math.cos(a) * d, ground.y, ground.z + Math.sin(a) * d), vel: v3(), color: rnd() < 0.5 ? c1 : c2, s: 1, spin: v3(rnd() * 6, rnd() * 6, rnd() * 6), ph: rnd() * 6 };
    if (style === 'mist' || style === 'bubbles') {
      c.pos.y += 0.5 + rnd() * rs * 0.6;
      c.vel.set(0, 0.9 + rnd(), 0);
      c.s = style === 'mist' ? rs * (0.55 + 0.5 * rnd()) : 0.35 + 0.45 * rnd();
    } else if (style === 'petals') {
      c.pos.y += rs * (0.8 + 0.9 * rnd());
      c.vel.set((rnd() - 0.5) * 2, -1.4 - rnd(), (rnd() - 0.5) * 2);
      c.s = 0.8 + 0.5 * rnd();
    } else if (style === 'stars' || style === 'hearts') {
      c.pos.y += 0.4 + rnd() * rs * 1.8;
      c.vel.set(0, style === 'hearts' ? 1.6 : 0.6, 0);
      c.s = 0.3 + 0.35 * rnd();
    } else if (style === 'cinders') {
      // a glowing cinder (colour 1) that rises and cools to a puff of smoke (colour 2)
      c.pos.y += 0.3 + rnd() * rs * 0.8;
      c.vel.set((rnd() - 0.5) * 1.6, 2.6 + 2.4 * rnd(), (rnd() - 0.5) * 1.6);
      c.s = 0.2 + 0.24 * rnd();
    } else if (style === 'coins') {
      c.pos.y += rs * (0.6 + 0.8 * rnd());
      c.vel.set(Math.cos(a) * 2.5, 5 + 3 * rnd(), Math.sin(a) * 2.5);
      c.s = 0.45 + 0.2 * rnd();
    } else {
      c.pos.y += 0.5 + rnd() * rs;
      c.vel.set(Math.cos(a) * 4, 6 + 6 * rnd(), Math.sin(a) * 4);
      c.s = 0.22 + 0.25 * rnd();
    }
    live.push(c);
  };
  return (b: Batches, ground: V3, rs: number, speed: number, clock: number, dt: number, dead: boolean) => {
    if (!dead && speed > 4) {
      since += dt;
      while (since >= rate) {
        since -= rate;
        if (live.length < MAX) spawn(ground, rs);
      }
    }
    for (let i = live.length - 1; i >= 0; i--) {
      const c = live[i];
      c.t += dt;
      const q = c.t / life;
      if (q >= 1) {
        live.splice(i, 1);
        continue;
      }
      c.pos.addScaledVector(c.vel, dt);
      if (style === 'mist') b.ball(c.pos, c.s * (0.5 + 1.1 * q), c.color, 0.55 * (1 - q), true);
      else if (style === 'bubbles') b.ball(P.set(c.pos.x + Math.sin(clock * 3 + c.ph) * 0.25, c.pos.y, c.pos.z), c.s * (0.7 + 0.5 * q), c.color, q > 0.85 ? 0.5 * (1 - (q - 0.85) / 0.15) : 0.5);
      else if (style === 'petals') {
        // flutter: sway sideways and tumble on the way down
        if (c.pos.y < ground.y + 0.08) {
          c.pos.y = ground.y + 0.08;
          c.vel.set(0, 0, 0);
        }
        P.set(c.pos.x + Math.sin(clock * 5 + c.spin.x) * 0.4, c.pos.y, c.pos.z + Math.cos(clock * 4 + c.spin.y) * 0.4);
        b.add('box', P, setAngles(Q, c.spin.x + clock * 3, c.spin.y + clock * 2, c.spin.z), 0.5 * c.s, 0.05 * c.s, 0.32 * c.s, c.color, 1 - Math.max(0, (q - 0.6) / 0.4), true);
      } else if (style === 'stars' || style === 'hearts') {
        // twinkle: a diamond that pulses, then shrinks away
        const s = c.s * (0.7 + 0.3 * Math.sin(clock * 14 + c.ph)) * (1 - q * q);
        b.add('box', c.pos, setAngles(Q, Math.PI / 4, clock * 2 + c.ph, Math.PI / 4), s, s, s, c.color, 0.9 - 0.5 * q);
      } else if (style === 'cinders') {
        const cool = Math.min(1, Math.max(0, (q - 0.3) / 0.25));
        const s = c.s * (1 + 2.2 * Math.max(0, q - 0.3));
        b.add('box', c.pos, setAngles(Q, c.spin.x + clock * 3, c.spin.y + clock * 2, 0), s, s, s, C.copy(c1).lerp(c2, cool), q > 0.5 ? 0.75 * (1 - (q - 0.5) / 0.5) : 1, cool >= 1);
      } else if (style === 'coins') {
        c.vel.y -= 22 * dt;
        if (c.pos.y < ground.y + 0.1) {
          c.pos.y = ground.y + 0.1;
          c.vel.set(0, 0, 0);
        }
        b.add('cyl', c.pos, setAngles(Q, c.spin.x + clock * 8, c.spin.y, 0), c.s, 0.08, c.s, c.color, q > 0.7 ? 1 - (q - 0.7) / 0.3 : 1, true);
      } else {
        c.vel.y -= 30 * dt;
        const s = Math.max(0.04, c.s * (1 - q * q));
        b.add('box', c.pos, setAngles(Q, c.spin.x + clock * 9, c.spin.y + clock * 7, 0), s, s, s, C.copy(c.color).lerp(c2, q));
      }
    }
  };
}

// ---------------------------------------------------------------- gear

interface Step { k: 'spin' | 'swing' | 'bob'; at?: number[]; axis?: number[]; off?: number[]; rate: number; amp?: number; phase?: number; bias?: number }
interface Motion { group: string; into: string; steps: Step[] }
/** One group of an add-on that moves on its host group. */
interface Mover { mesh: THREE.Object3D; steps: Step[]; from: V3; joint: V3 }

let skins: Record<string, SkinMap> | null = null;
let motions: Record<string, Motion[]> | null = null;
async function gearData() {
  if (!skins || !motions) {
    const [s, m] = await Promise.all([import('./data/gearSkins.json'), import('./data/gearMotion.json')]);
    skins = s.default as Record<string, SkinMap>;
    motions = m.default as unknown as Record<string, Motion[]>;
  }
}

/** The pack an add-on's model is in (or in the one beside it named -web, made by tools/web-gear.mjs): a champion's own, or the season packs for the pieces named s1_head_..., s1_back_... */
function gearPack(def: GearDef): string {
  const second = def.id.split('_')[1];
  return `gear-${second === def.champion ? def.champion : second}`;
}

/** How a step moves a part at time t, in the champion model's own space (into `out`). */
function stepMatrix(out: THREE.Matrix4, st: Step, t: number): THREE.Matrix4 {
  const wave = Math.sin((t * st.rate + (st.phase ?? 0)) * 2 * Math.PI);
  if (st.k === 'bob') return out.makeTranslation(st.off![0] * wave, st.off![1] * wave, st.off![2] * wave);
  const angle = st.k === 'spin' ? t * st.rate * 2 * Math.PI : ((st.amp ?? 0) * Math.PI / 180) * ((st.bias ?? 0) + wave);
  const [x, y, z] = st.at!;
  out.makeTranslation(x, y, z);
  out.multiply(M2.makeRotationAxis(S.set(st.axis![0], st.axis![1], st.axis![2]).normalize(), angle));
  return out.multiply(M2.makeTranslation(-x, -y, -z));
}

const STEP = new THREE.Matrix4();
function moveGear(movers: Mover[], t: number) {
  for (const a of movers) {
    M.makeTranslation(a.from.x, a.from.y, a.from.z);
    for (const st of a.steps) M.multiply(stepMatrix(STEP, st, t));
    a.mesh.matrix.copy(M.multiply(M2.makeTranslation(a.joint.x, a.joint.y, a.joint.z)));
    a.mesh.matrixWorldNeedsUpdate = true;
  }
}

/** Adds one add-on to a champion copy: its groups drop into the champion's own (Head, Torso, Sword...), so they move, scale and fade with it. */
function attach(inst: Inst, mats: [THREE.Material, THREE.Material], def: GearDef, movers: Mover[]) {
  const g = instance(def.id, { materials: mats });
  if (!g) return;
  if (def.replace && inst.groups[def.replace]) inst.groups[def.replace].visible = false;
  const motion = new Map((motions?.[def.id] ?? []).map((m) => [m.group, m]));
  for (const [name, mesh] of Object.entries(g.groups)) {
    const m = motion.get(name);
    const hostName = m ? m.into : name;
    const host = inst.groups[hostName], hostJoint = inst.tpl.groups.get(hostName)?.joint;
    if (!host?.parent || !hostJoint) continue;
    const joint = g.tpl.groups.get(name)!.joint;
    // where the champion model's origin is, seen from the host group's parent
    const from = host.position.clone().sub(hostJoint);
    if (m) {
      mesh.matrixAutoUpdate = false;
      movers.push({ mesh, steps: m.steps, from, joint: joint.clone() });
    } else mesh.position.copy(from).add(joint);
    mesh.userData.host = hostName;
    host.parent.add(mesh);
  }
}

/** A full skin's own effect: particles that come off the champion's body. Sizes and fades are (time, value) keys. */
interface SkinFx { colors: [number, number]; glow: boolean; ball?: boolean; size: number[][]; fade: number[][]; life: [number, number]; rate: number; speed: [number, number]; spread: number; accel: [number, number, number]; turn: number }
const SKIN_FX: Record<string, SkinFx> = {
  // sparks that drift up
  embers: { colors: [0xffd36a, 0xe2551a], glow: true, size: [[0, 0.42], [1, 0]], fade: [[0, 0.1], [0.7, 0.3], [1, 1]], life: [0.9, 1.7], rate: 7, speed: [1.5, 3.5], spread: 50, accel: [0, 4, 0], turn: 120 },
  // air bubbles that wobble upwards and pop
  bubbles: { colors: [0xeafcff, 0x8fd8ff], glow: true, ball: true, size: [[0, 0.18], [0.8, 0.5], [1, 0.6]], fade: [[0, 0.35], [0.85, 0.45], [1, 1]], life: [1.4, 2.4], rate: 5, speed: [1, 2.5], spread: 35, accel: [0, 2.5, 0], turn: 0 },
  // slow glowing motes
  spores: { colors: [0xd8ff9a, 0x7fe07a], glow: true, size: [[0, 0], [0.2, 0.3], [1, 0]], fade: [[0, 0.2], [1, 1]], life: [2, 3.5], rate: 4, speed: [0.4, 1.2], spread: 180, accel: [0, 0.6, 0], turn: 40 },
  // twinkles all round
  sparkles: { colors: [0xffffff, 0xffe9a8], glow: true, size: [[0, 0], [0.15, 0.4], [0.3, 0.1], [0.5, 0.36], [1, 0]], fade: [[0, 0], [1, 0.6]], life: [0.7, 1.3], rate: 5, speed: [0.3, 1.2], spread: 180, accel: [0, 0, 0], turn: 200 },
  // rose petals that flutter down
  petals: { colors: [0xe0203a, 0xff8aa0], glow: false, size: [[0, 0.3], [1, 0.22]], fade: [[0, 0], [0.8, 0.1], [1, 1]], life: [1.6, 2.6], rate: 4, speed: [1, 2.2], spread: 70, accel: [0, -3.5, 0], turn: 260 },
  // quick yellow crackles
  sparks: { colors: [0xfffbe0, 0xffe14a], glow: true, size: [[0, 0.34], [1, 0]], fade: [[0, 0], [1, 0.5]], life: [0.25, 0.5], rate: 9, speed: [4, 8], spread: 180, accel: [0, 0, 0], turn: 0 },
  // hologram noise
  static: { colors: [0x9ff0ff, 0xff4ad8], glow: true, size: [[0, 0.26], [0.5, 0.05], [0.6, 0.3], [1, 0]], fade: [[0, 0.1], [1, 0.7]], life: [0.3, 0.7], rate: 10, speed: [0.2, 1.5], spread: 180, accel: [0, 0, 0], turn: 0 },
};
const keyAt = (keys: number[][], k: number) => {
  for (let i = 1; i < keys.length; i++) {
    if (k <= keys[i][0]) return keys[i - 1][1] + ((keys[i][1] - keys[i - 1][1]) * (k - keys[i - 1][0])) / Math.max(1e-6, keys[i][0] - keys[i - 1][0]);
  }
  return keys[keys.length - 1][1];
};

function skinFx(fx: SkinFx) {
  const live: { t: number; life: number; pos: V3; vel: V3; ph: number; turn: number }[] = [];
  const c1 = new THREE.Color(fx.colors[0]), c2 = new THREE.Color(fx.colors[1]);
  const accel = v3(...fx.accel);
  let since = 0;
  return (b: Batches, f: Fighter, clock: number, dt: number) => {
    if (f.deadAt === null) {
      since += dt;
      while (since >= 1 / fx.rate) {
        since -= 1 / fx.rate;
        if (live.length >= 40) continue;
        // out of the body, within `spread` degrees of straight up
        const tip = (rnd() * fx.spread * Math.PI) / 180, round = rnd() * 2 * Math.PI, sp = fx.speed[0] + rnd() * (fx.speed[1] - fx.speed[0]);
        const dir = v3(Math.sin(tip) * Math.cos(round), Math.cos(tip), Math.sin(tip) * Math.sin(round));
        live.push({ t: 0, life: fx.life[0] + rnd() * (fx.life[1] - fx.life[0]), pos: f.pos.clone().addScaledVector(dir, f.rs * 0.6 * rnd()).setY(f.pos.y + f.rs * (0.3 + 0.9 * rnd())), vel: dir.multiplyScalar(sp), ph: rnd() * 6.28, turn: ((rnd() * 2 - 1) * fx.turn * Math.PI) / 180 });
      }
    }
    for (let i = live.length - 1; i >= 0; i--) {
      const q = live[i];
      q.t += dt;
      const k = q.t / q.life;
      if (k >= 1) {
        live.splice(i, 1);
        continue;
      }
      q.vel.addScaledVector(accel, dt);
      q.pos.addScaledVector(q.vel, dt);
      const s = keyAt(fx.size, k) * (0.8 + 0.2 * f.k), alpha = 1 - keyAt(fx.fade, k);
      C.copy(c1).lerp(c2, k);
      if (fx.ball) b.ball(P.set(q.pos.x + Math.sin(clock * 4 + q.ph) * 0.15, q.pos.y, q.pos.z), s, C, alpha * 0.8, !fx.glow);
      else b.add('box', q.pos, setAngles(Q2, Math.PI / 4 + q.ph, q.ph + q.turn * q.t, Math.PI / 4), s, s, s, C, alpha, !fx.glow);
    }
  };
}

/** What a champion's other form is called in skin ids. */
const FORM_TAG: Record<string, string> = { searra: 'dragon' };
/** What a champion's companion is called in skin ids (Tilly's dog: skin_tilly_frost_bolt). */
const PET_TAG: Record<string, string> = { tilly: 'bolt' };

/**
 * What the champion's companion wears. The skin's colours go on it too, or the skin's own map for it, named
 * <skin id>_<pet>; a costume skin's parts for it are the model of that name; a `pet` piece is another model in its place.
 */
function petLook(championId: string, worn: GearDef[], skin: GearDef | undefined, movers: Mover[]): PetLook | undefined {
  const tag = PET_TAG[championId];
  if (!tag) return undefined;
  const swap = worn.find((d) => d.type === 'pet');
  const petId = skin ? `${skin.id}_${tag}` : '';
  const key = petId && skins![petId] ? petId : skin?.id;
  return {
    model: swap?.id,
    skin: key ? skins![key] : undefined,
    skinKey: key,
    dress: (inst) => {
      // a costume's parts are cut for Bolt: another companion keeps its own shape
      if (!swap && skin?.kit && model(petId)) attach(inst, [SOLID, NEON], { ...skin, id: petId }, movers);
    },
  };
}

export interface Dressed {
  opts: Partial<FighterOpts>;
  /** Call every frame once the fighter exists. */
  tick: (b: Batches, f: Fighter, clock: number, dt: number) => void;
  /** The moving parts alone (a portrait with no fight around it). */
  move: (clock: number) => void;
}

/** What a fighter needs to wear the given gear: a skin for its model, the add-ons, and what keeps them moving. */
export async function dress(championId: string, worn: GearDef[]): Promise<Dressed> {
  worn = worn.filter((d) => d.champion === championId && CHAMP_MODEL[championId]);
  if (!worn.length) return { opts: {}, tick: () => {}, move: () => {} };
  await gearData();
  await Promise.all([...new Set(worn.filter((d) => d.type !== 'skin' || d.kit).map(gearPack))].flatMap((p) => [loadPack(p), loadPack(`${p}-web`)]));
  const skin = worn.find((d) => d.type === 'skin');
  // the champion's own look: the skin's colours, less whatever the add-ons cover up
  const hidden = worn.filter((d) => d.hide?.length);
  let bodySkin: SkinMap | undefined = skin ? skins![skin.id] : undefined, bodyKey = skin?.id;
  if (hidden.length) {
    bodySkin = { ...bodySkin };
    for (const d of hidden) for (const hex of d.hide!) bodySkin[hex] = '000000_x';
    bodyKey = [skin?.id ?? '', ...hidden.map((d) => d.id)].join('+');
  }
  const movers: Mover[] = [];
  const fx = skin?.fx && SKIN_FX[skin.fx] ? skinFx(SKIN_FX[skin.fx]) : null;
  // a champion's other form (Searra's dragon) wears the skin too: the same colour map, or the skin's own map and
  // kit for that form, named <skin id>_<form>
  const formId = skin && FORM_TAG[championId] ? `${skin.id}_${FORM_TAG[championId]}` : '';
  const formKey = formId && skins![formId] ? formId : skin?.id;
  return {
    opts: {
      skin: bodySkin,
      skinKey: bodyKey,
      formSkin: formKey ? skins![formKey] : undefined,
      formSkinKey: formKey,
      dressForm: (inst, _rig, mats) => {
        if (skin?.kit && formId) attach(inst, mats, { ...skin, id: formId }, movers);
      },
      pet: petLook(championId, worn, skin, movers),
      dress: (inst, _rig, mats) => {
        for (const def of worn) if ((def.type !== 'skin' || def.kit) && !(def.type === 'pet' && PET_TAG[championId])) attach(inst, mats, def, movers);
        moveGear(movers, 0);
      },
    },
    tick: (b, f, clock, dt) => {
      moveGear(movers, clock);
      fx?.(b, f, clock, dt);
    },
    move: (clock) => moveGear(movers, clock),
  };
}

// ---------------------------------------------------------------- a fight's looks

export interface FightLooks {
  arena?: ArenaDef;
  fighters: [Partial<FighterOpts>, Partial<FighterOpts>];
  onStage?: (a: Arena3D, stage: Stage) => void;
}

/** What one side shows. */
export interface SideLooks { gear?: GearDef[]; frame?: CosmeticDef; trail?: CosmeticDef }

/**
 * Everything cosmetic about a fight. arena: a cosmetic's arena id (or nothing for the seed's standard arena).
 */
export async function fightLooks(champions: [string, string], seed: number | undefined, arena: string | null | undefined, sides: [SideLooks, SideLooks]): Promise<FightLooks> {
  const def = (await arenaById(arena)) ?? arenaForSeed(seed);
  const themed = arena && ARENA[arena] ? arena : null;
  const dressed = await Promise.all([dress(champions[0], sides[0].gear ?? []), dress(champions[1], sides[1].gear ?? [])]);
  const rings = sides.map((s) => (s.frame ? makeRing(s.frame) : null));
  const trails = sides.map((s) => (s.trail ? makeTrail3D(s.trail) : null));
  return {
    arena: def,
    fighters: [dressed[0].opts, dressed[1].opts],
    onStage: (a, stage) => {
      if (themed) ambience(a, stage, themed);
      const last = [v3(), v3()];
      let first = true;
      a.tickers.push((clock, dt) => {
        for (const side of [0, 1] as const) {
          const f = a.fighters[side], dead = f.deadAt !== null;
          const speed = first || dt <= 0 ? 0 : last[side].distanceTo(f.ground) / dt;
          last[side].copy(f.ground);
          dressed[side].tick(a.batches, f, clock, dt);
          rings[side]?.(a.batches, f.ground, f.rs, clock, dead);
          trails[side]?.(a.batches, f.ground, f.rs, speed, clock, dt, dead);
        }
        first = false;
      });
    },
  };
}
