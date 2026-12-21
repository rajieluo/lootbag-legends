/**
 * Searra's arrival, prototype 1: Scorched Earth. Fire starts at the foot of the results and climbs, faster the longer
 * it burns (her passive); each result row catches and chars as the front passes. The fire surges into a wall, the wall
 * parts, and Searra walks out of it toward the player: "Welcome to my world!" Her page then stands between the two
 * curtains of flame that are left.
 */
import type Phaser from 'phaser';
import type { IntroVariant } from './types';
import { searraModel, type LiveModel } from './model3d';
import { champIcon } from '../championView';
import { FONT_DISPLAY, H, W, button, text } from '../theme';
import { wakeRendering } from '../frameRate';
import { sfx, voice } from '../../audio/sfx';

const DARK = 0x0a0504;
const FIRE = [0x7f1d1d, 0xef4444, 0xfb923c, 0xffd84d];
const sin = Math.sin;
/** A flame edge: slow swell, fast ripple, and pointed tongues that only ever reach outward (negative). */
const flick = (x: number, t: number, k: number, a: number) =>
  (sin(x * 0.021 + t * 3.1 + k * 1.7) * 0.5 + sin(x * 0.057 - t * 5.3 + k * 2.9) * 0.3 - Math.abs(sin(x * 0.034 + t * 2.2 + k)) * 0.9) * a;

const v: IntroVariant = {
  name: 'Scorched Earth',
  blurb: 'Fire climbs the results and chars each row, becomes a wall, then parts as Searra walks out of it.',
  play({ scene, layer, onFight }) {
    const cx = W / 2;
    const block = scene.add.rectangle(0, 0, W, H, 0x000000, 0.001).setOrigin(0).setInteractive();
    const char = scene.add.graphics();
    const fire = scene.add.graphics();
    const glow = scene.add.graphics().setAlpha(0);
    const slot = scene.add.container(0, 0);
    const floor = scene.add.graphics();
    const sparks = scene.add.graphics();
    const page = scene.add.container(0, 0).setAlpha(0);
    layer.add([block, char, fire, glow, slot, floor, sparks, page]);

    // front: y of the fire's top edge. band: how deep the fire is. spread: gap between colour layers.
    // part: how far the wall has opened. floorH: the low fire in front. heat: embers on the charred rows.
    const s = { front: H + 60, band: 230, spread: 40, part: 0, floorH: 0, heat: 1, sparks: 0 };
    const rows = Array.from({ length: 12 }, (_, i) => ({ y: 230 + i * 62, lit: -1 }));
    const t0 = scene.time.now;
    let done = false;

    const draw = () => {
      if (done) return;
      const t = (scene.time.now - t0) / 1000;
      wakeRendering();

      // What the fire has passed is charred; the rows it took still glow at the edges.
      char.clear();
      if (s.part < 0.05) {
        const top = Math.max(0, s.front + 90);
        if (top < H) char.fillStyle(DARK, 0.9).fillRect(0, top, W, H - top);
        for (const r of rows) {
          if (r.lit < 0) continue;
          const age = t - r.lit, a = Math.max(0.18, 1 - age * 0.7) * s.heat * (0.75 + 0.25 * sin(t * 13 + r.y));
          char.lineStyle(2.5, age < 0.25 ? 0xffd84d : 0xfb923c, a).strokeRoundedRect(40, r.y, W - 80, 52, 12);
          for (let k = 0; k < 5; k++) {
            const ex = 70 + ((r.y * 7 + k * 131) % (W - 140));
            char.fillStyle(k % 2 ? 0xef4444 : 0xfb923c, a * (0.5 + 0.5 * sin(t * 7 + k * 2 + r.y))).fillCircle(ex, r.y + 14 + (k * 9) % 28, 2.5);
          }
        }
      }

      // The fire itself: four colour layers, dark red at the edge down to yellow at the heart.
      fire.clear();
      if (s.front < H + 40) {
        for (let k = 0; k < 4; k++) {
          const a = (34 - k * 5) * (1 + s.spread / 90);
          const topAt = (x: number) => s.front + k * s.spread + flick(x, t, k, a);
          const botAt = (x: number) => Math.min(H + 10, s.front + s.band - k * 34 + flick(x, t + 7, k + 3, 22));
          if (s.front + k * s.spread > s.front + s.band - k * 34) continue;
          fire.fillStyle(FIRE[k], k ? 0.95 : 0.85).beginPath();
          fire.moveTo(-10, topAt(-10));
          for (let x = 14; x <= W + 10; x += 24) fire.lineTo(x, topAt(x));
          for (let x = W + 10; x >= -10; x -= 24) fire.lineTo(x, botAt(x));
          fire.closePath().fillPath();
        }
      }
      // The wall parts down the middle: a dark way through, rimmed red where the flames curl back.
      if (s.part > 0) {
        const gap = s.part * W * 0.62;
        const rim = Math.min(1, s.part * 5);
        const open = (extra: number, color: number, k: number) => {
          const at = (y: number) => gap + extra * rim + flick(y, t, k, -20 * rim) * (0.4 + 0.6 * Math.min(1, s.part * 3));
          fire.fillStyle(color, 1).beginPath();
          fire.moveTo(cx - at(-10), -10);
          for (let y = 22; y <= H + 10; y += 32) fire.lineTo(cx - at(y), y);
          for (let y = H + 10; y >= -10; y -= 32) fire.lineTo(cx + at(y + 400), y);
          fire.closePath().fillPath();
        };
        open(44, FIRE[1], 5);
        open(22, FIRE[0], 6);
        open(0, DARK, 7);
      }

      // Low fire along the bottom edge, in front of everything but the page.
      floor.clear();
      if (s.floorH > 2) {
        for (let k = 0; k < 4; k++) {
          floor.fillStyle(FIRE[k], k ? 0.95 : 0.8).beginPath();
          floor.moveTo(-10, H + 10);
          for (let x = -10; x <= W + 10; x += 24) floor.lineTo(x, H - s.floorH + k * s.floorH * 0.22 + flick(x, t * 0.9, k + 9, s.floorH * 0.28));
          floor.lineTo(W + 10, H + 10);
          floor.closePath().fillPath();
        }
      }

      // Sparks riding the heat: positions come from the clock, so nothing is created per frame.
      sparks.clear();
      if (s.sparks > 0.01) {
        for (let k = 0; k < 26; k++) {
          const p = (t * (0.16 + (k % 5) * 0.035) + k * 0.371) % 1;
          const base = Math.min(H, Math.max(s.front + 60, s.part > 0 ? H - s.floorH : 0));
          const x = ((k * 197.3) % W) + sin(t * 2 + k) * 26 * p;
          const y = base - p * (260 + (k % 4) * 90);
          sparks.fillStyle(k % 3 ? 0xffd84d : 0xfb923c, (1 - p) * s.sparks).fillCircle(x, y, 2 + (k % 3) * (1 - p));
        }
      }
    };
    scene.events.on('update', draw);
    const stop = () => { done = true; scene.events.off('update', draw); };
    layer.once('destroy', stop);
    scene.events.once('shutdown', stop);

    // ---- 1. The fire climbs, slowly at first, then faster. Each row catches as the front reaches it.
    const T_CLIMB = 350, CLIMB = 2700;
    scene.tweens.add({ targets: s, sparks: 1, delay: T_CLIMB, duration: 600 });
    scene.tweens.add({
      targets: s, front: -90, delay: T_CLIMB, duration: CLIMB, ease: 'Quad.easeIn',
      onUpdate: () => {
        const t = (scene.time.now - t0) / 1000;
        for (const r of rows) {
          if (r.lit >= 0 || s.front + 30 > r.y + 26) continue;
          r.lit = t;
          sfx.play('burnTick', 0.7);
          const flash = scene.add.rectangle(cx, r.y + 26, W - 80, 52, 0xffd84d, 0.55);
          layer.addAt(flash, layer.getIndex(fire));
          scene.tweens.add({ targets: flash, alpha: 0, scaleY: 1.5, duration: 320, onComplete: () => flash.destroy() });
        }
      },
    });
    scene.time.delayedCall(T_CLIMB, () => sfx.play('doomLock', 0.5));

    // ---- 2. The surge: the band of fire becomes a wall that fills the screen.
    const T_SURGE = T_CLIMB + CLIMB - 450;
    scene.time.delayedCall(T_SURGE, () => {
      sfx.play('orbital', 0.7);
      scene.cameras.main.shake(700, 0.012);
      scene.cameras.main.flash(220, 255, 190, 110);
      scene.tweens.add({ targets: s, band: H + 500, spread: 300, heat: 0, duration: 650, ease: 'Cubic.easeOut' });
    });

    // ---- 3. The wall parts and she walks out of it.
    const T_PART = T_SURGE + 1050;
    // Made at once (the models take a moment to unpack) and kept out of sight until the wall parts.
    const model = searraModel(scene, 'human', 560).then((m) => {
      if (m) slot.add(m.image.setAlpha(0));
      return m;
    });
    let live: LiveModel | null = null;
    let body: Phaser.GameObjects.Image | Phaser.GameObjects.Container | null = null;
    const FAR = { x: cx, y: 500, sc: 0.3 }, NEAR = { x: cx, y: 600, sc: 1.5 };
    scene.time.delayedCall(T_PART, () => {
      sfx.play('swing', 0.9);
      scene.tweens.add({ targets: s, part: 0.5, duration: 1500, ease: 'Cubic.easeOut' });
      scene.tweens.add({ targets: s, floorH: 150, duration: 900, ease: 'Sine.easeOut' });
      for (let k = 6; k >= 1; k--) glow.fillStyle(0xfb923c, 0.055).fillCircle(0, 0, 110 + k * 34);
      glow.setPosition(cx, FAR.y + 40).setScale(0.5);
      scene.tweens.add({ targets: glow, alpha: 1, scale: 1.15, y: NEAR.y, duration: 1500, ease: 'Sine.easeOut' });
      void model.then((m) => {
        if (done) return void m?.destroy();
        live = m;
        if (m) {
          body = m.image;
          m.yaw = -0.15;
          m.walk = 1;
        } else {
          body = champIcon(scene, 0, 0, 'searra', 360).root;
          slot.add(body);
        }
        body.setPosition(FAR.x, FAR.y).setScale(FAR.sc * (m ? body.scaleX : 1)).setAlpha(0);
        const full = m ? body.scaleX / FAR.sc : 1;
        // A dark shape against the fire first; her colours come up as she nears.
        const o = { p: 0 };
        scene.tweens.add({
          targets: o, p: 1, delay: 150, duration: 1450, ease: 'Sine.easeInOut',
          onUpdate: () => {
            if (!body?.scene) return;
            const sc = FAR.sc + (NEAR.sc - FAR.sc) * o.p;
            body.setPosition(cx + sin(o.p * 14) * 5 * (1 - o.p), FAR.y + (NEAR.y - FAR.y) * o.p).setScale(full * sc).setAlpha(Math.min(1, o.p * 5));
            const c = Math.round(40 + 215 * Math.min(1, o.p * 1.25));
            if (m) m.image.setTint((c << 16) | (Math.round(c * (0.55 + 0.45 * o.p)) << 8) | Math.round(c * (0.3 + 0.7 * o.p)));
          },
          onComplete: () => { if (m) { m.walk = 0; m.image.clearTint(); } },
        });
      });
    });

    // ---- 4. "Welcome to my world!"
    const T_SPEAK = T_PART + 1750;
    const words: Phaser.GameObjects.Text[] = [];
    const wy = 930;
    scene.time.delayedCall(T_SPEAK, () => {
      live?.play('ult');
      voice.say('Welcome to my world!', { pitch: 0.85, rate: 0.95, voice: 'female', interrupt: true });
      sfx.play('doomReveal', 0.6);
    });
    ['Welcome', 'to', 'my', 'world!'].forEach((w, k) => scene.time.delayedCall(T_SPEAK + 120 + k * 300, () => {
      const big = k === 3;
      const tx = text(scene, 0, wy + (big ? 78 : 0), w, big ? 92 : 50, big ? '#fb923c' : '#f3efe0', { fontFamily: FONT_DISPLAY, fontStyle: 'bold', stroke: '#1a0705', strokeThickness: big ? 10 : 7 }).setOrigin(0.5);
      layer.add(tx);
      words.push(tx);
      if (big) {
        tx.setX(cx);
        scene.cameras.main.shake(280, 0.008);
      } else {
        const line = words.slice(0, 3);
        const total = line.reduce((n, x) => n + x.width, 0) + (line.length - 1) * 18;
        let x = cx - total / 2;
        for (const l of line) { l.setX(x + l.width / 2); x += l.width + 18; }
      }
      tx.setScale(big ? 2 : 1.5).setAlpha(0);
      scene.tweens.add({ targets: tx, scale: 1, alpha: 1, duration: big ? 300 : 200, ease: 'Cubic.easeOut' });
    }));

    // ---- 5. Her page, between the two curtains of flame that are left.
    const T_PAGE = T_SPEAK + 2300;
    scene.time.delayedCall(T_PAGE, () => {
      scene.tweens.add({ targets: words, alpha: 0, y: '-=30', duration: 350, onComplete: () => words.forEach((w) => w.destroy()) });
      scene.tweens.add({ targets: s, part: 0.69, floorH: 96, duration: 900, ease: 'Cubic.easeInOut' });
      const my = 318;
      if (body) scene.tweens.add({ targets: body, y: my, scale: body.scaleX * 0.72, duration: 900, ease: 'Cubic.easeInOut' });
      scene.tweens.add({ targets: glow, y: my + 10, scale: 1, duration: 900, ease: 'Cubic.easeInOut' });
      scene.tweens.add({ targets: glow, alpha: { from: 1, to: 0.75 }, delay: 900, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

      const g = scene.add.graphics();
      const add = <T extends Phaser.GameObjects.GameObject>(o: T) => { page.add(o); return o; };
      add(g);
      add(text(scene, cx, 70, 'A  NEW  CHAMPION  ARRIVES', 19, '#e8c170', { fontStyle: 'bold', letterSpacing: 3 }).setOrigin(0.5));
      add(text(scene, cx, 588, 'SEARRA', 104, '#fb923c', { fontFamily: FONT_DISPLAY, fontStyle: 'bold', stroke: '#1a0705', strokeThickness: 10, letterSpacing: 4 }).setOrigin(0.5).setShadow(0, 0, '#ef4444', 24, true, true));
      add(text(scene, cx, 660, 'the Hearthwyrm', 30, '#ffd84d', { fontFamily: FONT_DISPLAY, fontStyle: 'bold', letterSpacing: 2 }).setOrigin(0.5));
      // a hairline with a small flame-coloured diamond
      g.lineStyle(1.5, 0xfb923c, 0.55).lineBetween(cx - 200, 700, cx - 18, 700).lineBetween(cx + 18, 700, cx + 200, 700);
      g.fillStyle(0xffd84d, 1).fillPoints([{ x: cx, y: 692 }, { x: cx + 8, y: 700 }, { x: cx, y: 708 }, { x: cx - 8, y: 700 }], true);
      const card = (y: number, icon: string, title: string, body2: string) => {
        const x = 96, w = W - 192, h = 112;
        g.fillStyle(0x1c0c08, 0.96).fillRoundedRect(x, y, w, h, 16);
        g.lineStyle(1.5, 0xfb923c, 0.5).strokeRoundedRect(x, y, w, h, 16);
        g.fillStyle(0x7c2d12, 1).fillCircle(x + 52, y + h / 2, 32);
        g.lineStyle(2, 0xfb923c, 0.9).strokeCircle(x + 52, y + h / 2, 32);
        add(text(scene, x + 52, y + h / 2, icon, 32).setOrigin(0.5));
        add(text(scene, x + 100, y + 16, title, 23, '#fb923c', { fontStyle: 'bold' }));
        add(text(scene, x + 100, y + 48, body2, 18, '#e7dccf', { wordWrap: { width: w - 120 }, lineSpacing: 3 }));
      };
      card(730, '🔥', 'Scorched Earth', 'Her skills set the ground on fire for the rest of the fight. You burn in it. She heals in it.');
      card(856, '🐉', 'Dragonborn', 'When her fury fills she pins you down and turns into a dragon.');
      add(text(scene, cx, 1004, 'She fights you now, against your final board.', 22, '#f3efe0', { fontStyle: 'bold' }).setOrigin(0.5));
      add(text(scene, cx, 1036, 'Win or lose, she joins your champions.', 19, '#c9b8a8').setOrigin(0.5));
      add(button(scene, cx, 1118, 440, 96, '🔥 Face Searra', () => { block.destroy(); onFight(); }, { size: 34, fill: 0x9a3412 }));
      page.y = 24;
      scene.tweens.add({ targets: page, alpha: 1, y: 0, delay: 450, duration: 550, ease: 'Cubic.easeOut' });
      // she flexes now and then while the page is up
      scene.time.addEvent({ delay: 4200, loop: true, callback: () => live?.play('hurl') });
    });
  },
};

export default v;
