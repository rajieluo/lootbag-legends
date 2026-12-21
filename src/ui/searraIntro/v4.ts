/**
 * Searra's arrival, prototype 4: "Clawed Open". Something thumps the results screen from behind, twice. Claws rake
 * through it, once and then across, and the screen burns away from the gashes. She stands in the furnace behind it,
 * swipes, hurls a fireball into the viewer's face and says "Join the inferno!". Her page is a fight card.
 */
import Phaser from 'phaser';
import type { IntroCtx, IntroVariant } from './types';
import { searraModel } from './model3d';
import { champIcon } from '../championView';
import { FONT_DISPLAY, H, W, button, text } from '../theme';
import { sfx, voice } from '../../audio/sfx';
import { wakeRendering } from '../frameRate';

interface Line { ax: number; ay: number; bx: number; by: number; w: number; seed: number }
interface Rake { lines: Line[]; p: number; open: number }
interface Hole { x: number; y: number; r: number; seed: number }
type Pt = { x: number; y: number };

const rnd = (s: number) => {
  const x = Math.sin(s * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Three parallel claw lines from (ax, ay) to (bx, by), `gap` apart; the middle one is the longest and widest. */
function claws(ax: number, ay: number, bx: number, by: number, gap: number, seed: number): Line[] {
  const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy), nx = -dy / len, ny = dx / len;
  return [-1, 0, 1].map((k) => {
    const cut = k ? 0.09 : 0; // the outer claws start later and end sooner
    return {
      ax: ax + nx * gap * k + dx * cut, ay: ay + ny * gap * k + dy * cut,
      bx: bx + nx * gap * k - dx * cut * 1.4, by: by + ny * gap * k - dy * cut * 1.4,
      w: k ? 15 : 21, seed: seed + k * 7.3,
    };
  });
}

/** A gash: a ragged sliver along the first `p` of the line, pointed at both ends, `grow` px fatter all round. */
function gash(l: Line, p: number, open: number, grow: number): Pt[] {
  const n = 12, dx = (l.bx - l.ax) * p, dy = (l.by - l.ay) * p, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
  const top: Pt[] = [], bot: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, taper = Math.sin(Math.PI * u) ** 0.6;
    const x = l.ax + dx * u, y = l.ay + dy * u;
    const a = l.w * open * taper * (0.7 + 0.6 * rnd(l.seed + i)) + grow * Math.min(1, taper * 3);
    const b = l.w * open * taper * (0.7 + 0.6 * rnd(l.seed + i + 50)) + grow * Math.min(1, taper * 3);
    top.push({ x: x + nx * a, y: y + ny * a });
    bot.push({ x: x - nx * b, y: y - ny * b });
  }
  return [...top, ...bot.reverse()];
}

/** A burn hole: a lumpy disc whose rim crawls a little. */
function hole(h: Hole, grow: number, t: number): Pt[] {
  const n = 18, pts: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const r = (h.r + grow) * (0.82 + 0.3 * rnd(h.seed + i) + 0.05 * Math.sin(t * 6 + i * 2 + h.seed));
    pts.push({ x: h.x + Math.cos(a) * r, y: h.y + Math.sin(a) * r * 1.08 });
  }
  return pts;
}

/** A tongue of fire rooted at the bottom of the screen: `half` wide at the root, curling over to its tip. */
function tongue(g: Phaser.GameObjects.Graphics, x: number, tip: number, h: number, half: number, color: number, alpha: number) {
  const n = 6, left: Pt[] = [], right: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, cx = x + (tip - x) * u * u, w = half * (1 - u) ** 0.7 * (1 + 0.25 * Math.sin(u * 5));
    left.push({ x: cx - w, y: H - h * u });
    right.push({ x: cx + w, y: H - h * u });
  }
  g.fillStyle(color, alpha).fillPoints([...left, ...right.reverse()], true);
}

/** A leaning box (fight-card style): the top edge sits `skew` px right of the bottom one. */
function slab(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, skew: number, color: number, alpha = 1) {
  g.fillStyle(color, alpha).fillPoints([{ x: x + skew, y }, { x: x + w + skew, y }, { x: x + w, y: y + h }, { x, y: y + h }], true);
}

function play({ scene, depth: D, layer, onFight }: IntroCtx) {
  const cam = scene.cameras.main;
  layer.add(scene.add.rectangle(0, 0, W, H, 0x000000, 0.001).setOrigin(0).setInteractive());
  const later = (ms: number, fn: () => void) => scene.time.delayedCall(ms, fn);

  // ---- what is behind the screen: the furnace
  const maskG = scene.make.graphics({}, false);
  const mask = maskG.createGeometryMask();
  const back = scene.add.graphics().setDepth(D + 2).setMask(mask);
  back.fillGradientStyle(0x140403, 0x140403, 0x6b1206, 0x6b1206, 1).fillRect(0, 0, W, H * 0.62);
  back.fillGradientStyle(0x6b1206, 0x6b1206, 0xf97316, 0xf97316, 1).fillRect(0, H * 0.62, W, H * 0.38);
  for (let k = 22; k >= 1; k--) back.fillStyle(0xffb347, 0.016).fillCircle(W / 2, 640, 100 + k * 20);
  const shadow = scene.add.ellipse(W / 2, 758, 340, 52, 0x1a0503, 0.6).setDepth(D + 2.2).setMask(mask);
  const flames = scene.add.graphics().setDepth(D + 3).setMask(mask);
  const embers = scene.add.graphics().setDepth(D + 5).setMask(mask);
  const edge = scene.add.graphics().setDepth(D + 1);
  const bulge = scene.add.graphics().setDepth(D + 1);

  // ---- her: the 3D model, or the portrait where 3D cannot be drawn
  const pose = { x: W / 2, y: 600, s: 640, a: 1 };
  let actor: { obj: Phaser.GameObjects.Image | Phaser.GameObjects.Container; size(px: number): void; play(c: string): void } | null = null;
  let masked = true;
  void searraModel(scene, 'human', 540).then((m) => {
    if (!scene.sys.isActive() || !layer.scene) return void m?.destroy();
    if (m) actor = { obj: m.image, size: (px) => m.image.setDisplaySize(px, px), play: (c) => m.play(c) };
    else {
      const ic = champIcon(scene, 0, 0, 'searra', 300);
      actor = { obj: ic.root, size: (px) => ic.setSize(px * 0.6), play: () => { /* a portrait holds still */ } };
    }
    actor.obj.setDepth(D + 4);
    if (masked) actor.obj.setMask(mask);
  });

  // ---- the tear
  const rakes: Rake[] = [
    { lines: claws(640, 120, 130, 900, 135, 1), p: 0, open: 0 },
    { lines: claws(70, 320, 610, 1150, 130, 40), p: 0, open: 0 },
  ];
  const holes: Hole[] = [];
  rakes.forEach((r, ri) => r.lines.forEach((l, li) => [0.24, 0.72].forEach((u, ui) => {
    holes.push({ x: l.ax + (l.bx - l.ax) * u, y: l.ay + (l.by - l.ay) * u, r: 0, seed: ri * 100 + li * 10 + ui });
  })));
  const fx = { flame: 1, heat: 0 };
  let tearing = true;
  const shapes = (g: Phaser.GameObjects.Graphics, grow: number, t: number) => {
    for (const r of rakes) if (r.p > 0) for (const l of r.lines) g.fillPoints(gash(l, r.p, r.open, grow), true);
    for (const h of holes) if (h.r > 1) g.fillPoints(hole(h, grow, t), true);
  };

  const t0 = scene.time.now;
  const frame = () => {
    const t = (scene.time.now - t0) / 1000;
    if (tearing) {
      const flick = 0.85 + 0.15 * Math.sin(t * 31);
      edge.clear();
      edge.fillStyle(0xef4444, 0.16 * flick);
      shapes(edge, 34, t);
      edge.fillStyle(0xfb923c, 0.95);
      shapes(edge, 11, t);
      edge.fillStyle(0xffe08a, flick);
      shapes(edge, 4, t);
      maskG.clear().fillStyle(0xffffff, 1);
      shapes(maskG, 0, t);
    }
    flames.clear();
    for (let k = 0; k < 13; k++) {
      const x = (k + 0.5) * (W / 13) + Math.sin(t * 2 + k) * 14;
      const h = (130 + 80 * Math.sin(t * 5.3 + k * 1.7) + 50 * rnd(k)) * fx.flame;
      const tip = x + Math.sin(t * 7 + k * 2.3) * 22;
      tongue(flames, x, tip, h, 50, k % 2 ? 0xf97316 : 0xef4444, 0.62);
      tongue(flames, x, x + (tip - x) * 0.6, h * 0.5, 24, 0xffd84d, 0.7);
    }
    embers.clear();
    for (let k = 0; k < 26; k++) {
      const sp = 90 + 160 * rnd(k + 3);
      const y = H - ((t * sp + rnd(k) * H) % H);
      const x = rnd(k + 9) * W + Math.sin(t * 1.6 + k) * 28;
      embers.fillStyle(k % 3 ? 0xff9a3d : 0xffd84d, (0.45 + 0.4 * Math.sin(t * 9 + k * 2)) * (y / H)).fillCircle(x, y, 2 + (k % 4));
    }
    if (actor) {
      actor.obj.setPosition(pose.x, pose.y).setAlpha(pose.a);
      actor.size(pose.s);
    }
    wakeRendering();
  };
  scene.events.on('update', frame);
  scene.events.once('shutdown', () => { scene.events.off('update', frame); maskG.destroy(); });
  frame();

  // ---- 1. two thumps from behind
  const thump = (k: number) => {
    sfx.play(k > 1 ? 'rockBreak' : 'knock');
    cam.shake(k > 1 ? 320 : 220, 0.006 * k);
    const o = { p: 0 };
    scene.tweens.add({
      targets: o, p: 1, duration: 520, ease: 'Cubic.easeOut',
      onUpdate: () => {
        bulge.clear();
        const a = (1 - o.p) * 0.14 * k;
        for (let i = 5; i >= 1; i--) bulge.fillStyle(0xfb923c, a).fillCircle(W / 2, 600, (60 + i * 55) * (0.6 + 0.5 * o.p) * (0.8 + 0.2 * k));
        bulge.lineStyle(8, 0xffd84d, (1 - o.p) * 0.9).strokeCircle(W / 2, 600, 80 + o.p * 330 * k * 0.7);
        if (k > 1) {
          // hairline cracks where the claws are about to come through
          bulge.lineStyle(2, 0xffb347, 0.8 * (1 - o.p * 0.5));
          for (const l of rakes[0].lines) bulge.lineBetween(l.ax + (l.bx - l.ax) * 0.3, l.ay + (l.by - l.ay) * 0.3, l.ax + (l.bx - l.ax) * (0.3 + 0.35 * o.p), l.ay + (l.by - l.ay) * (0.3 + 0.35 * o.p));
        }
      },
    });
  };
  later(350, () => thump(1));
  later(950, () => thump(2));

  // ---- 2. the rakes
  const rake = (r: Rake, ms: number) => {
    sfx.play('swing');
    later(ms * 0.5, () => sfx.play('crit'));
    scene.tweens.add({ targets: r, p: 1, duration: ms, ease: 'Cubic.easeIn' });
    scene.tweens.add({ targets: r, open: 1, duration: ms + 160, ease: 'Back.easeOut' });
    later(ms, () => {
      cam.shake(260, 0.016);
      cam.flash(120, 255, 190, 110);
      // sparks thrown along the cut
      const l = r.lines[1];
      const dx = l.bx - l.ax, dy = l.by - l.ay, len = Math.hypot(dx, dy);
      for (let k = 0; k < 14; k++) {
        const u = Math.random();
        const dot = scene.add.circle(l.ax + dx * u + (Math.random() - 0.5) * 240, l.ay + dy * u, 3 + Math.random() * 5, k % 3 ? 0xfb923c : 0xffd84d).setDepth(D + 6);
        const d = 90 + Math.random() * 220;
        scene.tweens.add({ targets: dot, x: dot.x + (dx / len) * d + (Math.random() - 0.5) * 120, y: dot.y + (dy / len) * d + 60, alpha: 0, scale: 0.3, duration: 450 + Math.random() * 350, ease: 'Cubic.easeOut', onComplete: () => dot.destroy() });
      }
    });
  };
  later(1550, () => { bulge.destroy(); rake(rakes[0], 210); });
  later(2150, () => rake(rakes[1], 190));

  // ---- 3. the screen burns away from the gashes
  later(2480, () => {
    holes.forEach((h, i) => scene.tweens.add({ targets: h, r: 330 + 90 * rnd(h.seed), delay: rnd(h.seed + 5) * 520 + (i % 2) * 120, duration: 1150, ease: 'Sine.easeIn' }));
    for (let k = 0; k < 5; k++) later(k * 230, () => sfx.play('burnTick'));
  });
  later(4250, () => {
    tearing = false;
    masked = false;
    edge.destroy();
    for (const o of [back, flames, embers, shadow]) o.clearMask();
    actor?.obj.clearMask();
  });

  // ---- 4. she swipes, then hurls a fireball into the viewer's face
  later(3900, () => { actor?.play('claw'); sfx.play('swing'); });
  later(4500, () => { actor?.play('hurl'); sfx.play('hitMagic'); });
  const ball = scene.add.graphics().setDepth(D + 6);
  later(4760, () => {
    const o = { r: 14 };
    const bx = pose.x - 40, by = pose.y - 30;
    scene.tweens.add({
      targets: o, r: 1000, duration: 430, ease: 'Cubic.easeIn',
      onUpdate: () => {
        const k = o.r / 1000, x = bx + (W / 2 - bx) * k, y = by + (H / 2 - by) * k;
        ball.clear();
        ball.fillStyle(0xef4444, 0.9).fillCircle(x, y, o.r);
        ball.fillStyle(0xfb923c, 1).fillCircle(x, y, o.r * 0.8);
        ball.fillStyle(0xffd84d, 1).fillCircle(x, y, o.r * 0.58);
        ball.fillStyle(0xfff7e0, 1).fillCircle(x, y, o.r * 0.34);
      },
      onComplete: () => {
        sfx.play('orbital', 0.7);
        cam.shake(420, 0.022);
        cam.flash(380, 255, 225, 170);
        scene.tweens.add({ targets: ball, alpha: 0, duration: 420, ease: 'Cubic.easeOut', onComplete: () => ball.destroy() });
        slam();
      },
    });
  });

  // ---- 5. "Join the inferno!"
  const words: Phaser.GameObjects.Text[] = [];
  const slam = () => {
    voice.say('Join the inferno!', { pitch: 0.85, rate: 0.95, voice: 'female' });
    const put = (s: string, x: number, y: number, size: number, color: string, at: number, big = false) => later(at, () => {
      const t = text(scene, x, y, s, size, color, { fontFamily: FONT_DISPLAY, fontStyle: 'bold', stroke: '#1a0503', strokeThickness: big ? 14 : 10 }).setOrigin(0.5).setDepth(D + 7).setRotation(-0.06);
      t.setShadow(0, 6, '#7c1d0a', 0, true, false);
      t.setScale(big ? 2.6 : 2).setAlpha(0);
      scene.tweens.add({ targets: t, scale: 1, alpha: 1, duration: big ? 260 : 180, ease: 'Cubic.easeIn', onComplete: () => { if (big) { cam.shake(300, 0.014); sfx.play('crit'); } } });
      words.push(t);
    });
    put('JOIN', 250, 955, 76, '#fff1e0', 120);
    put('THE', 470, 942, 76, '#fff1e0', 380);
    put('INFERNO!', W / 2, 1060, 112, '#ffd84d', 640, true);
    later(2050, page);
  };

  // ---- 6. her page: a fight card
  const page = () => {
    for (const t of words) scene.tweens.add({ targets: t, alpha: 0, y: t.y + 40, duration: 260, onComplete: () => t.destroy() });
    const dim = scene.add.rectangle(0, 0, W, H, 0x0c0302, 0).setOrigin(0).setDepth(D + 2.5);
    scene.tweens.add({ targets: dim, fillAlpha: 0.62, duration: 450 });
    scene.tweens.add({ targets: fx, flame: 0.55, duration: 600 });
    scene.tweens.add({ targets: shadow, alpha: 0, duration: 200 });
    scene.tweens.add({ targets: pose, x: 215, y: 525, s: 620, duration: 520, ease: 'Cubic.easeInOut' });

    const z = D + 6;
    const made: { o: Phaser.GameObjects.GameObject & { x: number; alpha: number; setAlpha(a: number): unknown; setDepth(d: number): unknown }; from: number; at: number }[] = [];
    const add = <T extends Phaser.GameObjects.GameObject & { x: number; alpha: number; setAlpha(a: number): unknown; setDepth(d: number): unknown }>(o: T, from: number, at: number, dz = 0): T => {
      o.setDepth(z + dz);
      made.push({ o, from, at });
      return o;
    };

    // the card's backing: a leaning band of fire behind her, and her claw marks through it
    const band = scene.add.graphics();
    slab(band, -40, 300, W + 80, 430, 90, 0x7c1d0a, 0.55);
    slab(band, -40, 300, W + 80, 10, 90, 0xfb923c, 1);
    slab(band, -40 - 2, 720, W + 80, 10, 0, 0xfb923c, 1);
    for (const l of claws(430, 330, 60, 700, 62, 77)) {
      band.fillStyle(0x140403, 0.75).fillPoints(gash(l, 1, 0.75, 0), true);
    }
    add(band, -W, 0, -3.2); // under her (she is at D + 4)

    add(text(scene, W / 2, 62, 'A NEW CHALLENGER BURNS THROUGH', 19, '#ffd84d', { fontStyle: 'bold', letterSpacing: 4 }).setOrigin(0.5), 0, 150);
    const name = text(scene, W / 2 + 14, 158, 'SEARRA', 124, '#fff1e0', { fontFamily: FONT_DISPLAY, fontStyle: 'bold', stroke: '#7c1d0a', strokeThickness: 12 }).setOrigin(0.5).setRotation(-0.06);
    name.setShadow(0, 8, '#1a0503', 0, true, false);
    add(name, W, 220);
    add(text(scene, W / 2 + 40, 252, 'THE HEARTHWYRM', 34, '#fb923c', { fontFamily: FONT_DISPLAY, fontStyle: 'bold', letterSpacing: 3, stroke: '#1a0503', strokeThickness: 6 }).setOrigin(0.5).setRotation(-0.06), -W, 340);

    // stat chips beside her
    const chip = (y: number, label: string, fill: number, ink: string, at: number) => {
      const c = scene.add.container(0, 0);
      const g = scene.add.graphics();
      const t = text(scene, 0, 0, label, 24, ink, { fontStyle: 'bold', letterSpacing: 2 }).setOrigin(0, 0.5);
      const w = t.width + 44, x = W - 34 - w;
      slab(g, x + 5, y - 20, w, 48, 14, 0x140403, 0.8);
      slab(g, x, y - 24, w, 48, 14, fill);
      t.setPosition(x + 28, y);
      c.add([g, t]);
      add(c, W, at);
    };
    chip(372, 'FIGHTER', 0xef4444, '#fff1e0', 480);
    chip(436, 'MAGIC DAMAGE', 0xfb923c, '#2a0a04', 560);
    chip(500, 'CLAWS · FIRE', 0xffd84d, '#2a0a04', 640);
    add(text(scene, W - 34, 548, 'The longer the fight lasts,\nthe more of the floor burns.', 21, '#fde6c8', { align: 'right', fontStyle: 'bold', stroke: '#1a0503', strokeThickness: 5, lineSpacing: 4 }).setOrigin(1, 0), W, 720);

    // the two things to know about her
    const callout = (y: number, title: string, body: string, accent: number, at: number, from: number) => {
      const c = scene.add.container(0, 0);
      const g = scene.add.graphics();
      slab(g, 34, y, W - 84, 108, 16, 0x140403, 0.9);
      slab(g, 34, y, 10, 108, 16, accent);
      // three small claw ticks at the far end
      for (let k = 0; k < 3; k++) slab(g, W - 96 + k * 14, y + 14, 5, 26, 8, accent, 0.9);
      c.add([
        g,
        text(scene, 72, y + 12, title, 25, '#ffd84d', { fontFamily: FONT_DISPLAY, fontStyle: 'bold', letterSpacing: 2 }),
        text(scene, 68, y + 48, body, 19, '#f3e9dc', { wordWrap: { width: W - 180 }, lineSpacing: 3 }),
      ]);
      add(c, from, at);
    };
    callout(752, 'SCORCHED EARTH', 'Her skills set the ground on fire for the whole fight. You burn in it. She heals in it.', 0xfb923c, 820, -W);
    callout(872, 'DRAGONBORN', 'She runs you down, pins you, and becomes a dragon for 10 seconds.', 0xef4444, 940, W);

    add(text(scene, W / 2, 1014, 'She fights you now, against your final board.', 23, '#fff1e0', { fontStyle: 'bold', stroke: '#1a0503', strokeThickness: 5 }).setOrigin(0.5), 0, 1120);
    add(text(scene, W / 2, 1050, 'Win or lose, she joins your champions.', 20, '#fdba74', { stroke: '#1a0503', strokeThickness: 4 }).setOrigin(0.5), 0, 1200);
    const go = add(button(scene, W / 2, 1150, 470, 100, '🔥 Face Searra', onFight, { size: 36, fill: 0x9a3412 }), 0, 1350);
    later(1750, () => { if (go.scene) scene.tweens.add({ targets: go, scale: 1.04, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }); });

    for (const m of made) {
      const x = m.o.x;
      m.o.setAlpha(0);
      m.o.x = x + m.from;
      scene.tweens.add({ targets: m.o, x, alpha: 1, delay: m.at, duration: m.from ? 360 : 300, ease: m.from ? 'Back.easeOut' : 'Sine.easeOut', onStart: () => { if (m.from) sfx.play('swing', 1.3, 0.4); } });
    }
    later(900, () => actor?.play('claw'));
  };
}

const v: IntroVariant = {
  name: 'Clawed Open',
  blurb: 'Two thumps from behind the results, claws tear the screen open, it burns away, and she hurls a fireball at you. Fight-card page.',
  play,
};
export default v;
