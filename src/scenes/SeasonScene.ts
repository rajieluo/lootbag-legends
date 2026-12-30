import Phaser from 'phaser';
import { CHAMPIONS } from '../data';
import { ARENAS_3D, cosmeticById } from '../data/cosmetics';
import { isArenaId } from '../art/arenaArt';
import { gearById, gearLabel } from '../data/gear';
import { DAY, PER_TIER, PREMIUM_TRACK, TIERS, type Reward, type Season } from '../data/seasons';
import { seasonView, seeSeason, takeSeasonEnded, type Got, type SeasonView } from '../game/seasonPass';
import { nightBackground, panel } from '../ui/paint';
import { FONT_DISPLAY, H, INK, W, button, fitText, text, type Button } from '../ui/theme';
import { wakeRendering } from '../ui/frameRate';
import { sfx } from '../audio/sfx';
import { claimPass } from '../game/serverWallet';
import { spending } from '../ui/spendNote';
import { rewardPic } from '../ui/rewardPic';
import { arena3dEnabled } from '../arena3d/settings';

/**
 * The season (from the Roblox version): the pass with its free and premium tracks, and the weekly missions that
 * earn most of its points. Rewards are looks only. Every reward on the pass has a picture; tap one to open it up
 * (Roger, Dec 21), and claim it from there once its tier is reached. While PREMIUM_TRACK is off (data/seasons.ts) only the
 * free track is shown, one wide row for each tier that has a reward.
 */

const EDGE = 24, GAP = 12, FULL = W - 2 * EDGE;
const TAB_Y = 262, TAB_H = 52;
const LIST_Y = 356, VIEW_BOTTOM = H - 108;
const ROW_H = 104, NUM_W = 56, PIC = 78;
const CELL_W = (FULL - NUM_W - GAP * 2) / 2;
const TYPE_NAME: Record<string, string> = { frame: 'Frame', trail: 'Trail', floor: 'Arena' };

const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;

/** A reward's name and what it is, for a pass cell. */
function describe(r: Reward): { name: string; kind: string } {
  if (r.dust) return { name: `${r.dust} Stardust`, kind: '' };
  const g = gearById(r.id);
  if (g) return { name: g.name, kind: `${CHAMPIONS[g.champion]?.name ?? ''} · ${gearLabel(g)}` };
  const c = cosmeticById(r.id);
  return { name: c?.name ?? '?', kind: c ? TYPE_NAME[c.type] : '' };
}
const gotText = (g: Got) => (g.dust ? `+${g.dust} Stardust` : describe(g as Reward).name);

export class SeasonScene extends Phaser.Scene {
  private view!: SeasonView;
  private tab: 'pass' | 'missions' = 'pass';
  private head?: Phaser.GameObjects.Container;
  private list?: Phaser.GameObjects.Container;
  private mask?: Phaser.Display.Masks.GeometryMask;
  private minY = 0;
  private cells: { x: number; y: number; w: number; h: number; tier: number; track: 'free' | 'prem' }[] = [];
  private toast?: Phaser.GameObjects.Container;
  private overlay?: Phaser.GameObjects.Container;
  private three = false;

  constructor() {
    super('season');
  }

  create() {
    nightBackground(this);
    const ended = takeSeasonEnded();
    seeSeason();
    this.view = seasonView();
    this.three = arena3dEnabled();
    this.overlay = undefined;
    const clip = this.make.graphics({}, false).fillStyle(0xffffff).fillRect(0, LIST_Y - 6, W, VIEW_BOTTOM - LIST_Y + 6);
    this.mask = clip.createGeometryMask();
    button(this, W / 2, H - 56, FULL, 76, '← Back to menu', () => this.scene.start('menu'), { size: 28 });
    if (!this.view.season) {
      this.between(ended ? `Season ${ended.n}: ${ended.name} is over. You reached tier ${ended.tier}.` : null, ended?.got ?? []);
      return;
    }
    this.drawHead();
    this.drawList(true);

    let dragFrom: number | null = null, listFrom = 0, moved = 0;
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (!this.overlay && p.y >= LIST_Y - 6 && p.y <= VIEW_BOTTOM && this.list) { dragFrom = p.y; listFrom = this.list.y; moved = 0; }
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (dragFrom === null || !p.isDown || !this.list) return;
      moved = Math.max(moved, Math.abs(p.y - dragFrom));
      this.scrollTo(listFrom + (p.y - dragFrom));
    });
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => {
      const was = dragFrom;
      dragFrom = null;
      if (was === null || moved > 12 || !this.list || this.tab !== 'pass' || this.overlay) return;
      const y = p.y - this.list.y;
      const c = this.cells.find((q) => p.x >= q.x && p.x < q.x + q.w && y >= q.y && y < q.y + q.h);
      if (c) { sfx.play('click'); this.open(c.tier, c.track); }
    });
    this.input.on('wheel', (_p: Phaser.Input.Pointer, _o: unknown, _dx: number, dy: number) => this.list && !this.overlay && this.scrollTo(this.list.y - dy));
    if (ended) this.say(`Season ${ended.n} is over. ${ended.got.map(gotText).join(', ')}`);
  }

  /** No season is running: say when the next one starts (and what the last one left). */
  private between(line: string | null, got: Got[]) {
    text(this, W / 2, 60, 'SEASON', 42, INK.gold, { fontFamily: FONT_DISPLAY, fontStyle: 'bold', letterSpacing: 3 }).setOrigin(0.5);
    const next = this.view.next;
    const days = next ? Math.max(1, Math.ceil((next.starts - this.view.now) / DAY)) : 0;
    text(this, W / 2, 360, next ? `Season ${next.n}: ${next.name}\nstarts in ${days} day${days === 1 ? '' : 's'}.` : 'No season is running right now.', 28, INK.main, { align: 'center' }).setOrigin(0.5);
    if (line) text(this, W / 2, 500, line, 20, INK.dim, { align: 'center', wordWrap: { width: FULL - 40 } }).setOrigin(0.5);
    if (got.length) text(this, W / 2, 580, `You received: ${got.map(gotText).join(', ')}`, 18, INK.good, { align: 'center', wordWrap: { width: FULL - 40 } }).setOrigin(0.5, 0);
  }

  private drawHead() {
    this.head?.destroy();
    const root = (this.head = this.add.container(0, 0));
    const v = this.view, s = v.season!;
    root.add(text(this, W / 2, 30, `SEASON ${s.n}`, 18, INK.dim, { fontStyle: 'bold', letterSpacing: 4 }).setOrigin(0.5));
    root.add(text(this, W / 2, 66, s.name.toUpperCase(), 42, hex(s.color), { fontFamily: FONT_DISPLAY, fontStyle: 'bold', letterSpacing: 3 }).setOrigin(0.5));
    const days = Math.max(0, Math.ceil((s.ends - v.now) / DAY));
    root.add(text(this, W / 2, 104, `${s.line}  Week ${v.week} of ${s.weeks} · ${days} day${days === 1 ? '' : 's'} left`, 17, INK.dim).setOrigin(0.5));

    // tier and the way to the next one
    const y = 128, h = 116;
    root.add(panel(this, EDGE, y, FULL, h, { hi: true }));
    root.add(text(this, EDGE + 22, y + 16, 'TIER', 15, INK.dim, { fontStyle: 'bold', letterSpacing: 2 }));
    root.add(text(this, EDGE + 22, y + 34, String(v.tier), 54, hex(s.color2), { fontFamily: FONT_DISPLAY, fontStyle: 'bold' }));
    const bx = EDGE + 120, bw = FULL - 120 - 22 - (v.waiting ? 190 : 0);
    const into = v.tier >= TIERS ? PER_TIER : v.pts % PER_TIER;
    const g = this.add.graphics();
    g.fillStyle(0x191433, 1).fillRoundedRect(bx, y + 54, bw, 22, 11);
    if (into > 0) g.fillStyle(s.color, 1).fillRoundedRect(bx, y + 54, Math.max(22, (bw * into) / PER_TIER), 22, 11);
    g.lineStyle(1.5, 0x6b62a8, 1).strokeRoundedRect(bx, y + 54, bw, 22, 11);
    root.add(g);
    root.add(text(this, bx, y + 24, v.tier >= TIERS ? 'Every tier reached' : `${into} / ${PER_TIER} to tier ${v.tier + 1}`, 18, INK.main, { fontStyle: 'bold' }));
    root.add(fitText(text(this, bx, y + 84, v.tier >= TIERS ? `Every ${PER_TIER} more points pays 20 Stardust` : `${v.pts} season points · missions earn the most`, 15, INK.dim), bw));
    if (v.waiting) {
      root.add(button(this, W - EDGE - 22 - 85, y + h / 2, 170, 64, `Claim ${v.waiting}`, () => this.claim(), { size: 22, primary: true }));
    }

    const tw = (FULL - GAP) / 2;
    (['pass', 'missions'] as const).forEach((t, i) => {
      const x = EDGE + tw / 2 + i * (tw + GAP);
      const open = v.missions.filter((m) => !m.done).length;
      const b: Button = button(this, x, TAB_Y + TAB_H / 2, tw, TAB_H, t === 'pass' ? (this.premiumShown ? 'Pass' : 'Rewards') : `Missions (${open})`, () => { this.tab = t; this.drawHead(); this.drawList(true); }, { display: true, size: 21 });
      b.label.setColor(t === this.tab ? INK.gold : INK.dim);
      root.add(b);
      if (t === this.tab) root.add(this.add.graphics().lineStyle(2.5, 0xe8c170, 1).strokeRoundedRect(x - tw / 2, TAB_Y, tw, TAB_H, 12));
    });
    if (this.tab === 'pass' && !this.premiumShown) {
      root.add(text(this, W / 2, LIST_Y - 22, 'A free reward every second tier', 16, INK.good, { fontStyle: 'bold' }).setOrigin(0.5));
    } else if (this.tab === 'pass') {
      // the two tracks' names stay put above the list
      const fx = EDGE + NUM_W + GAP, px = fx + CELL_W + GAP;
      root.add(text(this, fx + CELL_W / 2, LIST_Y - 22, 'FREE', 16, INK.good, { fontStyle: 'bold', letterSpacing: 2 }).setOrigin(0.5));
      root.add(text(this, px + CELL_W / 2, LIST_Y - 22, v.premium ? 'PREMIUM' : '🔒 PREMIUM · not on the web yet', 16, hex(s.color2), { fontStyle: 'bold', letterSpacing: v.premium ? 2 : 0 }).setOrigin(0.5));
    }
    wakeRendering();
  }

  /** Whether the premium track is on the screen: it is offered, or this player already owns it. */
  private get premiumShown() {
    return PREMIUM_TRACK || this.view.premium;
  }

  /** The tiers that get a row: every one with both tracks, only those with a free reward otherwise. */
  private tierRows(): number[] {
    const all = Array.from({ length: TIERS }, (_, i) => i + 1);
    return this.premiumShown ? all : all.filter((t) => this.view.season!.free[t]);
  }

  private scrollTo(y: number) {
    if (this.list) this.list.y = Phaser.Math.Clamp(y, this.minY, 0);
  }

  private drawList(reset = false) {
    const keepY = reset ? null : this.list?.y ?? 0;
    this.list?.destroy();
    const list = (this.list = this.add.container(0, 0).setMask(this.mask!));
    this.cells = [];
    const rows = this.tab === 'pass' ? this.drawPass(list) : this.drawMissions(list);
    this.minY = Math.min(0, VIEW_BOTTOM - LIST_Y - rows);
    // the pass opens on the tier being worked on
    this.scrollTo(keepY ?? (this.tab === 'pass' ? -(Math.max(0, this.tierRows().filter((t) => t <= this.view.tier).length - 3) * ROW_H) : 0));
    wakeRendering();
  }

  /** One row a tier: its number, the free reward (every second tier) and, if shown, the premium reward. Returns the height. */
  private drawPass(list: Phaser.GameObjects.Container): number {
    const v = this.view, s = v.season!;
    const fx = EDGE + NUM_W + GAP, px = fx + CELL_W + GAP;
    const tiers = this.tierRows(), both = this.premiumShown;
    tiers.forEach((tier, i) => {
      const y = LIST_Y + i * ROW_H;
      const reached = tier <= v.tier;
      const g = this.add.graphics();
      g.fillStyle(reached ? s.color : 0x241e4a, 1).fillRoundedRect(EDGE, y + 14, NUM_W, ROW_H - 36, 14);
      list.add(g);
      list.add(text(this, EDGE + NUM_W / 2, y + ROW_H / 2 - 4, String(tier), 26, reached ? '#2a1405' : INK.dim, { fontStyle: 'bold' }).setOrigin(0.5));
      this.cell(list, s, tier, 'free', fx, y, reached, both ? CELL_W : W - EDGE - fx);
      if (both) this.cell(list, s, tier, 'prem', px, y, reached, CELL_W);
    });
    return tiers.length * ROW_H + 10;
  }

  private cell(list: Phaser.GameObjects.Container, s: Season, tier: number, track: 'free' | 'prem', x: number, y: number, reached: boolean, cw: number) {
    const v = this.view;
    const r = track === 'free' ? s.free[tier] : s.premium[tier];
    const h = ROW_H - 10;
    if (!r) {
      list.add(this.add.graphics().lineStyle(1, 0x2f2857, 1).strokeRoundedRect(x, y + 4, cw, h, 12));
      return;
    }
    const claimed = (track === 'free' ? v.free : v.prem).includes(tier);
    const locked = track === 'prem' && !v.premium;
    const ready = reached && !claimed && !locked;
    const g = this.add.graphics();
    g.fillStyle(ready ? 0x3b2f12 : claimed ? 0x1f3b2d : 0x1d1840, 1).fillRoundedRect(x, y + 4, cw, h, 12);
    g.lineStyle(ready ? 2.5 : 1.2, ready ? 0xe8c170 : claimed ? 0x2f6b4a : 0x453c7a, 1).strokeRoundedRect(x, y + 4, cw, h, 12);
    list.add(g);
    const d = describe(r);
    const cy = y + 4 + h / 2;
    const pic = rewardPic(this, x + 8 + PIC / 2, cy, PIC, r, this.three);
    if (locked) pic.setAlpha(0.8);
    list.add(pic);
    const tx = x + 8 + PIC + 12, maxW = x + cw - 12 - tx;
    list.add(fitText(text(this, tx, d.kind ? cy - 30 : cy - 12, d.name, 19, locked ? INK.dim : INK.main, { fontStyle: 'bold' }), maxW));
    if (d.kind) list.add(fitText(text(this, tx, cy - 4, d.kind, 14, INK.dim), maxW));
    // its state, on the picture's corner
    if (claimed || ready) {
      const bx = x + 8 + PIC - 8, by = cy + PIC / 2 - 8;
      list.add(this.add.graphics().fillStyle(claimed ? 0x1f3b2d : 0x3b2f12, 1).fillCircle(bx, by, 15).lineStyle(1.5, claimed ? 0x2f6b4a : 0xe8c170, 1).strokeCircle(bx, by, 15));
      list.add(text(this, bx, by, claimed ? '✓' : '🎁', claimed ? 20 : 16, claimed ? INK.good : INK.gold, { fontStyle: 'bold' }).setOrigin(0.5));
    }
    if (ready) list.add(text(this, tx, cy + 18, 'Tap to claim', 14, INK.gold, { fontStyle: 'bold' }));
    this.cells.push({ x, y: y + 4, w: cw, h, tier, track });
  }

  /** A reward opened up: its picture large (and moving), what it is, and the button to claim it once it is reached. */
  private open(tier: number, track: 'free' | 'prem') {
    const v = this.view, s = v.season;
    const r = s && (track === 'free' ? s.free[tier] : s.premium[tier]);
    if (!s || !r) return;
    this.overlay?.destroy();
    const root = (this.overlay = this.add.container(0, 0).setDepth(50));
    const close = () => { root.destroy(); if (this.overlay === root) this.overlay = undefined; wakeRendering(); };
    const BIG = 440, ph = BIG + 300, y0 = (H - ph) / 2;
    const dim = this.add.rectangle(0, 0, W, H, 0x07060f, 0.8).setOrigin(0).setInteractive();
    dim.on('pointerup', close);
    const block = this.add.zone(EDGE, y0, FULL, ph).setOrigin(0).setInteractive();
    root.add([dim, panel(this, EDGE, y0, FULL, ph, { hi: true }), block]);
    root.add(text(this, W / 2, y0 + 30, `TIER ${tier} · ${track === 'free' ? 'FREE' : 'PREMIUM'}`, 16, track === 'free' ? INK.good : hex(s.color2), { fontStyle: 'bold', letterSpacing: 2 }).setOrigin(0.5));
    root.add(rewardPic(this, W / 2, y0 + 56 + BIG / 2, BIG, r, this.three, true));
    const d = describe(r);
    let y = y0 + 56 + BIG + 34;
    root.add(fitText(text(this, W / 2, y, d.name, 34, INK.main, { fontFamily: FONT_DISPLAY, fontStyle: 'bold' }).setOrigin(0.5), FULL - 60));
    y += 36;
    const c = r.dust ? undefined : cosmeticById(r.id);
    const line = [d.kind, c?.blurb].filter(Boolean).join(' · ');
    if (line) root.add(fitText(text(this, W / 2, y, line, 18, INK.dim).setOrigin(0.5), FULL - 60));
    const only = c?.type !== 'floor' ? null
      : this.three ? (ARENAS_3D.includes(c.arena ?? '') ? null : 'Classic view only: 3D fights use a standard arena.')
      : isArenaId(c.arena) ? null : '3D view only: classic fights use a standard floor.';
    if (only) root.add(text(this, W / 2, y + 26, only, 15, '#fbbf24').setOrigin(0.5));

    const claimed = (track === 'free' ? v.free : v.prem).includes(tier);
    const locked = track === 'prem' && !v.premium;
    const by = y0 + ph - 54, bw = (FULL - 60 - GAP) / 2;
    root.add(button(this, EDGE + 30 + bw / 2, by, bw, 64, 'Close', close, { size: 22 }));
    const bx = W - EDGE - 30 - bw / 2;
    if (claimed) root.add(text(this, bx, by, '✓ Claimed', 22, INK.good, { fontStyle: 'bold' }).setOrigin(0.5));
    else if (locked) root.add(fitText(text(this, bx, by, '🔒 Premium pass', 20, INK.dim, { fontStyle: 'bold' }).setOrigin(0.5), bw));
    else if (tier > v.tier) root.add(text(this, bx, by, `Reach tier ${tier}`, 20, INK.dim, { fontStyle: 'bold' }).setOrigin(0.5));
    else root.add(button(this, bx, by, bw, 64, 'Claim', () => { close(); this.claim(tier, track); }, { size: 22, primary: true }));
    wakeRendering();
  }

  /** The missions open so far, newest week first. Returns the height. */
  private drawMissions(list: Phaser.GameObjects.Container): number {
    const v = this.view, s = v.season!;
    let y = LIST_Y + 8;
    for (let week = v.week; week >= 1; week--) {
      list.add(text(this, EDGE + 6, y, week === v.week ? `WEEK ${week} · this week` : `WEEK ${week}`, 16, INK.dim, { fontStyle: 'bold', letterSpacing: 2 }));
      y += 30;
      for (const m of v.missions.filter((q) => q.week === week)) {
        list.add(panel(this, EDGE, y, FULL, 76, { radius: 14 }));
        list.add(fitText(text(this, EDGE + 20, y + 14, m.text, 21, m.done ? INK.dim : INK.main, { fontStyle: 'bold' }), FULL - 180));
        const bw = FULL - 200, q = Math.min(1, m.have / m.goal);
        const g = this.add.graphics();
        g.fillStyle(0x191433, 1).fillRoundedRect(EDGE + 20, y + 50, bw, 12, 6);
        if (q > 0) g.fillStyle(m.done ? 0x2f6b4a : s.color, 1).fillRoundedRect(EDGE + 20, y + 50, Math.max(12, bw * q), 12, 6);
        list.add(g);
        list.add(text(this, EDGE + 30 + bw, y + 56, `${m.have}/${m.goal}`, 15, INK.dim).setOrigin(0, 0.5));
        list.add(text(this, W - EDGE - 20, y + 38, m.done ? '✓ Done' : `+${m.pts}`, 22, m.done ? INK.good : hex(s.color2), { fontStyle: 'bold' }).setOrigin(1, 0.5));
        y += 76 + 8;
      }
      y += 10;
    }
    if (v.nextWeek) {
      const days = Math.max(1, Math.ceil((v.nextWeek - v.now) / DAY));
      list.add(text(this, W / 2, y + 6, `Three more missions in ${days} day${days === 1 ? '' : 's'}. Missions stay open all season.`, 16, INK.dim).setOrigin(0.5, 0));
      y += 40;
    }
    return y - LIST_Y;
  }

  private claim(tier?: number, track?: 'free' | 'prem') {
    void spending(this, () => claimPass(tier, track), (got) => {
      if (typeof got === 'string') return;
      sfx.play('buy');
      this.view = seasonView();
      this.drawHead();
      this.drawList();
      this.say(`Claimed: ${got.map(gotText).join(', ')}`);
    });
  }

  /** A line that shows for a moment above the back button. */
  private say(line: string) {
    this.toast?.destroy();
    const root = (this.toast = this.add.container(0, 0).setDepth(40));
    const t = fitText(text(this, W / 2, VIEW_BOTTOM - 34, line, 19, INK.main, { fontStyle: 'bold' }).setOrigin(0.5), FULL - 60);
    const w = Math.min(FULL, t.displayWidth + 48);
    root.add([this.add.graphics().fillStyle(0x1f3b2d, 0.96).fillRoundedRect(W / 2 - w / 2, VIEW_BOTTOM - 58, w, 48, 14).lineStyle(1.5, 0x2f6b4a, 1).strokeRoundedRect(W / 2 - w / 2, VIEW_BOTTOM - 58, w, 48, 14), t]);
    this.tweens.add({ targets: root, alpha: 0, delay: 2600, duration: 500, onComplete: () => root.destroy() });
  }
}
