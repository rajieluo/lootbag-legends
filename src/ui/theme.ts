import { PAD, buttonTexture } from './paint';
import Phaser from 'phaser';
import type { Rarity } from '../data';
import { sfx } from '../audio/sfx';

export const W = 720;
export const H = 1280;

export const C = {
  bg: 0x120f26,
  panel: 0x241e4a,
  panelLine: 0x453c7a,
  slot: 0x1b1638,
  slotLine: 0x2f2857,
  leather: 0x7a5232,
  leatherDark: 0x5a3b22,
  leatherLine: 0x9a6a42,
  good: 0x4ade80,
  bad: 0xf87171,
  gold: 0xfbbf24,
  hp: 0xe5484d,
  armor: 0x94a3b8,
  shield: 0x60a5fa,
  shieldBar: 0xe0f2fe, // on the HP bar: paler than the blue mana bar right under it
  button: 0x2c2556,
  buttonHi: 0x3d3478,
  accent: 0xe8c170,
  /** Build target highlight (🎯): parts you still need in the shop, parts you own in the bag. */
  target: 0x22d3ee,
};

export const RARITY_COLOR: Record<Rarity, number> = {
  Common: 0xa8b3c1,
  Rare: 0x3d8bfd,
  Epic: 0xb26bff,
  Legendary: 0xf59e0b,
};

export const RARITY_FILL: Record<Rarity, number> = {
  Common: 0x3a3f4b,
  Rare: 0x23395e,
  Epic: 0x3b2559,
  Legendary: 0x4d3510,
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

/** Display face for titles and main buttons (bundled, see main.ts); body text stays on the system font. */
export const FONT_DISPLAY = 'Cinzel, Georgia, "Times New Roman", serif';
/** "Arcane Night" ink colours (Roger, Dec 8): warm white, muted lavender, gold, and the dark ink used on gold. */
export const INK = { main: '#f1ecdf', dim: '#a59fc0', gold: '#e8c170', good: '#6fe0a0', onGold: '#2a1c05' };

export const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');

export function text(scene: Phaser.Scene, x: number, y: number, s: string, size = 24, color = '#f3efe0', style: Phaser.Types.GameObjects.Text.TextStyle = {}) {
  return scene.add.text(x, y, s, { fontFamily: FONT, fontSize: `${size}px`, color, ...style });
}

/** Shortens a text object with "…" until it is at most maxW wide (long player names). */
export function fitText<T extends Phaser.GameObjects.Text>(t: T, maxW: number): T {
  if (t.width <= maxW) return t;
  let s = [...t.text];
  while (s.length > 1 && t.width > maxW) {
    s = s.slice(0, -1);
    t.setText(s.join('').trimEnd() + '…');
  }
  return t;
}

export interface Button extends Phaser.GameObjects.Container {
  setEnabled(on: boolean): Button;
  label: Phaser.GameObjects.Text;
}

export interface ButtonOpts {
  fill?: number;
  size?: number;
  /** The screen's main action: gold with dark lettering and a soft glow. */
  primary?: boolean;
  /** Label in the display face, upper case and letter-spaced. */
  display?: boolean;
}

export function button(scene: Phaser.Scene, x: number, y: number, w: number, h: number, label: string, onClick: () => void, opts: ButtonOpts = {}): Button {
  const fill = opts.fill ?? C.button;
  const primary = !!opts.primary;
  const c = scene.add.container(x, y) as Button;
  // Background painted once per look into a shared texture (gradient, hairline, glow).
  const look = (hi: boolean, enabled: boolean) => buttonTexture(scene, w, h, fill, enabled ? (hi ? 'hi' : 'on') : 'off', primary);
  const bg = scene.add.image(-w / 2 - PAD, -h / 2 - PAD, look(false, true)).setOrigin(0);
  const draw = (hi: boolean, enabled: boolean) => bg.setTexture(look(hi, enabled));
  let enabled = true;
  const t = opts.display
    ? text(scene, 0, 0, label.toUpperCase(), opts.size ?? 24, primary ? INK.onGold : INK.main, { fontFamily: FONT_DISPLAY, fontStyle: 'bold', letterSpacing: 1.5 }).setOrigin(0.5)
    : text(scene, 0, 0, label, opts.size ?? 26, primary ? INK.onGold : '#f3efe0', primary ? { fontStyle: 'bold' } : {}).setOrigin(0.5);
  c.add([bg, t]);
  c.label = t;
  c.setSize(w, h);
  c.setInteractive({ useHandCursor: true });
  c.on('pointerover', () => enabled && draw(true, true));
  c.on('pointerout', () => draw(false, enabled));
  c.on('pointerup', () => {
    sfx.play(enabled ? 'click' : 'deny');
    if (enabled) onClick();
  });
  c.setEnabled = (on: boolean) => {
    enabled = on;
    draw(false, on);
    t.setAlpha(on ? 1 : 0.45);
    return c;
  };
  return c;
}

/** Floating text that rises and fades. */
/** `glow` adds a soft colored halo behind the outline (crits use gold). */
export function floatText(scene: Phaser.Scene, x: number, y: number, s: string, color: string, size = 26, glow?: string) {
  const t = text(scene, x, y, s, size, color, { fontStyle: 'bold', stroke: '#000000', strokeThickness: 4 }).setOrigin(0.5).setDepth(50);
  if (glow) t.setShadow(0, 0, glow, 12, true, true);
  scene.tweens.add({ targets: t, y: y - 50, alpha: 0, duration: 900, ease: 'Cubic.easeOut', onComplete: () => t.destroy() });
}
