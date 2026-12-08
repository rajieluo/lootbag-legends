import Phaser from 'phaser';
import { H, W } from './theme';

/**
 * Canvas-painted textures for the "Arcane Night" look (Roger, Dec 8): gradients, hairline gold trim and
 * soft glows, which Phaser Graphics can't draw. Each look is painted once and shared by its key.
 */
export function paintedTexture(scene: Phaser.Scene, key: string, w: number, h: number, paint: (ctx: CanvasRenderingContext2D) => void): string {
  if (scene.textures.exists(key)) return key;
  const tex = scene.textures.createCanvas(key, Math.ceil(w), Math.ceil(h))!;
  paint(tex.context);
  tex.refresh();
  return key;
}

export const rgba = (n: number, a = 1) => `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

const vertical = (ctx: CanvasRenderingContext2D, y0: number, y1: number, top: string, bottom: string) => {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  return g;
};

/** Night sky behind a screen: deep indigo with a violet glow at the top, a blue one bottom right and a few stars. */
export function nightBackground(scene: Phaser.Scene): Phaser.GameObjects.Image {
  const key = paintedTexture(scene, 'night:bg', W, H, (ctx) => {
    ctx.fillStyle = '#0f0c22';
    ctx.fillRect(0, 0, W, H);
    const glow = (x: number, y: number, r: number, color: string) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    };
    glow(W / 2, -80, 640, 'rgba(58,42,120,0.95)');
    glow(W, H, 520, 'rgba(29,42,94,0.9)');
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    for (const [x, y, r] of [[86, 102, 1.5], [590, 180, 1.5], [460, 64, 1], [216, 256, 1], [662, 436, 1.5], [44, 538, 1], [330, 20, 1], [700, 760, 1], [28, 900, 1.2]]) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  return scene.add.image(0, 0, key).setOrigin(0).setDepth(-100);
}

/** Texture padding around painted shapes, so glows and hairlines are not clipped. */
export const PAD = 16;

export interface PanelLook {
  radius?: number;
  /** Selected / highlighted: brighter violet fill and a gold glow. */
  hi?: boolean;
  /** Inset slot (ability rows): flat, faint fill and a faint line. */
  slot?: boolean;
  /** Gold-tinted bar (recommended build). */
  gold?: boolean;
}

/** A translucent violet panel with a gold hairline. The texture is `PAD` larger on every side. */
export function panelTexture(scene: Phaser.Scene, w: number, h: number, look: PanelLook = {}): string {
  const r = look.radius ?? 18;
  const kind = look.slot ? 's' : look.gold ? 'g' : look.hi ? 'h' : 'p';
  return paintedTexture(scene, `night:panel:${kind}:${w}x${h}:${r}`, w + PAD * 2, h + PAD * 2, (ctx) => {
    const x = PAD, y = PAD;
    if (look.slot || look.gold) {
      roundRect(ctx, x, y, w, h, r);
      ctx.fillStyle = look.gold ? 'rgba(232,193,112,0.12)' : 'rgba(255,255,255,0.045)';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = look.gold ? 'rgba(232,193,112,0.9)' : 'rgba(160,146,220,0.22)';
      ctx.stroke();
      return;
    }
    ctx.save();
    ctx.shadowColor = look.hi ? 'rgba(232,193,112,0.45)' : 'rgba(0,0,0,0.35)';
    ctx.shadowBlur = look.hi ? 14 : 12;
    ctx.shadowOffsetY = look.hi ? 0 : 4;
    roundRect(ctx, x, y, w, h, r);
    ctx.fillStyle = '#17132f';
    ctx.fill();
    ctx.restore();
    roundRect(ctx, x, y, w, h, r);
    ctx.fillStyle = look.hi ? vertical(ctx, y, y + h, '#5a4496', '#30245f') : vertical(ctx, y, y + h, '#2f2860', '#1f1a44');
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = look.hi ? 'rgba(232,193,112,0.95)' : 'rgba(214,178,104,0.45)';
    ctx.stroke();
  });
}

/** Adds a panel with its top-left corner at (x, y). */
export function panel(scene: Phaser.Scene, x: number, y: number, w: number, h: number, look: PanelLook = {}): Phaser.GameObjects.Image {
  return scene.add.image(x - PAD, y - PAD, panelTexture(scene, w, h, look)).setOrigin(0);
}

export type ButtonState = 'on' | 'hi' | 'off';

/** Button background: gold for the main action, otherwise a soft gradient of `fill` with a pale hairline. */
export function buttonTexture(scene: Phaser.Scene, w: number, h: number, fill: number, state: ButtonState, primary: boolean): string {
  return paintedTexture(scene, `night:btn:${w}x${h}:${primary ? 'gold' : fill}:${state}`, w + PAD * 2, h + PAD * 2, (ctx) => {
    const x = PAD, y = PAD, r = 12;
    const c = Phaser.Display.Color.IntegerToColor(fill);
    const shade = (k: number) => {
      const t = c.clone();
      if (k > 0) t.lighten(k); else t.darken(-k);
      return `rgb(${t.red},${t.green},${t.blue})`;
    };
    if (state === 'off') {
      roundRect(ctx, x, y, w, h, r);
      ctx.fillStyle = '#211d38';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = 'rgba(120,112,160,0.35)';
      ctx.stroke();
      return;
    }
    const hi = state === 'hi';
    if (primary) {
      ctx.save();
      ctx.shadowColor = `rgba(232,193,112,${hi ? 0.7 : 0.45})`;
      ctx.shadowBlur = 14;
      roundRect(ctx, x, y, w, h, r);
      ctx.fillStyle = '#c9953a';
      ctx.fill();
      ctx.restore();
      roundRect(ctx, x, y, w, h, r);
      ctx.fillStyle = hi ? vertical(ctx, y, y + h, '#fbe3a0', '#d9a648') : vertical(ctx, y, y + h, '#f3d27e', '#c9953a');
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#fbe6a8';
      ctx.stroke();
      return;
    }
    roundRect(ctx, x, y, w, h, r);
    ctx.fillStyle = vertical(ctx, y, y + h, shade(hi ? 22 : 10), shade(hi ? 0 : -14));
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = hi ? 'rgba(200,188,255,0.75)' : 'rgba(160,146,220,0.45)';
    ctx.stroke();
  });
}

/** A soft round glow (behind the hero portrait, the logo and the selected champion). */
export function glow(scene: Phaser.Scene, x: number, y: number, r: number, color = 0xe8c170, alpha = 0.45): Phaser.GameObjects.Image {
  const key = paintedTexture(scene, `night:glow:${color}:${alpha}`, 128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, rgba(color, alpha));
    g.addColorStop(0.55, rgba(color, alpha * 0.45));
    g.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  });
  return scene.add.image(x, y, key).setDisplaySize(r * 2, r * 2);
}
