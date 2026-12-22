/**
 * "Send replay" card (Roger, Dec 5): makes a link that plays one fight for whoever opens it.
 * Short link when the run is stored online (the opponent's board is saved with the run first),
 * otherwise a longer link that carries the whole fight.
 */
import Phaser from 'phaser';
import type { RoundRecord } from '../game/run';
import { ghosts } from '../game/ghosts';
import { getPlayerName } from '../game/playerName';
import { battleSeed } from '../game/run';
import { runSeedFromId } from '../game/replay';
import { encodeReplay, replayText, replayUrl, shortReplayCode } from '../game/replayLink';
import { canNativeShare, copyText, nativeShare, showCopyBox } from './shareText';
import { C, H, W, button, text } from './theme';

/** The fight's seed: stored with the round, or (older rounds) from the run id. */
function seedOf(rec: RoundRecord, runId: string | undefined): number | null {
  if (rec.seed !== undefined) return rec.seed;
  const s = runSeedFromId(runId);
  return s === null ? null : battleSeed(s, rec.round);
}

/** Opens the send card over the current scene. */
export function sendReplay(scene: Phaser.Scene, rec: RoundRecord, runId: string | undefined, name = getPlayerName()) {
  const seed = seedOf(rec, runId);
  const o = scene.add.container(0, 0).setDepth(300);
  const dim = scene.add.rectangle(0, 0, W, H, 0x000000, 0.75).setOrigin(0).setInteractive();
  const top = 330, ph = 600;
  const g = scene.add.graphics().fillStyle(C.panel, 1).fillRoundedRect(24, top, W - 48, ph, 22);
  g.lineStyle(3, C.good, 0.8).strokeRoundedRect(24, top, W - 48, ph, 22);
  g.fillStyle(0x12101b, 1).fillRoundedRect(56, top + 100, W - 112, 240, 16);
  o.add([dim, g, text(scene, W / 2, top + 40, '📤 Send this fight', 36, '#f3efe0', { fontStyle: 'bold' }).setOrigin(0.5, 0)]);
  const body = text(scene, 80, top + 124, '🔗 Making link…', 24, '#f3efe0', { lineSpacing: 10, wordWrap: { width: W - 160, useAdvancedWrap: true } });
  o.add(body);
  const status = text(scene, W / 2, top + 362, 'Anyone with the link can watch this fight and see both builds.', 19, '#a59fc0', { align: 'center', wordWrap: { width: W - 120 } }).setOrigin(0.5, 0);
  o.add(status);
  const say = (s: string, color = '#86efac') => status.setText(s).setColor(color);
  const close = () => o.destroy();
  o.add(button(scene, W / 2, top + ph - 50, 220, 64, 'Close', close, { size: 22, fill: C.buttonHi }));

  if (seed === null || !rec.board || !rec.enemyBoard) {
    body.setText('This fight wasn\'t fully recorded, so it can\'t be sent.');
    return;
  }
  // Long links (no online copy of the run) are cut short on the card; Copy and Share send the whole thing.
  const show = (m: string) => m.replace(/(https?:\/\/\S{48})\S+/, '$1…');
  const long = replayText(rec, name, replayUrl(encodeReplay(rec, seed, name)));
  let msg = long;
  let ready = ghosts.kind !== 'supabase' || !runId;
  if (ready) body.setText(show(msg));
  else {
    void ghosts.storeReplay(runId!, rec.round, rec.enemyBoard, [name, rec.enemy], rec.startRule).then((ok) => {
      if (ok) msg = replayText(rec, name, replayUrl(shortReplayCode(runId!, rec.round)));
      ready = true;
      if (body.active) body.setText(show(msg));
    });
  }
  const copy = async () => {
    if (!ready) return say('One moment, making the link…', '#fbbf24');
    if (await copyText(msg)) say('✅ Copied! Paste it anywhere.');
    else showCopyBox(msg);
  };
  const by = top + ph - 140;
  if (canNativeShare()) {
    o.add(button(scene, W / 2 - 150, by, 270, 80, '📤 Share…', async () => {
      if (!ready) return say('One moment, making the link…', '#fbbf24');
      const r = await nativeShare(msg);
      if (r === 'shared') say('✅ Shared!');
      else if (r === 'failed') await copy();
    }, { size: 26, fill: 0x166534 }));
    o.add(button(scene, W / 2 + 150, by, 270, 80, '📋 Copy', () => void copy(), { size: 26 }));
  } else {
    o.add(button(scene, W / 2, by, 420, 80, '📋 Copy to clipboard', () => void copy(), { size: 26, fill: 0x166534 }));
  }
}
