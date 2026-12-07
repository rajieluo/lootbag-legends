import Phaser from 'phaser';
import { CHAMPION_LIST, ITEM_BY_ID, isReleased } from '../data';
import { devUnlocked, playableChampions } from '../game/devUnlock';
import { loadRun, newRun, newTutorialRun, saveRun } from '../game/run';
import { markTutorialSeen, tutorialSeen } from '../game/tutorial';
import { loadPastRuns } from '../game/runHistory';
import { session } from '../game/session';
import { ghosts } from '../game/ghosts';
import { C, H, W, button, hex, text, type Button } from '../ui/theme';
import { volumeSlider } from '../ui/soundButton';
import { sfx } from '../audio/sfx';
import { tipLink } from '../ui/tipJar';
import { wakeRendering } from '../ui/frameRate';
import { champIcon } from '../ui/championView';
import { buildSummary, showBuildInfo } from '../ui/buildInfo';
import { getPlayerName, shouldAskName } from '../game/playerName';
import { askPlayerName } from '../ui/nameDialog';
import { avgWins, champStats, loadStats, type PlayerStats } from '../game/playerStats';
import { streakColors } from '../game/runHistory';
import { decodeShare, isShortCode, shareCodeFromUrl } from '../game/shareRun';
import { replayCodeFromUrl } from '../game/replayLink';
import { openReplayLink } from '../ui/replayOpen';
import { showSavedReplays, takeReopenReplays } from '../ui/replayList';
import { loadSavedReplays } from '../game/savedReplays';

/** A run opened from a share link (`?r=`) is shown once, before the menu, on the first visit. */
let sharedPending = shareCodeFromUrl();
/** A fight sent as a replay link (`?f=`) plays once, before the menu, on the first visit. */
let replayPending = replayCodeFromUrl();

const PICK_KEY = 'backpack-battler:champion';
/** Top bar layout: screen-edge margin, gap between buttons, row centres, sound button and slider. */
const EDGE = 24, GAP = 12, ROW1_Y = 46, ROW2_Y = 116, SLIDER_W = 170;
const SOUND_X = W - EDGE - 14 - SLIDER_W - 44; // the slider's knob stops at the right margin
/** Test runs (Roger): `?legendary` in the URL starts new runs with the champion's Legendary in storage (never recorded as a ghost). */
const TEST_LEGENDARY = import.meta.env.VITE_LEGENDARY_TEST === '1' || (typeof location !== 'undefined' && new URLSearchParams(location.search).has('legendary'));

export class MenuScene extends Phaser.Scene {
  private picked = CHAMPION_LIST[0].id;
  /** Champions in the picker: released ones plus this device's dev unlocks (Roger, Dec 4). */
  private champs = playableChampions();
  private detail?: Phaser.GameObjects.Container;
  private cards: Phaser.GameObjects.Graphics[] = [];
  /** Run buttons sit just under the champion panel, whose height depends on the champion. */
  private runButtons: Button[] = [];
  /** Continue run and New run side by side (two rows of champion cards leave no room to stack them). */
  private pairedRunButtons = false;
  private panelBottom = 950;
  /** Top of the footer lines (dev/test notes, ghost pool, Ko-fi); run buttons stay above it. */
  private footerTop = H - 100;
  /** Extra height taken by a second row of champion cards; the champion panel moves down by it. */
  private cardsDy = 0;
  private stats!: PlayerStats;

  constructor() {
    super('menu');
  }

  create() {
    if (replayPending) {
      const code = replayPending;
      replayPending = null;
      return openReplayLink(this, code);
    }
    if (sharedPending) {
      const code = sharedPending;
      sharedPending = null;
      // Short links name a stored run; long ones carry the whole result.
      const shared = isShortCode(code) ? null : decodeShare(code);
      if (shared || isShortCode(code)) {
        this.scene.start('end', shared ? { shared } : { sharedId: code });
        return;
      }
    }
    this.cameras.main.setBackgroundColor(C.bg);
    this.champs = playableChampions();
    if (!this.champs.some((c) => c.id === this.picked)) this.picked = this.champs[0].id;
    try {
      const saved = localStorage.getItem(PICK_KEY);
      if (saved && this.champs.some((c) => c.id === saved)) this.picked = saved;
    } catch { /* storage blocked: keep the default */ }
    this.stats = loadStats();
    // Top bar (Roger, Dec 6): you and your settings on the first row (name, sound), then the
    // screens on the second: Item index, and your history (Past runs + Replays) side by side.
    volumeSlider(this, SOUND_X, ROW1_Y, SLIDER_W);
    this.nameChip();
    const third = (W - 2 * EDGE - 2 * GAP) / 3, col = (i: number) => EDGE + third / 2 + i * (third + GAP);
    // Item index: every item's shape, price, effect and recipe.
    button(this, col(0), ROW2_Y, third, 56, '📚 Item index', () => this.scene.start('index'), { size: 20 });
    // Past runs on this device (same screen as the end of a run, opened on the list).
    button(this, col(1), ROW2_Y, third, 56, '📜 Past runs', () => this.scene.start('end', { browse: true }), { size: 20 });
    // Saved replays (Roger, Dec 5), next to Past runs (Roger, Dec 6). The list says how to save one when empty.
    button(this, col(2), ROW2_Y, third, 56, `🎬 Replays${loadSavedReplays().length ? ` (${loadSavedReplays().length})` : ''}`, () => showSavedReplays(this), { size: 20 });
    if (takeReopenReplays()) this.time.delayedCall(0, () => showSavedReplays(this));
    text(this, W / 2, 196, '🎒 Lootbag Legends', 56, '#f3efe0', { fontStyle: 'bold' }).setOrigin(0.5);
    // Dev unlocks (Roger, Dec 4) say which unreleased champions this device can play, in place of the
    // tagline: with them the picker has a second row of cards and the page has no room at the bottom.
    const dev = devUnlocked();
    const tagline = dev.length
      ? text(this, W / 2, 246, `🧪 Dev unlock: ${dev.map((c) => c.name.split(' ')[0]).join(', ')} · their runs only meet unlocked devices`, 18, '#fbbf24').setOrigin(0.5)
      : text(this, W / 2, 246, 'Win 10 battles before you lose 5 lives · pick your champion', 22, '#a59fc0').setOrigin(0.5);
    if (tagline.width > W - 40) tagline.setScale((W - 40) / tagline.width);
    this.streakChip();

    // Champion cards side by side; 8 or more wrap into two rows, the top row taking the extra card
    // (4/4, 5/4, 5/5...) so dev-unlocked champions don't squish the cards (Roger, Dec 7).
    const n = this.champs.length, rows = n >= 8 ? 2 : 1, perRow = Math.ceil(n / rows), gap = 16, rowGap = 10;
    const cw = (W - 80 - gap * (perRow - 1)) / perRow, ch = rows > 1 ? 114 : 130;
    this.cardsDy = (rows - 1) * (ch + rowGap) - (rows > 1 ? 130 - ch : 0); // how far the champion panel moves down
    this.cards = this.champs.map((c, i) => {
      const row = i < perRow ? 0 : 1, col = row ? i - perRow : i, inRow = row ? n - perRow : perRow;
      const x = (W - (inRow * cw + gap * (inRow - 1))) / 2 + col * (cw + gap), cy = 318 + row * (ch + rowGap);
      const g = this.add.graphics();
      // Icon on top, short name and role below, so four or more cards still fit across.
      const two = rows > 1;
      champIcon(this, x + cw / 2, cy + (two ? 28 : 32), c.id, two ? 44 : 52);
      const nameT = text(this, x + cw / 2, cy + (two ? 61 : 69), c.name.split(' ')[0], two ? 19 : 20, '#f3efe0', { fontStyle: 'bold' }).setOrigin(0.5);
      if (nameT.width > cw - 6) nameT.setScale((cw - 6) / nameT.width); // long names (Fizzwick) shrink to fit narrow cards
      const roleT = text(this, x + cw / 2, cy + (two ? 81 : 92), c.role, two ? 14 : 15, hex(C.accent)).setOrigin(0.5);
      if (roleT.width > cw - 4) roleT.setScale((cw - 4) / roleT.width); // long roles shrink to fit the card
      if (!isReleased(c.id)) text(this, x + cw - 6, cy + 4, 'DEV', 13, '#fbbf24', { fontStyle: 'bold' }).setOrigin(1, 0).setDepth(5); // dev-unlocked, not released yet
      // Your fight record with this champion (wins–losses), or "No runs" yet.
      const cs = champStats(this.stats, c.id);
      text(this, x + cw / 2, cy + (two ? 101 : 115), cs.runs ? `${cs.fightWins}–${cs.fightLosses}` : 'No runs', two ? 14 : 15, cs.runs ? '#c7f9d4' : '#7c7598', { fontStyle: cs.runs ? 'bold' : 'normal' }).setOrigin(0.5);
      this.add.zone(x, cy, cw, ch).setOrigin(0).setInteractive({ useHandCursor: true }).on('pointerup', () => { sfx.play('click'); this.pick(c.id); });
      g.setData('rect', [x, cy, cw, ch]);
      return g;
    });
    const saved = loadRun();
    this.runButtons = [];
    // With two rows of champion cards there is no room for three stacked run buttons, so Continue run
    // and New run share one row.
    const pair = !!saved && this.cardsDy > 0;
    if (saved) {
      const sc = CHAMPION_LIST.find((c) => c.id === saved.championId);
      const label = pair ? `Continue run\n${sc?.name.split(' ')[0] ?? 'Brakka'}, round ${saved.round}` : `Continue run (${sc?.name ?? 'Brakka'}, round ${saved.round})`;
      this.runButtons.push(button(this, pair ? W / 2 - 164 : W / 2, 0, pair ? 312 : 500, 76, label, () => {
        session.run = saved;
        this.scene.start('shop');
      }, { size: pair ? 22 : 26, fill: 0x166534 }));
      if (pair) this.runButtons[0].label.setAlign('center');
    }
    this.runButtons.push(button(this, pair ? W / 2 + 164 : W / 2, 0, pair ? 312 : 500, 76, 'New run', () => {
      // Test run (Roger): open the game with ?legendary to start with your champion's Legendary in storage.
      session.run = newRun(undefined, this.picked, { legendary: TEST_LEGENDARY });
      saveRun(session.run);
      this.scene.start('shop');
    }, { size: 30, fill: saved ? C.button : 0x166534 }));
    // Tutorial (Roger, Dec 2): a short scripted run; offered once to new players, replayable from here.
    this.runButtons.push(button(this, W / 2, 0, 500, 60, '🎓 How to play (tutorial)', () => this.startTutorial(), { size: 22 }));
    // Footer, stacked up from the bottom with even gaps: Ko-fi link, ghost pool line, then the test-mode
    // note if any. The run buttons are laid out above whatever this stack needs (pick → layoutRunButtons).
    let fy = H - 70; // ghost pool line
    if (TEST_LEGENDARY) { fy -= 30; text(this, W / 2, fy, '🧪 Test mode: start with your Legendary + a Satchel · not saved as a ghost', 16, '#fbbf24').setOrigin(0.5); }
    this.footerTop = fy - 22;
    this.pairedRunButtons = pair;
    this.pick(this.picked);

    // Async PvP pool: other players' recorded runs you can be matched against.
    const poolText = text(this, W / 2, H - 70, '', 16, '#a59fc0').setOrigin(0.5);
    const showPool = () => {
      if (!poolText.active) return;
      const before = poolText.text;
      const where = ghosts.kind === 'shared' ? 'shared with everyone on this page' : ghosts.kind === 'local' ? 'on this device only' : '';
      poolText.setText(ghosts.loaded
        ? `👻 ${ghosts.size} recorded ${ghosts.size === 1 ? 'run' : 'runs'} to fight (${where}) · 🤖 bots fill the gaps`
        : '👻 Loading recorded player runs…');
      if (poolText.text !== before) wakeRendering();
    };
    showPool();
    // Tip jar (Roger, Dec 5): Ko-fi link at the very bottom, under the pool line.
    tipLink(this, W / 2, H - 32, undefined, 23);
    // Re-check while the pool loads. A plain timer, not a scene timer: those keep the game loop drawing
    // 30 frames a second until they finish (ui/frameRate.ts); this only wakes it when the line changes.
    for (let i = 1; i <= 10; i++) setTimeout(showPool, i * 1000);
  }

  /**
   * Player name (Roger, Dec 1): top bar, tap to change. Saved with your ghost runs so opponents see it.
   * Asked once on a device's first visit (Skip is fine: ghosts then show as "A player").
   */
  private startTutorial() {
    markTutorialSeen();
    session.run = newTutorialRun();
    session.battle = null;
    this.scene.start('shop');
  }

  /** First visit (no runs, never offered): suggest the tutorial. */
  private offerTutorial() {
    if (tutorialSeen() || loadRun() || loadPastRuns().length) return;
    const root = this.add.container(0, 0).setDepth(90);
    root.add(this.add.rectangle(0, 0, W, H, 0x000000, 0.7).setOrigin(0).setInteractive());
    const BW = W - 100, BH = 460, bx = 50, by = (H - BH) / 2;
    const g = this.add.graphics();
    g.fillStyle(0x221d36, 1).fillRoundedRect(bx, by, BW, BH, 22);
    g.lineStyle(3, 0xfde68a, 1).strokeRoundedRect(bx, by, BW, BH, 22);
    root.add(g);
    root.add(text(this, W / 2, by + 70, '🎒', 70).setOrigin(0.5));
    root.add(text(this, W / 2, by + 150, 'New here?', 38, '#f3efe0', { fontStyle: 'bold' }).setOrigin(0.5));
    root.add(text(this, W / 2, by + 205, 'Learn by playing: 3 quick practice rounds.', 21, '#c9c2e6', { align: 'center', wordWrap: { width: BW - 60 } }).setOrigin(0.5));
    root.add(button(this, W / 2, by + BH - 150, BW - 80, 80, '🎓 Play the tutorial', () => { root.destroy(); this.startTutorial(); }, { size: 28, fill: 0x166534 }));
    root.add(button(this, W / 2, by + BH - 60, BW - 80, 56, 'Skip, I know how to play', () => { markTutorialSeen(); root.destroy(); }, { size: 20 }));
  }

  private nameChip() {
    const label = () => `👤 ${getPlayerName() || 'Set your name'} ✏️`;
    // Fills the first row from the left edge up to the sound button.
    const w = SOUND_X - 28 - GAP - EDGE;
    const chip = button(this, EDGE + w / 2, ROW1_Y, w, 52, label(), () => edit(false), { size: 20 });
    const fit = () => {
      chip.label.setText(label());
      if (chip.label.width > w - 20) chip.label.setScale((w - 20) / chip.label.width); else chip.label.setScale(1);
    };
    const edit = async (first: boolean) => {
      const before = playableChampions().length;
      await askPlayerName({ first });
      if (!chip.scene) return;
      // A dev code (un)locked a champion: redraw the picker.
      if (playableChampions().length !== before) this.scene.restart();
      else fit();
    };
    fit();
    // First visit: the name first, then the tutorial offer.
    if (shouldAskName()) void edit(true).then(() => { if (chip.scene) this.offerTutorial(); });
    else this.offerTutorial();
  }

  /** One line of your lifetime stats with a champion, for the champion panel. */
  private statsText(id: string, short: string): string {
    const cs = champStats(this.stats, id);
    if (!cs.runs) return `📊 No finished runs with ${short} yet`;
    const fights = cs.fightWins + cs.fightLosses;
    const pct = fights ? Math.round((cs.fightWins / fights) * 100) : 0;
    const runs = `${cs.runs} ${cs.runs === 1 ? 'run' : 'runs'}`;
    // 10-win runs if you have any, otherwise your best run so far (Roger, Dec 2).
    const top = cs.perfectRuns ? `🏆 ${cs.perfectRuns}× 10-win ${cs.perfectRuns === 1 ? 'run' : 'runs'}` : `best run ${cs.bestRun} ${cs.bestRun === 1 ? 'win' : 'wins'}`;
    return `📊 ${cs.fightWins}–${cs.fightLosses} fights (${pct}%) · ${runs} · avg ${avgWins(cs).toFixed(1)} wins/run · ${top}`;
  }

  /**
   * Overall streak (Roger, Dec 2): 10-win runs in a row with any champion, a slim pill under the title.
   * Not the in-run 🔥 fight streak, which lives on the shop and battle screens.
   */
  private streakChip() {
    const { streak, bestStreak } = this.stats;
    const cy = 284, h = 34;
    const [fill, line] = streak > 0 ? streakColors(streak) : [C.panel, C.panelLine];
    const g = this.add.graphics();
    const main = text(this, 0, cy, `🏆 10-win streak: ${streak}`, 18, streak > 0 ? '#ffffff' : '#e7e2f7', { fontStyle: 'bold' }).setOrigin(0, 0.5);
    const sub = text(this, 0, cy, bestStreak > 0 ? ` · best ${bestStreak} in a row` : ' · win 10 fights in a run to start one', 15, streak > 0 ? '#fff7ed' : '#a59fc0').setOrigin(0, 0.5);
    const w = main.width + sub.width + 36, x = W / 2 - w / 2;
    main.setX(x + 18);
    sub.setX(x + 18 + main.width);
    g.fillStyle(fill, 1).fillRoundedRect(x, cy - h / 2, w, h, h / 2);
    g.lineStyle(2, line, 1).strokeRoundedRect(x, cy - h / 2, w, h, h / 2);
  }

  /**
   * Run buttons under the champion panel: 20px below it, 16px apart. A long champion panel plus
   * Continue run would push the last button onto the footer lines, so the gaps shrink (to 6px)
   * and, if that is still not enough, the buttons shrink a little (to 75%) to fit.
   */
  private layoutRunButtons() {
    // Rows of buttons: Continue run and New run may share the first row.
    const bs = this.runButtons;
    const rows = this.pairedRunButtons ? [bs.slice(0, 2), ...bs.slice(2).map((b) => [b])] : bs.map((b) => [b]);
    const n = rows.length;
    const full = rows.reduce((a, r) => a + r[0].height, 0);
    const room = this.footerTop - this.panelBottom; // leaves the footer lines below
    const scale = Math.max(0.75, Math.min(1, (room - 6 * n) / full));
    const hs = rows.map((r) => r[0].height * scale);
    const k = Math.max(6 / 16, Math.min(1, (room - full * scale) / (20 + 16 * (n - 1))));
    let y = this.panelBottom + 20 * k;
    rows.forEach((r, i) => {
      r.forEach((b) => b.setScale(scale).setY(y + hs[i] / 2));
      y += hs[i] + 16 * k;
    });
  }

  private pick(id: string) {
    this.picked = id;
    try { localStorage.setItem(PICK_KEY, id); } catch { /* ignore */ }
    this.champs.forEach((c, i) => {
      const g = this.cards[i];
      const [x, y, w, h] = g.getData('rect') as number[];
      const on = c.id === id;
      g.clear();
      g.fillStyle(on ? 0x2a2440 : C.panel, 1).fillRoundedRect(x, y, w, h, 18);
      g.lineStyle(on ? 4 : 2, on ? C.accent : 0x3d3560, 1).strokeRoundedRect(x, y, w, h, 18);
    });
    this.detail?.destroy();
    const c = this.champs.find((ch) => ch.id === id)!;
    const root = this.add.container(0, 0);
    this.detail = root;
    const dy = this.cardsDy;
    const g = this.add.graphics();
    // Panel height is set once the text below is laid out.
    root.add(g);
    root.add(champIcon(this, 92, 501 + dy, c.id, 46).root);
    root.add(text(this, 126, 484 + dy, `${c.name}, ${c.title}`, 28, '#f3efe0', { fontStyle: 'bold' }));
    const starter = c.starter.map((s) => ITEM_BY_ID[s]?.name ?? s).join(' and ');
    const reach = c.auto?.orbit ? (c.auto.orbit.look === 'boulder' ? 'swinging boulder' : 'spinning sword') : c.body.attackRange >= 200 ? 'long range' : 'melee range';
    const sub = text(this, 70, 526 + dy, `${c.role} · ${c.baseHp} HP · ${reach} · starts with ${starter}`, 18, hex(C.accent), { wordWrap: { width: W - 140 } });
    root.add(sub);
    const statsLine = text(this, 70, 526 + dy + sub.height + 10, this.statsText(c.id, c.name.split(' ')[0]), 17, '#c7f9d4', { wordWrap: { width: W - 140 } });
    root.add(statsLine);
    const kit = text(this, 70, statsLine.y + statsLine.height + 14,
      `Passive: ${c.passive}\n\nA1 · ${c.skills[0].desc}\n\nA2 · ${c.skills[1].desc}\n\nUlt · ${c.ultimate}`,
      15, '#e7e2f7', { wordWrap: { width: W - 140 }, lineSpacing: 1 });
    root.add(kit);
    // Recommended stats and signature item: tap for the full tooltip.
    const ry = kit.y + kit.height + 14, rh = 50;
    const rg = this.add.graphics();
    rg.fillStyle(0x3b2f14, 1).fillRoundedRect(60, ry, W - 120, rh, 12);
    rg.lineStyle(2, C.gold, 1).strokeRoundedRect(60, ry, W - 120, rh, 12);
    root.add(rg);
    root.add(text(this, 76, ry + rh / 2, `⭐ ${buildSummary(c.id)}`, 16, '#fde68a', { fontStyle: 'bold', wordWrap: { width: W - 260 } }).setOrigin(0, 0.5));
    root.add(text(this, W - 76, ry + rh / 2, 'Build ›', 16, '#f3efe0').setOrigin(1, 0.5));
    root.add(this.add.zone(60, ry, W - 120, rh).setOrigin(0).setInteractive({ useHandCursor: true })
      .on('pointerup', () => { sfx.play('click'); showBuildInfo(this, c); }));
    this.panelBottom = Math.max(900 + dy, ry + rh + 18);
    g.fillStyle(C.panel, 1).fillRoundedRect(40, 460 + dy, W - 80, this.panelBottom - 460 - dy, 20);
    // Run buttons (76 tall), then the shorter tutorial button.
    this.layoutRunButtons();
  }
}

