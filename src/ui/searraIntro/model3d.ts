/**
 * Searra's 3D model (or her dragon form) as a live Phaser image, for the arrival prototypes. It has a small renderer
 * of its own, so it can be animated every frame without borrowing the roster's (ui/champion3d.ts).
 * Null on a device that cannot draw 3D: the caller falls back to the portrait (ui/championView.ts champIcon;
 * `setArt('searra_dragon')` is the dragon).
 */
import * as THREE from 'three';
import type Phaser from 'phaser';
import { canLoad, instance, loadPack } from '../../arena3d/assets';
import { ANIM, CHAMP_MODEL } from '../../arena3d/fighter';
import { Rig } from '../../arena3d/rig';
import { wakeRendering } from '../frameRate';

export interface LiveModel {
  /** Add it to the scene's display list or a container; position, scale, tint and alpha it like any image. */
  image: Phaser.GameObjects.Image;
  /** Human clips: 'claw', 'hurl', 'wave', 'ult', 'cast', 'hit'. Dragon clips: 'roar', 'swipe', 'bite', 'cleave', 'gape'. */
  play(clip: string): void;
  /** Turn about the vertical axis, radians (0 faces the viewer, a little to one side). */
  yaw: number;
  /** Walk cycle strength, 0 (idle breathing) to 1. */
  walk: number;
  destroy(): void;
}

let n = 0;

/** `px`: the square picture's size in game pixels (it is drawn at up to twice that for sharpness). */
export async function searraModel(scene: Phaser.Scene, form: 'human' | 'dragon', px = 420): Promise<LiveModel | null> {
  try {
    if (!canLoad()) return null;
    await loadPack('champions');
    const size = Math.min(1024, Math.round(px * 2));
    const canvas = document.createElement('canvas');
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, stencil: false, preserveDrawingBuffer: true });
    renderer.setPixelRatio(1);
    renderer.setSize(size, size, false);
    renderer.setClearColor(0x000000, 0);
    const world = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.5, 200);
    const dragon = form === 'dragon';
    // the dragon is a long four-legged body: the camera stands farther back
    camera.position.set(0, dragon ? 12 : 10.5, dragon ? 40 : 22.5);
    camera.lookAt(0, dragon ? 4.2 : 3.6, 0);
    const sun = new THREE.DirectionalLight(0xfff4e0, 2.2);
    sun.position.set(-6, 14, 12);
    const turn = new THREE.Group();
    world.add(new THREE.HemisphereLight(0xffffff, 0x8a8f9c, 2.1), sun, turn);
    const mats: [THREE.Material, THREE.Material] = [new THREE.MeshLambertMaterial({ vertexColors: true }), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })];
    const anim = ANIM.searra;
    const inst = instance(dragon ? anim.form!.model : CHAMP_MODEL.searra, { materials: mats });
    if (!inst) { renderer.dispose(); return null; }
    // the side ring under a fighter's feet belongs to fights
    if (inst.groups.Ring) inst.groups.Ring.visible = false;
    const rig = Rig.from(inst, 1.7);
    if (rig && dragon) { rig.attackClip = anim.form!.clip; }
    else if (rig) rig.attackClip = anim.clip ?? 'attack';
    turn.add(inst.root);

    const key = `searra-intro-${++n}`;
    const tex = scene.textures.createCanvas(key, size, size)!;
    const image = scene.add.image(0, 0, key).setDisplaySize(px, px);
    const t0 = performance.now();
    let dead = false;
    const live: LiveModel = {
      image, yaw: 0, walk: 0,
      play: (clip) => rig?.play(clip, (performance.now() - t0) / 1000),
      destroy: () => {
        if (dead) return;
        dead = true;
        scene.events.off('update', draw);
        if (image.scene) image.destroy();
        if (scene.textures.exists(key)) scene.textures.remove(key);
        for (const m of mats) m.dispose();
        renderer.dispose();
        renderer.forceContextLoss();
      },
    };
    function draw() {
      if (dead || !image.scene) return void live.destroy();
      const clock = (performance.now() - t0) / 1000;
      turn.rotation.y = 0.5 + live.yaw;
      rig?.update(live.walk * 150, clock, clock, false);
      renderer.render(world, camera);
      tex.context.clearRect(0, 0, size, size);
      tex.context.drawImage(canvas, 0, 0);
      tex.refresh();
      wakeRendering();
    }
    scene.events.on('update', draw);
    scene.events.once('shutdown', () => live.destroy());
    draw();
    return live;
  } catch {
    return null;
  }
}
