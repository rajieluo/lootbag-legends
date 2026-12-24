/**
 * "Your ghosts" (Roger, Dec 24), opened from the home screen: how your past runs do when other players fight them,
 * the latest of those fights, and the Stardust their wins earned (game/ghostResults.ts).
 */
import Phaser from 'phaser';
import { CHAMPIONS } from '../data';
import { untilNext } from '../game/daily';
import { canFace } from '../game/devUnlock';
import {
  GHOST_DAY_MAX, GHOST_WIN_STARDUST, collectGhostReward, dayStardust, ghostReward, knownGhostResults, loadGhostResults, winPct, winsToday,
  type GhostFight, type GhostRecord, type GhostResults,
} from '../game/ghostResults';
import { sfx } from '../audio/sfx';
import { champIcon } from './championView';
import { wakeRendering } from './frameRate';
import { icon } from './icons';
import { panel } from './paint';
import { C, FONT_DISPLAY, H, INK, W, button, fitText, text } from './theme';

const EDGE = 24, FULL = W - 2 * EDGE, TOP = 50, HEIGHT = H - 100, X = EDGE + 24, IW = FULL - 48, R = X + IW;
const REWARD_Y = TOP + 226, TABS_Y = TOP + 344, LIST_Y = TOP + 384, ROW = 74, PER_PAGE = 8, PAGER_Y = LIST_Y + ROW * PER_PAGE + 30;

type Tab = 'runs' | 'fights';
const champName = (id: string) => (canFace(id) && CHAMPIONS[id]?.name.split(/[ ,]/)[0]) || '???';
const count = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;
/** Win % ink: green from half up. */
const pctInk = (pct: number) => (pct >= 50 ? INK.good : '#fca5a5');

function ago(at: number, now = Date.now()): string {
  const m = Math.max(0, Math.floor((now - at) / 60_000));
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  if (m < 24 * 60) return `${Math.floor(m / 60)}h ago`;
  return `${Math.floor(m / (24 * 60))}d ago`;
}

export function showGhostPanel(scene: Phaser.Scene, onClose: () => void = () => {}): Phaser.GameObjects.Container {
  const root = scene.add.container(0, 0).setDepth(80);
  const close = () => { root.destroy(); wakeRendering(); onClose(); };
  const dim = scene.add.rectangle(0, 0, W, H, 0x07060f, 0.82).setOrigin(0).setInteractive();
  dim.on('pointerup', close);
  // Taps on the panel itself don't close it.
  const block = scene.add.zone(EDGE, TOP, FULL, HEIGHT).setOrigin(0).setInteractive();
  root.add([dim, panel(scene, EDGE, TOP, FULL, HEIGHT, { hi: true }), block]);
  root.add(text(scene, W / 2, TOP + 44, 'YOUR GHOSTS', 36, INK.gold, { fontFamily: FONT_DISPLAY, fontStyle: 'bold', letterSpacing: 3 }).setOrigin(0.5));
  root.add(text(scene, W / 2, TOP + 82, 'Your past runs, fought by other players', 19, INK.dim).setOrigin(0.5));
  root.add(button(scene, W / 2, TOP + HEIGHT - 52, 260, 64, 'Close', close, { size: 24 }));
  const body = scene.add.container(0, 0);
  root.add(body);

  let results: GhostResults | null = knownGhostResults();
  let asking = true, tab: Tab = 'runs', page = 0, collected = 0;

  const note = (s: string) => body.add(text(scene, W / 2, LIST_Y + 130, s, 23, INK.dim, { align: 'center', lineSpacing: 6, wordWrap: { width: IW - 40 } }).setOrigin(0.5));

  const draw = () => {
    if (!root.scene) return;
    body.removeAll(true);
    wakeRendering();
    if (!results) return void note(asking ? 'Asking how your ghosts are doing…' : "Couldn't load your ghosts' results.\nCheck your connection and try again.");
    summary(results);
    reward(results);
    tabs(results);
    const list = tab === 'runs' ? results.runs : results.recent;
    if (!list.length) return void note('No one has fought your ghosts yet.\nEvery round you play is recorded, and other players can be matched against it.');
    const pages = Math.ceil(list.length / PER_PAGE);
    page = Math.min(page, pages - 1);
    const at = page * PER_PAGE;
    if (tab === 'runs') results.runs.slice(at, at + PER_PAGE).forEach((r, i) => runRow(r, LIST_Y + i * ROW));
    else results.recent.slice(at, at + PER_PAGE).forEach((f, i) => fightRow(f, LIST_Y + i * ROW));
    if (pages > 1) {
      const go = (d: number) => () => { page += d; draw(); };
      body.add(button(scene, W / 2 - 130, PAGER_Y, 84, 48, '‹', go(-1), { size: 28 }).setEnabled(page > 0));
      body.add(text(scene, W / 2, PAGER_Y, `${page + 1} / ${pages}`, 20, INK.dim).setOrigin(0.5));
      body.add(button(scene, W / 2 + 130, PAGER_Y, 84, 48, '›', go(1), { size: 28 }).setEnabled(page < pages - 1));
    }
  };

  /** Lifetime win rate across all ghosts. */
  const summary = (r: GhostResults) => {
    const y = TOP + 142, pct = winPct(r);
    const big = text(scene, X, y, r.fights ? `${pct}%` : '–', 58, r.fights ? INK.gold : INK.dim, { fontStyle: 'bold' }).setOrigin(0, 0.5);
    const tx = X + Math.max(130, big.width + 22);
    body.add([
      big,
      text(scene, tx, y - 14, 'ghost win rate', 22, INK.main, { fontStyle: 'bold' }).setOrigin(0, 0.5),
      text(scene, tx, y + 15, `${count(r.wins, 'win')} in ${count(r.fights, 'fight')} against other players`, 19, INK.dim).setOrigin(0, 0.5),
    ]);
  };

  /** Stardust waiting from finished days, or how today is going. */
  const reward = (r: GhostResults) => {
    const due = ghostReward(r), today = winsToday(r), h = 88, y = REWARD_Y;
    const g = scene.add.graphics().fillStyle(due.stardust ? 0x3a2f63 : C.slot, 1).fillRoundedRect(X, y - h / 2, IW, h, 14);
    if (due.stardust) g.lineStyle(2, C.accent, 0.9).strokeRoundedRect(X, y - h / 2, IW, h, 14);
    body.add([g, icon(scene, X + 36, y, 'stardust', 36, 0xbfa8ff)]);
    const soon = today ? `Today: ${count(today, 'win')}, +${dayStardust(today)} in ${untilNext()}` : `${GHOST_WIN_STARDUST} Stardust per ghost win, up to ${GHOST_DAY_MAX} a day`;
    const head = due.stardust ? `+${due.stardust} Stardust from ${count(due.wins, 'ghost win')}` : collected ? `+${collected} Stardust collected` : today ? 'Nothing to collect yet' : 'No ghost wins today yet';
    const maxW = IW - 72 - (due.stardust ? 170 : 16);
    body.add(fitText(text(scene, X + 68, y - 14, head, 21, due.stardust || collected ? INK.gold : INK.main, { fontStyle: 'bold' }).setOrigin(0, 0.5), maxW));
    body.add(fitText(text(scene, X + 68, y + 16, soon, 17, INK.dim).setOrigin(0, 0.5), maxW));
    if (due.stardust) {
      body.add(button(scene, R - 82, y, 140, 56, 'Collect', () => {
        collected = collectGhostReward(r);
        sfx.play('buy');
        draw();
      }, { size: 22, primary: true }));
    }
  };

  const tabs = (r: GhostResults) => {
    const w = (IW - 12) / 2;
    ([['runs', `Past runs (${r.runs.length})`], ['fights', 'Latest fights']] as [Tab, string][]).forEach(([id, label], i) => {
      const b = button(scene, X + w / 2 + i * (w + 12), TABS_Y, w, 50, label, () => { if (tab !== id) { tab = id; page = 0; draw(); } }, { size: 20, fill: tab === id ? C.buttonHi : C.slot });
      if (tab === id) b.label.setColor(INK.gold).setFontStyle('bold');
      body.add(b);
    });
  };

  const rowBox = (y: number, fill: number, alpha: number) => body.add(scene.add.graphics().fillStyle(fill, alpha).fillRoundedRect(X, y, IW, ROW - 8, 12));
  const face = (x: number, y: number, id: string, d: number) => {
    // A champion this player hasn't unlocked yet stays a surprise.
    body.add(canFace(id) ? champIcon(scene, x, y, id, d).root : text(scene, x, y, '❔', Math.round(d * 0.6)).setOrigin(0.5));
  };

  const runRow = (r: GhostRecord, y: number) => {
    const cy = y + (ROW - 8) / 2, pct = winPct(r), barW = 120;
    rowBox(y, C.slot, 1);
    face(X + 38, cy, r.champion, 48);
    body.add(fitText(text(scene, X + 74, cy - 13, `${champName(r.champion)} · ${r.runWins}-win run`, 21, INK.main, { fontStyle: 'bold' }).setOrigin(0, 0.5), 290));
    body.add(text(scene, X + 74, cy + 14, new Date(r.playedAt).toLocaleDateString([], { dateStyle: 'medium' }), 17, INK.dim).setOrigin(0, 0.5));
    body.add(text(scene, R - 16, cy, `${pct}%`, 28, pctInk(pct), { fontStyle: 'bold' }).setOrigin(1, 0.5));
    const bx = R - 106 - barW;
    body.add(text(scene, bx, cy - 13, `${r.wins} won · ${r.fights - r.wins} lost`, 17, INK.dim).setOrigin(0, 0.5));
    const g = scene.add.graphics().fillStyle(0x7f1d1d, 1).fillRoundedRect(bx, cy + 8, barW, 9, 4);
    if (r.wins) g.fillStyle(C.good, 1).fillRoundedRect(bx, cy + 8, Math.max(9, (barW * r.wins) / r.fights), 9, 4);
    body.add(g);
  };

  const fightRow = (f: GhostFight, y: number) => {
    const cy = y + (ROW - 8) / 2;
    rowBox(y, f.won ? 0x14532d : 0x7f1d1d, 0.4);
    face(X + 34, cy, f.ghost, 44);
    face(X + 82, cy, f.champion, 44);
    body.add(fitText(text(scene, X + 114, cy - 13, `Your ${champName(f.ghost)} ${f.won ? 'beat' : 'lost to'} ${f.name}`, 21, INK.main, { fontStyle: 'bold' }).setOrigin(0, 0.5), IW - 114 - 100));
    body.add(text(scene, X + 114, cy + 14, `Round ${f.round} · their ${champName(f.champion)} · ${ago(f.at)}`, 17, INK.dim).setOrigin(0, 0.5));
    body.add(text(scene, R - 16, cy, f.won ? 'WIN' : 'LOSS', 22, f.won ? INK.good : '#fca5a5', { fontStyle: 'bold' }).setOrigin(1, 0.5));
  };

  draw();
  void loadGhostResults().then((r) => {
    asking = false;
    results = r ?? results;
    draw();
  });
  return root;
}
