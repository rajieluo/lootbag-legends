import Phaser from 'phaser';
import { CHAMPIONS, CHAMPION_LIST, ITEM_BY_ID, isReleased, type ChampionDef } from '../data';
import { TWIST_BY_ID, dailyFor, untilNext } from '../game/daily';
import { dailyStreak, loadDailyRun, resultFor } from '../game/dailyStore';
import { devUnlocked, gauntletUnlocked, lockedChampions, playableChampions } from '../game/devUnlock';
import { GAUNTLET_SAVE_KEY, loadRun, newRun, newTutorialRun, saveRun } from '../game/run';
import { isDuo } from '../game/duo';
import { SEARRA_ID, searraRunsLeft } from '../game/searraEvent';
import { loadChallengeRun } from '../game/run';
import { accounts } from '../game/accounts';
import { accountPanelIsOpen, handlePasswordResetLink, isAuthLinkHash, openAccountPanel } from '../ui/accountPanel';
import { onCloudSync } from '../game/cloudSave';
import { startChallenge } from '../ui/challengeFlow';
import { markTutorialSeen, tutorialSeen } from '../game/tutorial';
import { loadPastRuns } from '../game/runHistory';
import { session } from '../game/session';
import { ghosts } from '../game/ghosts';
import { C, FONT_DISPLAY, H, INK, W, button, text } from '../ui/theme';
import { arena3dEnabled } from '../arena3d/settings';
import { wornBy } from '../game/wardrobe';
import { champion3dHero, champion3dStill } from '../ui/champion3d';
import { glow, nightBackground, panel, panelTexture } from '../ui/paint';
import { openCosmetics } from '../ui/cosmeticsNav';
import { icon, type IconName } from '../ui/icons';
import { SKILL_ICON } from '../ui/skillInfo';
import { artKey } from '../ui/artTextures';
import { volumeSlider } from '../ui/soundButton';
import { showFightSettings } from '../ui/fightSettings';
import { showGhostPanel } from '../ui/ghostPanel';
import { ghostReward, hasGhostResults, knownGhostResults, loadGhostResults, winPct } from '../game/ghostResults';
import { sfx, voice } from '../audio/sfx';
import { tipLink } from '../ui/tipJar';
import { wakeRendering } from '../ui/frameRate';
import { champIcon } from '../ui/championView';
import { WINNING_BOARDS } from '../data/winningBoards';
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
import { seasonView } from '../game/seasonPass';
import { champMastery, loadMastery, masteryTitle, payMasteryRewards, ownFrame, portraitFrame, totalXp, type MasteryState } from '../game/mastery';
import { drawBar, levelLabel, masteryCrest, xpLine } from '../ui/masteryView';
import { loadCosmetics } from '../game/cosmetics';
import { sendRun, takeTicket } from '../game/serverWallet';
import { frameImage } from '../ui/cosmeticFx';

/** A run opened from a share link (`?r=`) is shown once, before the menu, on the first visit. */
let sharedPending = shareCodeFromUrl();
/** A fight sent as a replay link (`?f=`) plays once, before the menu, on the first visit. */
let replayPending = replayCodeFromUrl();

const PICK_KEY = 'backpack-battler:champion';
/** A challenge link opens once per page load, not every time the menu shows. */
let challengeLinkHandled = false;
/**
 * Home layout, "Arcane Night" (Roger, Dec 8). Top to bottom: name + sound, logo, tagline, streak pill,
 * the picked champion's card, the roster strip, run buttons, Item index / Past runs / Replays, footer.
 */
const EDGE = 24, GAP = 12, ROW1_Y = 56, SLIDER_W = 170, FULL = W - 2 * EDGE;
const SOUND_X = W - EDGE - 14 - SLIDER_W - 44; // the slider's knob stops at the right margin
const HERO_Y = 372, HERO_H = 260, PORTRAIT = 208, INFO_X = EDGE + 26 + PORTRAIT + 26;
const ROSTER_Y = 688, ROSTER_D = 72, ROSTER_PITCH = 90, PLAY_Y = 790, ROW_Y = 901, NAV_Y = 1001, NAV_H = 84, FIGHTS_Y = 1077, FIGHTS_W = 240;
/** Test runs (Roger): `?legendary` in the URL starts new runs with the champion's Legendary in storage (never recorded as a ghost). */
const TEST_LEGENDARY = import.meta.env.VITE_LEGENDARY_TEST === '1' || (typeof location !== 'undefined' && new URLSearchParams(location.search).has('legendary'));
/**
 * Stacking experiment (data/stacks.ts, Roger Dec 30): `?stacking` starts new runs where two of the same item stack;
 * `?stacking=3` lets two stacks stack once more. Test runs: no ghosts, no Stardust.
 */
const STACKING = (() => {
  const v = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('stacking');
  return v === null ? undefined : v === '3' ? 4 : 2;
})();

const shortName = (c: ChampionDef) => c.name.split(' ')[0];
/** Shrinks a text to at most `maxW` wide. */
const fitWidth = <T extends Phaser.GameObjects.Text>(t: T, maxW: number): T => t.setScale(t.width > maxW ? maxW / t.width : 1);

export class MenuScene extends Phaser.Scene {
  private picked = CHAMPION_LIST[0].id;
  /** Champions in the picker: released ones plus this device's dev unlocks (Roger, Dec 4). */
  private champs = playableChampions();
  /** The picked champion's card; rebuilt on every pick. */
  private hero?: Phaser.GameObjects.Container;
  /** Gold ring and glow around the picked champion in the roster strip. */
  private rosterMark?: Phaser.GameObjects.Container;
  private rosterAt: Record<string, { x: number; y: number; d: number }> = {};
  /** How far a second roster row pushes the run buttons and the screens row down. */
  private below = 0;
  /** Second line of the New run button when it is the main action: "with Brakka". */
  private newRunSub?: Phaser.GameObjects.Text;
  private sheet?: Phaser.GameObjects.Container;
  private stats!: PlayerStats;
  private mastery!: MasteryState;
  private syncPending = false;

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
    nightBackground(this);
    this.sheet = undefined;
    this.champs = playableChampions();
    if (!this.champs.some((c) => c.id === this.picked)) this.picked = this.champs[0].id;
    try {
      const saved = localStorage.getItem(PICK_KEY);
      if (saved && this.champs.some((c) => c.id === saved)) this.picked = saved;
    } catch { /* storage blocked: keep the default */ }
    this.openChallengeLink();
    this.stats = loadStats();
    this.mastery = loadMastery();
    // New Stardust, cosmetics or mastery from the player's account (another device): redraw, once the account screen is closed.
    this.syncPending = false;
    const offSync = onCloudSync(() => {
      if (!this.scene.isActive()) return;
      if (accountPanelIsOpen() || this.sheet) this.syncPending = true;
      else this.scene.restart();
    });
    this.events.once('shutdown', offSync);
    // Pays any mastery rewards not yet paid (levels from before mastery existed, or a run cut short).
    payMasteryRewards(this.mastery);
    // Top row: you and your settings (name, sound).
    volumeSlider(this, SOUND_X, ROW1_Y, SLIDER_W);
    this.nameChip();
    this.logo();
    // Dev unlocks (Roger, Dec 4) say which unreleased champions this device can play, in place of the tagline.
    const dev = devUnlocked();
    // A challenge run in progress takes the tagline's place.
    if (!this.challengeResume()) fitWidth(dev.length
      ? text(this, W / 2, 274, `Dev unlock: ${dev.map(shortName).join(', ')} · their runs only meet unlocked devices`, 18, '#fbbf24').setOrigin(0.5)
      : text(this, W / 2, 274, 'Win 10 battles before you lose 5 lives', 23, INK.dim).setOrigin(0.5), W - 40);
    this.streakChip();
    this.roster();
    this.runButtons();
    this.navRow();

    // Footer, from the bottom: Ko-fi link, ghost pool line (or the test-mode note), then the fight settings.
    if (TEST_LEGENDARY) text(this, W / 2, H - 70, 'Test mode: start with your Legendary + a Satchel · not saved as a ghost', 16, '#fbbf24').setOrigin(0.5);
    this.fightSettingsButton();
    this.ghostsButton();
    this.pick(this.picked);

    // Async PvP pool: other players' recorded runs you can be matched against.
    const poolText = text(this, W / 2, H - 70, '', 17, INK.dim).setOrigin(0.5).setVisible(!TEST_LEGENDARY);
    const showPool = () => {
      if (!poolText.active) return;
      const before = poolText.text;
      const where = ghosts.kind === 'shared' ? 'shared with everyone on this page' : ghosts.kind === 'supabase' ? 'from players online' : ghosts.kind === 'local' ? 'on this device only' : '';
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

  /** 3D fights or the classic ball view, and the battery saver (Roger, Dec 21: moved here from the Outfits screen). */
  private fightSettingsButton() {
    // Beside "Your ghosts" where the game has other players' runs, else on its own in the middle.
    const x = hasGhostResults() ? EDGE + FIGHTS_W / 2 : W / 2;
    button(this, x, FIGHTS_Y + this.below, FIGHTS_W, 44, `⚙ 3D fights: ${arena3dEnabled() ? 'ON' : 'OFF'}`, () => {
      this.sheet = showFightSettings(this, () => {
        this.sheet = undefined;
        if (this.syncPending) this.scene.restart();
      });
    }, { size: 20 });
  }

  /** How your past runs do against other players (Roger, Dec 24): their win rate, or the Stardust they earned you. */
  private ghostsButton() {
    if (!hasGhostResults()) return;
    const w = FULL - GAP - FIGHTS_W;
    const b = button(this, W - EDGE - w / 2, FIGHTS_Y + this.below, w, 44, '', () => {
      this.sheet = showGhostPanel(this, () => {
        this.sheet = undefined;
        // Collected Stardust shows on the Cosmetics button.
        if (this.syncPending || loadCosmetics().stardust !== before) this.scene.restart();
        else label();
      });
    }, { size: 20 });
    const before = loadCosmetics().stardust;
    const label = () => {
      if (!b.scene) return;
      const r = knownGhostResults(), due = r ? ghostReward(r).stardust : 0;
      b.label.setText(due ? `👻 Your ghosts: +${due} Stardust` : r?.fights ? `👻 Your ghosts: ${winPct(r)}% wins` : '👻 Your ghosts').setColor(due ? INK.gold : INK.main);
      wakeRendering();
    };
    label();
    void loadGhostResults().then(label);
  }

  /** Backpack emblem with a gold glow, and the two-line wordmark (the second line in gold). */
  private logo() {
    const cy = 172, ex = 190;
    glow(this, ex, cy, 120, 0xe8c170, 0.32);
    // Item art is rasterised in the background at startup: the emblem appears once its texture exists.
    const key = artKey('backpack');
    const show = () => { if (this.sys.isActive()) { this.add.image(ex, cy, key).setDisplaySize(152, 114); wakeRendering(); } };
    if (this.textures.exists(key)) show();
    else {
      const ev = Phaser.Textures.Events.ADD_KEY + key;
      this.textures.once(ev, show);
      this.events.once('shutdown', () => this.textures.off(ev, show));
    }
    const style = { fontFamily: FONT_DISPLAY, fontStyle: 'bold', letterSpacing: 3 };
    text(this, 290, cy - 30, 'LOOTBAG', 60, INK.main, style).setOrigin(0, 0.5);
    const legends = text(this, 290, cy + 32, 'LEGENDS', 60, INK.gold, style).setOrigin(0, 0.5);
    const grad = legends.context.createLinearGradient(0, 0, 0, legends.height);
    grad.addColorStop(0.15, '#fbe6a8');
    grad.addColorStop(0.9, '#c9953a');
    legends.setFill(grad as unknown as string);
  }

  /**
   * Every playable champion as a round portrait, in two rows (Roger, Dec 8): the top row takes the extra
   * one (4/3, 4/4, 5/4, 5/5). Tap to pick; the picked one gets a gold ring.
   */
  private roster() {
    // Champions this player hasn't unlocked yet (Hektor before Doom's arrival) close the strip as locked slots.
    const locked = lockedChampions();
    const n = this.champs.length + locked.length, rows = n >= 4 ? 2 : 1, perRow = Math.ceil(n / rows);
    const d = Math.min(ROSTER_D, Math.floor(FULL / perRow) - 16), step = Math.min(d + 34, FULL / perRow);
    this.rosterAt = {};
    this.rosterMark = this.add.container(0, 0);
    this.champs.forEach((c, i) => {
      const row = i < perRow ? 0 : 1, col = row ? i - perRow : i, inRow = row ? n - perRow : perRow;
      const x = W / 2 + (col - (inRow - 1) / 2) * step, y = ROSTER_Y + row * ROSTER_PITCH;
      this.rosterAt[c.id] = { x, y, d };
      const face = champIcon(this, x, y, c.id, d);
      if (arena3dEnabled()) champion3dStill(this, face.root, d, c.id, wornBy(c.id));
      // The champion's own mastery frame (Roger, Dec 21) round its roster portrait.
      frameImage(this, x, y, d * 0.9, ownFrame(c.id, this.mastery));
      // Mastery level (Roger, Dec 12): a small crest on the lower right once the champion has any XP.
      if (this.mastery.xp[c.id]) masteryCrest(this, x + d * 0.36, y + d * 0.36, champMastery(this.mastery, c.id), Math.round(d * 0.2));
      // Dev-unlocked, not released yet: a small tag on the portrait's lower edge.
      if (!isReleased(c.id)) text(this, x, y + d / 2 - 6, 'DEV', 12, '#fbbf24', { fontStyle: 'bold', stroke: '#120f26', strokeThickness: 4 }).setOrigin(0.5, 0).setDepth(5);
      this.add.zone(x, y, step, ROSTER_PITCH).setInteractive({ useHandCursor: true })
        .on('pointerup', () => {
          if (c.id === this.picked) return;
          sfx.play('click');
          this.pick(c.id);
          // Pick line (Roger, Dec 17), only on a tap, so opening the menu stays quiet.
          voice.preloadMoments(this.champs.map((ch) => ch.id), ['pick']);
          voice.moment(c.id, 'pick', { interrupt: true });
        });
    });
    locked.forEach((c, j) => {
      const i = this.champs.length + j;
      const row = i < perRow ? 0 : 1, col = row ? i - perRow : i, inRow = row ? n - perRow : perRow;
      this.lockedSlot(W / 2 + (col - (inRow - 1) / 2) * step, ROSTER_Y + row * ROSTER_PITCH, d, step, c.id);
    });
    // A second row pushes the buttons below it down.
    this.below = (rows - 1) * ROSTER_PITCH;
  }

  /** Main action in gold (Continue run, or New run when nothing is saved), the rest in a row below. */
  private runButtons() {
    const saved = loadRun();
    const half = (FULL - GAP) / 2;
    const startNew = () => {
      // Test run (Roger): open the game with ?legendary to start with your champion's Legendary in storage.
      sendRun(saved); // dropped: its fights still count toward missions
      session.run = newRun(undefined, this.picked, { legendary: TEST_LEGENDARY, stacking: STACKING, startXp: totalXp(), ticket: TEST_LEGENDARY || STACKING ? null : takeTicket() });
      saveRun(session.run);
      this.scene.start('shop');
    };
    const big = (label: string, sub: string, onClick: () => void) => {
      const b = button(this, W / 2, PLAY_Y + this.below, FULL, 104, label, onClick, { primary: true, display: true, size: 32 });
      b.label.setY(-14);
      const ic = icon(this, -b.label.width / 2 - 30, -14, 'fight', 34, 0x2a1c05);
      const subT = fitWidth(text(this, 0, 26, sub, 19, INK.onGold, { fontStyle: 'bold' }).setOrigin(0.5), FULL - 40);
      b.add([ic, subT]);
      return subT;
    };
    this.newRunSub = undefined;
    if (saved) {
      const sc = CHAMPION_LIST.find((c) => c.id === saved.championId);
      const lives = `${saved.lives} ${saved.lives === 1 ? 'life' : 'lives'} left`, wins = `${saved.wins} ${saved.wins === 1 ? 'win' : 'wins'}`;
      big('Continue run', `${sc ? shortName(sc) : 'Brakka'} · Round ${saved.round} · ${wins} · ${lives}`, () => {
        session.run = saved;
        this.scene.start('shop');
      });
      if (!gauntletUnlocked()) {
        button(this, EDGE + half / 2, ROW_Y + this.below, half, 72, 'New run', startNew, { display: true });
        this.dailyCard(W - EDGE - half / 2, half);
        return;
      }
      // Three across: New run, Daily and the Gauntlet (Roger, Dec 15). Only where its code was entered (Roger, Dec 30).
      const third = (FULL - 2 * GAP) / 3;
      button(this, EDGE + third / 2, ROW_Y + this.below, third, 72, 'New run', startNew, { display: true });
      this.dailyCard(W / 2, third);
      this.gauntletCard(W - EDGE - third / 2, third);
    } else {
      this.newRunSub = big('New run', '', startNew);
      if (!gauntletUnlocked()) { this.dailyCard(W / 2, FULL); return; }
      this.dailyCard(EDGE + half / 2, half);
      this.gauntletCard(W - EDGE - half / 2, half);
    }
  }

  /** Duo Gauntlet (Roger, Dec 15): two champions, three bosses. Opens its own screen (pick two, or continue). */
  private gauntletCard(x: number, w: number) {
    const saved = loadRun(GAUNTLET_SAVE_KEY);
    const going = isDuo(saved) ? saved : null;
    const h = 72, y = ROW_Y + this.below;
    const root = this.add.container(x, y);
    root.add(this.add.image(0, 0, panelTexture(this, w, h, { hi: !!going, radius: 14 })).setDisplaySize(w + 32, h + 32));
    const left = -w / 2 + 18;
    root.add(text(this, left + 20, 0, '👑', 32).setOrigin(0.5));
    root.add(text(this, left + 50, -15, 'GAUNTLET', w > 260 ? 22 : 20, INK.gold, { fontFamily: FONT_DISPLAY, fontStyle: 'bold', letterSpacing: 1 }).setOrigin(0, 0.5));
    const sub = going ? `Round ${going.round} · continue` : w > 260 ? 'Two champions · 3 bosses' : '2 champs · 3 bosses';
    root.add(fitWidth(text(this, left + 50, 17, sub, 18, INK.dim).setOrigin(0, 0.5), w - 80));
    root.setSize(w, h).setInteractive({ useHandCursor: true }).on('pointerup', () => { sfx.play('click'); this.scene.start('gauntlet'); });
  }

  /**
   * Daily challenge (Roger, Dec 12): a gold-trimmed card under the main button with today's champion and
   * twist, or your result once played, and the daily streak. Opens the daily screen.
   */
  private dailyCard(x: number, w: number) {
    const d = dailyFor();
    const done = resultFor(d.day);
    const going = loadDailyRun();
    const tw = TWIST_BY_ID[d.twist];
    const streak = dailyStreak(d.day);
    const h = 72, wide = w > FULL * 0.7, y = ROW_Y + this.below;
    const root = this.add.container(x, y);
    root.add(this.add.image(0, 0, panelTexture(this, w, h, { hi: !done, radius: 14 })).setDisplaySize(w + 32, h + 32));
    const left = -w / 2 + 18;
    root.add(text(this, left + 20, 0, done ? '✅' : '🎯', 34).setOrigin(0.5));
    const title = wide ? `Daily challenge #${d.number}` : `Daily #${d.number}`;
    root.add(text(this, left + 50, -15, title.toUpperCase(), wide ? 22 : 20, INK.gold, { fontFamily: FONT_DISPLAY, fontStyle: 'bold', letterSpacing: 1 }).setOrigin(0, 0.5));
    const champ = shortName(CHAMPIONS[d.championId] ?? CHAMPION_LIST[0]);
    const sub = done
      ? `${done.wins} ${done.wins === 1 ? 'win' : 'wins'} · see today's board`
      : going?.daily?.day === d.day
        ? `Round ${going.round} · tap to continue`
        : wide ? `${champ} · ${tw.icon} ${tw.name}` : `${champ} · ${tw.icon}`;
    root.add(fitWidth(text(this, left + 50, 17, sub, 18, INK.dim).setOrigin(0, 0.5), w - 90 - (wide ? 150 : 40)));
    if (wide) {
      root.add(text(this, w / 2 - 18, -14, streak ? `🔥 ${streak} ${streak === 1 ? 'day' : 'days'}` : 'NEW', 19, streak ? INK.good : INK.gold, { fontStyle: 'bold' }).setOrigin(1, 0.5));
      root.add(text(this, w / 2 - 18, 16, `ends in ${untilNext()}`, 16, INK.dim).setOrigin(1, 0.5));
    } else if (streak) root.add(text(this, w / 2 - 14, -15, `🔥${streak}`, 18, INK.good, { fontStyle: 'bold' }).setOrigin(1, 0.5));
    root.setSize(w, h).setInteractive({ useHandCursor: true }).on('pointerup', () => { sfx.play('click'); this.scene.start('daily'); });
  }

  /**
   * The other screens: Item index, your history (Past runs + Replays) side by side (Roger, Dec 6), and
   * Cosmetics with your Stardust (Roger, Dec 12).
   */
  private navRow() {
    // How to play joined this row when the daily card took its place (Roger, Dec 12), and the season with the 3D
    // port: six across.
    const third = (FULL - 5 * GAP) / 6;
    const nav = (i: number, name: IconName, label: string, onClick: () => void, count = 0) => {
      const b = button(this, EDGE + third / 2 + i * (third + GAP), NAV_Y + this.below, third, NAV_H, label, onClick, { size: 15 });
      b.label.setFontStyle('bold').setY(22);
      b.add(icon(this, 0, -18, name, 30));
      if (count) {
        // Saved replays: a small gold count badge after the label.
        const n = text(this, 0, 22, String(count), 16, INK.onGold, { fontStyle: 'bold' }).setOrigin(0.5);
        const bw = Math.max(24, n.width + 14), bx = b.label.width / 2 + 8 + bw / 2;
        b.label.setX(-(bw + 8) / 2);
        const g = this.add.graphics();
        g.fillStyle(0xe8c170, 1).fillRoundedRect(bx - (bw + 8) / 2 - bw / 2, 22 - 11, bw, 22, 11);
        n.setX(bx - (bw + 8) / 2);
        b.add([g, n]);
      }
    };
    // Tutorial (Roger, Dec 2): a short scripted run; offered once to new players, replayable from here.
    nav(0, 'cap', 'How to play', () => this.startTutorial());
    // Item index: every item's shape, price, effect and recipe.
    nav(1, 'book', 'Item index', () => this.scene.start('index'));
    // Past runs on this device (same screen as the end of a run, opened on the list).
    nav(2, 'scroll', 'Past runs', () => this.scene.start('end', { browse: true }));
    // Saved replays (Roger, Dec 5), next to Past runs (Roger, Dec 6). The list says how to save one when empty.
    nav(3, 'film', 'Replays', () => showSavedReplays(this), loadSavedReplays().length);
    // Cosmetics: the Stardust balance sits where the other buttons have their icon; a dot when a look was just given.
    const cs = loadCosmetics();
    const b = button(this, EDGE + third / 2 + 4 * (third + GAP), NAV_Y + this.below, third, NAV_H, 'Cosmetics', () => openCosmetics(this, this.picked), { size: 15 });
    b.label.setFontStyle('bold').setY(22);
    const bal = text(this, 0, -18, String(cs.stardust), 22, INK.gold, { fontStyle: 'bold' }).setOrigin(0.5);
    const star = icon(this, 0, -18, 'stardust', 24, 0xbfa8ff);
    bal.setX(14);
    star.setX(14 - bal.width / 2 - 16);
    b.add([star, bal]);
    if (cs.unseen.length) {
      const dot = this.add.graphics().fillStyle(0xf87171, 1).fillCircle(third / 2 - 14, -NAV_H / 2 + 14, 7);
      b.add(dot);
    }
    // The season: its pass tier where the other buttons have their icon; a dot when a reward is waiting.
    const sv = seasonView();
    const sb = button(this, EDGE + third / 2 + 5 * (third + GAP), NAV_Y + this.below, third, NAV_H, 'Season', () => this.scene.start('season'), { size: 15 });
    sb.label.setFontStyle('bold').setY(22);
    if (sv.season) sb.add(text(this, 0, -18, `Tier ${sv.tier}`, 19, `#${sv.season.color2.toString(16)}`, { fontStyle: 'bold' }).setOrigin(0.5));
    else sb.add(icon(this, 0, -18, 'chart', 30));
    if (sv.waiting || (sv.season && !sv.seen)) sb.add(this.add.graphics().fillStyle(0xf87171, 1).fillCircle(third / 2 - 14, -NAV_H / 2 + 14, 7));
    if (takeReopenReplays()) this.time.delayedCall(0, () => showSavedReplays(this));
  }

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
    root.add(panel(this, bx, by, BW, BH, { radius: 22 }));
    root.add(text(this, W / 2, by + 70, '🎒', 70).setOrigin(0.5));
    root.add(text(this, W / 2, by + 150, 'New here?', 40, INK.main, { fontFamily: FONT_DISPLAY, fontStyle: 'bold' }).setOrigin(0.5));
    root.add(text(this, W / 2, by + 205, 'Learn by playing: 3 quick practice rounds.', 21, '#c9c2e6', { align: 'center', wordWrap: { width: BW - 60 } }).setOrigin(0.5));
    root.add(button(this, W / 2, by + BH - 150, BW - 80, 80, 'Play the tutorial', () => { root.destroy(); this.startTutorial(); }, { primary: true, display: true, size: 26 }));
    root.add(button(this, W / 2, by + BH - 60, BW - 80, 56, 'Skip, I know how to play', () => { markTutorialSeen(); root.destroy(); }, { size: 20 }));
  }

  /** A challenge run in progress (its own save slot): a resume button over the logo's corner. */
  private challengeResume(): boolean {
    const run = loadChallengeRun();
    if (!run?.challenge) return false;
    button(this, W / 2, 274, 460, 52, `🎯 Continue vs ${run.challenge.ownerName} · round ${run.round}`, () => {
      session.run = run;
      session.battle = null;
      this.scene.start('shop');
    }, { size: 19, fill: 0x854d0e });
    return true;
  }

  /** `?challenge=<player id>` (a shared challenge link): open that challenge once, then drop it from the URL. */
  private openChallengeLink() {
    if (challengeLinkHandled || typeof location === 'undefined') return;
    challengeLinkHandled = true;
    // A password reset email links back here (Roger, Dec 11): set the new password first.
    if (isAuthLinkHash(location.hash)) {
      markTutorialSeen();
      void handlePasswordResetLink().then(() => { if (this.scene.isActive()) this.scene.restart(); });
      return;
    }
    const params = new URLSearchParams(location.search);
    const id = params.get('challenge');
    if (!id) return;
    params.delete('challenge');
    try { history.replaceState(null, '', location.pathname + (params.toString() ? `?${params}` : '') + location.hash); } catch { /* sandboxed */ }
    markTutorialSeen(); // came to play a friend: don't interrupt with the tutorial offer
    void startChallenge(this, id);
  }

  /**
   * Name chip (Roger, Dec 1) and account (Roger, Dec 3): shows your account name (and challenges
   * waiting for you) or your device name; tap for the account screen.
   */
  /**
   * Player name (Roger, Dec 1): top row, tap to change. Saved with your ghost runs so opponents see it.
   * Asked once on a device's first visit (Skip is fine: ghosts then show as "A player").
   */
  private nameChip() {
    // Fills the first row from the left edge up to the sound button.
    let account: string | null = null, waiting = 0;
    const w = SOUND_X - 28 - GAP - EDGE;
    const chip = button(this, EDGE + w / 2, ROW1_Y, w, 56, '', () => {
      const before = playableChampions().length;
      void openAccountPanel({
        onPlay: (id) => startChallenge(this, id), onSetName: () => edit(false),
        // Redraw for synced progress, or a champion (un)locked by code on the profile screen.
        onClose: () => { if ((this.syncPending || playableChampions().length !== before) && this.scene.isActive()) this.scene.restart(); else void refresh(); },
      });
    }, { size: 22 });
    chip.label.setOrigin(0, 0.5).setX(-w / 2 + 54).setFontStyle('bold');
    chip.add([icon(this, -w / 2 + 30, 0, 'user', 24), icon(this, w / 2 - 28, 0, 'edit', 20, 0xa59fc0)]);
    const fit = () => {
      if (!chip.scene) return;
      chip.label.setText(account ? `${account}${waiting ? ` · 📬 ${waiting}` : ''}` : getPlayerName() || 'Set your name');
      fitWidth(chip.label, w - 110);
    };
    const refresh = async () => {
      try {
        const svc = await accounts();
        const me = svc ? await svc.me() : null;
        account = me && svc?.passwords ? me.username : null;
        waiting = me && svc?.sendByName ? (await svc.inbox()).length : 0;
      } catch { /* offline: keep the device name */ }
      fit();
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
    void refresh();
    // First visit: the name first, then the tutorial offer.
    if (shouldAskName()) void edit(true).then(() => { if (chip.scene) this.offerTutorial(); });
    else this.offerTutorial();
  }

  /** Your lifetime stats with a champion, for the champion card (short) and the details sheet (full). */
  private statsText(id: string, full: boolean): string {
    const cs = champStats(this.stats, id);
    if (!cs.runs) return 'No finished runs yet';
    const fights = cs.fightWins + cs.fightLosses;
    const pct = fights ? Math.round((cs.fightWins / fights) * 100) : 0;
    const runs = `${cs.runs} ${cs.runs === 1 ? 'run' : 'runs'}`;
    // 10-win runs if you have any, otherwise your best run so far (Roger, Dec 2).
    const top = cs.perfectRuns ? `${cs.perfectRuns}× 10-win ${cs.perfectRuns === 1 ? 'run' : 'runs'}` : `best run ${cs.bestRun} ${cs.bestRun === 1 ? 'win' : 'wins'}`;
    return full
      ? `${cs.fightWins}–${cs.fightLosses} fights, ${pct}% · ${runs} · avg ${avgWins(cs).toFixed(1)} wins/run · ${top}`
      : `${cs.fightWins} wins · ${cs.fightLosses} losses · ${top}`;
  }

  /** Mastery for the details sheet: just the level and XP (Roger, Dec 22). */
  private masteryText(id: string): string {
    const m = champMastery(this.mastery, id);
    return `Level ${levelLabel(m)} · ${xpLine(m)}`;
  }

  /**
   * Overall streak (Roger, Dec 2): 10-win runs in a row with any champion, a slim pill under the tagline.
   * Not the in-run 🔥 fight streak, which lives on the shop and battle screens.
   */
  private streakChip() {
    const { streak, bestStreak } = this.stats;
    const cy = 328, h = 44;
    const [fill, line] = streak > 0 ? streakColors(streak) : [0x2a2350, 0x8f7a4a];
    const g = this.add.graphics();
    const ic = icon(this, 0, cy, 'trophy', 24, streak > 0 ? 0xffffff : 0xe8c170);
    const main = text(this, 0, cy, `10-win streak: ${streak}`, 21, streak > 0 ? '#ffffff' : INK.main, { fontStyle: 'bold' }).setOrigin(0, 0.5);
    const sub = text(this, 0, cy, bestStreak > 0 ? `best ${bestStreak} in a row` : 'win 10 fights in a run to start one', 17, streak > 0 ? '#fff7ed' : INK.dim).setOrigin(0, 0.5);
    const w = 20 + 24 + 10 + main.width + 12 + sub.width + 20, x = W / 2 - w / 2;
    ic.setX(x + 32);
    main.setX(x + 54);
    sub.setX(x + 54 + main.width + 12);
    g.fillStyle(fill, 1).fillRoundedRect(x, cy - h / 2, w, h, h / 2);
    g.lineStyle(1.5, line, 1).strokeRoundedRect(x, cy - h / 2, w, h, h / 2);
  }

  /**
   * A champion this player hasn't unlocked (Roger, Dec 5): Hektor waits behind a lock until Doom arrives at the end of
   * any finished run. No portrait, so who it is stays a surprise until the reveal; tapping it gives the hint.
   * Searra (Roger, Dec 21) waits the same way until her arrival after the third run; her slot glows like embers.
   */
  private lockedSlot(x: number, y: number, d: number, step: number, id: string) {
    const her = id === SEARRA_ID, left = her ? searraRunsLeft() : 0;
    const hint = !her ? 'Someone is watching your runs… finish one to find out who.'
      : left > 1 ? `Something stirs in the embers… finish ${left} more runs to wake it.` : 'Something stirs in the embers… finish a run to wake it.';
    const ink = her ? '#fdba74' : '#fca5a5';
    const g = this.add.graphics();
    g.fillStyle(her ? 0x1c0f08 : 0x1a0c14, 1).fillCircle(x, y, d / 2);
    g.lineStyle(2, her ? 0xfb923c : 0xef4444, 0.75).strokeCircle(x, y, d / 2);
    text(this, x, y - 2, '🔒', Math.round(d * 0.36)).setOrigin(0.5);
    text(this, x, y + d / 2 - 6, '???', 13, ink, { fontStyle: 'bold', stroke: '#120f26', strokeThickness: 4 }).setOrigin(0.5, 0).setDepth(5);
    let tip: Phaser.GameObjects.Text | undefined;
    this.add.zone(x, y, step, ROSTER_PITCH).setInteractive({ useHandCursor: true }).on('pointerup', () => {
      sfx.play('deny');
      tip?.destroy();
      const t = fitWidth(text(this, W / 2, y - d / 2 - 30, hint, 19, ink,
        { fontStyle: 'bold', backgroundColor: her ? '#2a1608' : '#2a0f14', padding: { x: 14, y: 8 } }).setOrigin(0.5).setDepth(60), W - 40);
      tip = t;
      this.tweens.add({ targets: t, alpha: 0, delay: 1800, duration: 400, onComplete: () => t.destroy() });
      wakeRendering();
    });
  }

  private pick(id: string) {
    this.picked = id;
    try { localStorage.setItem(PICK_KEY, id); } catch { /* ignore */ }
    const c = this.champs.find((ch) => ch.id === id)!;
    // Roster: gold glow and ring on the picked portrait.
    const at = this.rosterAt[id];
    if (this.rosterMark && at) {
      this.rosterMark.removeAll(true);
      const ring = this.add.graphics();
      ring.lineStyle(3, 0xe8c170, 1).strokeCircle(at.x, at.y, at.d / 2 + 5);
      this.rosterMark.add([glow(this, at.x, at.y, at.d / 2 + 22, 0xe8c170, 0.6), ring]);
    }
    this.newRunSub?.setText(`with ${shortName(c)}`);

    // The picked champion's card: big portrait, role, name, title, your record, and a way into the details.
    this.hero?.destroy();
    const root = this.add.container(0, 0);
    this.hero = root;
    const px = EDGE + 26 + PORTRAIT / 2, py = HERO_Y + HERO_H / 2, maxW = W - EDGE - 24 - INFO_X;
    const ring = this.add.graphics();
    ring.fillStyle(0x120f26, 1).fillCircle(px, py, PORTRAIT / 2 + 5);
    ring.lineStyle(2.5, 0xe8c170, 1).strokeCircle(px, py, PORTRAIT / 2 + 5);
    const face = champIcon(this, px, py, c.id, PORTRAIT);
    root.add([panel(this, EDGE, HERO_Y, FULL, HERO_H), glow(this, px, py, PORTRAIT / 2 + 34), ring, face.root]);
    // In 3D mode (Roger, Dec 21) the champion's model, in its outfit, takes the portrait's place and turns once round.
    if (arena3dEnabled()) champion3dHero(this, face.root, PORTRAIT, c.id, wornBy(c.id));
    // The frame this champion wears (shop or its own mastery frame): a little over the portrait's edge, so it fits the card.
    const frame = frameImage(this, px, py, PORTRAIT * 0.84, portraitFrame(c.id, this.mastery));
    if (frame) root.add(frame);
    let y = HERO_Y + 40;
    const m = champMastery(this.mastery, c.id);
    const title = masteryTitle(m);
    const roleT = text(this, INFO_X, y, title ? `${c.role.toUpperCase()} · ${title.toUpperCase()}` : c.role.toUpperCase(), 18, INK.gold, { fontStyle: 'bold', letterSpacing: 2 }).setOrigin(0, 0.5);
    root.add(roleT);
    // Mastery (Roger, Dec 12): level and an XP bar at the right end of the role row.
    const mBarW = 120, mRight = INFO_X + maxW;
    const mBar = this.add.graphics();
    drawBar(mBar, mRight - mBarW, y - 6, mBarW, 12, m.into / m.span);
    const mLv = text(this, mRight - mBarW - 10, y, `LV ${levelLabel(m)}`, 18, INK.main, { fontStyle: 'bold' }).setOrigin(1, 0.5);
    fitWidth(roleT, Math.max(60, mLv.x - mLv.width - 14 - INFO_X));
    root.add([mBar, mLv]);
    y += 44;
    root.add(fitWidth(text(this, INFO_X, y, shortName(c).toUpperCase(), 52, INK.main, { fontFamily: FONT_DISPLAY, fontStyle: 'bold', letterSpacing: 1.5 }).setOrigin(0, 0.5), maxW));
    y += 44;
    // Title only (Roger, Dec 23): the full name is in the details sheet.
    root.add(fitWidth(text(this, INFO_X, y, c.title, 24, INK.dim).setOrigin(0, 0.5), maxW));
    y += 26;
    const rec = text(this, INFO_X + 28, y, this.statsText(c.id, false), 19, INK.good, { fontStyle: 'bold', wordWrap: { width: maxW - 28 } });
    root.add([icon(this, INFO_X + 10, y + 12, 'chart', 20, 0x6fe0a0), rec]);
    // Skills, starting items and the recommended build live in the details sheet.
    const bw = 222, bh = 44, by = HERO_Y + HERO_H - 26 - bh / 2;
    const more = button(this, INFO_X + bw / 2, by, bw, bh, 'Skills and build', () => this.showDetails(c), { size: 20 });
    more.label.setFontStyle('bold').setX(-10);
    more.add(icon(this, more.label.width / 2 + 4, 0, 'next', 18));
    root.add(more);
    // The portrait opens the same sheet.
    root.add(this.add.zone(px, py, PORTRAIT, PORTRAIT).setInteractive({ useHandCursor: true }).on('pointerup', () => { sfx.play('click'); this.showDetails(c); }));
    wakeRendering();
  }

  /** Details sheet for a champion: stats, passive, A1 / A2 / Ult and the recommended build. Tap outside or ✕ to close. */
  private showDetails(c: ChampionDef) {
    this.sheet?.destroy();
    const root = this.add.container(0, 0).setDepth(60);
    this.sheet = root;
    const close = () => { root.destroy(); wakeRendering(); };
    root.add(this.add.rectangle(0, 0, W, H, 0x05040f, 0.78).setOrigin(0).setInteractive().on('pointerup', close));
    const body = this.add.container(0, 0);
    const X = EDGE + 22, IW = FULL - 44;
    let y = 24;
    // Head: portrait, name and title, role and reach tags, base stats.
    const pd = 124, pcx = X + pd / 2, pcy = y + pd / 2;
    const ring = this.add.graphics();
    ring.lineStyle(2.5, 0xe8c170, 1).strokeCircle(pcx, pcy, pd / 2 + 4);
    body.add([ring, champIcon(this, pcx, pcy, c.id, pd).root]);
    const border = frameImage(this, pcx, pcy, pd * 0.9, ownFrame(c.id, this.mastery));
    if (border) body.add(border);
    const hx = X + pd + 22, hw = IW - pd - 22 - 50;
    body.add(fitWidth(text(this, hx, y + 2, c.name.toUpperCase(), 34, INK.main, { fontFamily: FONT_DISPLAY, fontStyle: 'bold', letterSpacing: 1 }), hw));
    body.add(text(this, hx, y + 46, c.title, 21, INK.dim));
    const reach = c.auto?.orbit ? (c.auto.orbit.look === 'boulder' ? 'Swinging boulder' : 'Spinning sword') : c.body.attackRange >= 200 ? 'Long range' : 'Melee';
    let tx = hx;
    [c.role, reach].forEach((label, i) => {
      const t = text(this, 0, y + 92, label, 16, i ? INK.main : INK.onGold, { fontStyle: 'bold' }).setOrigin(0, 0.5);
      const tw = t.width + 24, g = this.add.graphics();
      if (i) g.fillStyle(0xe8c170, 0.1).fillRoundedRect(tx, y + 78, tw, 28, 14).lineStyle(1.5, 0xe8c170, 0.4).strokeRoundedRect(tx, y + 78, tw, 28, 14);
      else g.fillStyle(0xe8c170, 1).fillRoundedRect(tx, y + 78, tw, 28, 14);
      t.setX(tx + 12);
      body.add([g, t]);
      tx += tw + 8;
    });
    const stat = (name: IconName, color: number, value: string | number) => {
      const t = text(this, tx + 24, y + 124, String(value), 19, INK.main, { fontStyle: 'bold' }).setOrigin(0, 0.5);
      body.add([icon(this, tx + 10, y + 124, name, 20, color), t]);
      tx += 24 + t.width + 16;
    };
    tx = hx;
    stat('heart', 0xf0606a, c.baseHp);
    stat('sword', 0xf0a060, c.baseAd);
    stat('shield', 0xaab6cc, c.baseArmor);
    stat('ward', 0x7aa8ff, c.baseMr);
    y += pd + 18;
    const starter = c.starter.map((s) => ITEM_BY_ID[s]?.name ?? s).join(' and ');
    const line = (s: string, color: string, size = 18, style: Phaser.Types.GameObjects.Text.TextStyle = {}) => {
      const t = text(this, X, y, s, size, color, { wordWrap: { width: IW }, lineSpacing: 2, ...style });
      body.add(t);
      y += t.height;
      return t;
    };
    line(`Starts with ${starter}`, INK.gold, 18, { fontStyle: 'bold' });
    y += 4;
    line(this.statsText(c.id, true), INK.good, 17);
    y += 14;
    line('MASTERY', INK.gold, 15, { fontStyle: 'bold', letterSpacing: 1.5 });
    y += 2;
    line(this.masteryText(c.id), INK.main, 17);
    y += 14;
    line('PASSIVE', INK.gold, 15, { fontStyle: 'bold', letterSpacing: 1.5 });
    y += 2;
    line(c.passive, INK.main, 17);
    y += 14;
    // A1 / A2 / Ult: icon tile, name with its cost, then what it does.
    const ability = (tag: string, emoji: string, desc: string, ult = false) => {
      const cut = desc.indexOf(': ');
      const name = cut > 0 ? desc.slice(0, cut) : desc, rest = cut > 0 ? desc.slice(cut + 2) : '';
      const ax = X + 14 + 64 + 16, aw = IW - 14 - 64 - 16 - 14;
      const nameT = text(this, ax, 0, name, 19, INK.main, { fontStyle: 'bold', wordWrap: { width: aw } });
      const restT = text(this, ax, 0, rest.charAt(0).toUpperCase() + rest.slice(1), 16, '#cfc9e6', { wordWrap: { width: aw }, lineSpacing: 2 });
      const rh = Math.max(84, 12 + nameT.height + 4 + restT.height + 12);
      nameT.setY(y + 12);
      restT.setY(y + 12 + nameT.height + 4);
      const tile = this.add.graphics();
      const ty = y + rh / 2 - 32;
      tile.fillStyle(0x1a1536, 1).fillRoundedRect(X + 14, ty, 64, 64, 10);
      tile.lineStyle(1.5, ult ? 0xe8c170 : 0xa092dc, ult ? 1 : 0.5).strokeRoundedRect(X + 14, ty, 64, 64, 10);
      const tagT = text(this, 0, ty - 2, tag, 13, ult ? INK.onGold : '#120f26', { fontStyle: 'bold' }).setOrigin(0.5);
      const tagW = tagT.width + 14;
      tile.fillStyle(ult ? 0xe8c170 : 0xf1ecdf, 1).fillRoundedRect(X + 6, ty - 12, tagW, 20, 10);
      tagT.setX(X + 6 + tagW / 2);
      body.add([panel(this, X, y, IW, rh, { slot: true, radius: 12 }), tile, text(this, X + 46, ty + 32, emoji, 34).setOrigin(0.5), tagT, nameT, restT]);
      y += rh + 10;
    };
    ability('A1', SKILL_ICON[c.skills[0].fx], c.skills[0].desc);
    ability('A2', SKILL_ICON[c.skills[1].fx], c.skills[1].desc);
    ability('Ult', c.ult.icon, c.ultimate, true);
    y += 4;
    // Recommended stats and signature item: tap for the build guide (winning boards, stats, item).
    const rh = 60;
    body.add(panel(this, X, y, IW, rh, { gold: true, radius: 12 }));
    body.add(icon(this, X + 28, y + rh / 2, 'star', 24, 0xe8c170));
    body.add(text(this, X + 52, y + 9, WINNING_BOARDS[c.id] ? 'BUILD GUIDE · WINNING BOARDS' : 'BUILD GUIDE', 13, '#f3e2b4', { fontStyle: 'bold', letterSpacing: 1.5 }));
    body.add(fitWidth(text(this, X + 52, y + 28, buildSummary(c.id), 18, '#f3e2b4', { fontStyle: 'bold' }), IW - 52 - 46));
    body.add(icon(this, X + IW - 24, y + rh / 2, 'next', 20, 0xf3e2b4));
    body.add(this.add.zone(X, y, IW, rh).setOrigin(0).setInteractive({ useHandCursor: true })
      .on('pointerup', (_p: unknown, _x: number, _y: number, e?: Phaser.Types.Input.EventData) => { e?.stopPropagation(); sfx.play('click'); showBuildInfo(this, c, 80); }));
    y += rh + 24;
    // Close button, top right of the sheet.
    const x = button(this, EDGE + FULL - 22 - 24, 24 + 24, 48, 48, '', close, {});
    x.add(icon(this, 0, 0, 'close', 20));
    body.add(x);
    // The sheet is as tall as its text; a very long kit shrinks a little to stay on screen.
    const k = Math.min(1, (H - 48) / y);
    const sheetBg = panel(this, EDGE, 0, FULL, y, { radius: 20 });
    // Taps on the sheet itself don't close it.
    const guard = this.add.zone(EDGE, 0, FULL, y).setOrigin(0).setInteractive();
    guard.on('pointerup', (_p: unknown, _x: number, _y: number, e?: Phaser.Types.Input.EventData) => e?.stopPropagation());
    body.addAt(guard, 0);
    body.addAt(sheetBg, 0);
    body.setScale(k).setPosition((W - W * k) / 2, (H - y * k) / 2);
    root.add(body);
    wakeRendering();
  }
}
