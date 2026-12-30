import Phaser from 'phaser';
import { CHAMPIONS } from '../data';
import { TWIST_BY_ID, dailyFor, twistText, dayKey, untilNext, type Daily } from '../game/daily';
import { DAILY_BONUS_WINS, DAILY_STARDUST, DAILY_STARDUST_BONUS, dailyRewardsOn, dailyStardust, dailyStreak, loadDailyRun, resultFor, startDaily, type DailyResult } from '../game/dailyStore';
import { dailyRunProblem, rankEntries } from '../game/dailyBoard';
import { isPlayable } from '../game/devUnlock';
import { ghosts, type DailyEntry } from '../game/ghosts';
import { dailyLineup, loadDailyFoes } from '../game/dailyFoes';
import { loadPastRuns } from '../game/runHistory';
import { getPlayerName } from '../game/playerName';
import { session } from '../game/session';
import { shareText, shareUrl, shortShareUrl } from '../game/shareRun';
import { C, FONT_DISPLAY, H, INK, W, button, fitText, text } from '../ui/theme';
import { glow, nightBackground, panel } from '../ui/paint';
import { champIcon } from '../ui/championView';
import { canNativeShare, copyText, nativeShare, showCopyBox } from '../ui/shareText';
import { wakeRendering } from '../ui/frameRate';
import type { EndData } from './EndScene';
import '../game/dailyRewards';

const EDGE = 24, FULL = W - 2 * EDGE;
/** Leaderboard rows checked by replaying their fights (the top of the board plus your neighbours). */
const VERIFY_TOP = 10;
const short = (id: string) => CHAMPIONS[id]?.name.split(/[ ,]/)[0] ?? id;
const longDate = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric', timeZone: 'UTC' });

/** Verified (true) or rejected (false) leaderboard runs, kept for the session so a reopen is instant. */
const checked = new Map<string, boolean>();

/**
 * Daily challenge screen (Roger, Dec 12). Before playing: today's champion, twist and rules, and
 * Start (or Continue). After: your result, rank, the day's leaderboard and Share.
 */
export class DailyScene extends Phaser.Scene {
  private d!: Daily;
  private result: DailyResult | null = null;
  private board?: Phaser.GameObjects.Container;
  private status?: Phaser.GameObjects.Text;
  private entries: DailyEntry[] | null = null;

  constructor() {
    super('daily');
  }

  init(data: { day?: string }) {
    this.d = dailyFor(data?.day ?? dayKey());
    this.result = resultFor(this.d.day);
    this.entries = null;
    this.board = undefined;
  }

  create() {
    this.cameras.main.setBackgroundColor(C.bg);
    nightBackground(this);
    const back = button(this, EDGE + 70, 56, 140, 56, '‹ Home', () => this.scene.start('menu'), { size: 22 });
    back.label.setFontStyle('bold');
    if (this.result) this.after(this.result);
    else this.before();
    void this.loadBoard();
    // Countdown line stays current while the screen is open.
    this.time.addEvent({ delay: 30_000, loop: true, callback: () => { this.refreshFooter(); wakeRendering(); } });
  }

  private footer?: Phaser.GameObjects.Text;
  private refreshFooter() {
    const streak = dailyStreak(this.d.day);
    const today = this.d.day === dayKey();
    const parts = [streak ? `🔥 ${streak}-day streak` : '', today ? `new challenge in ${untilNext()}` : ''].filter(Boolean);
    this.footer?.setText(parts.join(' · '));
  }

  /** Today's challenge, before you play it. */
  private before() {
    const d = this.d, tw = TWIST_BY_ID[d.twist];
    text(this, W / 2, 150, 'DAILY CHALLENGE', 50, INK.gold, { fontFamily: FONT_DISPLAY, fontStyle: 'bold', letterSpacing: 2 }).setOrigin(0.5);
    text(this, W / 2, 206, `${longDate(d.day)} · #${d.number}`, 24, INK.dim).setOrigin(0.5);

    // Champion card.
    const cy = 252, ch = 210, pd = 160, px = EDGE + 30 + pd / 2;
    panel(this, EDGE, cy, FULL, ch);
    glow(this, px, cy + ch / 2, pd / 2 + 30);
    champIcon(this, px, cy + ch / 2, d.championId, pd);
    const ix = px + pd / 2 + 32;
    text(this, ix, cy + 58, "TODAY'S CHAMPION", 19, INK.gold, { fontStyle: 'bold', letterSpacing: 3 }).setOrigin(0, 0.5);
    fitText(text(this, ix, cy + 108, short(d.championId).toUpperCase(), 52, INK.main, { fontFamily: FONT_DISPLAY, fontStyle: 'bold', letterSpacing: 1.5 }).setOrigin(0, 0.5), W - EDGE - 24 - ix);
    text(this, ix, cy + 156, isPlayable(d.championId) ? 'the same for everyone' : 'not unlocked yet · free to play today', 22, INK.dim).setOrigin(0, 0.5);

    // Twist card.
    const ty = cy + ch + 26, th = 176;
    panel(this, EDGE, ty, FULL, th);
    text(this, EDGE + 30, ty + 36, 'TWIST OF THE DAY', 19, INK.gold, { fontStyle: 'bold', letterSpacing: 3 }).setOrigin(0, 0.5);
    text(this, EDGE + 30, ty + 80, `${tw.icon} ${tw.name}`, 32, INK.main, { fontStyle: 'bold' }).setOrigin(0, 0.5);
    text(this, EDGE + 30, ty + 108, twistText(d), 22, INK.dim, { wordWrap: { width: FULL - 60 }, lineSpacing: 4 });

    // Rules.
    const rules = [
      '🎲  Same shops and opponents for every player',
      '☝️  One try a day. Leave any time and come back',
      '🏆  Ranked by wins, then lives left',
      ...(dailyRewardsOn() ? [`✨  +${DAILY_STARDUST} Stardust for finishing, +${DAILY_STARDUST_BONUS} more at ${DAILY_BONUS_WINS}+ wins`] : []),
    ];
    rules.forEach((r, i) => text(this, EDGE + 14, ty + th + 48 + i * 46, r, 23, INK.main).setOrigin(0, 0.5));

    // Start, or continue a daily already under way.
    const going = loadDailyRun();
    const mine = going?.daily?.day === d.day ? going : null;
    const by = 1000;
    let starting = false;
    const start = button(this, W / 2, by, FULL, 104, mine ? 'Continue' : 'Start', async () => {
      if (starting) return;
      starting = true;
      // The day's opponents come from the regular pool (Roger, Dec 14): fetch the lineup first (kept on the device after).
      if (!dailyLineup(d.day)) {
        this.status?.setText('Finding today\'s opponents…');
        await ghosts.readyWithin(8000);
        await Promise.race([loadDailyFoes(d.day), new Promise((res) => setTimeout(res, 8000))]);
        if (!this.sys.isActive()) return;
      }
      const run = startDaily(d);
      if (!run) return this.scene.restart({ day: d.day });
      session.run = run;
      session.battle = null;
      this.scene.start('shop');
    }, { primary: true, display: true, size: 34 });
    if (mine) {
      start.label.setY(-14);
      start.add(text(this, 0, 26, `Round ${mine.round} · ${mine.wins} wins · ${mine.lives} lives`, 19, INK.onGold, { fontStyle: 'bold' }).setOrigin(0.5));
    }
    this.footer = text(this, W / 2, by + 84, '', 21, INK.dim).setOrigin(0.5);
    this.refreshFooter();
    // Who's played so far (filled in once the board loads).
    this.status = text(this, W / 2, by + 126, '', 20, INK.dim).setOrigin(0.5);
    button(this, W / 2, H - 70, 360, 64, "🏆 Today's board", () => this.showBoardOverlay(), { size: 22 });
  }

  /** Your finished daily: result, rank, leaderboard, share. */
  private after(r: DailyResult) {
    const d = this.d;
    const losses = r.results.filter((w) => !w).length;
    text(this, W / 2, 140, `DAILY #${d.number} · ${r.wins} ${r.wins === 1 ? 'WIN' : 'WINS'}`, 44, INK.gold, { fontFamily: FONT_DISPLAY, fontStyle: 'bold', letterSpacing: 1.5 }).setOrigin(0.5);
    text(this, W / 2, 192, `${short(r.championId)} · ${TWIST_BY_ID[d.twist].icon} ${TWIST_BY_ID[d.twist].name} · ${r.wins}–${losses}`, 23, INK.dim).setOrigin(0.5);
    // One square per fight.
    const sq = 34, gap = 6, n = r.results.length, gx = W / 2 - (n * sq + (n - 1) * gap) / 2;
    const g = this.add.graphics();
    r.results.forEach((won, i) => g.fillStyle(won ? 0x3fb76b : 0xd9534f, 1).fillRoundedRect(gx + i * (sq + gap), 222, sq, sq, 6));
    this.status = text(this, W / 2, 292, 'Loading the leaderboard…', 23, INK.main, { fontStyle: 'bold' }).setOrigin(0.5);
    if (dailyRewardsOn()) text(this, W / 2, 330, `✨ +${dailyStardust(r)} Stardust`, 21, INK.good, { fontStyle: 'bold' }).setOrigin(0.5);
    this.board = this.add.container(0, 0);
    const half = (FULL - 12) / 2;
    button(this, EDGE + half / 2, 1100, half, 90, '📤 Share', () => this.share(r), { primary: true, size: 28 });
    button(this, W - EDGE - half / 2, 1100, half, 90, 'Home', () => this.scene.start('menu'), { size: 28 });
    this.footer = text(this, W / 2, 1180, '', 21, INK.dim).setOrigin(0.5);
    this.refreshFooter();
    // Make the short link now, so the Share tap can open the share sheet straight away (it needs the tap).
    // Waits for the online pool first: opened right after the page loads, it may not be connected yet.
    this.shareLink = null;
    this.linkPending = true;
    const past = loadPastRuns().find((p) => p.runId === r.runId);
    void ghosts.readyWithin(8000).then(async () => {
      if (ghosts.kind === 'supabase') {
        const last = past?.history[past.history.length - 1];
        if (await ghosts.storeForShare(r.runId, last?.enemyBoard, past?.history)) this.shareLink = shortShareUrl(r.runId);
      }
      this.linkPending = false;
    });
  }
  private shareLink: string | null = null;
  private linkPending = false;

  private async loadBoard() {
    await ghosts.readyWithin(8000);
    if (!this.sys.isActive()) return;
    const raw = await ghosts.dailyEntries(this.d.day);
    if (!this.sys.isActive()) return;
    this.entries = raw;
    this.redraw();
    await this.verify();
  }

  /** The ranked board without runs that failed their check. */
  private ranked(): DailyEntry[] {
    return rankEntries(this.entries ?? []).filter((e) => checked.get(e.runId) !== false);
  }

  /**
   * Replays the fights of the rows people see: the top of the board and the rows around you. Runs
   * that don't check out are dropped (and the board redrawn); your own run is trusted.
   */
  private async verify() {
    const mine = this.result?.runId;
    // Fights replay against the day's lineup: without it (offline) rows are shown unchecked.
    if (!(await loadDailyFoes(this.d.day)) || !this.sys.isActive()) return;
    for (let pass = 0; pass < 3; pass++) {
      const list = this.ranked();
      const me = list.findIndex((e) => e.runId === mine);
      const want = [...list.slice(0, VERIFY_TOP), ...(me >= 0 ? list.slice(Math.max(0, me - 1), me + 2) : [])]
        .filter((e) => e.runId !== mine && !checked.has(e.runId));
      if (!want.length) return;
      for (const e of want) {
        const g = await ghosts.fullRun(e.runId);
        if (!this.sys.isActive()) return;
        // Not downloadable (offline, another backend): shown unchecked rather than dropped.
        if (!g) continue;
        let ok = false;
        try { ok = dailyRunProblem(g, this.d) === null; } catch { ok = false; }
        checked.set(e.runId, ok);
        // Let the screen breathe between replays.
        await new Promise((res) => setTimeout(res, 0));
      }
      this.redraw();
    }
  }

  private redraw() {
    const list = this.ranked();
    const played = (this.entries ?? []).length;
    const mine = this.result?.runId;
    const myRank = list.findIndex((e) => e.runId === mine) + 1;
    if (this.result) {
      this.status?.setText(myRank ? `Rank #${myRank} of ${list.length}${list.length >= 20 ? ` · top ${Math.max(1, Math.round((myRank / list.length) * 100))}%` : ''}` : list.length ? `${list.length} finished today` : 'No other results yet');
      if (this.board) this.drawBoard(this.board, 370, 650, list, mine);
    } else {
      this.status?.setText(played ? `${played} ${played === 1 ? 'player has' : 'players have'} played today` : '');
    }
    wakeRendering();
  }

  /** The leaderboard panel: top rows, then a gap and the rows around you. Tap a row to see that run. */
  private drawBoard(c: Phaser.GameObjects.Container, y: number, h: number, list: DailyEntry[], mine?: string) {
    c.removeAll(true);
    c.add(panel(this, EDGE, y, FULL, h));
    c.add(text(this, EDGE + 26, y + 34, "TODAY'S BOARD", 19, INK.gold, { fontStyle: 'bold', letterSpacing: 3 }).setOrigin(0, 0.5));
    if (!list.length) {
      c.add(text(this, W / 2, y + h / 2, this.entries ? 'No finished runs yet. Check back later!' : 'Loading…', 22, INK.dim).setOrigin(0.5));
      return;
    }
    const rowH = 52, maxRows = Math.floor((h - 100) / rowH);
    const me = list.findIndex((e) => e.runId === mine);
    let rows: (number | null)[] = list.slice(0, maxRows).map((_, i) => i);
    if (me >= maxRows) {
      const tail = [me - 1, me, me + 1].filter((i) => i >= 0 && i < list.length);
      rows = [...rows.slice(0, maxRows - tail.length - 1), null, ...tail];
    }
    rows.forEach((i, k) => {
      const ry = y + 70 + k * rowH + rowH / 2;
      if (i === null) { c.add(text(this, W / 2, ry, '⋯', 24, INK.dim).setOrigin(0.5)); return; }
      const e = list[i];
      const isMe = e.runId === mine;
      if (isMe) c.add(this.add.rectangle(EDGE + 12, ry, FULL - 24, rowH - 6, 0xe8c170, 0.16).setOrigin(0, 0.5));
      const color = isMe ? '#f3d27e' : INK.main;
      const losses = 5 - e.lives;
      c.add(text(this, EDGE + 30, ry, `${i + 1}`, 22, isMe ? '#f3d27e' : INK.dim, { fontStyle: 'bold' }).setOrigin(0, 0.5));
      const name = `${i === 0 ? '👑 ' : ''}${e.name}${isMe ? ' (you)' : ''}`;
      c.add(fitText(text(this, EDGE + 92, ry, name, 23, color, isMe ? { fontStyle: 'bold' } : {}).setOrigin(0, 0.5), FULL - 280));
      const mark = checked.get(e.runId) ? ' ✓' : '';
      c.add(text(this, W - EDGE - 30, ry, `${e.wins}–${losses}${mark}`, 23, e.wins >= 10 ? INK.good : color, { fontStyle: 'bold' }).setOrigin(1, 0.5));
      // Tap: that player's run, round by round (their own build only, as on share links).
      c.add(this.add.zone(EDGE, ry - rowH / 2, FULL, rowH).setOrigin(0).setInteractive({ useHandCursor: true })
        .on('pointerup', () => this.scene.start('end', { sharedId: e.runId, backTo: this.d.day } satisfies EndData)));
    });
    c.add(text(this, W / 2, y + h - 26, 'Tap a row to see that player\'s build · ✓ = fights replayed', 17, INK.dim).setOrigin(0.5));
  }

  /** Before playing: the board in a sheet over the challenge (results only, so it spoils nothing). */
  private showBoardOverlay() {
    const root = this.add.container(0, 0).setDepth(60);
    root.add(this.add.rectangle(0, 0, W, H, 0x05040f, 0.82).setOrigin(0).setInteractive());
    const c = this.add.container(0, 0);
    root.add(c);
    const draw = () => { if (c.active) this.drawBoard(c, 150, 900, this.ranked()); };
    draw();
    root.add(button(this, W / 2, 1140, 300, 76, 'Close', () => root.destroy(), { size: 24 }));
    const t = this.time.addEvent({ delay: 800, loop: true, callback: () => { if (!c.active) t.remove(); else { draw(); wakeRendering(); } } });
  }

  /** Wordle-style text with your rank and a link to your run. */
  private share(r: DailyResult) {
    const past = loadPastRuns().find((p) => p.runId === r.runId);
    const run = past ?? {
      runId: r.runId, championId: r.championId, wins: r.wins, lives: r.lives, endedAt: r.endedAt, daily: r.day,
      history: r.results.map((won, i) => ({ round: i + 1, won, enemy: '' })),
    };
    const list = this.ranked();
    const rank = list.findIndex((e) => e.runId === r.runId) + 1;
    const streak = dailyStreak(this.d.day);
    const extra = `${rank ? ` · #${rank} of ${list.length}` : ''}${streak > 1 ? ` · ${streak}-day streak` : ''}`;
    const say = (s: string) => this.status?.setText(s);
    // The short link is still being made: the share sheet needs this tap, so ask for one more.
    if (this.linkPending) {
      say('🔗 Making the link… tap Share again in a moment');
      wakeRendering();
      return;
    }
    void (async () => {
      const msg = shareText(run, this.shareLink ?? shareUrl(run, getPlayerName()), extra);
      if (canNativeShare()) {
        const res = await nativeShare(msg);
        if (res === 'shared') return say('✅ Shared!');
        if (res === 'cancelled') return;
      }
      if (await copyText(msg)) say('✅ Copied! Paste it anywhere.');
      else showCopyBox(msg);
    })();
  }
}
