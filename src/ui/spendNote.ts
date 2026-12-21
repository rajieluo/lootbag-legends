/**
 * Spending through the server wallet (game/serverWallet.ts) can fail where a device wallet could not: the player is
 * signed out, or there is no connection. This shows why for a moment, and keeps a second tap from spending twice.
 */
import type Phaser from 'phaser';
import { syncNow } from '../game/cloudSave';
import { needsSignIn, type NoSpend } from '../game/serverWallet';
import { openAccountPanel } from './accountPanel';
import { startChallenge } from './challengeFlow';
import { wakeRendering } from './frameRate';
import { INK, W, H, fitText, text } from './theme';

const LINE: Record<NoSpend, string> = {
  'sign-in': 'Cosmetics need an account. Sign in or create one.',
  offline: "Can't reach the server. Check your connection and try again.",
};
export const isNoSpend = (v: unknown): v is NoSpend => v === 'sign-in' || v === 'offline';

export function spendNote(scene: Phaser.Scene, why: NoSpend) {
  const t = fitText(text(scene, W / 2, H - 150, LINE[why], 19, INK.main, { fontStyle: 'bold' }).setOrigin(0.5), W - 100);
  const w = Math.min(W - 40, t.displayWidth + 48);
  const bg = scene.add.graphics().fillStyle(0x3b1f24, 0.97).fillRoundedRect(W / 2 - w / 2, H - 174, w, 48, 14).lineStyle(1.5, 0x8a3b47, 1).strokeRoundedRect(W / 2 - w / 2, H - 174, w, 48, 14);
  const root = scene.add.container(0, 0, [bg, t]).setDepth(200);
  scene.tweens.add({ targets: root, alpha: 0, delay: 3000, duration: 500, onComplete: () => root.destroy() });
}

/** Opens the account screen from a cosmetics screen; the screen starts again when it closes, to show the account's wallet. */
export function signInPanel(scene: Phaser.Scene) {
  void openAccountPanel({
    onPlay: (id) => void startChallenge(scene, id),
    // Signing in brings the account's wallet down before the screen draws again.
    onClose: () => void syncNow().finally(() => { if (scene.scene.isActive()) scene.scene.restart(); }),
  });
}

/**
 * For a player who is not signed in (where the game has accounts): a line at (x, y) saying cosmetics need an
 * account, which opens the account screen. `instead` is hidden while it shows.
 */
export function signInHint(scene: Phaser.Scene, x: number, y: number, instead?: Phaser.GameObjects.Text) {
  void needsSignIn().then((need) => {
    if (!need || !scene.scene.isActive()) return;
    instead?.setVisible(false);
    const t = text(scene, x, y, '🔒 Sign in or create an account to buy cosmetics', 19, '#fde68a', { fontStyle: 'bold' }).setOrigin(0.5);
    const zone = scene.add.zone(x, y, t.width + 40, 40).setInteractive({ useHandCursor: true });
    zone.on('pointerup', () => signInPanel(scene));
    wakeRendering();
  });
}

const busy = new WeakSet<Phaser.Scene>();
/**
 * Runs one spend for a scene: ignores taps while one is on its way, shows why it could not be done, and calls
 * `done` with the answer only if the scene is still open.
 */
export async function spending<T>(scene: Phaser.Scene, call: () => Promise<T | NoSpend>, done: (res: T) => void) {
  if (busy.has(scene)) return;
  busy.add(scene);
  try {
    const res = await call();
    if (!scene.scene.isActive()) return;
    if (isNoSpend(res)) {
      spendNote(scene, res);
      if (res === 'sign-in') signInPanel(scene);
    } else done(res);
  } finally {
    busy.delete(scene);
  }
}
