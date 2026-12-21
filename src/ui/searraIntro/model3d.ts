/**
 * Searra's 3D model (or her dragon form) as a live Phaser image, for the arrival prototypes. It has a small renderer
 * of its own, so it can be animated every frame without borrowing the roster's (ui/champion3d.ts).
 * With 2D fights, or on a device that cannot draw 3D, the same picture is made from her portrait instead (below).
 * Null only if even the portrait is missing.
 */
import * as THREE from 'three';
import type Phaser from 'phaser';
import { canLoad, instance, loadPack } from '../../arena3d/assets';
import { ANIM, CHAMP_MODEL } from '../../arena3d/fighter';
import { Rig } from '../../arena3d/rig';
import { wakeRendering } from '../frameRate';
import { championSvg } from '../../art/championArt';
import { arena3dEnabled } from '../../arena3d/settings';

/** The lab's 2D switch: true or false overrides the player's fight view (2D fights get the 2D arrival). */
export const flatMode: { force: boolean | null } = { force: null };
let n = 0;
const flat = () => flatMode.force ?? !arena3dEnabled();

/**
 * The 2D version: her round portrait (or the dragon's) in a ring of fire, as the same kind of picture the 3D model
 * gives, so every arrival plays the same with either. It breathes, turns with `yaw` and lunges on a clip.
 */
async function portraitModel(scene: Phaser.Scene, form: 'human' | 'dragon', px: number): Promise<LiveModel | null> {
  // drawn larger than the roster's portraits: here she fills a third of the screen
  const svg = championSvg(form === 'dragon' ? 'searra_dragon' : 'searra', 640);
  if (!svg) return null;
  const art = new Image();
  art.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  try { await art.decode(); } catch { return null; }
  if (!scene.sys.isActive()) return null;
  const size = Math.min(1024, Math.round(px * 2));
  const key = `searra-intro-${++n}`;
  const tex = scene.textures.createCanvas(key, size, size)!;
  const image = scene.add.image(0, 0, key).setDisplaySize(px, px);
  const t0 = performance.now();
  let dead = false, hit = -9, big = false;
  const live: LiveModel = {
    image, yaw: 0, walk: 0,
    play: (clip) => { hit = (performance.now() - t0) / 1000; big = clip === 'roar' || clip === 'ult' || clip === 'cleave'; },
    destroy: () => {
      if (dead) return;
      dead = true;
      scene.events.off('update', draw);
      if (image.scene) image.destroy();
      if (scene.textures.exists(key)) scene.textures.remove(key);
    },
  };
  function draw() {
    if (dead || !image.scene) return void live.destroy();
    const t = (performance.now() - t0) / 1000, c = tex.context, mid = size / 2;
    // a clip: a quick swell and a tilt that settles
    const k = Math.max(0, 1 - (t - hit) / (big ? 0.85 : 0.45)), punch = Math.sin(k * Math.PI) * (big ? 0.16 : 0.09);
    const bob = Math.sin(t * (2.2 + live.walk * 7)) * size * (0.008 + live.walk * 0.02);
    const r = size * (form === 'dragon' ? 0.3 : 0.27) * (1 + punch + Math.sin(t * 2.2) * 0.012);
    c.clearRect(0, 0, size, size);
    c.save();
    c.translate(mid, mid + bob);
    // heat behind the portrait
    const glow = c.createRadialGradient(0, 0, r * 0.8, 0, 0, r * 1.55);
    glow.addColorStop(0, `rgba(251,146,60,${0.5 + punch * 2})`);
    glow.addColorStop(1, 'rgba(239,68,68,0)');
    c.fillStyle = glow;
    c.beginPath(); c.arc(0, 0, r * 1.55, 0, Math.PI * 2); c.fill();
    // a ring of flame tongues licking round it
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + t * 0.5, len = r * (0.16 + 0.1 * Math.sin(t * 5 + i * 1.9) + punch);
      c.save();
      c.rotate(a);
      c.fillStyle = i % 3 === 0 ? '#ffd84d' : i % 3 === 1 ? '#fb923c' : '#ef4444';
      c.beginPath(); c.moveTo(r * 0.98, -r * 0.13); c.lineTo(r * 1.02 + len, 0); c.lineTo(r * 0.98, r * 0.13); c.closePath(); c.fill();
      c.restore();
    }
    // the portrait, squeezed a little as it turns
    c.rotate(Math.sin(k * Math.PI * 2) * 0.07 * (big ? 1.6 : 1));
    c.scale(Math.max(0.2, Math.cos(live.yaw)), 1);
    c.save();
    c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.clip();
    c.drawImage(art, -r, -r, r * 2, r * 2);
    c.restore();
    c.lineWidth = size * 0.012;
    c.strokeStyle = '#ffd84d';
    c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.stroke();
    c.lineWidth = size * 0.005;
    c.strokeStyle = '#7c2d12';
    c.beginPath(); c.arc(0, 0, r * 1.035, 0, Math.PI * 2); c.stroke();
    c.restore();
    tex.refresh();
    wakeRendering();
  }
  scene.events.on('update', draw);
  scene.events.once('shutdown', () => live.destroy());
  draw();
  return live;
}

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


/** `px`: the square picture's size in game pixels (it is drawn at up to twice that for sharpness). */
export async function searraModel(scene: Phaser.Scene, form: 'human' | 'dragon', px = 420): Promise<LiveModel | null> {
  if (flat()) return portraitModel(scene, form, px);
  try {
    if (!canLoad()) return portraitModel(scene, form, px);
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
    if (!inst) { renderer.dispose(); return portraitModel(scene, form, px); }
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
    return portraitModel(scene, form, px);
  }
}
