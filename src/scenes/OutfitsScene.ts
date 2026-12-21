import Phaser from 'phaser';
import { CHAMPIONS } from '../data';
import { GEAR_CHAMPIONS, GEAR_LABEL, gearById, gearLabel, gearOf, type GearDef, type GearSlot } from '../data/gear';
import { BAGS, BAG_TIERS, bagAllOwned, bagOdds, bagPercent, type BagDef, type BagResult } from '../data/lootbags';
import { seasonNote, whereFrom } from '../data/seasons';
import { arena3dEnabled, batterySaver, setArena3d, setBatterySaver } from '../arena3d/settings';
import type { Preview } from '../arena3d/preview';
import { loadCosmetics, markSeen, type CosmeticState } from '../game/cosmetics';
import { isPlayable } from '../game/devUnlock';
import { buyItem, openLootbag } from '../game/serverWallet';
import { equipGear, gearPrice, unequipGear, wornBy } from '../game/wardrobe';
import { spending } from '../ui/spendNote';
import { champIcon } from '../ui/championView';
import { icon } from '../ui/icons';
import { glow, nightBackground, panel } from '../ui/paint';
import { C, FONT_DISPLAY, H, INK, W, button, fitText, text, type Button } from '../ui/theme';
import { wakeRendering } from '../ui/frameRate';
import { sfx } from '../audio/sfx';

/**
 * Outfits (from the Roblox version): champion gear for 3D fights. Pick a champion and a slot, tap a card to try the
 * piece on in the portrait up top, and buy, wear or take it off with the panel's button. Lootbags (one random skin
 * for Stardust) open from the button at the bottom, with their odds shown before every purchase.
 * Looks only: nothing here changes a fight.
 */

const EDGE = 24, GAP = 12, FULL = W - 2 * EDGE;
const CHAMP_Y = 178, CHAMP_D = 66;
const TAB_Y = 226, TAB_H = 50;
const HERO_Y = 290, HERO_H = 250, HERO_D = 236;
const GRID_Y = 556, COLS = 3, CARD_W = (FULL - GAP * (COLS - 1)) / COLS, CARD_H = 204;
const VIEW_BOTTOM = H - 108;
const PICK_KEY = 'backpack-battler:outfit-champion';
const THUMB = 144;
const HERO_KEY = 'outfit-hero';

/** The tabs: weapon and companion swaps share one (a champion has at most one of the two). */
const TABS: { label: string; slots: GearSlot[] }[] = [
  { label: 'Skins', slots: ['skin'] },
  { label: 'Head', slots: ['head'] },
  { label: 'Back', slots: ['back'] },
  { label: 'Extras', slots: ['side'] },
  { label: 'Swaps', slots: ['weapon', 'pet'] },
];
const NONE: Record<GearSlot, string> = { skin: 'Own colours', head: 'No headgear', back: 'Nothing', side: 'No extra', weapon: 'Own weapon', pet: 'Own companion' };
const RARITY_COLOR: Record<string, number> = { common: 0x9aa4b8, uncommon: 0x5fd38d, rare: 0x3d8bfd, epic: 0xb26bff };

/** Where a season piece comes from, short enough for a card. */
function shortNote(id: string): string {
  const w = whereFrom(id);
  if (!w) return 'Reward';
  if (w.src === 'premium') return `Pass tier ${w.tier}`;
  if (w.src === 'free') return `Free tier ${w.tier}`;
  if (w.src === 'drop') return `Week ${w.week} drop`;
  return w.src === 'shop' ? 'Season shop' : 'Season reward';
}

type Entry = { def: GearDef | null; slot: GearSlot };

export class OutfitsScene extends Phaser.Scene {
  private champ = GEAR_CHAMPIONS[0];
  private tab = 0;
  private sel: Entry = { def: null, slot: 'skin' };
  private state!: CosmeticState;
  private hero?: Phaser.GameObjects.Container;
  private list?: Phaser.GameObjects.Container;
  private top?: Phaser.GameObjects.Container;
  private mask?: Phaser.Display.Masks.GeometryMask;
  private cards: { e: Entry; x: number; y: number }[] = [];
  private minY = 0;
  private overlay?: Phaser.GameObjects.Container;
  // the 3D portrait: one renderer, used in turn for the portrait and for the cards' pictures
  private preview: Preview | null = null;
  private previewFailed = false;
  private jobs: Promise<void> = Promise.resolve();
  private gen = 0;
  private heroShown = '';
  private spin?: Phaser.Tweens.Tween;

  constructor() {
    super('outfits');
  }

  create() {
    nightBackground(this);
    this.state = loadCosmetics();
    this.overlay = undefined;
    this.heroShown = '';
    try {
      const c = localStorage.getItem(PICK_KEY);
      if (c && GEAR_CHAMPIONS.includes(c)) this.champ = c;
    } catch { /* storage blocked */ }
    text(this, W / 2, 48, 'OUTFITS', 42, INK.gold, { fontFamily: FONT_DISPLAY, fontStyle: 'bold', letterSpacing: 3 }).setOrigin(0.5);
    const pill = this.add.graphics();
    const star = icon(this, 0, 100, 'stardust', 26, 0xbfa8ff);
    const bal = text(this, 0, 100, '', 24, INK.main, { fontStyle: 'bold' }).setOrigin(0, 0.5);
    const drawPill = () => {
      bal.setText(`${this.state.stardust} Stardust`);
      const w = bal.width + 66, x0 = W / 2 - w / 2;
      pill.clear().fillStyle(0x241e4a, 1).fillRoundedRect(x0, 80, w, 40, 20).lineStyle(1.5, 0xe8c170, 0.6).strokeRoundedRect(x0, 80, w, 40, 20);
      star.setX(x0 + 28);
      bal.setX(x0 + 46);
    };
    this.events.on('balance', drawPill);
    drawPill();

    if (!this.textures.exists(HERO_KEY)) this.textures.createCanvas(HERO_KEY, 360, 360);
    const clip = this.make.graphics({}, false).fillStyle(0xffffff).fillRect(0, GRID_Y - 8, W, VIEW_BOTTOM - GRID_Y + 8);
    this.mask = clip.createGeometryMask();
    this.drawTop();
    this.setTab(this.tab);

    // Drag / wheel scrolling of the cards; a tap (little movement) selects one.
    let dragFrom: number | null = null, listFrom = 0, moved = 0;
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (!this.overlay && p.y >= GRID_Y - 8 && p.y <= VIEW_BOTTOM && this.list) { dragFrom = p.y; listFrom = this.list.y; moved = 0; }
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (dragFrom === null || !p.isDown || !this.list) return;
      moved = Math.max(moved, Math.abs(p.y - dragFrom));
      this.scrollTo(listFrom + (p.y - dragFrom));
    });
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => {
      const was = dragFrom;
      dragFrom = null;
      if (was === null || moved > 12 || !this.list || this.overlay) return;
      const y = p.y - this.list.y;
      const card = this.cards.find((c) => p.x >= c.x && p.x < c.x + CARD_W && y >= c.y && y < c.y + CARD_H);
      if (card) {
        sfx.play('click');
        this.sel = card.e;
        this.drawCards();
        this.drawHero();
      }
    });
    this.input.on('wheel', (_p: Phaser.Input.Pointer, _o: unknown, _dx: number, dy: number) => !this.overlay && this.list && this.scrollTo(this.list.y - dy));

    const third = (FULL - 2 * GAP) / 3, by = H - 56;
    button(this, EDGE + third / 2, by, third, 76, '← Back', () => this.scene.start('cosmetics'), { size: 24 });
    button(this, W / 2, by, third, 76, '🎁 Lootbags', () => this.showBags(), { size: 24, primary: true });
    button(this, W - EDGE - third / 2, by, third, 76, '⚙ 3D fights', () => this.showSettings(), { size: 22 });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      // the "new" dots go once the player has been here
      markSeen();
      this.gen++;
      this.spin?.stop();
      this.preview?.dispose();
      this.preview = null;
      this.jobs = Promise.resolve();
    });
    this.startPreview();
  }

  // ---------- the 3D portrait ----------

  private startPreview() {
    if (this.previewFailed) return;
    const gen = this.gen;
    void import('../arena3d/preview')
      .then((m) => m.Preview.create(360))
      .then((p) => {
        if (gen !== this.gen || !this.sys.isActive()) return p.dispose();
        this.preview = p;
        this.heroShown = '';
        this.drawCards();
        this.drawHero();
      })
      .catch(() => { this.previewFailed = true; });
  }

  /** Runs one piece of work on the portrait renderer after everything already asked of it. */
  private job(fn: (p: Preview) => Promise<void>) {
    const gen = this.gen;
    this.jobs = this.jobs.then(async () => {
      if (gen !== this.gen || !this.preview) return;
      await fn(this.preview);
    }).catch(() => { /* a picture that fails is just missing */ });
  }

  /** What the portrait wears: the champion's own gear, with the selected card tried on in its slot. */
  private tryOn(): GearDef[] {
    const worn = wornBy(this.champ, this.state).filter((g) => g.type !== this.sel.slot && !(this.sel.slot === 'weapon' && g.type === 'pet') && !(this.sel.slot === 'pet' && g.type === 'weapon'));
    return this.sel.def ? [...worn, this.sel.def] : worn;
  }

  private copyHero(p: Preview, clock: number, yaw: number) {
    const tex = this.textures.get(HERO_KEY) as Phaser.Textures.CanvasTexture;
    p.render(clock, yaw);
    tex.context.clearRect(0, 0, 360, 360);
    tex.context.drawImage(p.canvas, 0, 0, 360, 360);
    tex.refresh();
  }

  /** Shows the portrait and turns it once round, slowly, so every side of the piece is seen. */
  private showHero() {
    const gear = this.tryOn();
    const key = `${this.champ}|${gear.map((g) => g.id).join(',')}`;
    this.spin?.stop();
    this.job(async (p) => {
      if (!(await p.show(this.champ, gear))) return;
      this.heroShown = key;
      const turn = { t: 0 };
      const t0 = performance.now();
      this.copyHero(p, 0, 0);
      this.spin = this.tweens.add({
        targets: turn, t: 1, duration: 7000, ease: 'Sine.easeInOut',
        onUpdate: () => { if (this.heroShown === key && this.preview === p) this.copyHero(p, (performance.now() - t0) / 1000, turn.t * Math.PI * 2); },
      });
      wakeRendering();
    });
  }

  /** The picture on a card: the champion wearing only that piece. Made once and kept. */
  private thumb(def: GearDef | null): string | null {
    const key = `outfit-${this.champ}-${def?.id ?? 'none'}`;
    if (this.textures.exists(key)) return key;
    if (!this.preview) return null;
    const champ = this.champ;
    this.heroShown = '';
    this.spin?.stop();
    this.job(async (p) => {
      if (this.textures.exists(key) || !(await p.show(champ, def ? [def] : []))) return;
      p.render(0, def && (def.type === 'back' || def.id.includes('tail')) ? 2.4 : 0);
      const tex = this.textures.createCanvas(key, THUMB, THUMB)!;
      tex.context.drawImage(p.canvas, 0, 0, THUMB, THUMB);
      tex.refresh();
      for (const im of this.thumbWaiting.get(key) ?? []) if (im.active) im.setTexture(key).setDisplaySize(124, 124).setVisible(true);
      this.thumbWaiting.delete(key);
      wakeRendering();
    });
    return null;
  }
  private thumbWaiting = new Map<string, Phaser.GameObjects.Image[]>();

  // ---------- champion and slot ----------

  private drawTop() {
    this.top?.destroy();
    const root = (this.top = this.add.container(0, 0));
    const n = GEAR_CHAMPIONS.length, step = FULL / n;
    GEAR_CHAMPIONS.forEach((id, i) => {
      const x = EDGE + step / 2 + i * step;
      const on = id === this.champ;
      if (on) root.add(glow(this, x, CHAMP_Y, CHAMP_D * 0.8, 0xe8c170, 0.5));
      const ic = champIcon(this, x, CHAMP_Y, id, on ? CHAMP_D : CHAMP_D - 12).root;
      if (!on) ic.setAlpha(0.7);
      root.add(ic);
      const hit = this.add.zone(x, CHAMP_Y, step, CHAMP_D + 8).setInteractive({ useHandCursor: true });
      hit.on('pointerup', () => {
        if (this.overlay || id === this.champ) return;
        sfx.play('click');
        this.champ = id;
        try { localStorage.setItem(PICK_KEY, id); } catch { /* ignore */ }
        this.drawTop();
        this.setTab(this.tab);
      });
      root.add(hit);
    });
    const tw = (FULL - GAP * (TABS.length - 1)) / TABS.length;
    TABS.forEach((t, i) => {
      const x = EDGE + tw / 2 + i * (tw + GAP);
      const b = button(this, x, TAB_Y + TAB_H / 2, tw, TAB_H, t.label, () => !this.overlay && this.setTab(i), { display: true, size: 18 });
      b.label.setColor(i === this.tab ? INK.gold : INK.dim);
      root.add(b);
      if (i === this.tab) root.add(this.add.graphics().lineStyle(2.5, 0xe8c170, 1).strokeRoundedRect(x - tw / 2, TAB_Y, tw, TAB_H, 12));
    });
  }

  private entries(): Entry[] {
    const slots = TABS[this.tab].slots;
    const mine = gearOf(this.champ).filter((g) => slots.includes(g.type));
    const owned = (d: GearDef) => this.state.owned.includes(d.id);
    const rank = (d: GearDef) => (owned(d) ? 0 : gearPrice(d) !== undefined ? 1 : 2);
    mine.sort((a, b) => rank(a) - rank(b) || (gearPrice(a) ?? a.cost ?? 0) - (gearPrice(b) ?? b.cost ?? 0));
    // the swap tab's "own weapon" card stands for whichever swap slot this champion has
    const slot = mine[0]?.type ?? slots[0];
    return [{ def: null, slot }, ...mine.map((def) => ({ def, slot: def.type }))];
  }

  private isWorn(e: Entry) {
    const worn = wornBy(this.champ, this.state);
    return e.def ? worn.some((g) => g.id === e.def!.id) : !worn.some((g) => TABS[this.tab].slots.includes(g.type));
  }

  private setTab(i: number) {
    this.tab = i;
    this.drawTop();
    const list = this.entries();
    this.sel = list.find((e) => e.def && this.isWorn(e)) ?? list[0];
    if (this.list) this.list.y = 0;
    this.drawCards();
    this.drawHero();
  }

  private scrollTo(y: number) {
    if (this.list) this.list.y = Phaser.Math.Clamp(y, this.minY, 0);
  }

  // ---------- the panel up top ----------

  private drawHero() {
    this.hero?.destroy();
    const root = (this.hero = this.add.container(0, 0));
    const e = this.sel, def = e.def;
    root.add(panel(this, EDGE, HERO_Y, FULL, HERO_H, { hi: true }));
    const px = EDGE + 12 + HERO_D / 2, py = HERO_Y + HERO_H / 2;
    root.add(glow(this, px, py + 20, 110, 0xe8c170, 0.22));
    if (this.preview) {
      root.add(this.add.image(px, py, HERO_KEY).setDisplaySize(HERO_D, HERO_D));
      this.showHero();
    } else {
      root.add(champIcon(this, px, py, this.champ, 150).root);
      if (this.previewFailed) root.add(text(this, px, HERO_Y + HERO_H - 22, '3D preview not available here', 14, INK.dim).setOrigin(0.5));
    }

    const tx = EDGE + HERO_D + 30, maxW = W - EDGE - 18 - tx;
    const owned = !def || this.state.owned.includes(def.id);
    const worn = this.isWorn(e);
    const price = def ? gearPrice(def) : undefined;
    const status = worn ? 'WEARING' : owned ? 'OWNED' : price !== undefined ? 'FOR SALE' : 'REWARD';
    root.add(text(this, tx, HERO_Y + 26, status, 16, worn ? INK.good : INK.gold, { fontStyle: 'bold', letterSpacing: 2 }));
    root.add(fitText(text(this, tx, HERO_Y + 48, def?.name ?? NONE[e.slot], 30, INK.main, { fontFamily: FONT_DISPLAY, fontStyle: 'bold' }), maxW));
    const kind = def ? `${CHAMPIONS[this.champ]?.name ?? ''} · ${gearLabel(def)}${def.kit ? ' · Costume' : ''}` : `${CHAMPIONS[this.champ]?.name ?? ''} · ${GEAR_LABEL[e.slot]}`;
    root.add(fitText(text(this, tx, HERO_Y + 90, kind, 16, def?.rarity ? `#${RARITY_COLOR[def.rarity].toString(16)}` : INK.dim, { fontStyle: 'bold' }), maxW));
    root.add(text(this, tx, HERO_Y + 114, def?.blurb ?? 'The look this champion starts with.', 17, INK.dim, { wordWrap: { width: maxW }, maxLines: 3 }));

    const by = HERO_Y + HERO_H - 40, bw = maxW;
    if (worn) {
      if (def) root.add(button(this, tx + bw / 2, by, bw, 50, 'Take off', () => this.act(() => unequipGear(def.type, this.champ)), { size: 22 }));
      else root.add(text(this, tx, by, '✓ In use', 22, INK.good, { fontStyle: 'bold' }).setOrigin(0, 0.5));
    } else if (owned) {
      root.add(button(this, tx + bw / 2, by, bw, 50, 'Wear', () => this.act(() => {
        if (def) equipGear(def.id);
        else for (const s of TABS[this.tab].slots) unequipGear(s, this.champ);
      }), { size: 22, primary: true }));
    } else if (def && price !== undefined) {
      const can = this.state.stardust >= price;
      const b = button(this, tx + bw / 2, by, bw, 50, `Buy for ${price}`, () => {
        void spending(this, () => buyItem(def.id), (res) => { if (res === 'ok') sfx.play('buy'); this.refresh(); });
      }, { size: 22, primary: can });
      b.label.setX(14);
      b.add(icon(this, 14 - b.label.width / 2 - 18, 0, 'stardust', 22, can ? 0x2a1c05 : 0xbfa8ff));
      if (!can) b.setEnabled(false);
      root.add(b);
      if (!can) root.add(text(this, tx + bw, HERO_Y + 28, `need ${price - this.state.stardust} more`, 15, INK.dim).setOrigin(1, 0));
    } else {
      root.add(fitText(text(this, tx, by, `🔒 ${(def && seasonNote(def.id)) ?? 'Earned, not sold'}`, 19, INK.dim, { fontStyle: 'bold' }).setOrigin(0, 0.5), maxW));
    }
    wakeRendering();
  }

  private act(fn: () => unknown) {
    if (this.overlay) return;
    fn();
    this.refresh();
  }

  private refresh() {
    this.state = loadCosmetics();
    this.events.emit('balance');
    this.drawCards();
    this.drawHero();
  }

  // ---------- the cards ----------

  private drawCards() {
    const keepY = this.list?.y ?? 0;
    this.list?.destroy();
    this.thumbWaiting.clear();
    const list = (this.list = this.add.container(0, 0).setMask(this.mask!));
    this.cards = [];
    const entries = this.entries();
    entries.forEach((e, i) => {
      const x = EDGE + (i % COLS) * (CARD_W + GAP), y = GRID_Y + Math.floor(i / COLS) * (CARD_H + GAP);
      this.cards.push({ e, x, y });
      this.drawCard(list, e, x, y);
    });
    const rows = Math.ceil(entries.length / COLS);
    this.minY = Math.min(0, VIEW_BOTTOM - GRID_Y - rows * (CARD_H + GAP) + GAP);
    this.scrollTo(keepY);
  }

  private drawCard(list: Phaser.GameObjects.Container, e: Entry, x: number, y: number) {
    const def = e.def;
    const selected = (this.sel.def?.id ?? null) === (def?.id ?? null);
    const worn = this.isWorn(e);
    const owned = !def || this.state.owned.includes(def.id);
    const cx = x + CARD_W / 2, py = y + 66;
    list.add(panel(this, x, y, CARD_W, CARD_H, { hi: selected, radius: 16 }));
    if (worn || selected) list.add(this.add.graphics().lineStyle(worn ? 3 : 2, worn ? 0xe8c170 : 0x8f86c9, 1).strokeRoundedRect(x, y, CARD_W, CARD_H, 16));
    if (def?.rarity) list.add(this.add.graphics().fillStyle(RARITY_COLOR[def.rarity], 1).fillRoundedRect(x + 14, y + 10, 34, 6, 3));

    const key = this.thumb(def);
    const wantKey = `outfit-${this.champ}-${def?.id ?? 'none'}`;
    const im = this.add.image(cx, py + 2, key ?? HERO_KEY).setDisplaySize(124, 124).setVisible(!!key);
    list.add(im);
    if (!key) {
      // until its picture is ready (or where 3D cannot run): the champion's portrait
      if (!this.preview) list.add(champIcon(this, cx, py, this.champ, 84).root);
      else this.thumbWaiting.set(wantKey, [...(this.thumbWaiting.get(wantKey) ?? []), im]);
    }
    if (!owned) list.add(this.add.rectangle(cx, py, CARD_W - 16, 120, 0x120f26, 0.18));

    list.add(fitText(text(this, cx, y + 130, def?.name ?? NONE[e.slot], 19, INK.main, { fontStyle: 'bold' }).setOrigin(0.5, 0), CARD_W - 16));
    const ty = y + CARD_H - 28;
    const tag = this.add.graphics();
    list.add(tag);
    const pill = (fill: number, line: number) => tag.fillStyle(fill, 1).fillRoundedRect(x + 12, ty - 18, CARD_W - 24, 36, 10).lineStyle(1, line, 1).strokeRoundedRect(x + 12, ty - 18, CARD_W - 24, 36, 10);
    const price = def ? gearPrice(def) : undefined;
    if (worn) {
      pill(0x1f3b2d, 0x2f6b4a);
      list.add(text(this, cx, ty, '✓ Wearing', 18, INK.good, { fontStyle: 'bold' }).setOrigin(0.5));
    } else if (owned) {
      pill(0x2c2556, 0x6b62a8);
      list.add(text(this, cx, ty, 'Owned', 18, INK.main, { fontStyle: 'bold' }).setOrigin(0.5));
    } else if (price !== undefined) {
      const can = this.state.stardust >= price;
      pill(can ? 0xd4a74a : 0x2c2556, can ? 0xf0cf7c : 0x453c7a);
      const t = text(this, cx + 12, ty, String(price), 19, can ? INK.onGold : '#6f6894', { fontStyle: 'bold' }).setOrigin(0.5);
      list.add([t, icon(this, cx + 12 - t.width / 2 - 16, ty, 'stardust', 19, can ? 0x2a1c05 : 0x6f6894)]);
    } else {
      pill(0x1b1638, 0x2f2857);
      list.add(fitText(text(this, cx, ty, `🔒 ${def ? shortNote(def.id) : 'Reward'}`, 17, INK.dim, { fontStyle: 'bold' }).setOrigin(0.5), CARD_W - 34));
    }
    if (def && this.state.unseen.includes(def.id)) list.add(this.add.circle(x + CARD_W - 16, y + 16, 7, C.bad));
  }

  // ---------- overlays: lootbags and 3D settings ----------

  private openOverlay(h: number): { root: Phaser.GameObjects.Container; y0: number } {
    this.overlay?.destroy();
    const root = (this.overlay = this.add.container(0, 0).setDepth(50));
    const dim = this.add.rectangle(0, 0, W, H, 0x07060f, 0.78).setOrigin(0).setInteractive();
    dim.on('pointerup', () => this.closeOverlay());
    const y0 = (H - h) / 2;
    const block = this.add.zone(EDGE, y0, FULL, h).setOrigin(0).setInteractive();
    root.add([dim, panel(this, EDGE, y0, FULL, h, { hi: true }), block]);
    wakeRendering();
    return { root, y0 };
  }

  private closeOverlay() {
    this.overlay?.destroy();
    this.overlay = undefined;
    this.refresh();
  }

  private showBags() {
    if (this.overlay) return;
    this.state = loadCosmetics();
    const { root, y0 } = this.openOverlay(880);
    root.add(text(this, W / 2, y0 + 44, 'LOOTBAGS', 34, INK.gold, { fontFamily: FONT_DISPLAY, fontStyle: 'bold', letterSpacing: 3 }).setOrigin(0.5));
    root.add(text(this, W / 2, y0 + 84, 'One random skin for a champion you can play. A skin you already\nhave pays back half its price in Stardust.', 17, INK.dim, { align: 'center' }).setOrigin(0.5, 0));
    BAGS.forEach((bag, i) => this.bagCard(root, bag, EDGE + 20, y0 + 150 + i * 310, FULL - 40, 290));
    root.add(button(this, W / 2, y0 + 880 - 52, 260, 60, 'Close', () => this.closeOverlay(), { size: 24 }));
  }

  private bagCard(root: Phaser.GameObjects.Container, bag: BagDef, x: number, y: number, w: number, h: number) {
    const odds = bagOdds(bag, isPlayable);
    root.add(panel(this, x, y, w, h, { radius: 16 }));
    // the bag itself: a drawstring sack in its colours
    const g = this.add.graphics(), bx = x + 84, by = y + 96;
    g.fillStyle(bag.color2, 1).fillEllipse(bx, by + 18, 112, 104).fillStyle(bag.color, 1).fillEllipse(bx, by + 10, 100, 92);
    g.fillStyle(bag.color2, 1).fillRoundedRect(bx - 30, by - 50, 60, 22, 8).fillStyle(0xffffff, 0.25).fillEllipse(bx - 20, by - 6, 26, 40);
    root.add([g, icon(this, bx, by + 14, 'stardust', 40, 0xffffff).setAlpha(0.9)]);
    const tx = x + 170, maxW = w - 190;
    root.add(text(this, tx, y + 22, bag.name, 28, INK.main, { fontFamily: FONT_DISPLAY, fontStyle: 'bold' }));
    root.add(text(this, tx, y + 60, bag.blurb, 16, INK.dim, { wordWrap: { width: maxW } }));
    // the odds, exactly as the bag rolls them
    odds.tiers.forEach((t, k) => {
      const ty = y + 122 + k * 30, info = BAG_TIERS[t.tier], each = bagPercent(t.each);
      root.add(this.add.graphics().fillStyle(info.color, 1).fillRoundedRect(tx, ty + 4, 12, 12, 3));
      root.add(fitText(text(this, tx + 20, ty, `${bagPercent(t.p).text} ${t.count === 1 ? info.label : info.plural}: ${t.count}, ${each.rounded ? 'about ' : ''}${each.text} each`, 17, INK.main), maxW - 20));
    });
    const allOwned = odds.items.length > 0 && bagAllOwned(odds, this.state.owned);
    const can = odds.items.length > 0 && !allOwned && this.state.stardust >= bag.price;
    const by2 = y + h - 44;
    if (allOwned || !odds.items.length) {
      root.add(text(this, x + w / 2, by2, allOwned ? '✓ You own every skin in this bag' : 'Nothing in this bag yet', 20, INK.good, { fontStyle: 'bold' }).setOrigin(0.5));
      return;
    }
    const b = button(this, x + w / 2, by2, w - 40, 58, `Open for ${bag.price}`, () => {
      void spending(this, () => openLootbag(bag.id), (res) => {
        if (typeof res === 'string') return;
        sfx.play('buy');
        this.showBagResult(res);
      });
    }, { size: 24, primary: can });
    b.label.setX(14);
    b.add(icon(this, 14 - b.label.width / 2 - 18, 0, 'stardust', 22, can ? 0x2a1c05 : 0xbfa8ff));
    if (!can) b.setEnabled(false);
    root.add(b);
    if (!can) root.add(text(this, x + w - 20, y + 24, `need ${bag.price - this.state.stardust} more`, 15, INK.dim).setOrigin(1, 0));
  }

  private showBagResult(res: BagResult) {
    const def = gearById(res.id)!;
    this.state = loadCosmetics();
    this.events.emit('balance');
    const { root, y0 } = this.openOverlay(640);
    const tier = BAG_TIERS[res.tier];
    root.add(text(this, W / 2, y0 + 44, res.dup ? 'DUPLICATE' : 'NEW SKIN!', 34, res.dup ? INK.dim : INK.gold, { fontFamily: FONT_DISPLAY, fontStyle: 'bold', letterSpacing: 3 }).setOrigin(0.5));
    root.add(glow(this, W / 2, y0 + 250, 170, tier.color, 0.5));
    // the champion wearing it, turning
    this.champ = def.champion;
    this.sel = { def, slot: 'skin' };
    this.tab = 0;
    if (this.preview) {
      root.add(this.add.image(W / 2, y0 + 240, HERO_KEY).setDisplaySize(330, 330));
      this.showHero();
    } else root.add(champIcon(this, W / 2, y0 + 240, def.champion, 200).root);
    root.add(fitText(text(this, W / 2, y0 + 424, def.name, 32, INK.main, { fontFamily: FONT_DISPLAY, fontStyle: 'bold' }).setOrigin(0.5), FULL - 60));
    root.add(text(this, W / 2, y0 + 466, `${CHAMPIONS[def.champion]?.name ?? ''} · ${tier.label}`, 18, `#${tier.color.toString(16)}`, { fontStyle: 'bold' }).setOrigin(0.5));
    root.add(text(this, W / 2, y0 + 500, res.dup ? `You already have it: +${res.dust} Stardust back.` : def.blurb, 17, INK.dim, { align: 'center', wordWrap: { width: FULL - 80 } }).setOrigin(0.5, 0));
    const by = y0 + 640 - 50;
    if (res.dup) root.add(button(this, W / 2, by, 280, 60, 'OK', () => this.afterBag(), { size: 24, primary: true }));
    else {
      root.add(button(this, W / 2 - 150, by, 280, 60, 'Wear it', () => { equipGear(def.id); this.afterBag(); }, { size: 24, primary: true }));
      root.add(button(this, W / 2 + 150, by, 280, 60, 'Later', () => this.afterBag(), { size: 24 }));
    }
  }

  private afterBag() {
    try { localStorage.setItem(PICK_KEY, this.champ); } catch { /* ignore */ }
    this.overlay?.destroy();
    this.overlay = undefined;
    this.state = loadCosmetics();
    this.events.emit('balance');
    this.setTab(0);
  }

  /** 3D fights and the battery saver. Turning 3D on or off reloads the page (the game's canvas is set up at start). */
  private showSettings() {
    if (this.overlay) return;
    const { root, y0 } = this.openOverlay(470);
    root.add(text(this, W / 2, y0 + 44, '3D FIGHTS', 34, INK.gold, { fontFamily: FONT_DISPLAY, fontStyle: 'bold', letterSpacing: 3 }).setOrigin(0.5));
    const on = arena3dEnabled(), saver = batterySaver();
    root.add(text(this, W / 2, y0 + 86, 'Fights in a 3D arena, where champions wear their outfits.\nTurn it off to go back to the flat arena.', 17, INK.dim, { align: 'center' }).setOrigin(0.5, 0));
    root.add(button(this, W / 2, y0 + 190, FULL - 80, 64, on ? '3D fights: ON  (tap for the classic ball view)' : '3D fights: OFF  (tap to turn on)', () => {
      setArena3d(!on);
      location.reload();
    }, { size: 22, primary: !on }));
    root.add(text(this, W / 2, y0 + 246, 'Battery saver draws fights 30 times a second instead of 60.', 17, INK.dim, { align: 'center' }).setOrigin(0.5, 0));
    let b: Button;
    const label = (v: boolean) => `Battery saver: ${v ? 'ON' : 'OFF'}`;
    b = button(this, W / 2, y0 + 316, FULL - 80, 64, label(saver), () => {
      const v = !batterySaver();
      setBatterySaver(v);
      b.label.setText(label(v));
    }, { size: 22 });
    root.add(b);
    root.add(button(this, W / 2, y0 + 470 - 52, 260, 60, 'Close', () => this.closeOverlay(), { size: 24 }));
  }
}
