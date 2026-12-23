import * as THREE from 'three';
import { CHAMPIONS, type ChampionDef } from '../data';
import { PART_REACH, TICK, type BattleEvent, type BattleResult, type Snapshot } from '../sim/combat';
import { instance, loadChampions, loadPack, model, tintMaterial, type Inst } from './assets';
import { Batches } from './batch';
import { ANIM, Fighter, SCALE, SIDE_COLOR, toWorld, type FighterOpts } from './fighter';
import { Dog, type PetLook } from './dog';
import { FIRE_ORANGE, FIRE_VIOLET, FireFloor, type FirePalette } from './firefloor';
import { Fx } from './fx';
import { RuneRings } from './runes';
import { arenaForSeed, buildStage, type ArenaDef, type Stage } from './stage';

/**
 * The 3D fight (a port of the Roblox version's Arena): plays a fight's snapshots and events back with the low-poly
 * models. BattleScene owns the clock, the HUD, the damage numbers and the sounds; this draws the arena under
 * Phaser's canvas and tells BattleScene where things are on screen.
 *
 * One loop: BattleScene.update() calls frame(), so the frame cap and the idle sleep of ui/frameRate.ts cover both
 * canvases and nothing is drawn outside a fight.
 */
export interface Arena3DOpts {
  /** Phaser's canvas: the 3D canvas goes under it, in the same parent. */
  canvas: HTMLCanvasElement;
  /** The game's design size, and the part of it the arena fills (design pixels). */
  size: { w: number; h: number };
  rect: { x: number; y: number; w: number; h: number };
  champions: [string, string];
  result: BattleResult;
  seed?: number;
  /** The arena to use instead of the seed's pick, and what each fighter wears (looks.ts). */
  arena?: ArenaDef;
  fighters?: [Partial<FighterOpts>?, Partial<FighterOpts>?];
  /** Called once the stage is built, for the arena's own light and air (looks.ts). */
  onStage?: (a: Arena3D, stage: Stage) => void;
}

const WALL = 28.5; // studs from the centre to the inside of the arena walls
// Aimed a little past the centre, from high on the near side.
const CAM_AT = new THREE.Vector3(0, 50.4, 25.3);
const CAM_LOOK = new THREE.Vector3(0, 0, -0.3);
const SLOWMO_SIM = 0.45, SLOWMO_ZOOM = 1.12;
const ROCK_FALL = 0.2;
const GREY = 0x787882;
/** Not a model: a ball of fire drawn from the frame's batches (Searra's Fireblast). */
const FIREBALL = '*fire';
/** Projectile model by champion and kind (0 basic attack, 1 skill, 2 ultimate, 3 empowered). '*' is any kind. */
const PROJ_MODEL: Record<string, Record<string, string>> = {
  lyra: { 0: 'Proj_StarBolt', 1: 'Proj_Lance', 2: 'Proj_Star' },
  wren: { '*': 'Proj_Arrow' },
  kesh: { 1: 'Proj_Fangs' },
  fizzwick: { 0: 'Proj_Dart' },
  hektor: { 0: 'Proj_Plasma', 3: 'Proj_FieldShot' },
  searra: { 1: FIREBALL },
  tilly: { 0: 'Proj_Gear', 3: 'Proj_GearWound' },
};
const KIND_COLOR: Record<number, number> = { 0: 0xc4b5fd, 1: 0xe879f9, 2: 0xfde047, 3: 0x67e8f9 };
const SPINS: Record<string, number> = { Proj_Star: 5, Proj_Gear: 14, Proj_GearWound: 24 };
/** What Overwind leaves of Bolt, in the order his parts land (Tilly's rules say how many). */
const PART_MODEL = ['Part_Cog', 'Part_Head', 'Part_Spring', 'Part_Key', 'Part_Leg'];
const PART_FLIGHT = 0.5;

const lerpAngle = (a: number, b: number, k: number) => a + ((((b - a + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) - Math.PI) * k;
/** The colours of a tongue of flame, coolest first. */
const FLAME: FirePalette = [0xbe2818, 0xff962d, 0xffec82];
const FLAME_VIOLET: FirePalette = [0x5b21b6, 0xb26bff, 0xf3dcff];
const frac = (x: number) => x - Math.floor(x);
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

const V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), V3 = new THREE.Vector3();
const Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion();
const E1 = new THREE.Euler();
const M1 = new THREE.Matrix4(), M2 = new THREE.Matrix4();
const C1 = new THREE.Color(), C2 = new THREE.Color();
const YAXIS = new THREE.Vector3(0, 1, 0);
const ONE = new THREE.Vector3(1, 1, 1);

/** A pool of copies of one prop model. Unused ones are hidden. */
class PropPool {
  private items: { inst: Inst; color: number }[] = [];
  private used = 0;
  readonly ok: boolean;
  /** look: a skin's colours for every copy (Tilly's gears and Bolt's loose parts wear what Bolt wears). */
  constructor(private root: THREE.Object3D, private name: string, private look?: PetLook) {
    this.ok = !!model(name);
  }
  /** m: where its origin goes (position and turn); scale; color for its "Tint" parts. */
  take(m: THREE.Matrix4, scale = 1, color?: number) {
    let it = this.items[this.used];
    if (!it) {
      const inst = instance(this.name, { skin: this.look?.skin, skinKey: this.look?.skinKey, tint: color === undefined ? undefined : { Tint: tintMaterial(color, true) } })!;
      inst.root.matrixAutoUpdate = false;
      this.root.add(inst.root);
      it = { inst, color: color ?? -1 };
      this.items[this.used] = it;
    }
    this.used++;
    if (color !== undefined && color !== it.color && it.inst.groups.Tint) {
      it.inst.groups.Tint.material = tintMaterial(color, true);
      it.color = color;
    }
    it.inst.root.visible = true;
    it.inst.root.matrix.copy(m).scale(V3.set(scale, scale, scale));
    it.inst.root.matrixWorldNeedsUpdate = true;
  }
  finish() {
    for (let i = this.used; i < this.items.length; i++) this.items[i].inst.root.visible = false;
    this.used = 0;
  }
}

export class Arena3D {
  readonly scene: THREE.Scene;
  readonly camera = new THREE.PerspectiveCamera(50, 1, 1, 1200);
  readonly fx: Fx;
  readonly batches: Batches;
  readonly fighters: [Fighter, Fighter];
  readonly stage: Stage;
  /** Things that run every frame (arena air, rings, trails): called with the effects clock and the frame's seconds. */
  readonly tickers: ((clock: number, dt: number) => void)[] = [];
  private renderer: THREE.WebGLRenderer;
  private el: HTMLCanvasElement;
  private o: Arena3DOpts;
  private champs: [ChampionDef | undefined, ChampionDef | undefined];
  private props = new Map<string, PropPool>();
  private evIdx = 0;
  private playNow = 0;
  private lastSnap = -1;
  private shots: [number, number] = [0, 0];
  private rockDrops = new Map<string, number>();
  private fire: FireFloor;
  private runes = new RuneRings();
  private fireSeen = new Set<number>();
  /** Where the lit cells are (sim x, y, side), for the few flames that dance on them. */
  private fireAt: number[] = [];
  /** Searra against Searra: the opponent's fire burns violet so the two floors can be told apart. */
  private mirror = false;
  /** A champion with a second form holds its charging pose until this playback time (Dragonborn's drive). */
  private diveUntil: [number, number] = [-1, -1];
  /** Bolt, for a side that plays Tilly, and his parts on the floor by position. */
  private dogs: [Dog | null, Dog | null] = [null, null];
  private parts = new Map<string, { model: string; from: THREE.Vector3; at: number }>();
  private partCount: [number, number] = [0, 0];
  /** Jinhou's clones by id. */
  private clones = new Map<number, Fighter>();
  private lastSpark = 0;
  private shakeAmp = 0;
  private shakeFrom = 0;
  private shakeDur = 0;
  private slowAt: number | null = null;
  private look = CAM_LOOK.clone();
  /** How far the camera stands back from Roblox's framing, so the whole arena fits this screen's shape. */
  private back = 1;
  private layoutKey = '';
  private at: [number, number, number][] = [[300, 300, 0], [300, 300, 0]];
  private lost = false;

  /** Loads what the fight needs, builds the stage and the two fighters. Throws if 3D cannot be shown here. */
  static async create(o: Arena3DOpts): Promise<Arena3D> {
    await Promise.all([loadChampions(), loadPack('props')]);
    const scene = new THREE.Scene();
    const stage = await buildStage(scene, o.arena ?? arenaForSeed(o.seed));
    return new Arena3D(o, scene, stage);
  }

  private constructor(o: Arena3DOpts, scene: THREE.Scene, stage: Stage) {
    this.o = o;
    this.scene = scene;
    this.stage = stage;
    this.champs = [CHAMPIONS[o.champions[0]], CHAMPIONS[o.champions[1]]];
    const el = document.createElement('canvas');
    el.style.cssText = 'position:absolute;z-index:0;pointer-events:none;display:block';
    this.el = el;
    const phone = matchMedia('(pointer: coarse)').matches;
    // Battery: phones fill at most 1.5x the CSS pixels (with no antialiasing, edges are clean enough at that density).
    const ratio = Math.min(window.devicePixelRatio || 1, phone ? 1.5 : 2);
    this.renderer = new THREE.WebGLRenderer({ canvas: el, antialias: ratio < 1.5 || !phone, alpha: false, stencil: false, powerPreference: 'default' });
    this.renderer.setPixelRatio(ratio);
    el.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; });
    el.addEventListener('webglcontextrestored', () => { this.lost = false; });
    // Phaser's canvas draws the HUD over this one.
    o.canvas.style.position = 'relative';
    o.canvas.style.zIndex = '1';
    o.canvas.parentElement!.insertBefore(el, o.canvas);

    const ring = model('Prop_Ring')?.groups.get('Tint')?.base;
    this.batches = new Batches(ring);
    this.scene.add(this.batches.group);
    this.fx = new Fx(this.batches, this.scene);
    const mk = (side: 0 | 1) => new Fighter(this.scene, this.fx, { side, championId: o.champions[side], radius: this.champs[side]?.body.radius ?? 30, ...o.fighters?.[side] });
    this.fighters = [mk(0), mk(1)];
    for (const side of [0, 1] as const) if (this.champs[side]?.pet) this.dogs[side] = Dog.create(this.scene, side, o.fighters?.[side]?.pet);

    // Searra's burning floor: cells stay lit for the rest of the fight.
    this.mirror = o.champions[0] === o.champions[1];
    this.fire = new FireFloor([FIRE_ORANGE, this.mirror ? FIRE_VIOLET : FIRE_ORANGE]);
    this.scene.add(this.fire.mesh);
    this.scene.add(this.runes.group);

    this.layout();
    o.onStage?.(this, stage);
    // the opening frame, so the arena is there before the first tick
    this.frame(0, 0);
  }

  // ---------- canvas and camera ----------

  /** Keeps the 3D canvas exactly under the arena's part of Phaser's canvas, whatever the screen's size. */
  private layout() {
    const c = this.o.canvas;
    const sx = c.clientWidth / this.o.size.w, sy = c.clientHeight / this.o.size.h;
    const r = this.o.rect;
    const left = c.offsetLeft + r.x * sx, top = c.offsetTop + r.y * sy, w = r.w * sx, h = r.h * sy;
    const key = `${left.toFixed(1)}|${top.toFixed(1)}|${w.toFixed(1)}|${h.toFixed(1)}`;
    if (key === this.layoutKey || w < 2 || h < 2) return;
    this.layoutKey = key;
    this.el.style.left = `${left}px`;
    this.el.style.top = `${top}px`;
    this.renderer.setSize(w, h, true);
    this.camera.aspect = w / h;
    this.fit();
  }

  /** Stands the camera back along its line of sight until the whole floor and its walls are in view. */
  private fit() {
    const cam = this.camera;
    cam.fov = 50;
    const pts = [[-31.5, 0, 31.5], [31.5, 0, 31.5], [-31.5, 3, -31.5], [31.5, 3, -31.5], [0, 7, -33]];
    let lo = 0.5, hi = 4;
    for (let i = 0; i < 18; i++) {
      const mid = (lo + hi) / 2;
      cam.position.copy(CAM_LOOK).addScaledVector(V1.subVectors(CAM_AT, CAM_LOOK), mid);
      cam.lookAt(CAM_LOOK);
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld(true);
      let ok = true;
      for (const p of pts) {
        V2.set(p[0], p[1], p[2]).project(cam);
        if (Math.abs(V2.x) > 0.985 || V2.y > 0.97 || V2.y < -0.985) ok = false;
      }
      if (ok) hi = mid;
      else lo = mid;
    }
    this.back = hi;
    this.placeCamera(1, CAM_LOOK);
  }

  private placeCamera(zoom: number, look: THREE.Vector3) {
    const cam = this.camera;
    cam.position.copy(look).addScaledVector(V1.subVectors(CAM_AT, CAM_LOOK), this.back / zoom);
    cam.lookAt(look);
    // a short camera shake for the heavy hits (a boulder landing, Rockfist, Landslide)
    const q = (this.fx.clock - this.shakeFrom) / Math.max(0.01, this.shakeDur);
    if (this.shakeAmp > 0 && q < 1) {
      const a = this.shakeAmp * (1 - q);
      cam.translateX((Math.random() - 0.5) * 2 * a);
      cam.translateY((Math.random() - 0.5) * 2 * a);
    } else this.shakeAmp = 0;
    cam.updateMatrixWorld(true);
  }

  /** amp is in studs. */
  shake(amp: number, dur: number) {
    if (amp >= this.shakeAmp || this.fx.clock - this.shakeFrom >= this.shakeDur) {
      this.shakeAmp = amp;
      this.shakeFrom = this.fx.clock;
      this.shakeDur = dur;
    }
  }

  /** Where a sim position (h studs above the floor) is on Phaser's canvas, in design pixels. */
  screen(x: number, y: number, h = 0): { x: number; y: number } {
    toWorld(V1, x, y, h).project(this.camera);
    const r = this.o.rect;
    return { x: r.x + (V1.x * 0.5 + 0.5) * r.w, y: r.y + (0.5 - V1.y * 0.5) * r.h };
  }

  /** Design pixels per sim unit on the floor at a sim position (across the screen). */
  scaleAt(x: number, y: number): number {
    const a = this.screen(x - 20, y), b = this.screen(x + 20, y);
    return (b.x - a.x) / 40;
  }

  /** Where a fighter's body centre is on Phaser's canvas, in design pixels. */
  bodyScreen(side: 0 | 1): { x: number; y: number } {
    const f = this.fighters[side];
    V1.copy(f.pos).setY(f.pos.y + f.rs * 0.6).project(this.camera);
    const r = this.o.rect;
    return { x: r.x + (V1.x * 0.5 + 0.5) * r.w, y: r.y + (0.5 - V1.y * 0.5) * r.h };
  }

  // ---------- playback ----------

  /** side: whose prop it is, when it takes the colours of that side's companion skin. */
  private prop(name: string, side?: 0 | 1): PropPool {
    const look = side === undefined ? undefined : this.o.fighters?.[side]?.pet;
    const key = look?.skin ? `${name}|${look.skinKey}` : name;
    let p = this.props.get(key);
    if (!p) this.props.set(key, (p = new PropPool(this.scene, name, look?.skin ? look : undefined)));
    return p;
  }

  /** A model's origin at a sim position h studs up, turned by `yaw` about the vertical. */
  private spot(x: number, y: number, h: number, yaw = 0): THREE.Matrix4 {
    return M1.compose(toWorld(V1, x, y, h), Q1.setFromAxisAngle(YAXIS, yaw), ONE);
  }

  /** A prop lying on the floor at a sim position, scaled so its radius-1 model matches the sim radius. */
  private zone(name: string, x: number, y: number, r: number, color?: number, spin = 0): boolean {
    const pool = this.prop(name);
    if (!pool.ok) return false;
    pool.take(this.spot(x, y, 0.06, spin), r / SCALE, color);
    return true;
  }

  private disc(x: number, y: number, r: number, color: THREE.ColorRepresentation, h = 0.2, opacity = 0.4) {
    this.batches.disc(toWorld(V1, x, y, 0.1), r / SCALE, h, color, opacity);
  }

  private bar(x0: number, y0: number, x1: number, y1: number, width: number, color: THREE.ColorRepresentation, opacity = 0.7) {
    this.batches.beam(toWorld(V1, x0, y0, 0.3), toWorld(V2, x1, y1, 0.3), width / SCALE, 0.3, color, opacity);
  }

  /**
   * One tongue of fire at a sim position: a chunk that rises, shrinks and reddens, over and over. seed sets its
   * place in the cycle so neighbours flicker out of step.
   */
  private flame(x: number, y: number, seed: number, scale: number, clock: number, base = 0.5, pal: FirePalette = FLAME) {
    const ph = frac(clock * (1.3 + ((seed * 0.37) % 0.6)) + seed * 0.618);
    const sz = scale * (1.5 - 1.2 * ph);
    toWorld(V1, x + Math.sin(seed * 12.9 + clock * 5) * 4, y + Math.cos(seed * 7.3 + clock * 4) * 4, base + ph * 3.6 * scale);
    Q1.setFromAxisAngle(YAXIS, seed * 2.4 + clock * 2).multiply(Q2.setFromEuler(E1.set(0.5, 0, 0.6)));
    if (ph < 0.35) C1.set(pal[2]).lerp(C2.set(pal[1]), ph / 0.35);
    else C1.set(pal[1]).lerp(C2.set(pal[0]), (ph - 0.35) / 0.65);
    this.batches.add('box', V1, Q1, sz, sz * 1.5, sz, C1, 0.95 - 0.75 * ph * ph);
  }

  /** Fireblast in flight: a white-hot core in a ball of flame, trailing fire behind it (ang: its heading). */
  private fireball(x: number, y: number, ang: number, seed: number, clock: number) {
    const b = this.batches;
    const pulse = 1 + 0.12 * Math.sin(clock * 30 + seed);
    toWorld(V1, x, y, 1.8);
    b.ball(V1, 2.6 * pulse, 0xff7a1a, 0.55);
    b.ball(V1, 1.7 * pulse, 0xffc850, 0.9);
    b.ball(V1, 0.95, 0xfff6d0);
    for (let j = 1; j <= 5; j++) {
      const back = j * 7 + frac(clock * 6 + j * 0.37) * 6;
      this.flame(x - Math.cos(ang) * back, y - Math.sin(ang) * back, seed * 3 + j, 1.25 - j * 0.15, clock, 1.3);
    }
    this.disc(x, y, 22, 0xff7a1a, 0.08, 0.2);
  }

  /** A rolling wall of fire (Flame Wave): taller and thicker than a line of fire, with a bright foot. */
  private fireWall(x0: number, y0: number, x1: number, y1: number, clock: number, violet = false) {
    const len = Math.hypot(x1 - x0, y1 - y0);
    const pal = violet ? FLAME_VIOLET : FLAME;
    this.bar(x0, y0, x1, y1, 46, violet ? 0x8b3dff : 0xff5a14, 0.4 - 0.1 * Math.sin(clock * 9));
    this.bar(x0, y0, x1, y1, 20, violet ? 0xe3c2ff : 0xffd84d, 0.5);
    const n = Math.max(3, Math.floor(len / 13));
    for (let j = 0; j <= n; j++) {
      const q = j / n;
      const x = x0 + (x1 - x0) * q, y = y0 + (y1 - y0) * q;
      this.flame(x, y, j * 3 + x0 * 0.01, 2.1, clock, 0.5, pal);
      this.flame(x, y, j * 3 + 1 + y0 * 0.01, 1.5, clock, 1.4, pal);
      this.flame(x, y, j * 3 + 2, 1.0, clock, 2.6, pal);
    }
  }

  /** Fire along a line (sim units), with a glow under it. */
  private fireLine(x0: number, y0: number, x1: number, y1: number, width: number, clock: number) {
    const len = Math.hypot(x1 - x0, y1 - y0);
    this.bar(x0, y0, x1, y1, width * 1.15, 0xff6e1e, 0.45 - 0.1 * Math.sin(clock * 9));
    const n = Math.max(2, Math.floor(len / 16));
    for (let j = 0; j <= n; j++) {
      const q = j / n;
      const x = x0 + (x1 - x0) * q, y = y0 + (y1 - y0) * q;
      this.flame(x, y, j * 2 + x0 * 0.01, 1.35, clock);
      this.flame(x, y, j * 2 + 1 + y0 * 0.01, 0.85, clock);
    }
  }

  /** Fire filling a circle. */
  private firePool(x: number, y: number, r: number, clock: number) {
    this.disc(x, y, r, 0xff6e1e, 0.12, 0.4 - 0.08 * Math.sin(clock * 8));
    this.disc(x, y, r * 0.6, 0xffc850, 0.16, 0.4);
    const n = clamp(Math.floor((r * r) / 420), 5, 26);
    for (let j = 1; j <= n; j++) {
      // sunflower spread
      const rr = r * 0.92 * Math.sqrt((j - 0.5) / n), a = j * 2.39996;
      this.flame(x + Math.cos(a) * rr, y + Math.sin(a) * rr, j + x * 0.01, 1.3, clock);
    }
  }

  /** A laser between two sim points at chest height: a white core in red light, flickering. */
  private laser(x0: number, y0: number, x1: number, y1: number, width: number, clock: number) {
    const a = toWorld(new THREE.Vector3(), x0, y0, 1.9), b = toWorld(new THREE.Vector3(), x1, y1, 1.9);
    const flick = 1 + 0.18 * Math.sin(clock * 55);
    for (const [k, color, op] of [[1.5, 0xff3228, 0.4], [0.8, 0xff6e46, 0.75], [0.32, 0xfff5eb, 1]] as const) {
      const w = (width / SCALE) * k * flick;
      this.batches.beam(a, b, w, w, color, op, false, clock * 9);
    }
    for (const e of [a, b]) this.batches.ball(e, (width / SCALE) * 1.15 * flick, 0xffe1cd);
    // red light spilled on the floor under the beam
    this.bar(x0, y0, x1, y1, width * 2.2, 0xff3c28, 0.25);
  }

  private show(s: Snapshot, s2: Snapshot, a: number, now: number, dt: number) {
    const clock = this.fx.clock;
    const b = this.batches;
    const at = this.at;
    for (const i of [0, 1] as const) {
      const p0 = s.pos[i], p1 = s2.pos[i];
      at[i][0] = p0[0] + (p1[0] - p0[0]) * a;
      at[i][1] = p0[1] + (p1[1] - p0[1]) * a;
      at[i][2] = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) / TICK;
    }
    for (const i of [0, 1] as const) {
      const foe = at[1 - i];
      const w0 = s.wpn?.[i] ?? null, w1 = s2.wpn?.[i] ?? null;
      const ang = w0 === null ? null : w1 === null ? w0 : lerpAngle(w0, w1, a);
      const f = this.fighters[i];
      // Dragonborn: the dragon stands in for her while it lasts (the roar's fire covers the change in)
      if (f.hasForm) {
        const dragon = !!s.scorch?.dragon[i];
        if (f.setForm(dragon) && !dragon && s.hp[i] > 0) this.fx.formPuff(f.ground, f.rs);
        if (f.rig) f.rig.dive = now < this.diveUntil[i];
      }
      f.update(at[i][0], at[i][1], s.size[i], toWorld(V2, foe[0], foe[1], 0), at[i][2], ang, now, clock, dt, s.hp[i] <= 0);
      // No weapon model (a stand-in ball): a bar from the body out to the weapon's reach.
      if (ang !== null && !f.hasWeapon && s.hp[i] > 0) {
        const len = this.champs[i]?.auto?.orbit?.length ?? 60;
        const r = s.size[i];
        this.bar(at[i][0], at[i][1], at[i][0] + Math.cos(ang) * (r + len), at[i][1] + Math.sin(ang) * (r + len), 8, 0xe6e6f0);
      }
    }

    this.showDogs(s, s2, a, clock, dt);
    this.showClones(s, s2, a, now, clock, dt);

    // Fizzwick's tar: blobs of it cling to a tarred fighter, and once a mine lights it the fighter is on fire for
    // as long as the burn lasts (more tar, more flames). Searra's fire puts no flames on whoever stands in it:
    // the burning floor says it already.
    for (const i of [0, 1] as const) {
      const x = at[i][0], y = at[i][1], r = s.size[i];
      const oil = s.oil?.[i] ?? 0;
      const burn = s.tarFire?.[i] ?? 0;
      if (s.hp[i] > 0 && burn > 0) {
        const n = clamp(8 + oil * 2, 8, 14);
        for (let j = 1; j <= n; j++) {
          const ang = j * 2.39996 + clock * 0.8;
          // every other flame licks around the rim, the rest sit on top of the body
          const top = j % 2 === 0;
          const rr = r * (top ? 0.45 * frac(j * 0.37) : 0.85 + 0.25 * frac(j * 0.37));
          this.flame(x + Math.cos(ang) * rr, y + Math.sin(ang) * rr, j * 1.7 + (i + 1) * 31, 1.7, clock, top ? (1.7 * r) / SCALE : 0.8 + frac(j * 0.61) * 1.5);
        }
        this.disc(x, y, r * 1.25, 0xff7828, 0.1, 0.28 - 0.08 * Math.sin(clock * 10));
      } else if (s.hp[i] > 0 && oil > 0) {
        for (let j = 1; j <= Math.min(6, 2 + oil); j++) {
          const ang = j * 2.39996 + i + 1;
          b.ball(toWorld(V1, x + Math.cos(ang) * r * 0.95, y + Math.sin(ang) * r * 0.95, 1 + frac(j * 0.61) * 2), 0.9 + 0.3 * frac(j * 0.37), 0x3a2616, 1, true);
        }
      }
    }

    // Projectiles home on the enemy, so they point at it. Interpolated when the same bolt is in both snapshots.
    for (let n = 0; n < s.proj.length; n++) {
      const q = s.proj[n], nb = s2.proj[n];
      // a champion with no 3D model keeps its 2D projectiles (BattleScene draws them)
      if (!this.fighters[q[2]].rig) continue;
      const same = nb && nb[2] === q[2] && nb[3] === q[3] && Math.hypot(nb[0] - q[0], nb[1] - q[1]) < 90;
      const x = same ? q[0] + (nb[0] - q[0]) * a : q[0];
      const y = same ? q[1] + (nb[1] - q[1]) * a : q[1];
      const foe = at[1 - q[2]];
      const ang = Math.atan2(foe[1] - y, foe[0] - x);
      const map = PROJ_MODEL[this.o.champions[q[2]]];
      const name = map?.[q[3]] ?? map?.['*'] ?? 'Proj_Comet';
      if (name === FIREBALL) {
        this.fireball(x, y, ang, n + 1, clock);
        continue;
      }
      const pool = this.prop(name, q[2] as 0 | 1);
      if (pool.ok) {
        const spin = SPINS[name];
        pool.take(this.spot(x, y, 1.6, spin ? clock * spin + n + 1 : -ang), 1, KIND_COLOR[q[3]] ?? KIND_COLOR[0]);
      } else b.ball(toWorld(V1, x, y, 1.5), 0.8, q[2] === 0 ? 0x96c8ff : 0xffaa96);
    }
    for (const k of s.rocks ?? []) {
      // a boulder that was just dropped is still on its way down
      const dropped = this.rockDrops.get(`${Math.round(k[0])}:${Math.round(k[1])}`);
      const q = dropped === undefined ? 1 : (clock - dropped) / ROCK_FALL;
      const high = q < 1 ? (1 - q * q) * 16 : 0;
      const pool = this.prop('Prop_Rock');
      if (pool.ok) pool.take(this.spot(k[0], k[1], high, k[0] * 0.05), k[2] / SCALE / 3);
      else b.disc(toWorld(V1, k[0], k[1], 1 + high), k[2] / SCALE, 2, 0x786e64, 1, true);
    }
    for (const m of s.mines ?? []) {
      const armed = m[4] === 1;
      const color = armed ? SIDE_COLOR[m[3]] : GREY;
      if (m[5] === 1) {
        if (!this.zone('Prop_Tar', m[0], m[1], m[2])) this.disc(m[0], m[1], m[2], 0x282432);
      } else {
        const pool = this.prop(m[5] === 2 ? 'Prop_BounceMine' : 'Prop_Mine');
        if (pool.ok) {
          const bounce = m[5] === 2 ? Math.abs(Math.sin(clock * 8 + m[0])) * 0.8 : 0;
          pool.take(this.spot(m[0], m[1], bounce, m[0] * 0.1), 1.6, color);
          if (armed) {
            // a live bomb: its danger ring breathes and a fuse light blinks on top
            this.zone('Prop_Ring', m[0], m[1], m[2] * (1 + 0.06 * Math.sin(clock * 6 + m[0])), color);
            const blink = frac(clock * 2.5 + m[0] * 0.13);
            if (blink < 0.35) b.ball(toWorld(V1, m[0], m[1], 2.3 + bounce), 0.9 - blink, 0xff4632);
          }
        } else this.disc(m[0], m[1], m[2], armed ? color : 0x5a5a5a);
      }
    }
    for (const k of s.traps ?? []) {
      if (!this.zone('Prop_Snare', k[0], k[1], k[2])) this.disc(k[0], k[1], k[2], 0xc8b45a);
    }
    for (const bl of s.blades ?? []) {
      const pool = this.prop('Prop_Blade');
      if (!pool.ok) {
        b.ball(toWorld(V1, bl[0], bl[1], 0.6), 0.8, 0xdcdcf0);
        continue;
      }
      if (bl[3] === 1) {
        // in flight: spinning flat above the floor
        M1.compose(toWorld(V1, bl[0], bl[1], 1.6), Q1.setFromAxisAngle(YAXIS, clock * 18 + bl[4]).multiply(Q2.setFromEuler(E1.set(Math.PI / 2, 0, 0))), ONE);
        pool.take(M1.multiply(M2.makeTranslation(0, -2.1, 0)), 1.4);
      } else {
        // stuck in the floor at a lean that depends on the blade
        M1.compose(toWorld(V1, bl[0], bl[1], -0.15), Q1.setFromAxisAngle(YAXIS, bl[4] * 2.4).multiply(Q2.setFromEuler(E1.set((24 * Math.PI) / 180, 0, 0))), ONE);
        pool.take(M1, 1.4);
      }
    }
    const stars = s.stars ?? [];
    for (let n = 0; n < stars.length; n++) {
      const st = stars[n];
      const pool = this.prop('Proj_Star');
      if (pool.ok) pool.take(this.spot(st[0], st[1], 1.4, clock * 4 + n + 1), 0.75, KIND_COLOR[2]);
      else b.ball(toWorld(V1, st[0], st[1], 1), 0.8, 0xfff078);
    }
    const doom = s.doom;
    if (doom) {
      for (const z of doom.fields ?? []) this.runes.show(z[0], z[1], z[2], clock);
      for (const z of doom.pools ?? []) this.firePool(z[0], z[1], z[2], clock);
      for (const r of doom.reticles ?? []) {
        // the reticle tightens and turns faster as it locks on
        const lock = r[4] ?? 0;
        if (!this.zone('Prop_Reticle', r[0], r[1], r[2] * (1.25 - 0.25 * lock), 0xff3c3c, clock * (1 + 4 * lock))) this.disc(r[0], r[1], r[2], 0xff3c3c, 0.1);
      }
      for (const w of doom.walls ?? []) this.fireLine(w[0], w[1], w[2], w[3], 24, clock);
      const beams = doom.beams ?? [];
      for (let n = 0; n < beams.length; n++) {
        const bm = beams[n];
        if (bm[5] === 1) {
          this.laser(bm[0], bm[1], bm[2], bm[3], 30, clock);
          // sparks spitting off the beam while it burns
          if (clock - this.lastSpark > 0.04) {
            this.lastSpark = clock;
            const q = Math.random();
            this.fx.chunks(toWorld(V1, bm[0] + (bm[2] - bm[0]) * q, bm[1] + (bm[3] - bm[1]) * q, 1.9), 2, [0xffdcaa, 0xff5a32], { speed: 12, life: 0.3, size: 0.4, up: 7 });
          }
        } else {
          // taking aim: a thin flickering line with marks running down it toward the target
          this.bar(bm[0], bm[1], bm[2], bm[3], 5, 0xff5a50, 0.55 - 0.3 * Math.sin(clock * 30 + n + 1));
          for (let j = 0; j <= 5; j++) {
            const q = frac(clock * 1.2 + j / 6);
            b.ball(toWorld(V1, bm[0] + (bm[2] - bm[0]) * q, bm[1] + (bm[3] - bm[1]) * q, 0.5), 0.7, 0xff7864);
          }
        }
      }
    }
    for (const w of s.scorch?.waves ?? []) this.fireWall(w[0], w[1], w[2], w[3], clock, this.mirror && w[4] === 1);
    // A few small flames on the burning floor: a spread of the lit cells, so a floor that is half alight costs no more.
    this.fire.tick(clock);
    const lit = this.fireAt.length / 3;
    const every = Math.max(1, Math.ceil(lit / 32));
    for (let j = 0; j < lit; j += every) {
      this.flame(this.fireAt[j * 3], this.fireAt[j * 3 + 1], j * 1.7, 0.7, clock, 0.25, this.mirror && this.fireAt[j * 3 + 2] === 1 ? FLAME_VIOLET : FLAME);
    }
    for (const pool of this.props.values()) pool.finish();
    this.runes.finish();
  }

  /** Tilly's Bolt, or what Overwind left of him. */
  private showDogs(s: Snapshot, s2: Snapshot, a: number, clock: number, dt: number) {
    for (const side of [0, 1] as const) {
      const dog = this.dogs[side];
      if (!dog) continue;
      const q = s.pets?.find((p) => p[2] === side);
      if (!q) {
        dog.hide();
        continue;
      }
      this.partCount[side] = 0;
      const n = s2.pets?.find((p) => p[2] === side);
      const near = n && Math.hypot(n[0] - q[0], n[1] - q[1]) < 80;
      const at = toWorld(V1, near ? q[0] + (n[0] - q[0]) * a : q[0], near ? q[1] + (n[1] - q[1]) * a : q[1], 0);
      dog.update(at, q[3], toWorld(V2, this.at[1 - side][0], this.at[1 - side][1], 0), clock, dt);
      this.batches.disc(V1.copy(dog.root.position).setY(0.08), 1.9, 0.06, SIDE_COLOR[side], 0.45);
      if (dog.running) {
        // running out or home: dust off his heels
        const back = dog.root.rotation.y;
        for (let j = 1; j <= 4; j++) {
          const d = j * 1.1 + frac(clock * 9) * 1.1;
          this.batches.ball(V2.set(dog.root.position.x - Math.sin(back) * d, 0.5 + j * 0.12, dog.root.position.z - Math.cos(back) * d), 0.7 + j * 0.2, 0xfde68a, 0.42 - j * 0.08);
        }
      }
    }
    const lying = new Set<string>();
    for (const [x, y, side] of s.parts ?? []) {
      const key = `${side}:${x}:${y}`;
      lying.add(key);
      let p = this.parts.get(key);
      if (!p) {
        p = { model: PART_MODEL[this.partCount[side]++ % PART_MODEL.length], from: this.dogs[side]?.root.position.clone() ?? toWorld(new THREE.Vector3(), x, y, 0), at: clock };
        this.parts.set(key, p);
      }
      // thrown out of the blast in an arc, then lying there turning slowly until she picks it up
      const q = Math.min(1, (clock - p.at) / PART_FLIGHT);
      const to = toWorld(V2, x, y, 0);
      M1.compose(V1.lerpVectors(p.from, to, q).setY(0.15 + 7 * 4 * q * (1 - q) * 0.7), Q1.setFromEuler(E1.set((1 - q) * 9, clock * 0.9 + x, (1 - q) * 7)), ONE);
      // another companion in Bolt's place leaves its own parts, where it has them (<its id>_<Bolt's part>)
      const swap = `${this.o.fighters?.[side]?.pet?.model}_${p.model}`;
      const pool = this.prop(model(swap) ? swap : p.model, side as 0 | 1);
      if (pool.ok) pool.take(M1, 2.4);
      if (q >= 1) {
        const glint = 0.5 + 0.5 * Math.sin(clock * 5 + x);
        // the disc is the grab area (PART_REACH, in studs)
        const R = PART_REACH / SCALE;
        this.batches.disc(toWorld(V1, x, y, 0.08), R, 0.05, SIDE_COLOR[side], 0.5);
        this.batches.disc(toWorld(V1, x, y, 0.1), R * 0.8, 0.06, 0xfcd34d, 0.35 + 0.25 * glint);
      }
    }
    for (const key of this.parts.keys()) if (!lying.has(key)) this.parts.delete(key);
  }

  /** Jinhou's clones: see-through copies of him, each whirling with a staff of its own. */
  private showClones(s: Snapshot, s2: Snapshot, a: number, now: number, clock: number, dt: number) {
    const standing = new Set<number>();
    for (const [x, y, r, side, , ang, id, temp] of s.clones ?? []) {
      standing.add(id);
      let f = this.clones.get(id);
      if (!f) {
        f = new Fighter(this.scene, this.fx, { side, championId: this.o.champions[side], radius: this.champs[side]?.body.radius ?? 30, ...this.o.fighters?.[side], clone: temp ? 'gold' : 'hair' });
        this.clones.set(id, f);
      }
      const n = s2.clones?.find((c) => c[6] === id);
      const foe = this.at[1 - side];
      f.update(x, y, r, toWorld(V2, foe[0], foe[1], 0), 0, n ? lerpAngle(ang, n[5], a) : ang, now, clock, dt, false);
      this.batches.ring(toWorld(V1, x, y, 0.12), r / SCALE, temp ? 0xfbbf24 : SIDE_COLOR[side], 0.4);
    }
    for (const [id, f] of this.clones) {
      if (standing.has(id)) continue;
      f.dispose();
      this.clones.delete(id);
    }
  }

  /** Start a clip on a fighter. gentle: leave an attack alone while it is still in its first half. */
  private anim(side: number, name: string, gentle = false) {
    const rig = this.fighters[side].rig;
    if (!rig) return;
    const started = rig.started(name);
    if (gentle && started !== undefined && this.fx.clock - started < 0.16) return;
    rig.play(name, this.fx.clock);
  }

  /** The flash that goes with a skill, by the skill's fx tag in the catalog. */
  private castFx(side: 0 | 1, e: Extract<BattleEvent, { kind: 'cast' }>) {
    const c = this.champs[side];
    const sk = (e.dragon ? c?.dragonSkills?.[e.slot] : undefined) ?? c?.skills[e.slot];
    const f = this.fighters[side], foe = this.fighters[1 - side];
    const kind = sk?.fx as string | undefined;
    const reach = f.rs + (sk?.range ?? 0) / SCALE;
    const here = () => f.ground, there = () => foe.ground;
    const fx = this.fx;
    if (kind === 'bash') fx.thrust(here, there, 1.3, 0xfdba74, 'plate');
    else if (kind === 'ring') {
      fx.ring(here, f.rs, reach, 0xfdba74, 0.45);
      fx.ring(here, f.rs * 0.5, reach * 0.7, 0xb48c64, 0.45);
    } else if (kind === 'push') {
      fx.ring(here, f.rs, reach, 0xbef0ff, 0.4);
      fx.burst(f.pos, reach * 0.6, 0xbef0ff, 0.3);
    } else if (kind === 'blink') {
      fx.burst(f.pos, f.rs + 3, 0x281c46, 0.45, true);
      fx.ring(here, f.rs, f.rs + 5, 0xa078ff, 0.4);
    } else if (kind === 'fist') {
      // Rockfist: a stone fist slams down on the enemy, cracking the floor past them
      fx.fist(here, there, Math.max(4, f.rs * 1.8), (pos, angle) => {
        fx.ring(() => pos, 1, foe.rs + 4.5, 0xfdba74, 0.35);
        fx.cracks(pos, angle, foe.rs + 5, 5);
        fx.rubble(pos, 9, 5);
        fx.dust(pos, 2.6, 4);
        this.shake(0.55, 0.22);
      });
    } else if (kind === 'mine' || kind === 'tar') fx.ring(here, f.rs, f.rs + 2.2, kind === 'mine' ? 0xff9a3d : 0x6b4423);
    else if (kind === 'buff') {
      fx.ring(here, f.rs + 2.5, f.rs, 0xbeffaa, 0.5);
      fx.ring(here, f.rs + 4, f.rs, 0xfff096, 0.5);
    } else if (kind === 'fireball') fx.ring(here, f.rs, f.rs + 2.4, 0xff7a1a);
    else if (kind === 'flamewave') {
      // the wave itself is in the snapshots; fire licks up around her as she sends it off
      fx.ring(here, f.rs, f.rs + 3.5, 0xff7a1a, 0.4);
      fx.flames(8, (i, out) => out.set(f.ground.x + Math.cos(i * 0.785) * (f.rs + 0.6), 0, f.ground.z + Math.sin(i * 0.785) * (f.rs + 0.6)), { size: 1.3, rise: 4, life: 0.4, stagger: 0.12 });
    } else if (kind === 'bite') fx.ring(here, f.rs + 2.5, f.rs, 0xff3b30, 0.3);
    else if (kind === 'cleave') {
      // Fury Wing: the breath goes out as her wings come down, toward where the enemy stood
      const ang = Math.atan2(foe.ground.z - f.ground.z, foe.ground.x - f.ground.x);
      const R = f.rs + (sk?.cleave?.breath ?? 190) / SCALE;
      fx.after(0.2, () => {
        fx.breath(here, ang, f.rs, R);
        this.shake(0.4, 0.25);
      });
    } else if (kind === 'rock' || kind === 'beam' || kind === 'field' || kind === 'swing' || kind === 'dash' || kind === 'vine'
      || kind === 'fetch' || kind === 'rattle' || kind === 'thrust' || kind === 'clone') {
      // these show themselves: the rock landing, the beam, field and wave in the snapshots, the swing, dash, bolt, thrust and clone events
    } else fx.ring(here, f.rs, f.rs + 2.4, 0xe879f9);
  }

  private runEvents(t: number) {
    this.playNow = t;
    const ev = this.o.result.events;
    const fx = this.fx;
    const clock = fx.clock;
    while (this.evIdx < ev.length && ev[this.evIdx].t <= t + 1e-9) {
      const e = ev[this.evIdx++];
      switch (e.kind) {
        case 'hit': {
          if (e.amount - e.blocked < 1) break;
          const target = this.fighters[1 - e.side];
          const burnTick = e.skill === 'Tar Burn' || e.skill === 'Scorched Earth';
          if (!burnTick) {
            target.hitAt = clock;
            this.anim(1 - e.side, 'hit');
          }
          // A melee basic attack has no event of its own: the plain hit (no skill name) is the strike landing.
          // Ranged champions animate when the bolt leaves instead (watchShots).
          const ac = this.champs[e.side];
          const look = ANIM[this.o.champions[e.side]];
          // Gorge: this basic attack is a bite (its own hit follows in the same tick)
          let bite = false;
          for (let j = this.evIdx; j < ev.length && ev[j].t === e.t && !bite; j++) {
            const n = ev[j];
            bite = n.kind === 'hit' && n.side === e.side && n.skill === 'Gorge';
          }
          if (e.uid === -1 && !e.skill && !ac?.auto?.projectile && !bite) {
            this.anim(e.side, 'attack', true);
            if (look?.claws) {
              const f = this.fighters[e.side];
              const ang = Math.atan2(target.ground.z - f.ground.z, target.ground.x - f.ground.x);
              fx.after(0.12, () => fx.claws(() => target.pos, ang, target.rs));
            }
            if (ANIM[this.o.champions[e.side]]?.slash) {
              const f = this.fighters[e.side];
              const dx = target.ground.x - f.ground.x, dz = target.ground.z - f.ground.z;
              const dir = f.rig?.main === 'ArmL' ? -1 : 1;
              const reach = Math.max(f.rs + 2.5, Math.hypot(dx, dz) - target.rs * 0.5);
              // starts on the sword-arm side and crosses the front, a beat after the wind-up
              fx.after(0.1, () => fx.slash(() => f.ground, reach, Math.atan2(dz, dx), dir * 1.0, 0xe2ecff));
            }
          }
          if (look?.form) {
            const f = this.fighters[e.side];
            const ang = Math.atan2(target.ground.z - f.ground.z, target.ground.x - f.ground.x);
            if (e.skill === 'Fireblast') fx.fireBurst(target.ground, 6);
            else if (e.skill === 'Gorge') {
              this.anim(e.side, 'bite');
              fx.after(0.08, () => fx.bite(() => target.pos, target.rs, ang));
            } else if (e.skill === ac?.ult.name) {
              // Dragonborn's drive ends: she slams the enemy down and roars over it
              this.diveUntil[e.side] = -1;
              this.anim(e.side, 'ult');
              fx.fireBurst(target.ground, 7);
              this.shake(0.7, 0.3);
            }
          }
          if (e.skill === 'Nip') this.dogs[e.side]?.play('nip', clock);
          // sparks where it lands; small ticks (burns and the like) stay quiet
          if (e.amount >= 4 && !burnTick) fx.impact(target.pos, e.crit ? 0xffdc3c : e.magic ? 0xc88cff : 0xffffff, e.crit);
          break;
        }
        case 'cast': {
          // a champion with clips of its own for its skills plays those ('' = none: the skill shows another way)
          const c = this.champs[e.side];
          const sk = (e.dragon ? c?.dragonSkills?.[e.slot] : undefined) ?? c?.skills[e.slot];
          const own = ANIM[this.o.champions[e.side]]?.cast?.[sk?.fx as string];
          if (own !== '') this.anim(e.side, own ?? 'cast');
          this.castFx(e.side, e);
          break;
        }
        case 'ult': {
          const ult = this.champs[e.side]?.ult as { kind?: string; range?: number } | undefined;
          const f = this.fighters[e.side];
          if (ult?.kind !== 'dragon') this.anim(e.side, 'ult');
          if (ult?.kind === 'dragon') {
            // Dragonborn: she bursts into the dragon (the model changes with the snapshot) and dives at the enemy
            fx.dragonRoar(() => f.ground, f.rs, f.rs + (ult.range ?? 260) / SCALE * 0.6);
            this.shake(0.6, 0.35);
          } else if (ult?.kind === 'grow') {
            // Landslide: the ground heaves outward from Pebble
            fx.landslide(() => f.ground, f.rs, f.rs + (ult.range ?? 160) / SCALE);
            this.shake(0.9, 0.45);
          } else if (ult?.kind === 'taunt') {
            // Ironclad Challenge: a red war cry and iron thorns around Brakka (the chain is the taunt event)
            fx.challenge(() => f.ground, f.rs, f.rs + (ult.range ?? 220) / SCALE);
            this.shake(0.45, 0.25);
          } else if (ult?.kind === 'overwind') {
            // Overwind: Bolt is the one who goes up (the 'bolt' burst event); she only ducks
          } else if (ult?.kind === 'hairs') {
            // Thousand Hairs: he somersaults over a burst of gold; the clones pop up around the enemy
            f.aim(clock, 0.9);
            fx.ring(() => f.ground, f.rs, f.rs + 6, 0xfcd34d, 0.5);
            fx.hairs(f.ground, 18);
          } else {
            fx.ring(() => f.ground, f.rs, f.rs + 7, 0xfde047, 0.5);
            fx.burst(f.pos, f.rs + 2.5, 0xfff3b0, 0.3);
          }
          break;
        }
        case 'taunt': {
          // Ironclad Challenge's taunt: Brakka throws a chain that wraps the enemy and holds for the taunt
          const f = this.fighters[e.side], foe = this.fighters[1 - e.side];
          const until = Math.min(e.t + e.duration, this.o.result.duration - 1e-6);
          const chest = new THREE.Vector3();
          fx.chain(() => chest.copy(f.pos).setY(f.pos.y + f.rs * 0.2), () => foe.pos, () => foe.rs, () => this.playNow < until && foe.deadAt === null && f.deadAt === null, () => { foe.hitAt = fx.clock; });
          break;
        }
        case 'grow': {
          // Growth: stone pushes up around him as he gets bigger. Landslide (the ult event that follows at the same
          // moment) has its own, bigger show.
          const nxt = ev[this.evIdx];
          if (!(nxt && nxt.kind === 'ult' && nxt.side === e.side && nxt.t === e.t)) {
            const f = this.fighters[e.side];
            fx.growth(() => f.ground, f.rs);
          }
          break;
        }
        case 'rock': {
          // Stonewall: the boulder drops in from above and lands hard
          const at = toWorld(new THREE.Vector3(), e.x, e.y, 0);
          const r = e.r / SCALE;
          this.rockDrops.set(`${Math.round(e.x)}:${Math.round(e.y)}`, clock);
          fx.after(ROCK_FALL, () => {
            fx.ring(() => at, r * 0.6, r + 3.5, 0xd6a76c, 0.4);
            fx.rubble(at, 8, r + 2.5);
            fx.dust(at, r + 1, 5);
            fx.cracks(at, Math.random() * 6.28, r + 2.5, 7, 1.1);
            this.shake(0.4, 0.2);
          });
          break;
        }
        case 'rockBlock':
          // something struck the boulder: chips fly off where it was hit
          fx.rubble(toWorld(V1, e.x, e.y, 1.2), 4, 3, 0.4);
          break;
        case 'rockGone': {
          const at = toWorld(new THREE.Vector3(), e.x, e.y, 0);
          this.rockDrops.delete(`${Math.round(e.x)}:${Math.round(e.y)}`);
          if (e.broke) {
            fx.rubble(V1.copy(at).setY(1), 12, 6, 0.8);
            fx.dust(at, 3, 5);
          } else fx.dust(at, 2.2, 3);
          break;
        }
        case 'swing': {
          // My Best Weapon: the weapon from the bag whips once around its owner, starting behind them
          this.anim(e.side, 'attack', true);
          const f = this.fighters[e.side], foe = this.fighters[1 - e.side];
          fx.swing(() => f.ground, f.rs, (e.reach ?? 0) / SCALE, Math.atan2(foe.ground.z - f.ground.z, foe.ground.x - f.ground.x) - Math.PI, 2 * Math.PI, e.weapon);
          break;
        }
        case 'dash': {
          const f = this.fighters[e.side];
          if (f.hasForm) {
            // Dragonborn's drive: she holds her dive along the line and leaves fire in the air behind her
            const until = e.t + e.dur;
            this.diveUntil[e.side] = until;
            fx.streak(toWorld(V1, e.x0, e.y0, 0), toWorld(V2, e.x1, e.y1, 0), 0xff8a3d, 2.6, 0.5);
            let next = 0;
            fx.loop((dt) => {
              if (this.playNow >= Math.min(until, this.diveUntil[e.side]) || f.deadAt !== null) return false;
              next -= dt;
              if (next <= 0) {
                next = 0.03;
                fx.chunks(V1.copy(f.ground).setY(1.5), 2, [0xffec82, 0xffa032, 0xf0501e], { speed: 6, life: 0.4, size: 0.9, up: 9 });
              }
              return true;
            });
          } else fx.streak(toWorld(V1, e.x0, e.y0, 0), toWorld(V2, e.x1, e.y1, 0), C1.set(SIDE_COLOR[e.side]).lerp(C2.set(0xffffff), 0.6).getHex());
          break;
        }
        case 'stun': {
          // the event names the caster; the other side is the one held
          const rig = this.fighters[1 - e.side].rig;
          if (rig) rig.stunUntil = Math.max(rig.stunUntil, e.t + e.duration);
          break;
        }
        case 'veil':
          this.fighters[e.side].veilUntil = e.t + e.duration;
          break;
        case 'orbital': {
          // a pillar of light that fades out: Hektor's orbital strike landing
          const at = toWorld(new THREE.Vector3(), e.x, e.y, 0);
          const r = e.r / SCALE;
          const mid = at.clone().setY(30);
          fx.run(0.4, (q) => this.batches.add('cyl', mid, null, 0.9 * r * (1 - 0.7 * q), 60, 0.9 * r * (1 - 0.7 * q), 0xff9678, 0.75 * (1 - q)));
          fx.burst(V1.copy(at).setY(1), r, 0xff5a3c, 0.4);
          fx.ring(() => at, r * 0.4, r * 1.5, 0xff8c6e, 0.4);
          fx.chunks(V1.copy(at).setY(0.8), 9, [0xffdcaa, 0xff5a32], { speed: 18, life: 0.5, size: 0.7, up: 16 });
          fx.scorch(at, r * 0.9, 2);
          this.shake(0.5, 0.25);
          break;
        }
        case 'beam':
          // the Doom Laser firing: a flare at each end of the line
          for (const at of [toWorld(new THREE.Vector3(), e.x0, e.y0, 1.9), toWorld(new THREE.Vector3(), e.x1, e.y1, 1.9)]) {
            fx.burst(at, 3.2, 0xff785a, 0.3);
            fx.chunks(at, 6, [0xffdcaa, 0xff5a32], { speed: 16, life: 0.4, size: 0.5 });
          }
          break;
        case 'mineGone': {
          const at = toWorld(new THREE.Vector3(), e.x, e.y, 0);
          if (e.look === 'tar') {
            if (e.how === 'boom') fx.chunks(V1.copy(at).setY(0.4), 8, [0x3c2818, 0x6b4423], { speed: 10, life: 0.5, size: 0.7, up: 9, lit: true });
          } else if (e.how === 'boom' || e.how === 'big') {
            // "big" is Big Boom setting every mine off at once
            fx.explosion(at, e.how === 'big' ? 7 : 5.5);
            this.shake(e.how === 'big' ? 0.5 : 0.3, 0.2);
          } else fx.smoke(at, 2, 3, undefined, 0.6); // swapped out for a newer one: it fizzles
          break;
        }
        case 'thrust': {
          // from Jinhou or from whichever of his clones stands there
          const from = toWorld(new THREE.Vector3(), e.x0, e.y0, 0), to = toWorld(new THREE.Vector3(), e.x1, e.y1, 0);
          let who = this.fighters[e.side], best = who.ground.distanceTo(from), clone = false;
          for (const c of this.clones.values()) {
            const d = c.ground.distanceTo(from);
            if (c.side === e.side && d < best) { who = c; best = d; clone = true; }
          }
          who.aim(clock, 0.36);
          who.rig?.play('thrust', clock);
          fx.staffThrust(from, to, clone ? 0.75 : 1.15);
          break;
        }
        case 'clone':
          fx.hairs(toWorld(V1, e.x, e.y, 0), e.temp ? 7 : 12);
          break;
        case 'cloneGone':
          fx.hairs(toWorld(V1, e.x, e.y, 0), e.broke ? 14 : 6);
          break;
        case 'buff': {
          const f = this.fighters[e.side], until = e.t + e.duration;
          fx.changes(() => f.ground, f.rs, () => this.playNow < Math.min(until, this.o.result.duration - 1e-6) && f.deadAt === null);
          break;
        }
        case 'bolt': {
          const at = toWorld(new THREE.Vector3(), e.x, e.y, 0), dog = this.dogs[e.side];
          const c = this.champs[e.side];
          if (e.what === 'fetch' || e.what === 'recall') dog?.play('bark', clock);
          else if (e.what === 'rattle') {
            if (!dog?.shown) break; // he is in pieces
            dog.play('shake', clock);
            fx.rattle(at, (c?.skills.find((k) => k.rattle)?.rattle?.radius ?? 130) / SCALE);
          } else if (e.what === 'burst') {
            fx.overwind(at, (c?.ult.kind === 'overwind' ? c.ult.radius : 150) / SCALE);
            this.shake(0.7, 0.3);
          } else if (e.what === 'part') {
            fx.brassSparks(at);
            this.anim(e.side, 'scoop');
          } else if (e.what === 'rebuilt') fx.brassSparks(at, true);
          else if (e.what === 'home') fx.ring(() => this.fighters[e.side].ground, this.fighters[e.side].rs + 2, this.fighters[e.side].rs, 0xfde68a, 0.35);
          break;
        }
        case 'fire':
          for (const k of e.cells) {
            const key = e.side * 10000 + k;
            if (this.fireSeen.has(key)) continue;
            this.fireSeen.add(key);
            this.fire.light(e.side, k);
            this.fireAt.push(((k % 24) + 0.5) * 25, (Math.floor(k / 24) + 0.5) * 25, e.side);
          }
          break;
        default:
          break;
      }
    }
  }

  /** A ranged champion's basic attack has no event: a new basic bolt of theirs in the next snapshot is the shot. */
  private watchShots(i: number) {
    if (i === this.lastSnap) return;
    this.lastSnap = i;
    const n: [number, number] = [0, 0];
    for (const q of this.o.result.snapshots[i].proj) if (q[3] === 0) n[q[2]]++;
    for (const side of [0, 1] as const) {
      if (n[side] > this.shots[side]) this.anim(side, 'attack', true);
      this.shots[side] = n[side];
    }
  }

  /**
   * Draws the fight at `elapsed` seconds of playback. deltaMs: real time since the last frame (0 while held still).
   * Called by BattleScene every frame it runs, also while the fight is paused or over (the winner celebrates).
   */
  frame(elapsed: number, deltaMs: number) {
    this.layout();
    const dt = Math.min(0.1, Math.max(0, deltaMs / 1000));
    const res = this.o.result;
    const snaps = res.snapshots;
    this.batches.begin();
    const t = Math.min(elapsed, res.duration);
    const i = Math.floor(t / TICK + 1e-6);
    if (i >= snaps.length - 1 || t >= res.duration) {
      const last = snaps[snaps.length - 1];
      this.show(last, last, 0, res.duration, dt);
      this.runEvents(res.duration);
    } else {
      this.watchShots(i);
      this.show(snaps[i], snaps[i + 1], (t - i * TICK) / TICK, t, dt);
      this.runEvents(t);
    }
    for (const tick of this.tickers) tick(this.fx.clock, dt);
    this.fx.update(dt);
    this.batches.end();

    // The finishing blow: the camera pushes in a little toward the two fighters for the last moments.
    if (this.slowAt === null && res.duration - t <= SLOWMO_SIM) this.slowAt = this.fx.clock;
    if (this.slowAt !== null) {
      const q = Math.min(1, (this.fx.clock - this.slowAt) / 0.3);
      const zoom = 1 + (SLOWMO_ZOOM - 1) * (1 - (1 - q) ** 2);
      const a = this.fighters[0].ground, b = this.fighters[1].ground;
      V2.set((a.x + b.x) / 2, CAM_LOOK.y, (a.z + b.z) / 2).lerp(CAM_LOOK, 0.5);
      this.look.lerp(V2, Math.min(1, dt / 0.15));
      this.placeCamera(zoom, this.look);
    } else this.placeCamera(1, CAM_LOOK);
    if (!this.lost) this.renderer.render(this.scene, this.camera);
  }

  /** The fight is over: the winner celebrates until the stage is cleared. */
  finish() {
    for (const side of [0, 1] as const) {
      const rig = this.fighters[side].rig;
      if (rig) rig.victory = this.o.result.winner === side;
    }
  }

  /** Draw calls and triangles of the last frame (for the test page and the budget check). */
  get stats() {
    return { calls: this.renderer.info.render.calls, triangles: this.renderer.info.render.triangles };
  }

  dispose() {
    this.fx.clear();
    for (const f of [...this.fighters, ...this.clones.values()]) f.dispose();
    this.clones.clear();
    for (const d of this.dogs) d?.dispose();
    this.batches.dispose();
    this.fire.dispose();
    this.runes.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.el.remove();
  }
}

export { WALL };
