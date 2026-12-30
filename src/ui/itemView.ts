import Phaser from 'phaser';
import { copiesOf, getDef } from '../data';
import { shapeCells, shapeOf, size, type Cell, type Rot } from '../game/grid';
import { C, RARITY_COLOR, RARITY_FILL, text } from './theme';
import { artKey } from './artTextures';
import { bakedTexture } from './cachedGraphics';

/** The item's placeholder art, scaled to its cells and turned with the item; null if not loaded (use the emoji). */
function artImage(scene: Phaser.Scene, defId: string, rot: Rot, cell: number, pw: number, ph: number) {
  if (!scene.textures.exists(artKey(defId))) return null;
  const { w, h } = size(defId, 0);
  return scene.add.image(pw / 2, ph / 2, artKey(defId)).setDisplaySize(w * cell, h * cell).setRotation((rot * Math.PI) / 2);
}

/** Draws an item (or bag) as a flat 2D tile, top-left at (0,0), sized in cells. */
export function drawItem(scene: Phaser.Scene, defId: string, rot: Rot, cell: number, opts: { badge?: string } = {}): Phaser.GameObjects.Container {
  const def = getDef(defId);
  const { w, h } = size(defId, rot);
  const pw = w * cell;
  const ph = h * cell;
  const c = scene.add.container(0, 0);
  const pad = Math.max(2, cell * 0.06);
  // The tile itself is painted once per item/turn/size into a shared texture: a live Graphics is
  // re-traced every frame, and a full shop screen had dozens of them.
  const tile = (paint: (g: Phaser.GameObjects.Graphics) => void, layer = 'item-tile') =>
    scene.add.image(0, 0, bakedTexture(scene, `${layer}:${defId}:${rot}:${cell.toFixed(2)}`, Math.ceil(pw), Math.ceil(ph), paint)).setOrigin(0);
  if (def.kind === 'bag') {
    c.add(tile((g) => {
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          g.fillStyle(def.price === 0 ? C.leather : C.leatherDark, 1);
          g.fillRoundedRect(x * cell + 1, y * cell + 1, cell - 2, cell - 2, cell * 0.12);
          g.lineStyle(Math.max(1, cell * 0.03), C.leatherLine, 0.8);
          g.strokeRoundedRect(x * cell + 1, y * cell + 1, cell - 2, cell - 2, cell * 0.12);
        }
    }));
    if (def.price !== 0) {
      const t = text(scene, pw - pad * 2, ph - pad * 2, def.icon, cell * 0.28).setOrigin(1, 1).setAlpha(0.8);
      c.add(t);
    }
  } else if (shapeOf(defId)) {
    // Irregular shape: fill each cell, then outline only the outer edges so it reads as one piece.
    const cells = shapeCells(defId, rot);
    c.add(tile((g) => {
      g.fillStyle(RARITY_FILL[def.rarity], 1);
      for (const [x, y] of cells) g.fillRect(x * cell + pad, y * cell + pad, cell - pad * 2, cell - pad * 2);
      // Bridge the gaps between neighbouring cells.
      const has = new Set(cells.map(([x, y]) => `${x},${y}`));
      for (const [x, y] of cells) {
        if (has.has(`${x + 1},${y}`)) g.fillRect((x + 1) * cell - pad, y * cell + pad, pad * 2, cell - pad * 2);
        if (has.has(`${x},${y + 1}`)) g.fillRect(x * cell + pad, (y + 1) * cell - pad, cell - pad * 2, pad * 2);
        if (has.has(`${x + 1},${y}`) && has.has(`${x},${y + 1}`) && has.has(`${x + 1},${y + 1}`)) g.fillRect((x + 1) * cell - pad, (y + 1) * cell - pad, pad * 2, pad * 2);
      }
      outlineCells(g, cells, cell, pad, Math.max(2, cell * 0.05), RARITY_COLOR[def.rarity]);
    }));
    // Icon on the cell nearest the middle of the shape.
    const mx = cells.reduce((s, q) => s + q[0], 0) / cells.length, my = cells.reduce((s, q) => s + q[1], 0) / cells.length;
    const [ix, iy] = [...cells].sort((a, b) => Math.hypot(a[0] - mx, a[1] - my) - Math.hypot(b[0] - mx, b[1] - my))[0];
    c.add(artImage(scene, defId, rot, cell, pw, ph) ?? text(scene, (ix + 0.5) * cell, (iy + 0.5) * cell, def.icon, cell * 0.7).setOrigin(0.5));
    c.setData('cells', cells);
  } else {
    c.add(tile((g) => {
      g.fillStyle(RARITY_FILL[def.rarity], 1);
      g.fillRoundedRect(pad, pad, pw - pad * 2, ph - pad * 2, cell * 0.16);
      g.lineStyle(Math.max(2, cell * 0.05), RARITY_COLOR[def.rarity], 1);
      g.strokeRoundedRect(pad, pad, pw - pad * 2, ph - pad * 2, cell * 0.16);
    }));
    const icon = artImage(scene, defId, rot, cell, pw, ph) ?? text(scene, pw / 2, ph / 2, def.icon, Math.min(pw, ph) * 0.55).setOrigin(0.5);
    c.add(icon);
    if (opts.badge) c.add(text(scene, pw - pad, pad, opts.badge, cell * 0.3).setOrigin(1, 0));
  }
  if (copiesOf(defId) > 1) {
    // Stacked (data/stacks.ts): a second gold outline and a ×2 tag on the item's lowest, rightmost cell.
    const cells = shapeCells(defId, rot);
    c.add(tile((g) => outlineCells(g, cells, cell, pad * 2.2, Math.max(2, cell * 0.04), C.gold), 'stack-ring'));
    const [bx, by] = [...cells].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0];
    const tag = text(scene, (bx + 1) * cell - pad, (by + 1) * cell - pad, `×${copiesOf(defId)}`, Math.max(9, cell * 0.28), '#1c1829', { fontStyle: 'bold', backgroundColor: '#fbbf24', padding: { x: Math.max(2, cell * 0.06), y: 1 } }).setOrigin(1, 1);
    c.add(tag);
  }
  // No setSize: containers with a size get a centred input origin, which breaks top-left hit areas.
  c.setData('pw', pw).setData('ph', ph);
  return c;
}

/** Strokes the outer border of a set of cells (edges with no neighbouring cell), inset by `pad`. */
export function outlineCells(g: Phaser.GameObjects.Graphics, cells: Cell[], cell: number, pad: number, width: number, color: number, ox = 0, oy = 0) {
  const has = new Set(cells.map(([x, y]) => `${x},${y}`));
  g.lineStyle(width, color, 1);
  for (const [x, y] of cells) {
    const L = ox + x * cell, T = oy + y * cell, R = L + cell, B = T + cell;
    const l = !has.has(`${x - 1},${y}`), r = !has.has(`${x + 1},${y}`), t = !has.has(`${x},${y - 1}`), b = !has.has(`${x},${y + 1}`);
    // An edge stretches past the cell where the shape continues, so outer corners and inner (concave) corners meet.
    if (t) g.lineBetween(l ? L + pad : L - pad, T + pad, r ? R - pad : R + pad, T + pad);
    if (b) g.lineBetween(l ? L + pad : L - pad, B - pad, r ? R - pad : R + pad, B - pad);
    if (l) g.lineBetween(L + pad, t ? T + pad : T - pad, L + pad, b ? B - pad : B + pad);
    if (r) g.lineBetween(R - pad, t ? T + pad : T - pad, R - pad, b ? B - pad : B + pad);
  }
}

/** A standalone item picture centred on (x, y) and fitted into a box of `box` px: the placeholder art, or the emoji until it loads. */
export function itemIcon(scene: Phaser.Scene, x: number, y: number, defId: string, box: number, emojiSize = box * 0.8): Phaser.GameObjects.GameObject {
  if (scene.textures.exists(artKey(defId))) {
    const { w, h } = size(defId, 0);
    const k = box / Math.max(w, h);
    return scene.add.image(x, y, artKey(defId)).setDisplaySize(w * k, h * k);
  }
  return text(scene, x, y, getDef(defId).icon, emojiSize).setOrigin(0.5);
}

/**
 * One line of text with item pictures inline, e.g. ['+ ', { id: 'garnet_shard' }, ' Garnet Shard ✓'].
 * Top-left at (x, y); the container's `w` / `h` data hold its size. Pictures are sized to the font unless `box` is given.
 */
export function inlineItems(
  scene: Phaser.Scene, x: number, y: number, segs: (string | { id: string })[], size: number, color: string,
  opts: { fontStyle?: string; box?: number } = {},
): Phaser.GameObjects.Container {
  const c = scene.add.container(x, y);
  const box = opts.box ?? Math.round(size * 1.45);
  let cx = 0;
  for (const s of segs) {
    if (typeof s === 'string') {
      if (!s) continue;
      const t = text(scene, cx, box / 2, s, size, color, { fontStyle: opts.fontStyle }).setOrigin(0, 0.5);
      c.add(t);
      cx += t.width;
    } else {
      c.add(itemIcon(scene, cx + box / 2, box / 2, s.id, box, size));
      cx += box + 2;
    }
  }
  c.setData('w', cx).setData('h', box);
  return c;
}
