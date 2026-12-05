import Phaser from 'phaser';
import { sfx } from '../audio/sfx';
import { text } from './theme';

/** Roger's Ko-fi page (Dec 5): players can tip the developer. */
export const KOFI_URL = 'https://ko-fi.com/rogerluo';

/** Opens the tip page in a new tab; if a popup blocker stops it, go there in this tab (runs are saved). */
export function openTipJar() {
  // No 'noopener' feature here: with it window.open always returns null, which would look like a block.
  const w = window.open(KOFI_URL, '_blank');
  if (w) w.opener = null;
  else {
    try { window.location.href = KOFI_URL; } catch { /* nothing more to try */ }
  }
}

/**
 * A quiet "☕ Tip on Ko-fi" link (menu footer, run end): warm text with a hover/press tint and a
 * generous tap area, centred on (x, y).
 */
export function tipLink(scene: Phaser.Scene, x: number, y: number, label = '☕ Enjoying the game? Tip me on Ko-fi', size = 23) {
  const t = text(scene, x, y, label, size, '#fdba74', { fontStyle: 'bold' }).setOrigin(0.5);
  const zone = scene.add.zone(x, y, t.width + 40, Math.max(44, t.height + 20)).setInteractive({ useHandCursor: true });
  zone.on('pointerover', () => t.setColor('#ffedd5'));
  zone.on('pointerout', () => t.setColor('#fdba74'));
  zone.on('pointerup', () => { sfx.play('click'); openTipJar(); });
  return t;
}
