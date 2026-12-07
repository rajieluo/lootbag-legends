/**
 * Saved replays list (Roger, Dec 5), opened from the menu: tap a fight to watch it, 🗑 to remove it.
 * Saved replays live in this device's local storage (game/savedReplays.ts).
 */
import Phaser from 'phaser';
import { CHAMPIONS } from '../data';
import { replaySetup, type Replay } from '../game/replay';
import { deleteReplay, loadSavedReplays, MAX_SAVED, type SavedReplay } from '../game/savedReplays';
import { champIcon } from './championView';
import { C, H, W, button, text } from './theme';
import { sfx } from '../audio/sfx';

/** Set when leaving a replay that was opened from the list, so the menu opens the list again. */
let reopen = false;
export const takeReopenReplays = () => { const r = reopen; reopen = false; return r; };

const champName = (id?: string) => (id && CHAMPIONS[id]?.name.split(/[ ,]/)[0]) || '?';

export function showSavedReplays(scene: Phaser.Scene, onClose: () => void = () => {}) {
  const o = scene.add.container(0, 0).setDepth(200);
  const close = () => { o.destroy(); onClose(); };
  const draw = () => {
    o.removeAll(true);
    const list = loadSavedReplays();
    const dim = scene.add.rectangle(0, 0, W, H, 0x000000, 0.75).setOrigin(0).setInteractive();
    const g = scene.add.graphics().fillStyle(C.panel, 1).fillRoundedRect(24, 60, W - 48, H - 120, 22);
    g.lineStyle(3, C.accent, 0.8).strokeRoundedRect(24, 60, W - 48, H - 120, 22);
    o.add([dim, g, text(scene, W / 2, 96, '🎬 Saved replays', 38, '#f3efe0', { fontStyle: 'bold' }).setOrigin(0.5, 0)]);
    o.add(text(scene, W / 2, 150, `Kept on this device · up to ${MAX_SAVED}, oldest drop off`, 18, '#a59fc0').setOrigin(0.5, 0));
    if (!list.length) o.add(text(scene, W / 2, 420, 'No saved replays yet.\nAfter a fight, tap 💾 Save to keep it here.', 24, '#a59fc0', { align: 'center' }).setOrigin(0.5));
    const ROW = 64, top = 196;
    list.forEach((r, i) => o.add(row(r, top + i * ROW, ROW)));
    o.add(button(scene, W / 2, H - 120, 260, 76, 'Close', close, { size: 26, fill: C.buttonHi }));
  };
  const row = (r: SavedReplay, y: number, h: number) => {
    const c = scene.add.container(0, y);
    const [me, them] = r.rec.champions ?? [];
    const bg = scene.add.graphics();
    const paint = (hi: boolean) => bg.clear().fillStyle(r.rec.won ? 0x14532d : 0x7f1d1d, hi ? 0.55 : 0.32).fillRoundedRect(48, 2, W - 96, h - 8, 12);
    paint(false);
    c.add(bg);
    if (me) c.add(champIcon(scene, 84, h / 2 - 2, me, 40).root);
    if (them) c.add(champIcon(scene, 126, h / 2 - 2, them, 40).root);
    const who = r.playerName ? `${r.playerName}'s ` : '';
    const label = `R${r.rec.round} ${r.rec.won ? 'WIN' : 'LOSS'} · ${who}${champName(me)} vs ${r.rec.enemy === 'Bot' ? champName(them) : r.rec.enemy}`;
    c.add(text(scene, 158, h / 2 - 12, label.length > 34 ? label.slice(0, 33) + '…' : label, 20, '#f3efe0', { fontStyle: 'bold' }).setOrigin(0, 0.5));
    c.add(text(scene, 158, h / 2 + 12, new Date(r.savedAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }), 15, '#a59fc0').setOrigin(0, 0.5));
    const zone = scene.add.zone(48, 2, W - 200, h - 8).setOrigin(0).setInteractive({ useHandCursor: true });
    zone.on('pointerover', () => paint(true)).on('pointerout', () => paint(false));
    zone.on('pointerup', () => { sfx.play('click'); watch(r); });
    c.add(zone);
    c.add(button(scene, W - 170, h / 2 - 2, 76, 48, '▶', () => watch(r), { size: 22, fill: 0x166534 }));
    c.add(button(scene, W - 88, h / 2 - 2, 64, 48, '🗑', () => { deleteReplay(r.id); draw(); }, { size: 20 }));
    return c;
  };
  const watch = (r: SavedReplay) => {
    const got = replaySetup(r.rec, r.runId);
    if (!got) return;
    const replay: Replay = {
      ...got, round: r.rec.round, rec: r.rec, runId: r.runId,
      names: [r.playerName || 'You', r.rec.enemy],
      exit: { label: '‹ Back', go: (from) => { reopen = true; from.scene.start('menu'); } },
    };
    scene.scene.start('battle', { replay });
  };
  draw();
  return o;
}
