/**
 * Opening a replay link (`?f=`, Roger Dec 5): loads the fight, then plays it on the fight screen.
 * Watching it changes nothing for the visitor (no run, stats or ghosts); the way out is Play.
 */
import Phaser from 'phaser';
import { ghosts } from '../game/ghosts';
import { fetchRun, supabaseConfig } from '../game/supabaseStore';
import { replaySetup, type Replay } from '../game/replay';
import { clearReplayFromUrl, decodeReplay, isShortReplay, replayFromGhost, type SharedReplay } from '../game/replayLink';
import { C, H, W, button, text } from './theme';

async function load(code: string): Promise<SharedReplay | null> {
  if (!isShortReplay(code)) return decodeReplay(code);
  const [runId, round] = code.split('.');
  const cfg = supabaseConfig();
  const g = (cfg ? await fetchRun(cfg, runId).catch(() => null) : null) ?? ghosts.get(runId) ?? null;
  return g ? replayFromGhost(g, Number(round)) : null;
}

/** Shows a loading screen in `scene`, then starts the replay (or says why it can't). */
export function openReplayLink(scene: Phaser.Scene, code: string) {
  scene.cameras.main.setBackgroundColor(C.bg);
  const msg = text(scene, W / 2, H / 2 - 40, '⏳ Loading fight…', 34, '#f3efe0', { fontStyle: 'bold' }).setOrigin(0.5);
  const play = () => { clearReplayFromUrl(); scene.scene.restart(); };
  const fail = (why: string) => {
    if (!scene.scene.isActive()) return;
    msg.setText('😕 Couldn\'t open this fight');
    text(scene, W / 2, H / 2 + 20, why, 22, '#a59fc0', { align: 'center', wordWrap: { width: W - 120 } }).setOrigin(0.5, 0);
    button(scene, W / 2, H - 110, 500, 90, '🎒 Play Backpack Battler', play, { size: 28, fill: 0x166534 });
  };
  if (isShortReplay(code) && !supabaseConfig() && !ghosts.get(code.split('.')[0])) return fail('Sent fights open on the hosted game.');
  void load(code).then((shared) => {
    if (!scene.scene.isActive()) return;
    const r = shared && replaySetup(shared.rec, shared.runId);
    if (!shared || !r) return fail('This fight wasn\'t found. It may not have finished uploading.');
    const replay: Replay = {
      ...r, round: shared.rec.round, rec: shared.rec, runId: shared.runId || undefined,
      names: [shared.playerName || 'Player', shared.rec.enemy],
      shared: true,
      // Started from the fight screen: the menu scene that opened the link is no longer running.
      exit: { label: '🎒 Play', go: (from) => { clearReplayFromUrl(); from.scene.start('menu'); } },
    };
    scene.scene.start('battle', { replay });
  });
}
