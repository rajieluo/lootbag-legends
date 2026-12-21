/**
 * 3D champions outside a fight (Roger, Dec 21): with the 3D arena on, the character select screen shows each
 * champion as its 3D model, wearing its outfit, where the round portrait was. One small renderer is shared by every
 * screen that asks (arena3d/preview.ts, loaded on first use); it draws pictures that are copied into Phaser
 * textures, so nothing here keeps the game loop awake once a picture is made.
 *
 * A champion without a model, or a device that cannot draw 3D, simply keeps its portrait.
 * Brakka holds his sword in his hand here; Pebble's boulder, which circles him in a fight, is left out (Roger, Dec 21).
 */
import type Phaser from 'phaser';
import type { Preview } from '../arena3d/preview';
import type { GearDef } from '../data/gear';
import { wakeRendering } from './frameRate';

const SIZE = 360;
const HERO_KEY = 'champion3d-hero';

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

/** Puts a 3D picture into a portrait's container in place of the flat art, on a dark disc of the portrait's size. */
function swap(scene: Phaser.Scene, root: Phaser.GameObjects.Container, d: number, key: string, scale = 1.5): Phaser.GameObjects.Image {
  for (const o of root.list) (o as Phaser.GameObjects.Image).setVisible(false);
  root.setData('hide2d', true);
  const disc = scene.add.graphics();
  disc.fillStyle(0x2a2256, 1).fillCircle(0, 0, d / 2);
  disc.fillStyle(0x3b3174, 1).fillEllipse(0, d * 0.3, d * 0.7, d * 0.22);
  // Larger than the disc: the model stands in it and its weapon may reach a little past the rim.
  const im = scene.add.image(0, -d * 0.1, key).setDisplaySize(d * scale, d * scale);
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
  if (scene.textures.exists(key)) return void swap(scene, root, d, key);
  job(async (p) => {
    if (!scene.textures.exists(key)) {
      showing = '';
      if (!(await p.show(championId, gear, 'held'))) return;
      showing = look;
      p.render(0, 0);
      const tex = scene.textures.createCanvas(key, SIZE / 2, SIZE / 2)!;
      tex.context.drawImage(p.canvas, 0, 0, SIZE / 2, SIZE / 2);
      tex.refresh();
    }
    if (root.scene && scene.sys.isActive()) swap(scene, root, d, key);
  });
}

let heroTurn = 0;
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
      tex.context.clearRect(0, 0, SIZE, SIZE);
      tex.context.drawImage(p.canvas, 0, 0, SIZE, SIZE);
      tex.refresh();
    };
    draw(0);
    swap(scene, root, d, HERO_KEY, 1.34); // a little smaller than the roster's: the name sits right beside it
    const turn = { t: 0 };
    const spin = scene.tweens.add({ targets: turn, t: 1, duration: 6000, ease: 'Sine.easeInOut', onUpdate: () => draw(turn.t * Math.PI * 2) });
    root.once('destroy', () => spin.stop());
  });
}
