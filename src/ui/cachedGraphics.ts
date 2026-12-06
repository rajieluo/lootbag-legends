import Phaser from 'phaser';

/**
 * A Graphics layer that is painted into an image only when what it shows changes.
 *
 * Phaser's WebGL renderer re-traces every shape of a live Graphics on every frame (rounded corners and
 * circles are re-triangulated each time), even when nothing changed. On the fight screen the HP bars and
 * skill tiles alone were most of the per-frame drawing work, 60 times a second. This paints the same
 * commands onto a canvas texture once per change, and the frame just draws that one image.
 *
 * Draw with the same absolute screen coordinates as before; only the box (x, y, w, h) is kept.
 * `key` names the canvas texture; reuse the same key when the scene is rebuilt (it is kept and repainted).
 */
export class CachedGraphics {
  readonly image: Phaser.GameObjects.Image;
  private readonly g: Phaser.GameObjects.Graphics;
  private shown: string | undefined;

  constructor(scene: Phaser.Scene, private readonly key: string, private x: number, private y: number, private w: number, private h: number) {
    this.g = scene.make.graphics({}, false);
    const old = scene.textures.exists(key) ? scene.textures.get(key) : undefined;
    if (old && (old.source[0].width !== w || old.source[0].height !== h)) scene.textures.remove(key);
    if (!scene.textures.exists(key)) scene.textures.createCanvas(key, w, h);
    this.image = scene.add.image(x, y, key).setOrigin(0);
    scene.events.once('shutdown', () => this.g.destroy());
  }

  /** Repaint with `paint` unless `state` is the same as last time. */
  draw(state: string, paint: (g: Phaser.GameObjects.Graphics) => void) {
    if (state === this.shown) return;
    this.shown = state;
    const scene = this.image.scene;
    if (!scene) return;
    const tex = scene.textures.get(this.key) as Phaser.Textures.CanvasTexture;
    tex.context.clearRect(0, 0, this.w, this.h);
    this.g.clear().translateCanvas(-this.x, -this.y);
    paint(this.g);
    this.g.generateTexture(this.key, this.w, this.h);
  }
}

const baked = new Set<string>();

/**
 * A texture painted once from Graphics commands and shared by everything that looks the same (button
 * backgrounds, tile frames). Draw around (0, 0) to (w, h).
 */
export function bakedTexture(scene: Phaser.Scene, key: string, w: number, h: number, paint: (g: Phaser.GameObjects.Graphics) => void): string {
  if (baked.has(key) && scene.textures.exists(key)) return key;
  const g = scene.make.graphics({}, false);
  paint(g);
  if (scene.textures.exists(key)) scene.textures.remove(key);
  g.generateTexture(key, w, h);
  g.destroy();
  baked.add(key);
  return key;
}

/** How many live images use each frozen texture; a texture is dropped once nothing uses it. */
const frozenRefs = new Map<string, number>();

/**
 * Swap an already-drawn, unchanging Graphics for an image of it, in the same place in its container or
 * the scene. `left, top, w, h` is the box (in the Graphics' own coordinates) its shapes fit in. Identical
 * looks share one texture, so rebuilding the same screen reuses them; unused ones are freed.
 */
export function freezeGraphics(g: Phaser.GameObjects.Graphics, left: number, top: number, w: number, h: number): Phaser.GameObjects.Image {
  const scene = g.scene;
  w = Math.ceil(w);
  h = Math.ceil(h);
  const key = `gfx:${w}x${h}:${left},${top}:${g.alpha}:${g.commandBuffer.join(',')}`;
  if (!scene.textures.exists(key)) {
    const tex = scene.textures.createCanvas(key, w, h)!;
    const cam = (Phaser.GameObjects.Graphics as unknown as { TargetCamera: Phaser.Cameras.Scene2D.Camera }).TargetCamera;
    cam.setScene(scene);
    cam.setViewport(0, 0, w, h);
    cam.scrollX = g.x + left;
    cam.scrollY = g.y + top;
    (g as unknown as { renderCanvas: (...a: unknown[]) => void }).renderCanvas(scene.sys.game.renderer, g, cam, null, tex.context, false);
    tex.refresh();
  }
  const img = scene.add.image(g.x + left, g.y + top, key).setOrigin(0).setDepth(g.depth).setVisible(g.visible);
  frozenRefs.set(key, (frozenRefs.get(key) ?? 0) + 1);
  const textures = scene.textures;
  img.once('destroy', () => {
    frozenRefs.set(key, (frozenRefs.get(key) ?? 1) - 1);
    // Wait until the current rebuild is done: a screen that redraws itself reuses most of its textures.
    queueMicrotask(() => {
      if ((frozenRefs.get(key) ?? 0) > 0) return;
      frozenRefs.delete(key);
      if (textures.exists(key)) textures.remove(key);
    });
  });
  const parent = g.parentContainer;
  if (parent) {
    parent.addAt(img, parent.getIndex(g));
  } else {
    scene.children.moveBelow(img as unknown as Phaser.GameObjects.GameObject, g as unknown as Phaser.GameObjects.GameObject);
  }
  g.destroy();
  return img;
}

/** The box a Graphics' shapes cover in its own coordinates, or null if it uses transforms we don't follow. */
export function graphicsBounds(g: Phaser.GameObjects.Graphics): { left: number; top: number; w: number; h: number } | null {
  const b = g.commandBuffer as number[];
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, line = 0;
  const add = (x: number, y: number, r = 0) => {
    x0 = Math.min(x0, x - r); y0 = Math.min(y0, y - r);
    x1 = Math.max(x1, x + r); y1 = Math.max(y1, y + r);
  };
  for (let i = 0; i < b.length; i++) {
    switch (b[i]) {
      case 0: add(b[i + 1], b[i + 2], b[i + 3]); i += 7; break; // ARC x y r start end anticlockwise overshoot
      case 1: case 2: case 8: case 9: break; // BEGIN/CLOSE/FILL/STROKE path
      case 3: add(b[i + 1], b[i + 2]); add(b[i + 1] + b[i + 3], b[i + 2] + b[i + 4]); i += 4; break; // FILL_RECT
      case 4: case 5: add(b[i + 1], b[i + 2]); i += 2; break; // LINE_TO / MOVE_TO
      case 6: line = Math.max(line, b[i + 1]); i += 3; break; // LINE_STYLE width color alpha
      case 7: i += 2; break; // FILL_STYLE
      case 10: case 11: add(b[i + 1], b[i + 2]); add(b[i + 3], b[i + 4]); add(b[i + 5], b[i + 6]); i += 6; break; // triangles
      default: return null; // transforms, gradients, fx paths
    }
  }
  if (x0 === Infinity) return null;
  const pad = line / 2 + 2;
  return { left: Math.floor(x0 - pad), top: Math.floor(y0 - pad), w: Math.ceil(x1 - x0 + pad * 2) + 2, h: Math.ceil(y1 - y0 + pad * 2) + 2 };
}

/**
 * Freeze every plain Graphics under `root` (a container or its children) into images. Only for screens
 * that rebuild their objects when anything changes, so no Graphics there is redrawn in place.
 */
export function freezeStaticGraphics(root: Phaser.GameObjects.Container) {
  const found: Phaser.GameObjects.Graphics[] = [];
  const walk = (o: Phaser.GameObjects.GameObject) => {
    if (o instanceof Phaser.GameObjects.Graphics) found.push(o);
    else if (o instanceof Phaser.GameObjects.Container) o.list.forEach(walk);
  };
  walk(root);
  for (const g of found) {
    if (g.rotation !== 0 || g.scaleX !== 1 || g.scaleY !== 1 || g.mask) continue;
    const box = graphicsBounds(g);
    if (box && box.w * box.h <= 1024 * 1024) freezeGraphics(g, box.left, box.top, box.w, box.h);
  }
}
