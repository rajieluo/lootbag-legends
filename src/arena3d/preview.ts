import * as THREE from 'three';
import type { CosmeticDef } from '../data/cosmetics';
import type { GearDef } from '../data/gear';
import { canLoad, instance, loadChampions, tintMaterial } from './assets';
import { ANIM, CHAMP_MODEL, SIDE_COLOR, WEAPON_GROUP } from './fighter';
import { Batches } from './batch';
import { arenaById, dress, lightArena, makeRing, makeTrail3D, type Dressed } from './looks';
import { Dog } from './dog';
import { buildStage } from './stage';
import { Rig } from './rig';

/** The frame ring and trail a champion is shown with (the Cosmetics screen in 3D mode). */
export interface PreviewLooks {
  frame?: CosmeticDef;
  trail?: CosmeticDef;
  /** Shows the champion's other form (Searra's dragon) instead. */
  form?: boolean;
}

/** A champion's body radius in the preview, in studs: what a fight gives the ring and the trail to size themselves by. */
const BODY = 2.7;
/** Bolt sits this far to Tilly's side and in front of her, looking the way she does. */
const DOG_AT = new THREE.Vector3(2.5, 0, 1.3), DOG_LOOK = new THREE.Vector3(2.5, 0, 9);
/** Small champions are shown closer: the camera's field of view in degrees, 38 for everyone else. */
const FOV: Record<string, number> = { tilly: 31 };
/** With a trail the champion walks a circle of this radius, at this many turns a second, so the trail has a path to follow. */
const WALK_R = 5.5, WALK_TURNS = 0.42;

/**
 * How a champion holds its weapon while it stands in the preview: in a fight the weapon circles it, held straight out,
 * which is too long for a portrait. arm: how far the weapon arm (the right one) is raised forward, in radians. fist: the
 * middle of that hand, from the shoulder. grip: the middle of the weapon's handle, as modelled (it points along +X).
 * blade: where the weapon points, and flat: where its flat side faces, both in the champion's own frame. scale: the
 * weapon is modelled at its reach in a fight, which would run out of the picture, so it is drawn smaller here (along
 * each of its own axes, for a staff that is shortened but not thinned).
 */
interface Held { arm: number; fist: [number, number, number]; grip: [number, number, number]; blade: [number, number, number]; flat: [number, number, number]; scale: number | [number, number, number] }
const HELD: Record<string, Held> = {
  brakka: { arm: 0.5, fist: [0, -1.95, 1.15], grip: [4.7, 2.4, 0], blade: [-0.42, 0.88, 0.2], flat: [0, -0.2, 1], scale: 0.62 },
  // his staff shrinks to walking length (it is as long as he likes); it stands upright in his fist
  sage: { arm: 0.75, fist: [-0.14, -1.83, 0.08], grip: [3.2, 3.3, 5.3], blade: [1, 0.12, 0], flat: [0, 0.25, 1], scale: [0.9, 0.9, 0.25] },
};

/**
 * A champion on its own, wearing what it is given: the Outfits screen's portrait and the pictures on its cards.
 * It draws on a canvas of its own with a clear background; the screen copies that picture where it needs it.
 * It can also wear a frame ring and leave a trail, and draw an arena on its own (the Cosmetics screen).
 */
export class Preview {
  readonly canvas = document.createElement('canvas');
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(38, 1, 0.5, 200);
  private turn = new THREE.Group();
  private mats: THREE.Material[] = [];
  private rig: Rig | null = null;
  private dressed: Dressed | null = null;
  private dog: Dog | null = null;
  private token = 0;
  private batches: Batches | null = null;
  private ring: ReturnType<typeof makeRing> | null = null;
  private trail: ReturnType<typeof makeTrail3D> | null = null;
  private ground = new THREE.Vector3();
  private last: number | null = null;

  static async create(size = 360): Promise<Preview> {
    if (!canLoad()) throw new Error('this browser cannot unpack the models');
    await loadChampions();
    return new Preview(size);
  }

  private constructor(size: number) {
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true, stencil: false, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(size, size, false);
    this.renderer.setClearColor(0x000000, 0);
    const sun = new THREE.DirectionalLight(0xfff4e0, 2.2);
    sun.position.set(-6, 14, 12);
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8f9c, 2.1), sun, this.turn);
    this.camera.position.set(0, 10.5, 22.5);
    this.camera.lookAt(0, 3.6, 0);
  }

  /**
   * Puts a champion on the turntable wearing `gear`. False if it has no model, or another show() overtook this one.
   * `weapon` false leaves out the weapon that circles the champion in a fight (Brakka's sword, Pebble's boulder);
   * 'held' leaves it out only if the champion has no hand on it (HELD): Brakka keeps his sword, Pebble's boulder goes.
   */
  async show(championId: string, gear: GearDef[], weapon: boolean | 'held' = true, looks: PreviewLooks = {}): Promise<boolean> {
    const token = ++this.token;
    const dressed = await dress(championId, gear);
    if (token !== this.token) return false;
    this.clear();
    const mats: [THREE.Material, THREE.Material] = [new THREE.MeshLambertMaterial({ vertexColors: true }), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })];
    const form = looks.form ? ANIM[championId]?.form : undefined;
    const inst = instance(form?.model ?? CHAMP_MODEL[championId] ?? '', { materials: mats, skin: form ? dressed.opts.formSkin : dressed.opts.skin, skinKey: form ? dressed.opts.formSkinKey : dressed.opts.skinKey, tint: { Ring: tintMaterial(SIDE_COLOR[0], true) } });
    if (!inst) return false;
    this.mats = mats;
    // The orbiting weapon gets a holder, so a weapon from its gear goes where the champion's own was.
    const holder = new THREE.Group();
    for (const g of WEAPON_GROUP) if (inst.groups[g]) holder.add(inst.groups[g]);
    inst.root.add(holder);
    this.rig = Rig.from(inst, 1.7);
    const held = HELD[championId];
    holder.visible = weapon === 'held' ? !!held : weapon;
    if (holder.visible && held && this.rig) this.hold(holder, held, this.rig);
    (form ? dressed.opts.dressForm : dressed.opts.dress)?.(inst, this.rig, mats);
    this.dressed = dressed;
    this.turn.add(inst.root);
    this.dog = championId === 'tilly' ? Dog.create(this.turn, 0, dressed.opts.pet) : null;
    this.ring = looks.frame ? makeRing(looks.frame) : null;
    this.trail = looks.trail ? makeTrail3D(looks.trail) : null;
    if ((this.ring || this.trail) && !this.batches) {
      this.batches = new Batches();
      this.scene.add(this.batches.group);
    }
    this.camera.position.set(0, 10.5, 22.5);
    this.camera.lookAt(0, 3.6, 0);
    this.camera.fov = FOV[championId] ?? 38;
    this.camera.updateProjectionMatrix();
    this.lower(0);
    this.last = null;
    return true;
  }

  /** Moves the whole picture down by a share of its height, until the next show(): what was above its top edge comes into view. */
  lower(drop: number) {
    const { width, height } = this.canvas;
    if (drop) this.camera.setViewOffset(width, height, 0, -drop * height, width, height);
    else this.camera.clearViewOffset();
  }

  /** Puts the weapon in the champion's right hand: it hangs from the arm, so it moves with the hand. */
  private hold(holder: THREE.Group, h: Held, rig: Rig) {
    const x = new THREE.Vector3(...h.blade).normalize();
    const z = x.clone().cross(new THREE.Vector3(...h.flat)).normalize();
    holder.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, z.clone().cross(x), z));
    // blade and flat are given as seen on the champion: take the arm's own turn back out
    holder.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), h.arm));
    if (typeof h.scale === 'number') holder.scale.setScalar(h.scale);
    else holder.scale.set(...h.scale);
    holder.position.set(...h.fist).sub(new THREE.Vector3(...h.grip).multiply(holder.scale).applyQuaternion(holder.quaternion));
    rig.groups.ArmR.add(holder);
    rig.carry = h.arm;
  }

  /**
   * Draws an arena on its own, seen from above its near side, by a cosmetic floor's arena id. False if that arena
   * has no 3D model. The champion on the turntable is not shown; the next show() brings one back.
   */
  async arena(id: string): Promise<boolean> {
    const token = ++this.token;
    const def = await arenaById(id);
    if (!def || token !== this.token) return false;
    const scene = new THREE.Scene();
    const stage = await buildStage(scene, def);
    if (token !== this.token) return false;
    lightArena(scene, stage, id);
    const cam = new THREE.PerspectiveCamera(46, 1, 1, 1200);
    cam.position.set(0, 74, 62);
    cam.lookAt(0, 0, 3);
    this.renderer.render(scene, cam);
    return true;
  }

  private clear() {
    this.turn.clear();
    this.dog = null;
    for (const m of this.mats) m.dispose();
    this.mats = [];
    this.rig = null;
    this.dressed = null;
    this.ring = this.trail = null;
    this.turn.position.set(0, 0, 0);
    if (this.batches) {
      this.batches.begin();
      this.batches.end();
    }
  }

  /** Draws the champion at `clock` seconds, turned by `yaw` (0 faces the viewer a little to one side). */
  render(clock: number, yaw = 0) {
    this.step(clock, yaw);
    this.renderer.render(this.scene, this.camera);
  }

  /**
   * Moves everything to `clock` without drawing. A trail is made of where the champion has been, so a still picture
   * of one is taken after stepping through the moments before it.
   */
  step(clock: number, yaw = 0) {
    const dt = this.last === null ? 0 : Math.max(0, clock - this.last);
    this.last = clock;
    let speed = 0;
    if (this.trail) {
      // walking a circle, facing the way it goes
      const a = clock * WALK_TURNS * Math.PI * 2;
      this.ground.set(Math.sin(a) * WALK_R, 0, Math.cos(a) * WALK_R * 0.8);
      this.turn.position.copy(this.ground);
      this.turn.rotation.y = a + Math.PI / 2;
      speed = WALK_R * WALK_TURNS * Math.PI * 2;
      // the camera walks along, a little further back than the turntable's, so the trail behind stays in the picture
      this.camera.position.set(this.ground.x, 14, this.ground.z + 29);
      this.camera.lookAt(this.ground.x, 2.6, this.ground.z);
    } else {
      this.ground.set(0, 0, 0);
      this.turn.rotation.y = 0.5 + yaw;
    }
    this.rig?.update(speed, clock, clock, false);
    this.dressed?.move(clock);
    this.dog?.update(DOG_AT, 0, DOG_LOOK, clock, dt, true);
    if (this.batches) {
      this.batches.begin();
      this.ring?.(this.batches, this.ground, BODY, clock, false);
      this.trail?.(this.batches, this.ground, BODY, speed, clock, dt, false);
      this.batches.end();
    }
  }

  dispose() {
    this.token++;
    this.clear();
    this.batches?.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
