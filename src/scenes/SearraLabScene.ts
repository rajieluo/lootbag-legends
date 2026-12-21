/**
 * Searra's arrival, the lab (Roger, Dec 21): plays each prototype of her entry animation and first-meeting page over
 * a stand-in results screen, so one can be picked. Opened with `?searra-lab` (or a build with VITE_SEARRA_LAB=1);
 * `?searra-lab=3` plays prototype 3 straight away. Not linked from the game.
 */
import Phaser from 'phaser';
import { C, H, INK, W, button, text, FONT_DISPLAY } from '../ui/theme';
import type { IntroVariant } from '../ui/searraIntro/types';
import { flatMode } from '../ui/searraIntro/model3d';

const mods = import.meta.glob<{ default: IntroVariant }>('../ui/searraIntro/v*.ts', { eager: true });
const KEYS = Object.keys(mods).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
export const VARIANTS: IntroVariant[] = KEYS.map((k) => mods[k].default);
/** The file's own number (v3.ts is 3), which is what `?searra-lab=3` asks for. */
const NUMBER = KEYS.map((k) => Number(/v(\d+)\.ts$/.exec(k)?.[1] ?? 0));

export const SEARRA_LAB = import.meta.env.VITE_SEARRA_LAB === '1' || (typeof location !== 'undefined' && new URLSearchParams(location.search).has('searra-lab'));

export class SearraLabScene extends Phaser.Scene {
  constructor() {
    super('searraLab');
  }

  create(data: { play?: number }) {
    this.cameras.main.setBackgroundColor(C.bg);
    this.results();
    if (typeof location !== 'undefined' && new URLSearchParams(location.search).has('flat') && flatMode.force === null) flatMode.force = true;
    const q = typeof location !== 'undefined' ? Number(new URLSearchParams(location.search).get('searra-lab')) : 0;
    const first = data?.play ?? (this.registry.get('searraLabAuto') ? -1 : NUMBER.indexOf(q || -1));
    this.registry.set('searraLabAuto', true);
    if (first >= 0) this.play(first);
    else this.picker();
  }

  /** A stand-in for the results of the run that just ended (EndScene), which her arrival plays over. */
  private results() {
    text(this, W / 2, 96, 'RUN OVER', 54, INK.gold, { fontFamily: FONT_DISPLAY, fontStyle: 'bold' }).setOrigin(0.5);
    text(this, W / 2, 158, '7 wins · 5 losses · Brakka', 24, INK.dim).setOrigin(0.5);
    const g = this.add.graphics();
    for (let i = 0; i < 12; i++) {
      const y = 230 + i * 62, won = [1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 0][i];
      g.fillStyle(0x221c44, 1).fillRoundedRect(40, y, W - 80, 52, 12);
      g.fillStyle(won ? 0x3fa66b : 0xa63f4a, 1).fillRoundedRect(40, y, 8, 52, 4);
      text(this, 66, y + 26, `Round ${i + 1}`, 20, INK.main).setOrigin(0, 0.5);
      text(this, W - 60, y + 26, won ? 'Won' : 'Lost', 20, won ? '#6fe0a0' : '#fca5a5', { fontStyle: 'bold' }).setOrigin(1, 0.5);
    }
    g.fillStyle(0x2a2350, 1).fillRoundedRect(110, H - 190, W - 220, 90, 18);
    text(this, W / 2, H - 145, 'Play again', 30, INK.main).setOrigin(0.5);
  }

  private picker() {
    const D = 500;
    const dim = this.add.rectangle(0, 0, W, H, 0x07050f, 0.88).setOrigin(0).setDepth(D).setInteractive();
    void dim;
    text(this, W / 2, 110, "Searra's arrival", 44, '#fb923c', { fontFamily: FONT_DISPLAY, fontStyle: 'bold' }).setOrigin(0.5).setDepth(D + 1);
    text(this, W / 2, 162, 'Prototypes. Tap one to play it.', 22, INK.dim).setOrigin(0.5).setDepth(D + 1);
    // 3D model or the 2D game's portrait art
    const flat = flatMode.force === true;
    button(this, W / 2 - 130, 232, 240, 60, '3D model', () => { flatMode.force = false; this.scene.restart({ play: -1 }); }, { size: 22, fill: flat ? 0x2a2350 : 0xb45309 }).setDepth(D + 1);
    button(this, W / 2 + 130, 232, 240, 60, '2D portrait', () => { flatMode.force = true; this.scene.restart({ play: -1 }); }, { size: 22, fill: flat ? 0xb45309 : 0x2a2350 }).setDepth(D + 1);
    const rowH = Math.min(150, (H - 340) / Math.max(1, VARIANTS.length));
    VARIANTS.forEach((v, i) => {
      const y = 300 + i * rowH + rowH / 2 - 10;
      button(this, W / 2, y - 14, W - 100, Math.min(78, rowH - 56), `${NUMBER[i]}. ${v.name}`, () => this.scene.restart({ play: i }), { size: 28, fill: 0x7c2d12 }).setDepth(D + 1);
      text(this, W / 2, y + 44, v.blurb, 17, '#c9c3e0', { align: 'center', wordWrap: { width: W - 110 } }).setOrigin(0.5, 0.5).setDepth(D + 1);
    });
  }

  private play(i: number) {
    const depth = 70;
    const layer = this.add.container(0, 0).setDepth(depth);
    const back = () => this.scene.restart({ play: -1 });
    VARIANTS[i].play({ scene: this, depth, layer, onFight: back });
    // the lab's own way out and replay, small, above everything
    const tag = text(this, 12, 10, `✕ ${NUMBER[i]}. ${VARIANTS[i].name}`, 16, '#8f89aa', { backgroundColor: '#120f26', padding: { x: 8, y: 5 } }).setDepth(9000).setInteractive({ useHandCursor: true });
    tag.on('pointerup', back);
    const again = text(this, W - 12, 10, '↻ replay', 16, '#8f89aa', { backgroundColor: '#120f26', padding: { x: 8, y: 5 } }).setOrigin(1, 0).setDepth(9000).setInteractive({ useHandCursor: true });
    again.on('pointerup', () => this.scene.restart({ play: i }));
  }
}
