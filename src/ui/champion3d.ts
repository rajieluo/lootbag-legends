/**
 * 3D champions outside a fight (Roger, Dec 21): with the 3D arena on, the character select screen shows each
 * champion as its 3D model, wearing its outfit, where the round portrait was. One small renderer is shared by every
 * screen that asks (arena3d/preview.ts, loaded on first use); it draws pictures that are copied into Phaser
 * textures, so nothing here keeps the game loop awake once a picture is made.
 *
 * A champion without a model, or a device that cannot draw 3D, simply keeps its portrait.
 * Brakka holds his sword in his hand here; Pebble's boulder, which circles him in a fight, is left out (Roger, Dec 21).
 * Each one stands at the bottom of its ring; a tall one lower still, its feet cut off, so its head stays inside (Roger, Dec 21; ui/portraitFit.ts).
 */
import type Phaser from 'phaser';
import type { Preview } from '../arena3d/preview';
import type { GearDef } from '../data/gear';
import { wakeRendering } from './frameRate';
import { discIn, portraitDrop } from './portraitFit';

const SIZE = 360;
const HERO_KEY = 'champion3d-hero';
/** Picture size against the portrait's: the roster's, and the big one's (a little smaller: the name sits right beside it). */
const STILL_SCALE = 1.5, HERO_SCALE = 1.34;
/** How far the picture's middle sits above the portrait's, as a share of the portrait's size. */
const LIFT = 0.1;

let preview: Promise<Preview | null> | null = null;
const renderer = () => (preview ??= import('../arena3d/preview').then((m) => m.Preview.create(SIZE)).catch(() => null));
/** What the renderer holds right now (it shows one champion at a time). */
let showing = '';
let jobs: Promise<void> = Promise.resolve();
/** Runs one piece of work on the renderer after everything already asked of it. */
export function previewJob(fn: (p: Preview) => Promise<void>) {
  // Whatever this draws, the renderer no longer holds the menu's champion.
  job(async (p) => { showing = ''; await fn(p); });
}
function job(fn: (p: Preview) => Promise<void>) {
  jobs = jobs.then(async () => {
    const p = await renderer();
    if (p) await fn(p);
  }).catch(() => { /* a picture that fails is just missing: the portrait stays */ });
}

const lookKey = (championId: string, gear: GearDef[]) => `${championId}|${gear.map((g) => g.id).sort().join(',')}`;

const FIT_N = 90;
let fitCtx: CanvasRenderingContext2D | null = null;
/** Lowers the champion the renderer holds so that it fits a portrait, looked at from each of `yaws`. */
function fit(p: Preview, scale: number, yaws: number[]) {
  if (!fitCtx) {
    const c = document.createElement('canvas');
    c.width = c.height = FIT_N;
    fitCtx = c.getContext('2d', { willReadFrequently: true })!;
  }
  let drop = 0;
  for (const yaw of yaws) {
    p.render(0, yaw);
    fitCtx.clearRect(0, 0, FIT_N, FIT_N);
    fitCtx.drawImage(p.canvas, 0, 0, FIT_N, FIT_N);
    drop = Math.max(drop, portraitDrop(fitCtx.getImageData(0, 0, FIT_N, FIT_N).data, FIT_N, discIn(scale, LIFT)));
  }
  p.lower(drop);
}

/** Copies the renderer's picture, cut off along the lower rim of the disc it will stand in. */
function copy(p: Preview, tex: Phaser.Textures.CanvasTexture, size: number, scale: number) {
  const { cx, cy, r } = discIn(scale, LIFT), ctx = tex.context;
  ctx.clearRect(0, 0, size, size);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, size, (cy + r * 0.36) * size); // from here up, wings and weapons may reach past the rim
  ctx.arc(cx * size, cy * size, r * size, 0, Math.PI * 2);
  ctx.clip();
  ctx.drawImage(p.canvas, 0, 0, size, size);
  ctx.restore();
  tex.refresh();
}

/** Puts a 3D picture into a portrait's container in place of the flat art, on a dark disc of the portrait's size. */
function swap(scene: Phaser.Scene, root: Phaser.GameObjects.Container, d: number, key: string, scale: number): Phaser.GameObjects.Image {
  for (const o of root.list) (o as Phaser.GameObjects.Image).setVisible(false);
  root.setData('hide2d', true);
  const disc = scene.add.graphics();
  disc.fillStyle(0x2a2256, 1).fillCircle(0, 0, d / 2);
  disc.fillStyle(0x3b3174, 1).fillEllipse(0, d * 0.35, d * 0.56, d * 0.2);
  // Larger than the disc: the model stands in it and its weapon may reach a little past the rim.
  const im = scene.add.image(0, -d * LIFT, key).setDisplaySize(d * scale, d * scale);
  root.add([disc, im]);
  wakeRendering();
  return im;
}

/**
 * A still 3D picture of a champion in place of a small portrait (the roster). Made once for each champion and
 * outfit and kept. `root` is the portrait's container (ui/championView.ts champIcon).
 */
export function champion3dStill(scene: Phaser.Scene, root: Phaser.GameObjects.Container, d: number, championId: string, gear: GearDef[]) {
  const look = lookKey(championId, gear), key = `champion3d-${look}`;
  if (scene.textures.exists(key)) return void swap(scene, root, d, key, STILL_SCALE);
  job(async (p) => {
    if (!scene.textures.exists(key)) {
      showing = '';
      if (!(await p.show(championId, gear, 'held'))) return;
      showing = look;
      fit(p, STILL_SCALE, [0]);
      p.render(0, 0);
      copy(p, scene.textures.createCanvas(key, SIZE / 2, SIZE / 2)!, SIZE / 2, STILL_SCALE);
    }
    if (root.scene && scene.sys.isActive()) swap(scene, root, d, key, STILL_SCALE);
  });
}

let heroTurn = 0;
/** The big picture turns: it is fitted from the front, back and sides, so it doesn't move up or down on the way. */
const HERO_YAWS = [0, 1, 2, 3].map((i) => (i * Math.PI) / 2);
/**
 * The picked champion in place of the big portrait: it turns once round, slowly, then stands. Picking another
 * champion (another call) takes the renderer over.
 */
export function champion3dHero(scene: Phaser.Scene, root: Phaser.GameObjects.Container, d: number, championId: string, gear: GearDef[]) {
  const look = lookKey(championId, gear), turnId = ++heroTurn;
  job(async (p) => {
    if (turnId !== heroTurn || !root.scene || !scene.sys.isActive()) return;
    showing = '';
    if (!(await p.show(championId, gear, 'held'))) return;
    showing = look;
    if (turnId !== heroTurn || !root.scene || !scene.sys.isActive()) return;
    if (!scene.textures.exists(HERO_KEY)) scene.textures.createCanvas(HERO_KEY, SIZE, SIZE);
    const tex = scene.textures.get(HERO_KEY) as Phaser.Textures.CanvasTexture;
    const t0 = performance.now();
    const draw = (yaw: number) => {
      // Another picture may have borrowed the renderer since: then this one stays as it last was.
      if (showing !== look || turnId !== heroTurn) return;
      p.render((performance.now() - t0) / 1000, yaw);
      copy(p, tex, SIZE, HERO_SCALE);
    };
    fit(p, HERO_SCALE, HERO_YAWS);
    draw(0);
    swap(scene, root, d, HERO_KEY, HERO_SCALE);
    const turn = { t: 0 };
    const spin = scene.tweens.add({ targets: turn, t: 1, duration: 6000, ease: 'Sine.easeInOut', onUpdate: () => draw(turn.t * Math.PI * 2) });
    root.once('destroy', () => spin.stop());
  });
}
