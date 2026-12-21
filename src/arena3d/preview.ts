import * as THREE from 'three';
import type { CosmeticDef } from '../data/cosmetics';
import type { GearDef } from '../data/gear';
import { canLoad, instance, loadPack, tintMaterial } from './assets';
import { ANIM, CHAMP_MODEL, SIDE_COLOR } from './fighter';
import { Batches } from './batch';
import { arenaById, dress, lightArena, makeRing, makeTrail3D, type Dressed } from './looks';
import { buildStage } from './stage';
import { Rig } from './rig';

/** The frame ring and trail a champion is shown with (the Cosmetics screen in 3D mode). */
export interface PreviewLooks { frame?: CosmeticDef; trail?: CosmeticDef }

/** A champion's body radius in the preview, in studs: what a fight gives the ring and the trail to size themselves by. */
const BODY = 2.7;
/** With a trail the champion walks a circle of this radius, at this many turns a second, so the trail has a path to follow. */
const WALK_R = 5.5, WALK_TURNS = 0.42;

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
  private token = 0;
  private batches: Batches | null = null;
  private ring: ReturnType<typeof makeRing> | null = null;
  private trail: ReturnType<typeof makeTrail3D> | null = null;
  private ground = new THREE.Vector3();
  private last: number | null = null;

  static async create(size = 360): Promise<Preview> {
    if (!canLoad()) throw new Error('this browser cannot unpack the models');
    await loadPack('champions');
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
   * `weapon` false leaves out the weapon that circles the champion in a fight (Brakka's sword, Pebble's boulder).
   */
  async show(championId: string, gear: GearDef[], weapon = true, looks: PreviewLooks = {}): Promise<boolean> {
    const token = ++this.token;
    const dressed = await dress(championId, gear);
    if (token !== this.token) return false;
    this.clear();
    const mats: [THREE.Material, THREE.Material] = [new THREE.MeshLambertMaterial({ vertexColors: true }), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })];
    const inst = instance(CHAMP_MODEL[championId] ?? '', { materials: mats, skin: dressed.opts.skin, skinKey: dressed.opts.skinKey, tint: { Ring: tintMaterial(SIDE_COLOR[0], true) } });
    if (!inst) return false;
    this.mats = mats;
    // the orbiting weapon is held out at the height of the champion's hand, as in a fight
    for (const g of ['Sword', 'Boulder']) if (inst.groups[g]) inst.groups[g].position.y += ANIM[championId]?.lift ?? 0;
    this.rig = Rig.from(inst, 1.7);
    dressed.opts.dress?.(inst, this.rig, mats);
    if (!weapon) for (const g of ['Sword', 'Boulder']) if (inst.groups[g]) inst.groups[g].visible = false;
    this.dressed = dressed;
    this.turn.add(inst.root);
    this.ring = looks.frame ? makeRing(looks.frame) : null;
    this.trail = looks.trail ? makeTrail3D(looks.trail) : null;
    if ((this.ring || this.trail) && !this.batches) {
      this.batches = new Batches();
      this.scene.add(this.batches.group);
    }
    this.camera.position.set(0, 10.5, 22.5);
    this.camera.lookAt(0, 3.6, 0);
    this.last = null;
    return true;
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
