/**
 * Searra's arrival, "Dragonfall" (Roger, Dec 21; picked from four prototypes): how the player first meets her, on the
 * results of the run that unlocks her (game/searraEvent.ts). A dragon's shadow crosses the results, comes back
 * breathing a line of fire across them, then the dragon drops out of the sky, roars, and in a burst of flame is
 * Searra herself. Her page follows, and the only way on is her fight.
 * With 3D fights she and the dragon are their 3D models; with 2D fights, their portraits (ui/searraModel.ts).
 */
import type Phaser from 'phaser';
import { searraModel } from './searraModel';
import { champIcon } from './championView';
import { FONT_DISPLAY, H, W, button, text } from './theme';
import { sfx, voice } from '../audio/sfx';

const ORANGE = 0xfb923c, GOLD = 0xffd84d, RED = 0xef4444;

interface Actor { box: Phaser.GameObjects.Container; play(clip: string): void }

/** The 3D model in a container of its own (so it can be scaled from 1), or the flat portrait where 3D is missing. */
async function actor(scene: Phaser.Scene, form: 'human' | 'dragon', px: number): Promise<Actor> {
  const box = scene.add.container(0, 0);
  const m = await searraModel(scene, form, px);
  if (!box.scene) { m?.destroy(); return { box, play: () => {} }; }
  if (m) {
    box.add(m.image);
    return { box, play: (c) => m.play(c) };
  }
  const ic = champIcon(scene, 0, 0, 'searra', px * 0.62);
  if (form === 'dragon') { ic.setArt('searra_dragon'); scene.time.delayedCall(600, () => ic.root.scene && ic.setArt('searra_dragon')); }
  box.add(ic.root);
  return { box, play: () => {} };
}

/** A dragon seen from below as a flat shadow, nose toward +x. Wings are separate so they can beat. */
function shadow(scene: Phaser.Scene) {
  const root = scene.add.container(0, 0);
  const body = scene.add.graphics();
  body.fillStyle(0x000000, 1);
  body.fillEllipse(0, 0, 330, 96);
  body.fillTriangle(120, -30, 120, 30, 290, 0); // neck
  body.fillEllipse(300, 0, 92, 58); // head
  body.fillTriangle(330, -22, 330, 22, 372, 0);
  body.fillTriangle(-130, -34, -130, 34, -470, 0); // tail
  body.fillTriangle(-440, 0, -500, -30, -500, 30);
  const wing = (s: 1 | -1) => {
    const g = scene.add.graphics();
    g.fillStyle(0x000000, 1);
    g.fillPoints([
      { x: 90, y: 0 }, { x: 150, y: s * 250 }, { x: 60, y: s * 520 }, { x: -20, y: s * 400 }, { x: -70, y: s * 470 },
      { x: -120, y: s * 330 }, { x: -180, y: s * 370 }, { x: -190, y: s * 210 }, { x: -110, y: 0 },
    ] as Phaser.Types.Math.Vector2Like[], true);
    return g;
  };
  const wl = wing(-1), wr = wing(1);
  root.add([wl, wr, body]);
  scene.tweens.add({ targets: [wl, wr], scaleY: 0.45, duration: 330, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  return root;
}

export interface ArrivalOpts {
  /** Draw at this depth and above (the results are below it). */
  depth: number;
  /** A line for her page about this fight (how many items she brings). */
  detail?: string;
  /** The player pressed "Face Searra". */
  onFight(): void;
}

export function searraArrival(scene: Phaser.Scene, { depth, detail, onFight }: ArrivalOpts) {
  {
    const layer = scene.add.container(0, 0).setDepth(depth);
    const cam = scene.cameras.main;
    const later = (ms: number, fn: () => void) => scene.time.delayedCall(ms, () => { if (layer.scene) fn(); });
    const block = scene.add.rectangle(0, 0, W, H, 0x000000, 0.001).setOrigin(0).setInteractive();
    const dusk = scene.add.rectangle(0, 0, W, H, 0x7a2408, 0).setOrigin(0);
    const fire = scene.add.graphics();
    const dim = scene.add.rectangle(0, 0, W, H, 0x070304, 0).setOrigin(0);
    const backC = scene.add.container(0, 0), stageC = scene.add.container(0, 0), fxC = scene.add.container(0, 0), pageC = scene.add.container(0, 0);
    const sky = scene.add.container(0, 0);
    layer.add([block, dusk, fire, sky, dim, backC, stageC, fxC, pageC]);

    // Both models are made while the shadow flies, so nothing waits on them later.
    const dragonP = actor(scene, 'dragon', 620), humanP = actor(scene, 'human', 440);
    void dragonP.then((a) => { a.box.setVisible(false); stageC.add(a.box); });
    void humanP.then((a) => { a.box.setVisible(false); stageC.add(a.box); });

    // ---- 1. The shadow crosses: left to right, high over the results. The screen dims under it and shudders.
    const fly = (x0: number, y0: number, x1: number, y1: number, ms: number, scale: number) => {
      const s = shadow(scene).setPosition(x0, y0).setScale(scale).setAlpha(0.88).setRotation(Math.atan2(y1 - y0, x1 - x0));
      sky.add(s);
      scene.tweens.add({ targets: s, x: x1, y: y1, duration: ms, ease: 'Sine.easeInOut', onComplete: () => s.destroy() });
      return s;
    };
    const gust = (ms: number) => later(ms, () => { sfx.play('swing', 0.9); cam.shake(260, 0.006); });
    later(350, () => {
      fly(-560, 330, W + 580, 520, 1350, 0.95);
      scene.tweens.add({ targets: dusk, fillAlpha: 0.42, duration: 450, yoyo: true, hold: 350, ease: 'Sine.easeInOut' });
    });
    gust(500); gust(1050);

    // ---- 2. It comes back lower, breathing a line of fire across the rows. The fire stays.
    const A = { x: W + 30, y: 250 }, B = { x: -30, y: 930 }, N = 22;
    const flames = Array.from({ length: N }, (_, k) => {
      const u = (k + 0.5) / N;
      return { u, x: A.x + (B.x - A.x) * u + (Math.random() - 0.5) * 34, y: A.y + (B.y - A.y) * u + (Math.random() - 0.5) * 26, r: 20 + Math.random() * 16, seed: Math.random() * 9, born: 0 };
    });
    const breath = { p: 0, on: 0 };
    let quiet = 1; // the fire sinks once she has arrived
    const drawFire = () => {
      if (!fire.scene) return;
      const t = scene.time.now / 1000;
      fire.clear();
      for (const f of flames) {
        if (f.u > breath.p) continue;
        if (!f.born) f.born = t;
        const grow = Math.min(1, (t - f.born) / 0.25), fl = 0.8 + 0.2 * Math.sin(t * 13 + f.seed * 7), r = f.r * grow * fl * (0.55 + 0.45 * quiet);
        const sway = Math.sin(t * 6 + f.seed) * 5;
        fire.fillStyle(0x0b0504, 0.8).fillEllipse(f.x, f.y + r * 0.5, r * 3.2, r * 1.1);
        fire.fillStyle(RED, 0.55).fillCircle(f.x, f.y, r * 1.15);
        fire.fillStyle(ORANGE, 0.9).fillTriangle(f.x - r, f.y, f.x + r, f.y, f.x + sway * 2, f.y - r * 2.7 * fl);
        fire.fillStyle(ORANGE, 0.9).fillCircle(f.x, f.y, r);
        fire.fillStyle(GOLD, 0.95).fillTriangle(f.x - r * 0.5, f.y, f.x + r * 0.5, f.y, f.x + sway, f.y - r * 1.5 * fl);
        fire.fillStyle(GOLD, 0.95).fillCircle(f.x, f.y + r * 0.15, r * 0.55);
      }
      // the breath itself: a white-hot head on the line with a short tail
      if (breath.on > 0.01) {
        const hx = A.x + (B.x - A.x) * breath.p, hy = A.y + (B.y - A.y) * breath.p;
        for (let k = 0; k < 6; k++) {
          const q = Math.max(0, breath.p - k * 0.035), x = A.x + (B.x - A.x) * q, y = A.y + (B.y - A.y) * q;
          fire.fillStyle(k < 2 ? 0xfff3c4 : GOLD, (0.9 - k * 0.12) * breath.on).fillCircle(x, y, 46 - k * 5);
        }
        fire.fillStyle(0xffffff, 0.9 * breath.on).fillCircle(hx, hy, 24);
      }
    };
    scene.events.on('update', drawFire);
    layer.once('destroy', () => scene.events.off('update', drawFire));

    const strafeAt = 1900, strafeMs = 1000;
    later(strafeAt, () => {
      fly(A.x + 560, A.y - 420, B.x - 620, B.y - 160, strafeMs + 500, 1.1);
      scene.tweens.add({ targets: dusk, fillAlpha: 0.4, duration: 350 });
      sfx.play('swing', 0.9);
    });
    later(strafeAt + 330, () => {
      breath.on = 1;
      sfx.play('hitMagic');
      scene.tweens.add({ targets: breath, p: 1, duration: strafeMs, ease: 'Sine.easeIn', onComplete: () => scene.tweens.add({ targets: breath, on: 0, duration: 150 }) });
      cam.shake(strafeMs, 0.005);
      for (let k = 0; k < 7; k++) later(k * 140, () => sfx.play('burnTick', 0.9));
    });

    // ---- 3. Dragonfall: she drops out of the sky onto the middle of the screen.
    const LX = W / 2, LY = 600, landAt = 3500;
    const ring = (x: number, y: number, color: number, r1: number, ms: number, width = 8) => {
      const g = scene.add.graphics();
      fxC.add(g);
      const o = { t: 0 };
      scene.tweens.add({
        targets: o, t: 1, duration: ms, ease: 'Cubic.easeOut',
        onUpdate: () => g.clear().lineStyle(width * (1 - o.t) + 1, color, 1 - o.t).strokeEllipse(x, y, r1 * 2 * o.t, r1 * 0.9 * o.t),
        onComplete: () => g.destroy(),
      });
    };
    const sparks = (x: number, y: number, n: number, reach: number, up = 0.8) => {
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 + Math.random() * 0.4, d = reach * (0.5 + Math.random() * 0.6);
        const dot = scene.add.circle(x, y, 4 + Math.random() * 6, [ORANGE, GOLD, RED][k % 3]);
        fxC.add(dot);
        scene.tweens.add({ targets: dot, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d * up - 40, alpha: 0, scale: 0.3, duration: 600 + Math.random() * 400, ease: 'Cubic.easeOut', onComplete: () => dot.destroy() });
      }
    };
    later(landAt - 450, () => {
      // a growing shadow on the ground says where she will land
      const sh = scene.add.ellipse(LX, LY + 170, 120, 40, 0x000000, 0.0);
      backC.add(sh);
      scene.tweens.add({ targets: sh, fillAlpha: 0.75, scaleX: 4, scaleY: 3, duration: 450, ease: 'Cubic.easeIn' });
      scene.tweens.add({ targets: dim, fillAlpha: 0.6, duration: 450 });
      void dragonP.then((d) => {
        d.box.setVisible(true).setPosition(LX + 30, -520).setScale(2.3);
        scene.tweens.add({ targets: d.box, y: LY, scale: 1.7, duration: 440, ease: 'Cubic.easeIn' });
      });
    });
    later(landAt, () => {
      sfx.play('rockBreak'); sfx.play('knock');
      cam.shake(520, 0.022);
      cam.flash(180, 255, 200, 140);
      ring(LX, LY + 170, ORANGE, 420, 700, 14);
      ring(LX, LY + 170, GOLD, 280, 500);
      sparks(LX, LY + 160, 20, 330, 0.45);
      void dragonP.then((d) => scene.tweens.add({ targets: d.box, scaleY: 1.5, y: LY + 26, duration: 90, yoyo: true, ease: 'Quad.easeOut' }));
    });
    // The roar: twice, with rings of heat rolling off her.
    const roarAt = landAt + 520;
    for (const k of [0, 1]) later(roarAt + k * 760, () => {
      void dragonP.then((d) => d.play('roar'));
      if (!k) sfx.play('doomReveal');
      cam.shake(600, 0.011);
      for (let j = 0; j < 3; j++) later(j * 150, () => ring(LX + 60, LY - 60, j % 2 ? GOLD : ORANGE, 520, 800, 6));
    });

    // ---- 4. A burst of flame, and the dragon is Searra.
    const turnAt = roarAt + 1750;
    later(turnAt, () => {
      sfx.play('orbital', 0.7); sfx.play('crit');
      cam.flash(260, 255, 170, 80);
      cam.shake(350, 0.014);
      const ball = scene.add.graphics();
      fxC.add(ball);
      const o = { t: 0 };
      scene.tweens.add({
        targets: o, t: 1, duration: 620, ease: 'Cubic.easeOut',
        onUpdate: () => {
          const a = 1 - o.t;
          ball.clear();
          ball.fillStyle(RED, 0.6 * a).fillCircle(LX, LY, 120 + 330 * o.t);
          ball.fillStyle(ORANGE, 0.85 * a).fillCircle(LX, LY, 90 + 240 * o.t);
          ball.fillStyle(0xfff3c4, a).fillCircle(LX, LY, 60 + 120 * o.t);
        },
        onComplete: () => ball.destroy(),
      });
      sparks(LX, LY, 26, 420);
      backC.removeAll(true);
      void dragonP.then((d) => scene.tweens.add({ targets: d.box, scale: 0.35, alpha: 0, duration: 200, ease: 'Cubic.easeIn' }));
      void humanP.then((h) => {
        h.box.setVisible(true).setPosition(LX, LY + 20).setScale(0.3).setAlpha(0);
        scene.tweens.add({ targets: h.box, scale: 1.7, alpha: 1, delay: 120, duration: 520, ease: 'Back.easeOut' });
        later(380, () => h.play('ult'));
      });
      scene.tweens.add({ targets: dim, fillAlpha: 0.78, duration: 500 });
    });
    later(turnAt + 520, () => {
      voice.say('Face the flames!', { pitch: 0.85, rate: 0.95, voice: 'female' });
      const line = text(scene, W / 2, LY + 300, '“Face the flames!”', 46, '#ffd84d', { fontFamily: FONT_DISPLAY, fontStyle: 'bold', stroke: '#1a0503', strokeThickness: 8 }).setOrigin(0.5).setScale(1.5).setAlpha(0);
      fxC.add(line);
      scene.tweens.add({ targets: line, scale: 1, alpha: 1, duration: 260, ease: 'Cubic.easeOut' });
      scene.tweens.add({ targets: line, alpha: 0, y: line.y - 20, delay: 1250, duration: 300, onComplete: () => line.destroy() });
    });

    // ---- 5. Her page.
    const pageAt = turnAt + 2100;
    later(pageAt, () => {
      scene.tweens.add({ targets: dim, fillAlpha: 0.975, duration: 600 });
      const q = { v: 1 };
      scene.tweens.add({ targets: q, v: 0.3, duration: 600, onUpdate: () => { quiet = q.v; } });
      const HY = 430;
      // the dragon comes back as a great dim shape behind her: what she turns into
      void dragonP.then((d) => {
        backC.add(d.box);
        d.box.setPosition(W / 2 + 60, HY - 40).setScale(2.5).setAlpha(0);
        scene.tweens.add({ targets: d.box, alpha: 0.3, duration: 900 });
        scene.time.addEvent({ delay: 4200, loop: true, callback: () => d.box.scene && d.play('roar') });
      });
      const glow = scene.add.graphics().setPosition(W / 2, HY + 20).setAlpha(0);
      for (let k = 7; k >= 1; k--) glow.fillStyle(k > 3 ? RED : ORANGE, 0.05).fillCircle(0, 0, 110 + k * 26);
      backC.add(glow);
      scene.tweens.add({ targets: glow, alpha: 1, duration: 700 });
      scene.tweens.add({ targets: glow, scale: 1.07, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      void humanP.then((h) => {
        scene.tweens.add({ targets: h.box, x: W / 2, y: HY + 30, scale: 1.5, duration: 600, ease: 'Cubic.easeInOut' });
        scene.time.addEvent({ delay: 3600, loop: true, callback: () => h.box.scene && h.play('hurl') });
      });

      const items: Phaser.GameObjects.GameObject[] = [];
      const add = <T extends Phaser.GameObjects.GameObject>(o: T) => { items.push(o); pageC.add(o); return o; };
      add(text(scene, W / 2, 96, 'A NEW CHALLENGER', 20, '#fdba74', { fontStyle: 'bold', letterSpacing: 6 }).setOrigin(0.5));
      const ny = 690;
      add(text(scene, W / 2, ny, 'SEARRA', 96, '#fb923c', { fontFamily: FONT_DISPLAY, fontStyle: 'bold', stroke: '#1a0503', strokeThickness: 10, letterSpacing: 6 }).setOrigin(0.5));
      const rule = scene.add.graphics();
      rule.lineStyle(2, GOLD, 0.7).lineBetween(W / 2 - 250, ny + 62, W / 2 - 150, ny + 62).lineBetween(W / 2 + 150, ny + 62, W / 2 + 250, ny + 62);
      add(rule);
      add(text(scene, W / 2, ny + 62, 'the Hearthwyrm', 30, '#ffd84d', { fontFamily: FONT_DISPLAY, fontStyle: 'bold' }).setOrigin(0.5));
      // two things to know about her
      const card = (x: number, title: string, body: string, color: string) => {
        const w = 306, h = 138, y = ny + 112;
        const g = scene.add.graphics();
        g.fillStyle(0x1c0a08, 0.92).fillRoundedRect(x, y, w, h, 14);
        g.lineStyle(2, ORANGE, 0.55).strokeRoundedRect(x, y, w, h, 14);
        add(g);
        add(text(scene, x + w / 2, y + 28, title, 22, color, { fontFamily: FONT_DISPLAY, fontStyle: 'bold' }).setOrigin(0.5));
        add(text(scene, x + w / 2, y + 86, body, 18, '#e9dccb', { align: 'center', wordWrap: { width: w - 28 }, lineSpacing: 3 }).setOrigin(0.5));
      };
      card(40, '🔥 Scorched Earth', 'Her skills set the ground on fire. You burn in it. She heals in it.', '#fdba74');
      card(W - 40 - 306, '🐉 Dragonborn', 'She pins you down and fights as a dragon for 10 seconds.', '#fca5a5');
      add(text(scene, W / 2, ny + 292, 'She fights you now, against your final board.', 22, '#f3efe0', { fontStyle: 'bold' }).setOrigin(0.5));
      if (detail) add(text(scene, W / 2, ny + 326, detail, 20, '#e9dccb', { align: 'center', wordWrap: { width: W - 100 } }).setOrigin(0.5));
      add(text(scene, W / 2, ny + (detail ? 362 : 326), 'Win or lose, she joins your champions after the fight.', 19, '#b9a99a').setOrigin(0.5));
      add(button(scene, W / 2, H - 150, 460, 100, '🔥 Face Searra', () => { block.destroy(); onFight(); }, { size: 36, fill: 0x9a3412 }));
      items.forEach((o, k) => {
        const t = o as unknown as Phaser.GameObjects.Components.Alpha & Phaser.GameObjects.Components.Transform;
        const y = t.y;
        t.setAlpha(0).setY(y + 18);
        scene.tweens.add({ targets: t, alpha: 1, y, delay: 250 + k * 55, duration: 420, ease: 'Cubic.easeOut' });
      });
    });
  }
}
