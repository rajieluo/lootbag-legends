import Phaser from 'phaser';
import { CHAMPIONS } from '../data';
import { gauntletUnlocked, playableChampions } from '../game/devUnlock';
import { GAUNTLET_SAVE_KEY, loadRun, saveRun } from '../game/run';
import { BOSS_ROUNDS, GAUNTLET_LIVES, GAUNTLET_ROUNDS, bossShortName, dailyBosses, dayKey } from '../game/gauntlet';
import { isDuo, newDuoRun } from '../game/duo';
import { session } from '../game/session';
import { C, FONT_DISPLAY, INK, W, button, fitText, text } from '../ui/theme';
import { glow, nightBackground, panel } from '../ui/paint';
import { champIcon } from '../ui/championView';
import { showBossInfo } from '../ui/gauntletView';
import { sfx } from '../audio/sfx';

const EDGE = 24, FULL = W - 2 * EDGE;
const short = (id: string) => CHAMPIONS[id]?.name.split(/[ ,]/)[0] ?? id;

/**
 * Duo Gauntlet start screen (Roger, Dec 15): pick two champions, read the rules, scout today's bosses,
 * then start (or continue the Gauntlet in progress, which has its own save slot).
 */
export class GauntletScene extends Phaser.Scene {
  /** Champions picked, in order: the first fights first on split rounds. */
  private picks: string[] = [];

  constructor() {
    super('gauntlet');
  }

  init() {
    this.picks = [];
  }

  create() {
    // Locked on live until its code is entered (Roger, Dec 30).
    if (!gauntletUnlocked()) { this.scene.start('menu'); return; }
    this.cameras.main.setBackgroundColor(C.bg);
    this.draw();
  }

  private draw() {
    this.children.removeAll(true);
    nightBackground(this);
    const back = button(this, EDGE + 70, 56, 140, 56, '‹ Home', () => this.scene.start('menu'), { size: 22 });
    back.label.setFontStyle('bold');
    text(this, W / 2, 140, 'THE GAUNTLET', 50, INK.gold, { fontFamily: FONT_DISPLAY, fontStyle: 'bold', letterSpacing: 2 }).setOrigin(0.5);
    text(this, W / 2, 192, `Two champions · ${GAUNTLET_ROUNDS} rounds · ${BOSS_ROUNDS.length} bosses`, 24, INK.dim).setOrigin(0.5);

    // ---- champion picks ----
    const champs = playableChampions();
    const perRow = Math.min(6, Math.ceil(champs.length / Math.ceil(champs.length / 6)));
    const step = FULL / perRow, d = Math.min(84, step - 22);
    const top = 236;
    panel(this, EDGE, top, FULL, 74 + Math.ceil(champs.length / perRow) * 124);
    text(this, EDGE + 26, top + 34, 'PICK TWO CHAMPIONS', 19, INK.gold, { fontStyle: 'bold', letterSpacing: 3 }).setOrigin(0, 0.5);
    const hint = this.picks.length === 2
      ? `${short(this.picks[0])} fights first on split rounds`
      : this.picks.length === 1 ? 'and one more' : 'tap two portraits';
    text(this, W - EDGE - 26, top + 34, hint, 18, INK.dim).setOrigin(1, 0.5);
    champs.forEach((c, i) => {
      const row = Math.floor(i / perRow), col = i % perRow;
      const inRow = Math.min(perRow, champs.length - row * perRow);
      const x = W / 2 + (col - (inRow - 1) / 2) * step, y = top + 74 + d / 2 + row * 124;
      const n = this.picks.indexOf(c.id);
      if (n >= 0) glow(this, x, y, d / 2 + 18);
      const ring = this.add.graphics();
      ring.lineStyle(n >= 0 ? 5 : 2, n >= 0 ? C.gold : 0x5b4f8a, 1).strokeCircle(x, y, d / 2 + 4);
      champIcon(this, x, y, c.id, d).root.setAlpha(n >= 0 || this.picks.length < 2 ? 1 : 0.5);
      fitText(text(this, x, y + d / 2 + 16, short(c.id), 17, n >= 0 ? INK.gold : INK.main, { fontStyle: n >= 0 ? 'bold' : 'normal' }).setOrigin(0.5), step - 6);
      if (n >= 0) {
        const b = this.add.graphics();
        b.fillStyle(C.gold, 1).fillCircle(x + d / 2 - 4, y - d / 2 + 4, 15);
        text(this, x + d / 2 - 4, y - d / 2 + 4, String(n + 1), 18, '#1c1829', { fontStyle: 'bold' }).setOrigin(0.5);
      }
      this.add.zone(x, y + 10, step, 124).setInteractive({ useHandCursor: true }).on('pointerup', () => {
        sfx.play('click');
        if (n >= 0) this.picks.splice(n, 1);
        else if (this.picks.length < 2) this.picks.push(c.id);
        else this.picks[1] = c.id;
        this.draw();
      });
    });
    let y = top + 74 + Math.ceil(champs.length / perRow) * 124 + 26;

    // ---- rules ----
    const rules = [
      '⚔️  Split rounds: one champion shops and fights, then the other',
      '🤝  Together rounds (3, 9, 15): see the opponent, pick who fights. Each may give the other one item',
      `👑  Bosses at rounds ${BOSS_ROUNDS.join(', ')}: pick who fights. A boss loss costs 2 lives`,
      `❤️  ${GAUNTLET_LIVES} lives, shared. Each champion has its own gold and earns its own income`,
    ];
    rules.forEach((r) => {
      const t = text(this, EDGE + 10, y, r, 20, INK.main, { wordWrap: { width: FULL - 20 }, lineSpacing: 2 });
      y += t.height + 12;
    });
    y += 8;

    // ---- today's bosses ----
    const day = dayKey();
    const bosses = dailyBosses(day);
    const bh = 150;
    panel(this, EDGE, y, FULL, bh);
    text(this, EDGE + 26, y + 30, "TODAY'S BOSSES · tap to scout", 19, INK.gold, { fontStyle: 'bold', letterSpacing: 2 }).setOrigin(0, 0.5);
    const bw = FULL / bosses.length;
    bosses.forEach((b, i) => {
      const x = EDGE + bw * (i + 0.5);
      champIcon(this, x - 50, y + 96, b.championId, 64);
      text(this, x + 2, y + 80, `R${b.round}`, 18, INK.gold, { fontStyle: 'bold' }).setOrigin(0, 0.5);
      fitText(text(this, x + 2, y + 106, bossShortName(b), 17, INK.main).setOrigin(0, 0.5), bw / 2 + 20);
      this.add.zone(x, y + 96, bw, 100).setInteractive({ useHandCursor: true }).on('pointerup', () => { sfx.play('click'); showBossInfo(this, day, b); });
    });
    y += bh + 30;

    // ---- start / continue ----
    const saved = loadRun(GAUNTLET_SAVE_KEY);
    const going = isDuo(saved) ? saved : null;
    const ready = this.picks.length === 2;
    if (going) {
      const names = going.duo.order.map(short).join(' + ');
      const c = button(this, W / 2, y + 52, FULL, 104, 'Continue', () => {
        session.run = going;
        this.scene.start('shop');
      }, { primary: true, display: true, size: 32 });
      c.label.setY(-14);
      c.add(text(this, 0, 26, `${names} · Round ${going.round} · ❤️ ${going.lives}`, 19, INK.onGold, { fontStyle: 'bold' }).setOrigin(0.5));
      y += 104 + 20;
    }
    const label = ready ? (going ? `New: ${this.picks.map(short).join(' + ')} (ends the one saved)` : `Start: ${this.picks.map(short).join(' + ')}`) : 'Pick two champions to start';
    const s = button(this, W / 2, y + (going ? 36 : 52), FULL, going ? 72 : 104, label, () => {
      if (!ready) return;
      const run = newDuoRun(Math.floor(Math.random() * 2 ** 31), [this.picks[0], this.picks[1]]);
      session.run = run;
      saveRun(run);
      this.scene.start('shop');
    }, { primary: !going, display: true, size: going ? 22 : 30 });
    s.setEnabled(ready);
  }
}
