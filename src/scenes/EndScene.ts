import Phaser from 'phaser';
import { CHAMPIONS } from '../data';
import { isOver, runWon, saveRun, type RoundRecord } from '../game/run';
import { drawableBoard, loadPastRuns, rememberRun, summarize, type PastRun } from '../game/runHistory';
import type { Board } from '../game/grid';
import { BOSS_ROUNDS, isGauntlet } from '../game/gauntlet';
import { buildTipDue } from '../game/buildTip';
import { session } from '../game/session';
import { champIcon } from '../ui/championView';
import { wakeRendering } from '../ui/frameRate';
import { BoardTips } from '../ui/itemTooltip';
import { buildLink, showBuildTip } from '../ui/buildInfo';
import { miniBoard } from '../ui/miniBoard';
import { C, H, W, button, fitText, floatText, hex, text } from '../ui/theme';
import { tipLink } from '../ui/tipJar';
import { payRun, stardust } from '../game/cosmetics';
import { runCounts, sendRun } from '../game/serverWallet';
import { seasonFinished, type RunSeason } from '../game/seasonPass';
import '../game/dailyRewards';
import { icon } from '../ui/icons';
import { sfx, voice } from '../audio/sfx';
import { music } from '../audio/music';
import { searraBattle, searraDue, searraTier } from '../game/searraEvent';
import { searraArrival } from '../ui/searraArrival';
import { DOOM_ID, DOOM_LINE, bigItemCount, doomBattle, doomDue, doomTier, finalBoard } from '../game/doomEvent';
import { AccountError, accounts, ghostFromPastRun } from '../game/accounts';
import { askRunName, openAccountPanel } from '../ui/accountPanel';
import { postChallengeResult, startChallenge } from '../ui/challengeFlow';
import { getPlayerName, safeName } from '../game/playerName';
import { clearShareFromUrl, sharedFromGhost, shareText, shareUrl, shortShareUrl, type SharedRun } from '../game/shareRun';
import { ghosts } from '../game/ghosts';
import { knownGhostResults, loadGhostResults, winPct } from '../game/ghostResults';
import type { GhostRun } from '../game/ghosts';
import { fetchNames, fetchRun, supabaseConfig } from '../game/supabaseStore';
import { payMasteryRewards, recordMasteryRun, type MasteryGain } from '../game/mastery';
import { masteryStrip } from '../ui/masteryView';
import { canNativeShare, copyText, nativeShare, showCopyBox } from '../ui/shareText';
import { finishDaily } from '../game/dailyStore';
import { dailyNumber } from '../game/daily';

export type EndData = {
  finished?: boolean; afterDoom?: boolean; browse?: boolean; past?: PastRun; current?: boolean; shared?: SharedRun; sharedId?: string;
  /** Opened from the daily leaderboard (that day): the way out goes back to it. */
  backTo?: string;
};

const ROW_H = 54;
/** Build guide link on a lost run, between the history and the bottom buttons. */
const LINK_Y = 1093;
/** Save to profile button, right of the mastery XP bar under the title. */
const SAVE_W = 230, SAVE_X = W - 135, SAVE_LEFT = SAVE_X - SAVE_W / 2;
/** The run that just ended, so "Back" from an older run returns to it. */
let justFinished: PastRun | null = null;
/** Stardust the run that just ended paid, shown on its results. */
let stardustPaid = 0;
const LIST_Y = 330;

const champName = (id?: string) => (id && CHAMPIONS[id]?.name) || '';
/** Duo Gauntlet runs name both champions ("Brakka + Lyra"); other runs the champion's full name. */
const duoName = (r: PastRun) => (r.duo ? r.duo.map((id) => champName(id).split(/[ ,]/)[0]).join(' + ') : champName(r.championId));
const losses = (r: PastRun) => r.history.filter((h) => !h.won).length;
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : w.endsWith('s') ? 'es' : 's'}`;

/**
 * End of a run: the result and the run's history, one row per round. Tap a round to see both boards.
 * "Past runs" lists earlier runs on this device; picking one shows its history on this same screen.
 */
export class EndScene extends Phaser.Scene {
  private viewing!: PastRun;
  /** True when showing an earlier run rather than the one just finished. */
  private past = false;
  private overlay: Phaser.GameObjects.Container | null = null;
  /** Opened from the menu: shows the past runs list first, and Back returns to the menu. */
  private browse = false;
  /** Opened from someone's share link: read-only, no boards, and the way out is "Play". */
  private shared: SharedRun | null = null;
  /** A short share link's run id, loaded from the ghost pool before the run is shown. */
  private loadingId: string | null = null;
  /** Doom arrives on this screen (game/doomEvent.ts): the run just ended and Hektor is still locked. */
  private doomPending = false;
  /** Searra arrives on this screen (game/searraEvent.ts): this was the run that unlocks her. */
  private searraPending = false;
  /** Opened from a daily leaderboard: its day, for the Back button. */
  private backTo: string | null = null;
  /** Mastery XP the run that just ended earned (null when browsing, or already counted). */
  private gain: MasteryGain | null = null;
  private season: RunSeason | null = null;
  /** The run that just ended can't be checked by the server (started offline without a ticket), so it earned nothing. */
  private uncounted = false;

  constructor() {
    super('end');
  }

  /**
   * Phaser keeps the last data a scene was started with when it is started again without data,
   * so every caller says which mode it wants: `finished` (the run that just ended, from the fight),
   * `browse` (past runs, from the menu) or `past` (one earlier run).
   */
  init(data: EndData) {
    this.overlay = null;
    this.browse = false;
    this.shared = null;
    this.loadingId = null;
    this.doomPending = false;
    this.searraPending = false;
    this.backTo = data?.backTo ?? null;
    this.gain = null;
    this.season = null;
    this.uncounted = false;
    // Back from Doom's fight: the run that just ended, as it was (no sound, nothing recorded again).
    if (data?.afterDoom && justFinished) {
      this.past = false;
      this.viewing = justFinished;
      return;
    }
    if (data?.sharedId) {
      this.loadingId = data.sharedId;
      this.viewing = null!;
      return;
    }
    if (data?.shared) {
      this.viewing = this.shared = data.shared;
      this.past = true;
      return;
    }
    const run = session.run;
    if (data?.finished && run && isOver(run)) {
      this.past = false;
      // Clears the finished run's own slot (a daily never clears a normal run in progress).
      saveRun(run);
      this.viewing = justFinished = summarize(run);
      // Mastery first: on its first use it is seeded from lifetime stats, which must not include this run yet.
      const counts = runCounts(run);
      this.uncounted = !counts;
      this.gain = counts ? recordMasteryRun(this.viewing) : null;
      payMasteryRewards();
      rememberRun(this.viewing);
      // Stardust for the run (cosmetics, Roger Dec 12); paid once per run id.
      // Gauntlet: the full-run bonus is for clearing all three bosses, not for 10 wins.
      stardustPaid = counts ? payRun(this.viewing.runId, run.wins, isGauntlet(run) ? (runWon(run) ? 0 : Infinity) : undefined) : 0;
      // Season pass: the run's season points and missions, once per run.
      this.season = counts ? seasonFinished({ runId: this.viewing.runId, championId: run.championId, wins: run.wins, tutorial: run.tutorial, daily: run.daily }) : null;
      postChallengeResult(run);
      // Daily challenge: remembered for the day (one try), streak, and its own Stardust on top (shown in the same total).
      if (run.daily) {
        const before = stardust();
        finishDaily(run);
        stardustPaid += Math.max(0, stardust() - before);
      }
      // All of that is this device's own count. The server plays the run again and its count is the one that stays.
      sendRun(run);
      this.doomPending = doomDue(run);
      // One arrival per screen: Doom first, Searra the run after (searraDue checks).
      this.searraPending = !this.doomPending && searraDue(run);
      // The run's tune plays on the results (create), after Doom's or Searra's fight when one of them turns up.
      music.rewind('victory');
      music.rewind('lost');
      if (this.doomPending || this.searraPending) sfx.play(runWon(run) ? 'runWon' : 'runLost');
      return;
    }
    if (data?.past) {
      this.viewing = data.past;
      this.past = !data.current;
      return;
    }
    // From the menu (or anything unexpected): browse past runs, never a stale one as if it just ended.
    justFinished = null;
    this.browse = true;
    this.past = true;
    this.viewing = loadPastRuns()[0] ?? null!;
  }

  create() {
    this.cameras.main.setBackgroundColor(C.bg);
    const tune = this.doomPending || this.searraPending ? null : this.viewing && runWon(this.viewing) ? 'victory' : 'lost';
    music.play(this.loadingId || this.past ? 'menu' : tune);
    if (!this.past) music.next({ ready: ['menu'] });
    if (this.loadingId) return this.loadShared(this.loadingId);
    const r = this.viewing;
    if (!r) {
      text(this, W / 2, 400, '📜', 90).setOrigin(0.5);
      text(this, W / 2, 520, 'No finished runs yet', 36, '#f3efe0', { fontStyle: 'bold' }).setOrigin(0.5);
      text(this, W / 2, 576, 'Finish a run and it will show up here.', 22, '#a59fc0').setOrigin(0.5);
      button(this, W / 2, H - 110, 440, 90, '← Back to menu', () => this.scene.start('menu'), { size: 28 });
      return;
    }
    const won = runWon(r);
    const gauntlet = r.mode === 'gauntlet';

    if (r.duo) {
      // Duo Gauntlet: both portraits, the second tucked behind the first.
      champIcon(this, 136, 104, r.duo[1], 84);
      champIcon(this, 92, 136, r.duo[0], 84);
    } else champIcon(this, 110, 120, r.championId, 110);
    const title = gauntlet ? (won ? '👑 Gauntlet cleared!' : '💀 Gauntlet over') : won ? '🏆 Run complete!' : '💀 Run over';
    text(this, 190, 70, title, 44, won ? hex(C.gold) : '#f3efe0', { fontStyle: 'bold' });
    text(this, 190, 130, gauntlet
      ? `${duoName(r)} · 👑 ${r.bosses ?? 0}/${BOSS_ROUNDS.length} bosses · ${r.wins}-${losses(r)}`
      : `${champName(r.championId)} · ${plural(r.wins, 'win')} · ${plural(losses(r), 'loss')}`, 26, '#e7e2f7');
    const when = (t: number) => new Date(t).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
    if (this.shared) {
      const daily = r.daily ? `📅 Daily #${dailyNumber(r.daily)}` : when(r.endedAt);
      text(this, 190, 168, `${this.shared.playerName ? `👤 ${this.shared.playerName}` : 'Shared run'} · ${daily}`, 22, '#a59fc0');
      text(this, 60, 260, 'Run history', 30, '#f3efe0', { fontStyle: 'bold' });
      // Builds (Roger, Dec 4): the player's own build only. Rows with a board open it; "Final build" opens the last.
      const last = r.history.length - 1;
      if (this.hasBoard(last)) button(this, W - 165, 278, 250, 60, '🔎 Final build', () => this.showRound(last), { size: 23, fill: 0x166534 });
      // Links made before builds were added (or by a page loaded before that update) carry results only.
      else text(this, W - 60, 278, 'No builds in this link\n(shared from an older version)', 17, '#a59fc0', { align: 'right' }).setOrigin(1, 0.5);
      this.drawRounds(r.history, (i) => this.hasBoard(i));
      // Hook for ghost challenges (accounts work): `this.shared.runId` is the run's key in the ghost
      // pool, so a "⚔ Fight this ghost" button can go next to Play once challenges exist.
      if (this.backTo) {
        const day = this.backTo;
        button(this, W / 2, H - 110, 500, 90, "‹ Back to today's board", () => this.scene.start('daily', { day }), { size: 28 });
        return;
      }
      button(this, W / 2, H - 110, 500, 90, '🎒 Play Lootbag Legends', () => {
        clearShareFromUrl();
        this.scene.start('menu');
      }, { size: 28, fill: 0x166534 });
      return;
    }
    if (!this.past && stardustPaid > 0) {
      // Top right corner: the right side under the title is taken by Save to profile.
      const t = text(this, W - 24, 22, `+${stardustPaid} Stardust`, 22, '#e8c170', { fontStyle: 'bold' }).setOrigin(1, 0);
      if (this.season) text(this, W - 24, 50, `+${this.season.pts} season points`, 17, '#ffb070', { fontStyle: 'bold' }).setOrigin(1, 0);
      icon(this, t.x - t.width - 18, 22 + t.height / 2, 'stardust', 24, 0xbfa8ff);
    }
    if (!this.past && this.uncounted) text(this, W - 24, 22, 'Started offline: no rewards', 17, '#a59fc0').setOrigin(1, 0);
    if (r.challenge) {
      const c = r.challenge;
      fitText(text(this, 190, 200, `🎯 ${c.beat ? 'Beat' : 'Lost to'} ${c.ownerName} · ${r.wins} vs ${c.target}`, 20, c.beat ? '#86efac' : '#fca5a5', { fontStyle: 'bold' }), 270);
    }
    // Daily runs get twist bonuses, so they never become challenge opponents (Roger, Dec 13).
    const canSave = !r.daily && r.history.some((h) => h.board);
    if (canSave) this.saveButton(r);
    const sub = this.past ? new Date(r.endedAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : `❤️ ${r.lives} ${r.lives === 1 ? 'life' : 'lives'} left`;
    text(this, 190, 168, sub, 22, '#a59fc0');

    // Champion mastery (Roger, Dec 12): XP from this run filling the bar, and any level up it paid.
    // The XP bar stops short of Save to profile (same row, right side) so the two never overlap.
    if (this.gain && !this.past) masteryStrip(this, 60, 220, canSave ? SAVE_LEFT - 16 - 60 : W - 120, this.gain);

    text(this, 60, 260, 'Run history', 30, '#f3efe0', { fontStyle: 'bold' });
    if (r.history.length) {
      const last = r.history.length - 1;
      button(this, W - 290, 278, 210, 56, this.past ? '🔎 Last fight' : '🔎 Final fight', () => this.showRound(last), { size: 22, fill: C.buttonHi });
      button(this, W - 115, 278, 120, 56, '📤 Share', () => this.showShare(), { size: 22, fill: 0x166534 });
    }
    // A lost run gets a quiet link to builds that work for this champion (Roger, Dec 24); long histories tighten to make room.
    const champ = !this.past && !won ? CHAMPIONS[r.championId] : undefined;
    this.drawRounds(r.history, true, champ ? LINK_Y - 26 : undefined);
    if (champ) buildLink(this, champ, W / 2, LINK_Y);
    // The first lost run also gets a one-time tip about it, a moment after the results and never on top of an open
    // round or list. With Doom or Searra arriving it waits for the results after their fight.
    if (champ && !this.doomPending && !this.searraPending && buildTipDue(r)) {
      const tip = this.time.addEvent({
        delay: 1200, loop: true,
        callback: () => {
          if (this.overlay) return;
          tip.remove();
          if (buildTipDue(r)) showBuildTip(this, champ, W / 2, LINK_Y);
          wakeRendering();
        },
      });
    }
    if (this.browse) this.showPastRuns();

    const by = H - 110;
    if (this.past) {
      button(this, W / 2 - 165, by, 300, 90, justFinished ? '← Back' : '← Menu', () => {
        if (justFinished) this.scene.start('end', { past: justFinished, current: true } satisfies EndData);
        else this.scene.start('menu');
      }, { size: 28 });
      button(this, W / 2 + 165, by, 300, 90, '📜 Past runs', () => this.showPastRuns(), { size: 28 });
    } else if (r.daily) {
      // Daily challenge: on to the day's leaderboard (rank, share), or home.
      const day = r.daily;
      button(this, W / 2 - 165, by, 300, 90, "🏆 Today's board", () => this.scene.start('daily', { day }), { size: 28, fill: 0x166534 });
      button(this, W / 2 + 165, by, 300, 90, 'Back to menu', () => {
        session.run = null;
        justFinished = null;
        this.scene.start('menu');
      }, { size: 28 });
    } else {
      button(this, W / 2 - 165, by, 300, 90, '📜 Past runs', () => this.showPastRuns(), { size: 28 });
      button(this, W / 2 + 165, by, 300, 90, 'Back to menu', () => {
        session.run = null;
        justFinished = null;
        stardustPaid = 0;
        this.scene.start('menu');
      }, { size: 28, fill: 0x166534 });
      // Tip jar (Roger, Dec 5): Ko-fi link under the buttons on the screen right after a run.
      tipLink(this, W / 2, H - 30, '☕ Enjoyed the run? Tip me on Ko-fi');
    }
    if (this.doomPending) this.doomArrives();
    else if (this.searraPending) {
      // Searra's arrival (ui/searraArrival.ts); her fight comes back to these results like Doom's.
      const run = session.run!, board = finalBoard(run);
      searraArrival(this, {
        depth: 70,
        detail: `She brings ${searraTier(board)} Epic/Legendary items. Your final board had ${bigItemCount(board)}.`,
        onFight: () => {
          session.battle = searraBattle(run);
          this.scene.start('battle', {}); // always with data: Phaser would reuse a replay's
        },
      });
    }
  }

  /** Save this run to your account profile (Roger, Dec 3), so players who challenge you fight it. */
  private saveButton(r: PastRun) {
    const b = button(this, SAVE_X, 212, SAVE_W, 54, '👻 Save to profile', async () => {
      if (b.getData('busy')) return;
      b.setData('busy', true);
      try {
        const svc = await accounts();
        const me = await svc?.me();
        if (!svc || !me) {
          await openAccountPanel({ onPlay: (id) => startChallenge(this, id) });
          return;
        }
        const name = await askRunName(`${champName(r.championId).split(' ')[0]} ${r.wins}-win run`);
        if (!name || !b.scene) return;
        const run = ghostFromPastRun(r, me.id, me.username);
        if (!run) return void floatText(this, SAVE_X, 260, 'No boards recorded', '#fca5a5', 20);
        await svc.saveGhost(run, name);
        if (b.scene) { b.label.setText('✓ Saved'); b.setEnabled(false); }
      } catch (e) {
        if (b.scene) floatText(this, W / 2, 250, e instanceof AccountError ? e.message : "Couldn't save. Try again.", '#fca5a5', 20);
        if (!(e instanceof AccountError)) console.warn('[accounts]', e);
      } finally {
        b.setData('busy', false);
      }
    }, { size: 20 });
  }

  /**
   * Doom's arrival (Roger, Dec 5): a target circle drifts over the results and locks on, the Orbital Laser strikes the
   * screen and leaves a scorch mark, then Hektor's portrait rises out of the dark and he says "I. Am. Doom."
   * The only way on is his fight; afterwards the game comes back to these results.
   */
  private doomArrives() {
    const run = session.run!;
    const D = 70;
    // Nothing else on the screen can be tapped while Doom is here.
    const block = this.add.rectangle(0, 0, W, H, 0x000000, 0.001).setOrigin(0).setInteractive().setDepth(D);
    const tx = W / 2, ty = LIST_Y + 150, R = 120;
    const ret = this.add.graphics().setDepth(D + 2);
    const lock = { x: W * 0.8, y: 260, p: 0 };
    const t0 = 700, lockMs = 1500;
    this.time.delayedCall(t0, () => sfx.play('doomLock'));
    this.tweens.add({
      targets: lock, x: tx, y: ty, p: 1, delay: t0, duration: lockMs, ease: 'Sine.easeInOut',
      onUpdate: () => {
        const blink = Math.sin(this.time.now / (60 - 35 * lock.p)) > 0 ? 1 : 0.55;
        ret.clear();
        ret.fillStyle(0xef4444, 0.08 + 0.17 * lock.p).fillCircle(lock.x, lock.y, R);
        ret.lineStyle(5, 0xef4444, blink).strokeCircle(lock.x, lock.y, R);
        ret.lineStyle(3, 0xfca5a5, 0.9).strokeCircle(lock.x, lock.y, Math.max(8, R * (1 - lock.p)));
        ret.lineStyle(3, 0xef4444, 0.9);
        ret.lineBetween(lock.x - R - 16, lock.y, lock.x - R * 0.4, lock.y);
        ret.lineBetween(lock.x + R * 0.4, lock.y, lock.x + R + 16, lock.y);
        ret.lineBetween(lock.x, lock.y - R - 16, lock.x, lock.y - R * 0.4);
        ret.lineBetween(lock.x, lock.y + R * 0.4, lock.x, lock.y + R + 16);
      },
    });
    // The strike: a beam from the top of the screen, a white flash, a heavy shake and a burning scorch mark.
    const strikeAt = t0 + lockMs + 120;
    this.time.delayedCall(strikeAt, () => {
      ret.destroy();
      sfx.play('orbital', 0.8);
      const scorch = this.add.graphics().setDepth(D + 1);
      scorch.fillStyle(0x0b0705, 0.92).fillEllipse(tx, ty, R * 2.4, R * 1.7);
      scorch.fillStyle(0x3b0a0a, 0.85).fillEllipse(tx, ty, R * 1.7, R * 1.15);
      scorch.lineStyle(6, 0xff7a1a, 0.55).strokeEllipse(tx, ty, R * 1.9, R * 1.3);
      const embers = this.add.graphics().setDepth(D + 1);
      this.tweens.addCounter({
        from: 0, to: 1, duration: 4000, repeat: -1,
        onUpdate: () => {
          const tt = this.time.now / 1000;
          embers.clear();
          for (let k = 0; k < 14; k++) {
            const a = k * 0.45 + tt * 0.3;
            const rr = R * (0.75 + 0.18 * Math.sin(tt * 3 + k));
            embers.fillStyle(k % 2 ? 0xff9a3d : 0xffd84d, 0.5 + 0.4 * Math.sin(tt * 9 + k * 2)).fillCircle(tx + Math.cos(a) * rr * 1.15, ty + Math.sin(a) * rr * 0.75, 4 + (k % 3));
          }
        },
      });
      const beam = this.add.graphics().setDepth(D + 3);
      const o = { w: 1 };
      this.tweens.add({
        targets: o, w: 0, duration: 650, ease: 'Cubic.easeIn',
        onUpdate: () => {
          beam.clear();
          beam.fillStyle(0xef4444, 0.55 * o.w).fillRect(tx - R * 0.8 * o.w, 0, R * 1.6 * o.w, ty);
          beam.fillStyle(0xfff1f0, 0.95 * o.w).fillRect(tx - R * 0.25 * o.w, 0, R * 0.5 * o.w, ty);
          beam.fillStyle(0xef4444, 0.5 * o.w).fillCircle(tx, ty, R * (1.5 - 0.4 * o.w));
          beam.lineStyle(8, 0xfff1f0, o.w).strokeCircle(tx, ty, R * (1.5 - 0.4 * o.w));
        },
        onComplete: () => beam.destroy(),
      });
      for (let k = 0; k < 22; k++) {
        const a = (k / 22) * Math.PI * 2 + Math.random() * 0.3;
        const dot = this.add.circle(tx, ty, 5 + Math.random() * 6, k % 3 ? 0xef4444 : 0xffd84d).setDepth(D + 3);
        const d = 140 + Math.random() * 200;
        this.tweens.add({ targets: dot, x: tx + Math.cos(a) * d, y: ty + Math.sin(a) * d * 0.8, alpha: 0, scale: 0.3, duration: 700 + Math.random() * 300, ease: 'Cubic.easeOut', onComplete: () => dot.destroy() });
      }
      this.cameras.main.flash(260, 255, 220, 220);
      this.cameras.main.shake(650, 0.018);
    });

    // The reveal.
    const revealAt = strikeAt + 1300;
    this.time.delayedCall(revealAt, () => {
      const dim = this.add.rectangle(0, 0, W, H, 0x050307, 0).setOrigin(0).setDepth(D + 4);
      this.tweens.add({ targets: dim, fillAlpha: 0.9, duration: 700 });
      sfx.play('doomReveal');
      const cy = H / 2 - 230;
      const glow = this.add.graphics().setDepth(D + 5).setAlpha(0);
      for (let k = 6; k >= 1; k--) glow.fillStyle(0xef4444, 0.06).fillCircle(0, 0, 150 + k * 22);
      this.tweens.add({ targets: glow, alpha: 1, duration: 900 });
      this.tweens.add({ targets: glow, scale: { from: 1, to: 1.06 }, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      glow.setPosition(W / 2, cy);
      const icon = champIcon(this, W / 2, cy, DOOM_ID, 300);
      icon.root.setDepth(D + 6).setScale(0.2).setAlpha(0);
      this.tweens.add({ targets: icon.root, scale: 1, alpha: 1, duration: 900, ease: 'Back.easeOut' });
      // "I. Am. Doom." word by word, in time with the voice.
      const words = ['I.', 'Am.', 'DOOM.'];
      const wy = cy + 230;
      const shown: Phaser.GameObjects.Text[] = [];
      const speakAt = 900;
      this.time.delayedCall(speakAt, () => voice.say(DOOM_LINE, { pitch: 0.4, rate: 0.6, voice: 'male' }));
      words.forEach((w, k) => this.time.delayedCall(speakAt + 150 + k * 650, () => {
        const big = k === 2;
        const t = text(this, 0, wy, w, big ? 84 : 64, big ? '#ef4444' : '#f3efe0', { fontStyle: 'bold', stroke: '#000', strokeThickness: 8 }).setOrigin(0.5).setDepth(D + 6);
        shown.push(t);
        const total = shown.reduce((s2, x) => s2 + x.width, 0) + (shown.length - 1) * 28;
        let x = W / 2 - total / 2;
        for (const s2 of shown) { s2.setX(x + s2.width / 2); x += s2.width + 28; }
        t.setScale(big ? 2.2 : 1.6).setAlpha(0);
        this.tweens.add({ targets: t, scale: 1, alpha: 1, duration: big ? 320 : 220, ease: 'Cubic.easeOut' });
        if (big) this.cameras.main.shake(300, 0.01);
      }));
      // Then the challenge.
      this.time.delayedCall(speakAt + 150 + 3 * 650 + 600, () => {
        const mine = bigItemCount(finalBoard(run));
        const tier = doomTier(finalBoard(run));
        const lines = [
          text(this, W / 2, wy + 100, 'Hektor Van Doom has come for you.', 30, '#fca5a5', { fontStyle: 'bold' }).setOrigin(0.5),
          text(this, W / 2, wy + 148, `He brings ${tier} Epic/Legendary items. Your final board had ${mine}.`, 21, '#c9c3e0', { align: 'center', wordWrap: { width: W - 120 } }).setOrigin(0.5),
          text(this, W / 2, wy + 186, 'Win or lose, he joins your champions after the fight.', 19, '#a59fc0').setOrigin(0.5),
        ];
        const go = button(this, W / 2, wy + 290, 440, 96, '⚔️ Face Doom', () => {
          block.destroy();
          session.battle = doomBattle(run);
          this.scene.start('battle', {}); // always with data: Phaser would reuse a replay's
        }, { size: 34, fill: 0x991b1b });
        for (const o2 of [...lines, go]) {
          o2.setDepth(D + 6).setAlpha(0);
          this.tweens.add({ targets: o2, alpha: 1, duration: 400 });
        }
      });
    });
  }

  private hasBoard(i: number) {
    const h = this.viewing?.history[i];
    return !!(this.shared ? h?.board : h?.board || h?.enemyBoard);
  }

  /** Short share link: fetch the stored run, then show it like any shared run. */
  private loadShared(id: string) {
    this.cameras.main.setBackgroundColor(C.bg);
    const msg = text(this, W / 2, H / 2 - 40, '⏳ Loading run…', 34, '#f3efe0', { fontStyle: 'bold' }).setOrigin(0.5);
    const play = () => button(this, W / 2, H - 110, 500, 90, '🎒 Play Lootbag Legends', () => {
      clearShareFromUrl();
      this.scene.start('menu');
    }, { size: 28, fill: 0x166534 });
    const fail = (why: string) => {
      if (!this.scene.isActive()) return;
      msg.setText('😕 Couldn\'t open this run');
      text(this, W / 2, H / 2 + 20, why, 22, '#a59fc0', { align: 'center', wordWrap: { width: W - 120 } }).setOrigin(0.5, 0);
      play();
    };
    const cfg = supabaseConfig();
    // The game the link came from may be on another page (the prototype): only the hosted game has the pool.
    const local = ghosts.get(id);
    if (!cfg && !local) return fail('Shared runs open on the hosted game.');
    // The player's current name, if they changed it since this run (the stored one if that can't be read).
    const named = async (g: GhostRun | null) => {
      const now = cfg && g?.ownerId ? safeName((await fetchNames(cfg, [g.ownerId]).catch((): Record<string, string> => ({})))[g.ownerId]) : '';
      return g && now ? { ...g, playerName: now } : g;
    };
    (cfg ? fetchRun(cfg, id).then((g) => named(g ?? local ?? null)) : Promise.resolve(local ?? null))
      .then((g) => {
        const shared = g && sharedFromGhost(g);
        if (!shared) return fail('This run wasn\'t found. It may not have finished uploading.');
        if (this.scene.isActive()) this.scene.start('end', { shared, ...(this.backTo ? { backTo: this.backTo } : {}) } satisfies EndData);
      })
      .catch(() => fail('Check your connection and try again.'));
  }

  /** One row per round from LIST_Y down; rows get shorter when the list would pass `bottom`. */
  private drawRounds(history: RoundRecord[], tappable: boolean | ((i: number) => boolean) = true, bottom = Infinity) {
    const n = Math.max(1, history.length);
    const rowH = Math.min(ROW_H, Math.floor((bottom - LIST_Y - 10) / n));
    const duo = new Set(history.map((h) => h.champions?.[0]).filter(Boolean)).size > 1;
    const g = this.add.graphics();
    const h = n * rowH + 20;
    g.fillStyle(C.panel, 1).fillRoundedRect(40, LIST_Y - 10, W - 80, h, 18);
    if (!history.length) text(this, W / 2, LIST_Y + 17, 'No fights recorded.', 22, '#a59fc0').setOrigin(0.5);
    history.forEach((rec, i) => {
      const y = LIST_Y + i * rowH;
      const row = this.add.container(0, y);
      const bg = this.add.graphics();
      const paint = (hi: boolean) => {
        bg.clear();
        bg.fillStyle(rec.won ? 0x14532d : 0x7f1d1d, hi ? 0.55 : 0.32).fillRoundedRect(52, 2, W - 104, rowH - 6, 12);
      };
      paint(false);
      row.add(bg);
      // A Duo Gauntlet's 30 fights need small rows: smaller text and portraits.
      const small = rowH < 36, fs = small ? 17 : 22, d = Math.min(38, rowH - 4);
      row.add(text(this, 70, rowH / 2 - 2, `R${rec.round}`, fs, '#a59fc0').setOrigin(0, 0.5));
      // Duo: which of your champions fought this one.
      const mine = duo ? rec.champions?.[0] : undefined;
      if (mine) row.add(champIcon(this, 132, rowH / 2 - 2, mine, d).root);
      row.add(text(this, mine ? 156 : 130, rowH / 2 - 2, rec.won ? 'WIN' : 'LOSS', small ? 16 : 20, rec.won ? '#86efac' : '#fca5a5', { fontStyle: 'bold' }).setOrigin(0, 0.5));
      const enemyChamp = rec.champions?.[1];
      if (enemyChamp) row.add(champIcon(this, 232, rowH / 2 - 2, enemyChamp, d).root);
      const name = `${rec.boss ? '👑' : rec.ghost ? '👻' : '🤖'} ${rec.enemy}`;
      row.add(text(this, 256, rowH / 2 - 2, name.length > 22 ? name.slice(0, 21) + '…' : name, fs, '#f3efe0').setOrigin(0, 0.5));
      const canTap = typeof tappable === 'function' ? tappable(i) : tappable;
      if (rec.wins !== undefined) row.add(text(this, canTap ? W - 100 : W - 72, rowH / 2 - 2, `🏆${rec.wins} ❤️${rec.lives}`, small ? 16 : 20, '#e7e2f7').setOrigin(1, 0.5));
      if (!canTap) return;
      row.add(text(this, W - 70, rowH / 2 - 2, '›', 30, '#a59fc0').setOrigin(0.5));
      const zone = this.add.zone(52, 2, W - 104, rowH - 6).setOrigin(0).setInteractive({ useHandCursor: true });
      zone.on('pointerover', () => paint(true));
      zone.on('pointerout', () => paint(false));
      zone.on('pointerup', () => {
        if (this.overlay) return;
        sfx.play('click');
        this.showRound(i);
      });
      row.add(zone);
    });
  }

  /** Full-screen card for one round: result, fight stats, your board and theirs. */
  private showRound(i: number) {
    this.closeOverlay();
    const hist = this.viewing.history;
    const rec = hist[i];
    const o = this.add.container(0, 0).setDepth(50);
    this.overlay = o;
    const dim = this.add.rectangle(0, 0, W, H, 0x000000, 0.75).setOrigin(0).setInteractive();
    const g = this.add.graphics().fillStyle(C.panel, 1).fillRoundedRect(24, 40, W - 48, H - 80, 22);
    g.lineStyle(3, rec.won ? C.good : C.bad, 0.8).strokeRoundedRect(24, 40, W - 48, H - 80, 22);
    o.add([dim, g]);
    // Hover (desktop) or tap (mobile) an item on either board for its tooltip (Roger, Dec 2).
    const tips = new BoardTips(this, o);
    dim.on('pointerup', () => tips.hide());

    const [me, them] = rec.champions ?? [this.viewing.championId, undefined];
    o.add(text(this, W / 2, 80, `Round ${rec.round} · ${rec.won ? 'Victory' : 'Defeat'}`, 36, rec.won ? '#86efac' : '#fca5a5', { fontStyle: 'bold' }).setOrigin(0.5, 0));
    const sub = [rec.boss ? '👑 Gauntlet boss' : rec.ghost ? `👻 ${this.shared ? rec.enemy : 'Player ghost'}` : '🤖 Bot opponent'];
    if (rec.duration !== undefined) sub.push(`⏱ ${rec.duration.toFixed(1)}s`);
    if (rec.wins !== undefined) sub.push(`record 🏆${rec.wins} ❤️${rec.lives}`);
    o.add(text(this, W / 2, 128, sub.join('   '), 20, '#a59fc0').setOrigin(0.5, 0));

    const boxW = W - 96;
    const boxH = 466;
    const side = (y: number, k: 0 | 1, who: string, champ: string | undefined, board: Board | undefined, boxH = 466) => {
      o.add(this.add.graphics().fillStyle(0x12101b, 1).fillRoundedRect(48, y, boxW, boxH, 16));
      if (champ) o.add(champIcon(this, 84, y + 32, champ, 46).root);
      const label = `${who}${champ ? ` · ${champName(champ)}` : ''}`;
      o.add(text(this, champ ? 118 : 64, y + 32, label.length > 30 ? label.slice(0, 29) + '…' : label, 24, '#f3efe0', { fontStyle: 'bold' }).setOrigin(0, 0.5));
      if (rec.hp && rec.maxHp) o.add(text(this, W - 68, y + 32, `❤️ ${rec.hp[k]}/${rec.maxHp[k]}`, 20, rec.hp[k] > 0 ? '#86efac' : '#fca5a5').setOrigin(1, 0.5));
      // Fight recap line: what this side did in the fight.
      const parts: string[] = [];
      if (rec.dealt) parts.push(`⚔️ ${rec.dealt[k]} dealt`);
      if (rec.taken) parts.push(`💢 ${rec.taken[k]} taken`);
      if (rec.healed?.[k]) parts.push(`💚 ${rec.healed[k]} healed`);
      if (rec.shields?.[k]) parts.push(`🛡️ ${rec.shields[k]} shield`);
      if (parts.length) o.add(text(this, 64, y + 64, parts.join('   '), 18, '#c9c3e0'));
      const top = y + (parts.length ? 92 : 62);
      const b = drawableBoard(board);
      if (b && (b.bags.length || b.items.length)) {
        const area = { x: 60, y: top, w: boxW - 24, h: y + boxH - 10 - top };
        const mb = miniBoard(this, b, area.x, area.y, area.w, area.h);
        o.add(mb);
        tips.addBoard(b, mb.getData('ox'), mb.getData('oy'), mb.getData('cell'), area);
      }
      else o.add(text(this, W / 2, (top + y + boxH) / 2, 'Board not recorded for this round.', 20, '#a59fc0').setOrigin(0.5));
    };
    // Shared links (Roger, Dec 4): only the player's own build, round by round; no opponent boards.
    const sh = this.shared;
    if (sh) side(166, 0, sh.playerName || 'Player', me, rec.board, boxH * 2 + 14);
    else {
      side(166, 0, 'You', me, rec.board);
      side(166 + boxH + 14, 1, rec.enemy, them, rec.enemyBoard);
    }

    const by = H - 100;
    const prev = button(this, 130, by, 170, 76, '‹ Prev', () => this.showRound(i - 1), { size: 24 });
    const next = button(this, W - 130, by, 170, 76, 'Next ›', () => this.showRound(i + 1), { size: 24 });
    // A long shared link only carries the last fight's board.
    prev.setEnabled(i > 0 && (!this.shared || this.hasBoard(i - 1)));
    next.setEnabled(i < hist.length - 1 && (!this.shared || this.hasBoard(i + 1)));
    o.add([prev, next, button(this, W / 2, by, 220, 76, 'Close', () => this.closeOverlay(), { size: 24, fill: C.buttonHi })]);
  }

  /**
   * Share card (Roger, Dec 3): the Wordle-style text with its link, a Copy button and, on phones,
   * the system share sheet. The link opens this run's results for whoever taps it.
   */
  private showShare(run: PastRun = this.viewing, back?: () => void) {
    this.closeOverlay();
    // Short link when the run is stored online (Roger, Dec 4); the long self-contained one otherwise.
    const long = shareText(run, shareUrl(run, getPlayerName()));
    let msg = long;
    const o = this.add.container(0, 0).setDepth(50);
    this.overlay = o;
    const dim = this.add.rectangle(0, 0, W, H, 0x000000, 0.75).setOrigin(0).setInteractive();
    const top = 300, ph = 640;
    const g = this.add.graphics().fillStyle(C.panel, 1).fillRoundedRect(24, top, W - 48, ph, 22);
    g.lineStyle(3, C.good, 0.8).strokeRoundedRect(24, top, W - 48, ph, 22);
    g.fillStyle(0x12101b, 1).fillRoundedRect(56, top + 100, W - 112, 290, 16);
    o.add([dim, g, text(this, W / 2, top + 40, '📤 Share your run', 36, '#f3efe0', { fontStyle: 'bold' }).setOrigin(0.5, 0)]);
    const body = text(this, 80, top + 124, msg, 24, '#f3efe0', { lineSpacing: 10, wordWrap: { width: W - 160, useAdvancedWrap: true } });
    o.add(body);
    const status = text(this, W / 2, top + 418, 'Anyone with the link can see this run.', 20, '#a59fc0').setOrigin(0.5, 0);
    o.add(status);
    const say = (s: string, color = '#86efac') => status.setText(s).setColor(color);
    let ready = ghosts.kind !== 'supabase';
    if (!ready) {
      body.setText(shareText(run, '🔗 Making link…'));
      const last = run.history[run.history.length - 1];
      void ghosts.storeForShare(run.runId, last?.enemyBoard, run.history).then((ok) => {
        if (ok) msg = shareText(run, shortShareUrl(run.runId));
        ready = true;
        if (body.active) body.setText(msg);
      });
    }
    const copy = async () => {
      if (!ready) return say('One moment, making the link…', '#fbbf24');
      if (await copyText(msg)) say('✅ Copied! Paste it anywhere.');
      else showCopyBox(msg);
    };
    const by = top + ph - 140;
    if (canNativeShare()) {
      o.add(button(this, W / 2 - 150, by, 270, 80, '📤 Share…', async () => {
        if (!ready) return say('One moment, making the link…', '#fbbf24');
        const r = await nativeShare(msg);
        if (r === 'shared') say('✅ Shared!');
        else if (r === 'failed') await copy();
      }, { size: 26, fill: 0x166534 }));
      o.add(button(this, W / 2 + 150, by, 270, 80, '📋 Copy', () => void copy(), { size: 26 }));
    } else {
      o.add(button(this, W / 2, by, 420, 80, '📋 Copy to clipboard', () => void copy(), { size: 26, fill: 0x166534 }));
    }
    o.add(button(this, W / 2, top + ph - 50, 220, 64, back ? '‹ Back' : 'Close', () => (back ? back() : this.closeOverlay()), { size: 22, fill: C.buttonHi }));
  }

  /** Earlier runs on this device; tap one to view its history. */
  private showPastRuns() {
    this.closeOverlay();
    const runs = loadPastRuns();
    const o = this.add.container(0, 0).setDepth(50);
    this.overlay = o;
    const dim = this.add.rectangle(0, 0, W, H, 0x000000, 0.75).setOrigin(0).setInteractive();
    const g = this.add.graphics().fillStyle(C.panel, 1).fillRoundedRect(24, 80, W - 48, H - 160, 22);
    o.add([dim, g, text(this, W / 2, 120, '📜 Past runs', 36, '#f3efe0', { fontStyle: 'bold' }).setOrigin(0.5, 0)]);
    o.add(text(this, W / 2, 172, `Your last ${runs.length > 1 ? runs.length + ' runs' : 'run'} on this device`, 20, '#a59fc0').setOrigin(0.5, 0));
    const rowH = 82;
    runs.forEach((r, i) => {
      const y = 220 + i * rowH;
      const won = runWon(r);
      const current = r.runId === this.viewing.runId;
      const bg = this.add.graphics();
      const paint = (hi: boolean) => {
        bg.clear();
        bg.fillStyle(current ? C.buttonHi : C.button, hi ? 1 : 0.7).fillRoundedRect(48, y, W - 96, rowH - 10, 14);
      };
      paint(false);
      o.add(bg);
      o.add(champIcon(this, 92, y + (rowH - 10) / 2, r.championId, 52).root);
      o.add(fitText(text(this, 132, y + 12, `${won ? (r.mode === 'gauntlet' ? '👑' : '🏆') : '💀'} ${duoName(r)} · ${r.mode === 'gauntlet' ? `👑${r.bosses ?? 0}/${BOSS_ROUNDS.length} · ` : ''}${r.wins}-${losses(r)}`, 24, won ? hex(C.gold) : '#f3efe0', { fontStyle: 'bold' }), W - 124 - 60 - 8 - 132));
      o.add(text(this, 132, y + 44, new Date(r.endedAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) + (current ? ' · showing' : ''), 18, '#a59fc0'));
      const zone = this.add.zone(48, y, W - 96 - 130, rowH - 10).setOrigin(0).setInteractive({ useHandCursor: true });
      zone.on('pointerover', () => paint(true));
      zone.on('pointerout', () => paint(false));
      zone.on('pointerup', () => {
        sfx.play('click');
        // The just-finished run stays reachable through the session, so "Back" returns to it.
        if (current) return this.closeOverlay();
        this.scene.start('end', { past: r, current: r.runId === justFinished?.runId } satisfies EndData);
      });
      o.add(zone);
      // Share any past run straight from the list (Roger, Dec 4).
      if (r.history.length) o.add(button(this, W - 124, y + (rowH - 10) / 2, 120, 52, '📤 Share', () => this.showShare(r, () => this.showPastRuns()), { size: 20, fill: 0x166534 }));
    });
    // How each run does as a ghost (Roger, Dec 24): its win % against other players, once someone has fought it.
    const records = this.add.container(0, 0);
    o.add(records);
    const showRecords = () => {
      if (!records.scene) return;
      records.removeAll(true);
      const by = new Map(knownGhostResults()?.runs.map((g) => [g.runId, g]));
      runs.forEach((r, i) => {
        const g = by.get(r.runId);
        if (g) records.add(text(this, W - 200, 220 + i * rowH + 44, `👻 ${winPct(g)}%`, 18, winPct(g) >= 50 ? '#86efac' : '#fca5a5', { fontStyle: 'bold' }).setOrigin(1, 0));
      });
      wakeRendering();
    };
    showRecords();
    if (runs.length) void loadGhostResults().then(showRecords);
    if (!runs.length) o.add(text(this, W / 2, 400, 'No finished runs yet.', 22, '#a59fc0').setOrigin(0.5));
    o.add(button(this, W / 2, H - 150, 260, 76, 'Close', () => this.closeOverlay(), { size: 24, fill: C.buttonHi }));
  }

  private closeOverlay() {
    this.overlay?.destroy();
    this.overlay = null;
  }
}
