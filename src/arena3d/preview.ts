import * as THREE from 'three';
import type { GearDef } from '../data/gear';
import { canLoad, instance, loadPack, tintMaterial } from './assets';
import { ANIM, CHAMP_MODEL, SIDE_COLOR } from './fighter';
import { dress, type Dressed } from './looks';
import { Rig } from './rig';

/**
 * A champion on its own, wearing what it is given: the Outfits screen's portrait and the pictures on its cards.
 * It draws on a canvas of its own with a clear background; the screen copies that picture where it needs it.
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
  async show(championId: string, gear: GearDef[], weapon = true): Promise<boolean> {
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
    return true;
  }

  private clear() {
    this.turn.clear();
    for (const m of this.mats) m.dispose();
    this.mats = [];
    this.rig = null;
    this.dressed = null;
  }

  /** Draws the champion at `clock` seconds, turned by `yaw` (0 faces the viewer a little to one side). */
  render(clock: number, yaw = 0) {
    this.turn.rotation.y = 0.5 + yaw;
    this.rig?.update(0, clock, clock, false);
    this.dressed?.move(clock);
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.token++;
    this.clear();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
