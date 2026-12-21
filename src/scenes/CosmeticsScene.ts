import Phaser from 'phaser';
import { CHAMPION_LIST } from '../data';
import { ARENAS_3D, COSMETICS, STARDUST, cosmeticPrice, shownInShop, type CosmeticDef, type CosmeticType } from '../data/cosmetics';
import { equip, equipped, inFloorPool, loadCosmetics, markSeen, pooledFloors, setInFloorPool, type CosmeticState } from '../game/cosmetics';
import { masteryFramesOf } from '../data/masteryCosmetics';
import { playableChampions } from '../game/devUnlock';
import { frameEarned, loadMastery, portraitFrame, wearFrame, type MasteryState } from '../game/mastery';
import { ARENA_IDS, isArenaId } from '../art/arenaArt';
import { arenaKey } from '../ui/arenaView';
import { champIcon } from '../ui/championView';
import { frameImage, makeTrail, trailSketch } from '../ui/cosmeticFx';
import { NAV_BOTTOM, cosmeticsTop, saveTab, savedTab, sectionOf, type CosmeticsTop } from '../ui/cosmeticsNav';
import { icon } from '../ui/icons';
import { glow, nightBackground, panel } from '../ui/paint';
import { C, FONT_DISPLAY, H, INK, W, button, fitText, text } from '../ui/theme';
import { wakeRendering } from '../ui/frameRate';
import { sfx } from '../audio/sfx';
import { arena3dEnabled } from '../arena3d/settings';
import type { Preview } from '../arena3d/preview';
import { wornBy } from '../game/wardrobe';
import { previewJob } from '../ui/champion3d';
import { buyItem } from '../game/serverWallet';
import { spending } from '../ui/spendNote';

/**
 * Cosmetics shop (Roger, Dec 12): spend Stardust on frames, trails and arena floors, and pick what is equipped.
 * Tap a card to look at it in the panel up top; the panel's button buys, equips or takes it off.
 * An owned floor can also be added to the random floor rotation instead of (or as well as) being equipped (Roger, Dec 15).
 * Frames are looked at on one champion, picked in the row under the panel: its own mastery frames (Roger, Dec 21) come
 * first and go on that champion only.
 * Champion outfits, the first section, are a scene of their own (OutfitsScene); ui/cosmeticsNav.ts draws the row that joins them.
 * Looks only: nothing here changes a fight.
 */

const EDGE = 24, GAP = 12, FULL = W - 2 * EDGE;
const HERO_Y = NAV_BOTTOM + 44, HERO_H = 196;
const GRID_Y = HERO_Y + HERO_H + 16, COLS = 3, CARD_W = (FULL - GAP * (COLS - 1)) / COLS, CARD_H = 200;
const VIEW_BOTTOM = H - 108;
/** The frames' champion row, between the panel and the cards. */
const CHAMP_D = 58, CHAMP_H = CHAMP_D + 22;
const PICK_KEY = 'backpack-battler:champion';

/** The first card of every tab: no frame, no trail, or the usual random floor. Always owned. */
const NONE: Record<CosmeticType, { name: string; blurb: string }> = {
  frame: { name: 'No frame', blurb: 'Just the team-colour rim.' },
  trail: { name: 'No trail', blurb: 'Nothing follows you.' },
  floor: { name: 'Random floor', blurb: 'The free floors, plus any of yours you add.' },
};

type Entry = { def: CosmeticDef | null; type: CosmeticType };

export class CosmeticsScene extends Phaser.Scene {
  private tab: CosmeticType = 'frame';
  private sel: Entry = { def: null, type: 'frame' };
  private state!: CosmeticState;
  private mastery!: MasteryState;
  private champ = CHAMPION_LIST[0].id;
  private top!: CosmeticsTop;
  private hero?: Phaser.GameObjects.Container;
  private list?: Phaser.GameObjects.Container;
  private mask?: Phaser.Display.Masks.GeometryMask;
  private clip?: Phaser.GameObjects.Graphics;
  private champRow?: Phaser.GameObjects.Container;
  /** Where the cards start: lower on frames, under the champion row. */
  private gridY = GRID_Y;
  private cards: { e: Entry; x: number; y: number }[] = [];
  private minY = 0;
  private demo?: { stop(): void };
  /** 3D mode (Roger, Dec 21): the pictures show what a 3D fight shows, a ring for a frame and the arena for a floor. */
  private three = false;
  /** 3D pictures being made, by texture key. */
  private making = new Map<string, Promise<boolean>>();
  /** Counts up whenever something else takes the shared 3D renderer, so a turning hero picture stops drawing. */
  private turn3d = 0;

  constructor() {
    super('cosmetics');
  }

  create() {
    nightBackground(this);
    this.state = loadCosmetics();
    this.mastery = loadMastery();
    this.three = arena3dEnabled();
    this.making.clear();
    this.events.once('shutdown', () => { this.turn3d++; });
    try {
      const c = localStorage.getItem(PICK_KEY);
      if (c && CHAMPION_LIST.some((x) => x.id === c)) this.champ = c;
    } catch { /* storage blocked */ }
    this.tab = savedTab();

    this.top = cosmeticsTop(this, (id) => (id === 'outfit' ? this.scene.start('outfits') : this.setTab(id)));
    this.top.setBalance(this.state.stardust);
    text(this, W / 2, NAV_BOTTOM + 22, `Looks only. Earn Stardust: ${STARDUST.perWin} per fight won, ${STARDUST.perRun} per finished run, +${STARDUST.perfectBonus} for 10 wins`, 17, INK.dim).setOrigin(0.5);

    this.clip = this.make.graphics({}, false);
    this.mask = this.clip.createGeometryMask();
    this.setTab(this.tab, true);

    // Drag / wheel scrolling of the cards; a tap (little movement) selects one.
    let dragFrom: number | null = null, listFrom = 0, moved = 0;
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (p.y >= this.gridY - 8 && p.y <= VIEW_BOTTOM && this.list) { dragFrom = p.y; listFrom = this.list.y; moved = 0; }
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (dragFrom === null || !p.isDown || !this.list) return;
      moved = Math.max(moved, Math.abs(p.y - dragFrom));
      this.scrollTo(listFrom + (p.y - dragFrom));
    });
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => {
      const was = dragFrom;
      dragFrom = null;
      if (was === null || moved > 12 || !this.list) return;
      const y = p.y - this.list.y;
      const card = this.cards.find((c) => p.x >= c.x && p.x < c.x + CARD_W && y >= c.y && y < c.y + CARD_H);
      if (card) {
        sfx.play('click');
        this.select(card.e);
      }
    });
    this.input.on('wheel', (_p: Phaser.Input.Pointer, _o: unknown, _dx: number, dy: number) => this.list && this.scrollTo(this.list.y - dy));

    button(this, W / 2, H - 56, FULL, 76, '← Back', () => this.scene.start('menu'), { size: 24 });
  }

  private scrollTo(y: number) {
    if (!this.list) return;
    this.list.y = Phaser.Math.Clamp(y, this.minY, 0);
  }

  /** Owned, or for a mastery frame, earned. */
  private has(def: CosmeticDef): boolean {
    const own = masteryFramesOf(this.champ).find((f) => f.id === def.id);
    return own ? frameEarned(own, this.mastery) : this.state.owned.includes(def.id);
  }

  private entries(type: CosmeticType): Entry[] {
    const owned = (d: CosmeticDef) => this.has(d);
    // Owned first, then for sale by price, then granted-only ones.
    const defs = COSMETICS.filter((d) => d.type === type && shownInShop(d, this.three)).sort((a, b) => {
      const rank = (d: CosmeticDef) => (owned(d) ? 0 : cosmeticPrice(d) !== undefined ? 1 : 2);
      return rank(a) - rank(b) || (cosmeticPrice(a) ?? 0) - (cosmeticPrice(b) ?? 0);
    });
    const own = type === 'frame' ? masteryFramesOf(this.champ) : [];
    return [{ def: null, type }, ...[...own, ...defs].map((def) => ({ def, type }))];
  }

  /** What is equipped, as this fight view shows it: a floor left out of the shop counts as none. */
  private current(type: CosmeticType) {
    if (type === 'frame') return portraitFrame(this.champ, this.mastery, this.state);
    const cur = equipped(type, this.state);
    return cur && shownInShop(cur, this.three) ? cur : undefined;
  }

  private isEquipped(e: Entry) {
    const cur = this.current(e.type);
    return e.def ? cur?.id === e.def.id : !cur;
  }

  private setTab(type: CosmeticType, first = false) {
    this.tab = type;
    this.gridY = GRID_Y + (type === 'frame' ? CHAMP_H : 0);
    this.clip?.clear().fillStyle(0xffffff).fillRect(0, this.gridY - 8, W, VIEW_BOTTOM - this.gridY + 8);
    saveTab(type);
    // This section's "new" dots go once the player has been here; its cards keep theirs until the screen is drawn afresh.
    markSeen((id) => sectionOf(id) === type);
    this.top.setSection(type);
    this.drawChamps();
    // Start on whatever is equipped in this tab.
    this.sel = { def: this.current(type) ?? null, type };
    if (this.list) this.list.y = 0;
    this.drawCards();
    this.drawHero(!first);
  }

  /** Frames: whose frames these are. Every champion you can play; tap one to see and set its frames. */
  private drawChamps() {
    this.champRow?.destroy();
    this.champRow = undefined;
    if (this.tab !== 'frame') return;
    const root = (this.champRow = this.add.container(0, 0));
    const champs = playableChampions(), step = Math.min(FULL / champs.length, CHAMP_D + 24), y = GRID_Y + CHAMP_D / 2 + 2;
    champs.forEach((c, i) => {
      const x = W / 2 + (i - (champs.length - 1) / 2) * step, on = c.id === this.champ, d = Math.min(step - 6, on ? CHAMP_D : CHAMP_D - 12);
      if (on) root.add(glow(this, x, y, CHAMP_D * 0.8, 0xe8c170, 0.5));
      const face = champIcon(this, x, y, c.id, d).root;
      if (!on) face.setAlpha(0.7);
      const hit = this.add.zone(x, y, step, CHAMP_H - 6).setInteractive({ useHandCursor: true });
      hit.on('pointerup', () => {
        if (c.id === this.champ) return;
        sfx.play('click');
        this.champ = c.id;
        this.setTab('frame');
      });
      root.add([face, hit]);
    });
  }

  private select(e: Entry) {
    this.sel = e;
    this.drawCards();
    this.drawHero(true);
  }

  // ---------- the panel up top ----------

  private drawHero(animate: boolean) {
    this.demo?.stop();
    this.demo = undefined;
    this.hero?.destroy();
    const root = this.add.container(0, 0);
    this.hero = root;
    const e = this.sel, def = e.def;
    root.add(panel(this, EDGE, HERO_Y, FULL, HERO_H, { hi: true }));
    const px = EDGE + 130, py = HERO_Y + HERO_H / 2;

    const flat: Phaser.GameObjects.GameObject[] = [];
    // In 3D mode the 3D picture takes over once it is drawn; until then (and if it can't be) the flat one below shows.
    if (this.three) this.hero3d(root, e, px, py, flat);
    const from = root.list.length;
    if (e.type === 'floor') {
      root.add(this.floorPic(px, py, 150, def));
    } else if (this.three) {
      root.add(glow(this, px, py, 90, 0xe8c170, 0.25));
      root.add(champIcon(this, px, py, this.champ, 104).root);
    } else if (e.type === 'frame') {
      root.add(glow(this, px, py, 90, 0xe8c170, 0.25));
      root.add(champIcon(this, px, py, this.champ, 104).root);
      const f = frameImage(this, px, py, 104, def ?? undefined);
      if (f) root.add(f);
    } else {
      // Trail: a sketch of it behind your token; right after a tap the token runs a loop so the real trail shows.
      const tok = this.add.container(px + 40, py).setDepth(2);
      tok.add(champIcon(this, 0, 0, this.champ, 56).root);
      const ef = frameImage(this, 0, 0, 56, portraitFrame(this.champ, this.mastery, this.state));
      if (ef) tok.add(ef);
      const tr = animate ? makeTrail(this, def ?? undefined, 1) : null;
      if (tr) {
        const path = { t: 0 };
        const place = () => {
          const a = path.t * Math.PI * 2;
          tok.setPosition(px + Math.sin(a) * 92, py + Math.sin(a * 2) * 44);
          tr.update(tok.x, tok.y, 28);
        };
        place();
        const tw = this.tweens.add({ targets: path, t: 2, duration: 3600, onUpdate: place, onComplete: () => this.time.delayedCall(700, () => this.drawHero(false)) });
        this.demo = { stop: () => { tw.stop(); tr.destroy(); tok.destroy(); } };
      } else {
        if (def) root.add(trailSketch(this, px - 100, py + 4, 120, def));
        this.demo = { stop: () => tok.destroy() };
      }
    }
    flat.push(...root.list.slice(from));

    const tx = EDGE + 262, maxW = W - EDGE - 20 - tx;
    const owned = !def || this.has(def);
    const eq = this.isEquipped(e);
    const price = def ? cosmeticPrice(def) : undefined;
    const pooled = !!def && e.type === 'floor' && inFloorPool(def.id, this.state);
    const status = eq ? 'EQUIPPED' : pooled ? 'IN RANDOM ROTATION' : owned ? 'OWNED' : price !== undefined ? 'FOR SALE' : 'REWARD';
    root.add(text(this, tx, HERO_Y + 30, status, 16, eq ? INK.good : INK.gold, { fontStyle: 'bold', letterSpacing: 2 }));
    const name = def?.name ?? NONE[e.type].name;
    root.add(fitText(text(this, tx, HERO_Y + 52, name, 32, INK.main, { fontFamily: FONT_DISPLAY, fontStyle: 'bold' }), maxW));
    root.add(fitText(text(this, tx, HERO_Y + 96, def?.blurb ?? NONE[e.type].blurb, 18, INK.dim), maxW));
    const only = this.viewNote(def);
    if (only) root.add(fitText(text(this, tx, HERO_Y + 120, only, 16, '#fbbf24'), maxW));
    if (e.type === 'floor' && !def) {
      const mine = pooledFloors(this.state).filter((d) => shownInShop(d, this.three)).length;
      // The plain blue floor is only in the classic rotation.
      const free = ARENA_IDS.length + (this.three ? 0 : 1);
      root.add(fitText(text(this, tx, HERO_Y + 120, `${free + mine} floors in rotation${mine ? `, ${mine} of them yours` : ''}`, 16, INK.dim), maxW));
    }

    const by = HERO_Y + HERO_H - 42, bw = maxW;
    if (e.type === 'floor' && def && owned) {
      // Owned floor: equip it (every fight) and/or put it in the random rotation.
      const half = (bw - 10) / 2;
      root.add(button(this, tx + half / 2, by, half, 50, eq ? 'Take off' : 'Equip', () => this.act(() => equip(eq ? null : def.id, 'floor')), { size: 21, primary: !eq }));
      root.add(button(this, tx + bw - half / 2, by, half, 50, pooled ? '✓ In random' : '+ Random', () => this.act(() => setInFloorPool(def.id, !pooled)), { size: 21 }));
    } else if (eq) {
      if (def) root.add(button(this, tx + bw / 2, by, bw, 50, 'Take off', () => this.act(() => this.wear(null, e.type)), { size: 22 }));
      else root.add(text(this, tx, by, '✓ In use', 22, INK.good, { fontStyle: 'bold' }).setOrigin(0, 0.5));
    } else if (owned) {
      root.add(button(this, tx + bw / 2, by, bw, 50, 'Equip', () => this.act(() => this.wear(def, e.type)), { size: 22, primary: true }));
    } else if (def && price !== undefined) {
      const can = this.state.stardust >= price;
      const b = button(this, tx + bw / 2, by, bw, 50, `Buy for ${price}`, () => {
        void spending(this, () => buyItem(def.id), (res) => { if (res === 'ok') { sfx.play('buy'); if (e.type === 'frame') wearFrame(this.champ, def); } this.refresh(); });
      }, { size: 22, primary: can });
      b.label.setX(14);
      b.add(icon(this, 14 - b.label.width / 2 - 18, 0, 'stardust', 22, can ? 0x2a1c05 : 0xbfa8ff));
      if (!can) b.setEnabled(false);
      root.add(b);
      if (!can) root.add(text(this, tx + bw, HERO_Y + 34, `need ${price - this.state.stardust} more`, 15, INK.dim).setOrigin(1, 0));
    } else {
      root.add(text(this, tx, by, `🔒 ${def?.unlock ?? 'Earned, not sold'}`, 20, INK.dim, { fontStyle: 'bold' }).setOrigin(0, 0.5));
    }
    wakeRendering();
  }

  /** Puts a cosmetic on (null: takes it off). Frames go through the champion shown. */
  private wear(def: CosmeticDef | null, type: CosmeticType) {
    return type === 'frame' ? wearFrame(this.champ, def) : def ? equip(def.id) : equip(null, type);
  }

  private act(fn: () => unknown) {
    fn();
    this.refresh();
  }

  private refresh() {
    this.state = loadCosmetics();
    this.top.setBalance(this.state.stardust);
    this.drawCards();
    this.drawHero(false);
  }

  // ---------- 3D mode ----------

  /** A floor that only 3D fights show says so in the classic view. */
  private viewNote(def: CosmeticDef | null): string | null {
    return this.three || !def?.arena || isArenaId(def.arena) ? null : '3D view only: classic fights use a standard floor.';
  }

  private key3d(e: Entry): string | null {
    if (e.type === 'floor') return e.def?.arena && ARENAS_3D.includes(e.def.arena) ? `cosmetic3d-floor-${e.def.arena}` : null;
    return `cosmetic3d-${this.champ}-${e.type}-${e.def?.id ?? 'none'}-${wornBy(this.champ, this.state).map((g) => g.id).join(',')}`;
  }

  /** Puts a champion in the 3D renderer as a fight shows this frame or trail (its own outfit on, its circling weapon left out). */
  private show3d(p: Preview, e: Entry): Promise<boolean> {
    const def = e.def ?? undefined;
    return p.show(this.champ, wornBy(this.champ, this.state), false, e.type === 'frame' ? { frame: def } : { trail: def });
  }

  /**
   * The still 3D picture of a cosmetic, as a texture key: a champion in the frame's ring, a champion leaving the
   * trail, or the floor's arena. Made once and kept. Null if it has no 3D picture (or this device can't draw one).
   */
  private pic3d(e: Entry): Promise<string | null> {
    const key = this.key3d(e);
    if (!key) return Promise.resolve(null);
    if (this.textures.exists(key)) return Promise.resolve(key);
    let made = this.making.get(key);
    if (!made) {
      made = new Promise<boolean>((done) => {
        let ok = false;
        previewJob(async (p) => {
          try {
            this.turn3d++;
            if (this.textures.exists(key)) { ok = true; return; }
            if (e.type === 'floor') ok = await p.arena(e.def!.arena!);
            else {
              ok = await this.show3d(p, e);
              // A trail is where the champion has been: walk a while before the picture is taken.
              if (ok && e.type === 'trail' && e.def) for (let t = 0; t < 1.5; t += 1 / 30) p.step(t);
              if (ok) p.render(e.type === 'trail' && e.def ? 1.5 : 0, 0);
            }
            if (!ok) return;
            const tex = this.textures.createCanvas(key, 240, 240)!;
            tex.context.drawImage(p.canvas, 0, 0, 240, 240);
            tex.refresh();
          } finally { done(ok); }
        });
      });
      this.making.set(key, made);
    }
    return made.then((ok) => (ok ? key : null));
  }

  /**
   * The panel's 3D picture: a floor's arena, a champion turning in a frame's ring, or one walking with a trail.
   * `flat` (the stand-in pictures) is hidden once it is drawn.
   */
  private hero3d(root: Phaser.GameObjects.Container, e: Entry, px: number, py: number, flat: Phaser.GameObjects.GameObject[]) {
    const im = this.add.image(px, py, '__DEFAULT').setVisible(false).setDepth(1);
    root.add(im);
    const take = (key: string, d: number) => {
      im.setTexture(key).setDisplaySize(d, d).setVisible(true);
      for (const o of flat) (o as Phaser.GameObjects.Image).setVisible(false);
      wakeRendering();
    };
    if (e.type === 'floor') {
      void this.pic3d(e).then((key) => { if (key && im.active) take(key, 156); });
      return;
    }
    const HERO = 'cosmetic3d-hero';
    previewJob(async (p) => {
      if (!im.active || !(await this.show3d(p, e)) || !im.active) return;
      const mine = ++this.turn3d;
      if (!this.textures.exists(HERO)) this.textures.createCanvas(HERO, 360, 360);
      const tex = this.textures.get(HERO) as Phaser.Textures.CanvasTexture;
      const walking = e.type === 'trail' && !!e.def;
      const draw = (t: number) => {
        if (mine !== this.turn3d || !im.active) return;
        if (walking) p.render(t * 5, 0);
        else p.render(t * 6, t * Math.PI * 2);
        tex.context.clearRect(0, 0, 360, 360);
        tex.context.drawImage(p.canvas, 0, 0, 360, 360);
        tex.refresh();
      };
      draw(0);
      take(HERO, 236);
      // One slow turn (a frame) or a few laps (a trail), then it stands.
      const at = { t: 0 };
      const tw = this.tweens.add({ targets: at, t: 1, duration: walking ? 5000 : 6000, ease: walking ? 'Linear' : 'Sine.easeInOut', onUpdate: () => draw(at.t) });
      im.once('destroy', () => tw.stop());
    });
  }

  /** An arena floor (or the random-floor tile) as a square picture centred on (x, y). */
  private floorPic(x: number, y: number, d: number, def: CosmeticDef | null): Phaser.GameObjects.GameObject {
    if (def && isArenaId(def.arena) && this.textures.exists(arenaKey(def.arena))) return this.add.image(x, y, arenaKey(def.arena)).setDisplaySize(d, d);
    const c = this.add.container(x, y);
    const g = this.add.graphics();
    g.fillStyle(0x1d4a6e, 1).fillRoundedRect(-d / 2, -d / 2, d, d, 14).lineStyle(2, 0x6b62a8, 1).strokeRoundedRect(-d / 2, -d / 2, d, d, 14);
    c.add([g, text(this, 0, 0, def ? def.name : '🎲', def ? 16 : d * 0.3, INK.main, { align: 'center', wordWrap: { width: d - 12 } }).setOrigin(0.5)]);
    return c;
  }

  // ---------- the cards ----------

  private drawCards() {
    const keepY = this.list?.y ?? 0;
    this.list?.destroy();
    const list = this.add.container(0, 0).setMask(this.mask!);
    this.list = list;
    this.cards = [];
    const entries = this.entries(this.tab);
    entries.forEach((e, i) => {
      const x = EDGE + (i % COLS) * (CARD_W + GAP), y = this.gridY + Math.floor(i / COLS) * (CARD_H + GAP);
      this.cards.push({ e, x, y });
      this.drawCard(list, e, x, y);
    });
    const rows = Math.ceil(entries.length / COLS);
    this.minY = Math.min(0, VIEW_BOTTOM - this.gridY - rows * (CARD_H + GAP) + GAP);
    this.scrollTo(keepY);
  }

  private drawCard(list: Phaser.GameObjects.Container, e: Entry, x: number, y: number) {
    const def = e.def;
    const selected = (this.sel.def?.id ?? null) === (def?.id ?? null);
    const eq = this.isEquipped(e);
    const owned = !def || this.has(def);
    const cx = x + CARD_W / 2, py = y + 66;
    list.add(panel(this, x, y, CARD_W, CARD_H, { hi: selected, radius: 16 }));
    if (eq || selected) list.add(this.add.graphics().lineStyle(eq ? 3 : 2, eq ? 0xe8c170 : 0x8f86c9, 1).strokeRoundedRect(x, y, CARD_W, CARD_H, 16));

    const from = list.list.length;
    if (e.type === 'floor') list.add(this.floorPic(cx, py, 104, def));
    else if (e.type === 'frame') {
      list.add(champIcon(this, cx, py, this.champ, 84).root);
      const f = frameImage(this, cx, py, 84, def ?? undefined);
      if (f) list.add(f);
    } else {
      if (def) list.add(trailSketch(this, cx - 70, py + 6, 110, def));
      list.add(champIcon(this, cx + 46, py - 6, this.champ, 52).root);
    }
    if (this.three) {
      // In 3D mode the flat picture is a stand-in until the 3D one is drawn.
      const flat = list.list.slice(from);
      const im = this.add.image(cx, py - (e.type === 'floor' ? 0 : 4), '__DEFAULT').setVisible(false);
      list.add(im);
      const d = e.type === 'floor' ? 108 : 156; // the champion stands in the middle of a wider picture
      void this.pic3d(e).then((key) => {
        if (!key || !im.active) return;
        im.setTexture(key).setDisplaySize(d, d).setVisible(true);
        for (const o of flat) (o as Phaser.GameObjects.Image).setVisible(false);
        wakeRendering();
      });
    }
    if (!owned) list.add(this.add.rectangle(cx, py, CARD_W - 16, 120, 0x120f26, 0.25));

    list.add(fitText(text(this, cx, y + 124, def?.name ?? NONE[e.type].name, 20, INK.main, { fontStyle: 'bold' }).setOrigin(0.5, 0), CARD_W - 16));
    // Price tag / state.
    const ty = y + CARD_H - 30;
    const tag = this.add.graphics();
    list.add(tag);
    const pill = (fill: number, line: number) => tag.fillStyle(fill, 1).fillRoundedRect(x + 12, ty - 19, CARD_W - 24, 38, 10).lineStyle(1, line, 1).strokeRoundedRect(x + 12, ty - 19, CARD_W - 24, 38, 10);
    if (eq) {
      pill(0x1f3b2d, 0x2f6b4a);
      list.add(text(this, cx, ty, '✓ Equipped', 19, INK.good, { fontStyle: 'bold' }).setOrigin(0.5));
    } else if (owned) {
      const pooled = !!def && e.type === 'floor' && inFloorPool(def.id, this.state);
      pill(0x2c2556, 0x6b62a8);
      list.add(text(this, cx, ty, pooled ? '🎲 In random' : 'Owned', 19, INK.main, { fontStyle: 'bold' }).setOrigin(0.5));
    } else if (def && cosmeticPrice(def) !== undefined) {
      const cost = cosmeticPrice(def)!;
      const can = this.state.stardust >= cost;
      pill(can ? 0xd4a74a : 0x2c2556, can ? 0xf0cf7c : 0x453c7a);
      const t = text(this, cx + 12, ty, String(cost), 20, can ? INK.onGold : '#6f6894', { fontStyle: 'bold' }).setOrigin(0.5);
      list.add([t, icon(this, cx + 12 - t.width / 2 - 16, ty, 'stardust', 20, can ? 0x2a1c05 : 0x6f6894)]);
    } else {
      pill(0x1b1638, 0x2f2857);
      list.add(fitText(text(this, cx, ty, `🔒 ${def?.unlock ?? 'Reward'}`, 15, INK.dim, { fontStyle: 'bold' }).setOrigin(0.5), CARD_W - 36));
    }
    if (def && this.state.unseen.includes(def.id)) list.add(this.add.circle(x + CARD_W - 16, y + 16, 7, C.bad));
  }
}
