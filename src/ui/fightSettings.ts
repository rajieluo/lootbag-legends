/**
 * Fight settings popup, opened from the home screen (Roger, Dec 21): 3D fights or the classic ball view, and the
 * battery saver. Turning 3D on or off reloads the page, because the game's canvas is set up for one or the other.
 */
import Phaser from 'phaser';
import { arena3dEnabled, batterySaver, setArena3d, setBatterySaver } from '../arena3d/settings';
import { wakeRendering } from './frameRate';
import { panel } from './paint';
import { FONT_DISPLAY, H, INK, W, button, text } from './theme';

const EDGE = 24, FULL = W - 2 * EDGE, HEIGHT = 470;

function switchArena(on: boolean) {
  setArena3d(on);
  // A choice in the address (?arena=3d) would win over the one just made: drop it.
  const url = new URL(location.href);
  if (url.searchParams.has('arena')) {
    url.searchParams.delete('arena');
    location.replace(url.toString());
  } else location.reload();
}

export function showFightSettings(scene: Phaser.Scene, onClose: () => void = () => {}): Phaser.GameObjects.Container {
  const root = scene.add.container(0, 0).setDepth(80);
  const close = () => { root.destroy(); wakeRendering(); onClose(); };
  const y0 = (H - HEIGHT) / 2;
  const dim = scene.add.rectangle(0, 0, W, H, 0x07060f, 0.78).setOrigin(0).setInteractive();
  dim.on('pointerup', close);
  // Taps on the panel itself don't close it.
  const block = scene.add.zone(EDGE, y0, FULL, HEIGHT).setOrigin(0).setInteractive();
  root.add([dim, panel(scene, EDGE, y0, FULL, HEIGHT, { hi: true }), block]);

  const on = arena3dEnabled();
  root.add(text(scene, W / 2, y0 + 44, '3D FIGHTS', 34, INK.gold, { fontFamily: FONT_DISPLAY, fontStyle: 'bold', letterSpacing: 3 }).setOrigin(0.5));
  root.add(text(scene, W / 2, y0 + 86, 'Fights in a 3D arena, where champions wear their outfits.\nTurn it off to go back to the flat arena.', 17, INK.dim, { align: 'center' }).setOrigin(0.5, 0));
  root.add(button(scene, W / 2, y0 + 190, FULL - 80, 64, on ? '3D fights: ON  (tap for the classic ball view)' : '3D fights: OFF  (tap to turn on)', () => switchArena(!on), { size: 22, primary: !on }));

  root.add(text(scene, W / 2, y0 + 246, 'Battery saver draws fights 30 times a second instead of 60.', 17, INK.dim, { align: 'center' }).setOrigin(0.5, 0));
  const label = () => `Battery saver: ${batterySaver() ? 'ON' : 'OFF'}`;
  const saver = button(scene, W / 2, y0 + 316, FULL - 80, 64, label(), () => {
    setBatterySaver(!batterySaver());
    saver.label.setText(label());
  }, { size: 22 });
  root.add(saver);
  root.add(button(scene, W / 2, y0 + HEIGHT - 52, 260, 60, 'Close', close, { size: 24 }));
  wakeRendering();
  return root;
}
