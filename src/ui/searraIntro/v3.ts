/**
 * Searra's arrival, prototype 3: "The Hearth Wakes". The quiet one. The lights go out, one ember lands and smoulders,
 * two eyes open in the dark, a breath of fire shows the dragon, and then the fire settles into a hearth with Searra
 * standing in front of it. Her page stays lit by that hearth.
 */
import type Phaser from 'phaser';
import type { IntroVariant } from './types';
import { searraModel, type LiveModel } from './model3d';
import { champIcon } from '../championView';
import { FONT_DISPLAY, H, W, button, text } from '../theme';
import { sfx, voice } from '../../audio/sfx';

const LINE = 'The hearth is warm. For now.';
const rnd = (k: number) => { const s = Math.sin(k * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/** Hand-drawn flames in the game's chunky style: a row of flickering tongues, red outside, yellow at the heart. */
function fire(g: Phaser.GameObjects.Graphics, cx: number, baseY: number, width: number, height: number, t: number, power: number, n = 9) {
  const layers: [number, number, number][] = [[0xb91c1c, 1, 0.75], [0xef4444, 0.82, 0.8], [0xfb923c, 0.6, 0.9], [0xffd84d, 0.36, 0.95]];
  for (const [col, size, alpha] of layers) {
    g.fillStyle(col, alpha * power);
    for (let k = 0; k < n; k++) {
      const u = n > 1 ? k / (n - 1) - 0.5 : 0; // -0.5 .. 0.5 across the row
      const arch = 1 - u * u * 2.6;             // tallest in the middle
      const flick = 0.72 + 0.28 * Math.sin(t * (5.5 + rnd(k) * 4) + k * 2.1) * Math.sin(t * 2.3 + k);
      const h = height * arch * flick * size * power;
      const w = (width / n) * 1.25 * size;
      const x = cx + u * width * (0.55 + 0.45 * size) + Math.sin(t * 2.8 + k * 1.3) * 5;
      const lean = Math.sin(t * 3.4 + k * 0.9) * w * 0.45;
      g.fillTriangle(x - w, baseY, x + w, baseY, x + lean, baseY - h);
      g.fillEllipse(x, baseY, w * 2, w * 0.7);
    }
  }
}

/** Soft light, painted once: a round glow and the screen's warm edges. */
function textures(scene: Phaser.Scene) {
  if (!scene.textures.exists('searra-v3-glow')) {
    const t = scene.textures.createCanvas('searra-v3-glow', 256, 256)!;
    const g = t.context.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,0.55)'); g.addColorStop(0.6, 'rgba(255,255,255,0.14)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    t.context.fillStyle = g; t.context.fillRect(0, 0, 256, 256); t.refresh();
  }
  if (!scene.textures.exists('searra-v3-vig')) {
    const w = W / 4, h = H / 4, t = scene.textures.createCanvas('searra-v3-vig', w, h)!, c = t.context;
    const g = c.createRadialGradient(w / 2, h * 0.42, h * 0.2, w / 2, h * 0.42, h * 0.72);
    g.addColorStop(0, 'rgba(251,122,44,0)'); g.addColorStop(0.55, 'rgba(251,122,44,0.16)'); g.addColorStop(1, 'rgba(239,68,68,0.6)');
    c.fillStyle = g; c.fillRect(0, 0, w, h); t.refresh();
  }
}

const v: IntroVariant = {
  name: 'The Hearth Wakes',
  blurb: 'Lights out. One ember lands, eyes open in the dark, a breath of fire shows the dragon, then Searra by her hearth.',
  play({ scene, layer, onFight }) {
    const add = <T extends Phaser.GameObjects.GameObject>(o: T): T => { layer.add(o); return o; };
    const after = (ms: number, fn: () => void) => scene.time.delayedCall(ms, fn);
    const CX = W / 2, EMBER_Y = 800, EYE_Y = 400, HEARTH_Y = 500;

    add(scene.add.rectangle(0, 0, W, H, 0x000000, 0.001).setOrigin(0).setInteractive());
    // Lights out: the results cool to a blue-black.
    const dark = add(scene.add.rectangle(0, 0, W, H, 0x04060d, 0).setOrigin(0));
    scene.tweens.add({ targets: dark, fillAlpha: 0.96, duration: 1100, ease: 'Sine.easeIn' });

    // Layers, back to front.
    textures(scene);
    const glow = (tint: number) => add(scene.add.image(0, 0, 'searra-v3-glow').setTint(tint).setAlpha(0).setBlendMode('ADD'));
    const breathGlow = glow(0xfb7a2c), hearthGlow = glow(0xf97316), hearthRed = glow(0xef4444);
    const glowG = add(scene.add.graphics());   // hearth floor
    const back = add(scene.add.container(0, 0)); // dragon
    const fireG = add(scene.add.graphics());
    const front = add(scene.add.container(0, 0)); // Searra
    const fxG = add(scene.add.graphics());     // ember, shimmer, sparks
    const emberGlow = glow(0xfb923c);
    const vigG = add(scene.add.image(0, 0, 'searra-v3-vig').setOrigin(0).setDisplaySize(W, H).setAlpha(0)); // warm edges
    const eyes = add(scene.add.container(CX, EYE_Y));
    const flash = add(scene.add.rectangle(0, 0, W, H, 0xffb45e, 0).setOrigin(0));
    const page = add(scene.add.container(0, 0));

    // What the frame loop reads.
    const s = { ember: 0, ex: W * 0.66, ey: -30, landed: 0, warm: 0, breath: 0, hearth: 0, baseY: H + 60 };

    // The eyes: two amber almonds with slit pupils, tilted in toward the snout.
    const eye = { open: 0 };
    const eyeG = [-1, 1].map((side) => {
      const g = scene.add.graphics();
      g.setPosition(side * 118, 0).setRotation(side * 0.2);
      eyes.add([scene.add.image(side * 118, 0, 'searra-v3-glow').setTint(0xfb923c).setBlendMode('ADD').setDisplaySize(420, 300).setName('glow'), g]);
      return g;
    });
    const drawEyes = (t: number) => {
      const o = eye.open, w = 150, h = 62 * o;
      for (const g of eyeG) {
        g.clear();
        if (o <= 0.01) continue;
        g.fillStyle(0xb45309, 1).fillEllipse(0, 0, w, h);
        g.fillStyle(0xfbbf24, 1).fillEllipse(0, 0, w * 0.86, h * 0.82);
        g.fillStyle(0xfff1a8, 0.9).fillEllipse(0, 0, w * 0.4, h * 0.7);
        const pw = 13 + Math.sin(t * 2.2) * 3;
        g.fillStyle(0x0a0503, 1).fillEllipse(0, 0, pw, h * 0.92);
        g.fillStyle(0xffffff, 0.75 * o).fillCircle(-w * 0.16, -h * 0.2, 5);
      }
    };

    // One loop draws everything that flickers.
    const t0 = scene.time.now;
    scene.tweens.addCounter({
      from: 0, to: 1, duration: 60000, repeat: -1,
      onUpdate: () => {
        if (!fxG.scene) return;
        const t = (scene.time.now - t0) / 1000;
        fxG.clear(); glowG.clear(); fireG.clear();
        if (s.ember <= 0.01) emberGlow.setAlpha(0);
        breathGlow.setAlpha(0.8 * s.breath); hearthGlow.setAlpha(0); hearthRed.setAlpha(0);
        // the ember
        if (s.ember > 0.01) {
          const pulse = 0.7 + 0.3 * Math.sin(t * 7) * Math.sin(t * 2.3);
          const grow = 1 + s.landed * 1.6;
          emberGlow.setPosition(s.ex, s.ey).setDisplaySize(190 * grow, 190 * grow).setAlpha(0.55 * s.ember * pulse);
          fxG.fillStyle(0xef4444, 0.9 * s.ember).fillCircle(s.ex, s.ey, 7);
          fxG.fillStyle(0xffd84d, s.ember * pulse).fillCircle(s.ex, s.ey, 4);
          if (s.landed > 0) {
            // heat shimmer: thin wavering threads rising off it
            for (let k = 0; k < 5; k++) {
              const x0 = s.ex + (k - 2) * 34;
              fxG.lineStyle(2, 0xfdba74, 0.1 * s.landed * s.ember);
              fxG.beginPath();
              for (let j = 0; j <= 10; j++) {
                const y = s.ey - 14 - j * 26, x = x0 + Math.sin(t * 3.2 + j * 0.8 + k * 1.7) * (5 + j * 1.6);
                if (j) fxG.lineTo(x, y); else fxG.moveTo(x, y);
              }
              fxG.strokePath();
            }
            // and a few sparks
            for (let k = 0; k < 6; k++) {
              const p = (t * (0.25 + rnd(k) * 0.2) + rnd(k + 9)) % 1;
              fxG.fillStyle(0xffd84d, (1 - p) * 0.8 * s.landed * s.ember).fillCircle(s.ex + (rnd(k + 2) - 0.5) * 90 + Math.sin(t * 2 + k) * 12, s.ey - p * 230, 2.2);
            }
          }
        }
        // the breath, then the hearth it settles into
        if (s.breath > 0.01) {
          breathGlow.setPosition(CX, s.baseY - 300).setDisplaySize(W * 2.2, 1900);
          fire(fireG, CX, s.baseY, W * 1.25, 1050, t, s.breath, 11);
        }
        if (s.hearth > 0.01) {
          const flick = 0.92 + 0.08 * Math.sin(t * 9) * Math.sin(t * 3.7);
          hearthRed.setPosition(CX, HEARTH_Y - 80).setDisplaySize(1250, 1150).setAlpha(0.5 * s.hearth * flick);
          hearthGlow.setPosition(CX, HEARTH_Y - 70).setDisplaySize(640, 600).setAlpha(0.75 * s.hearth * flick);
          glowG.fillStyle(0x1a0a06, 0.9 * s.hearth).fillEllipse(CX, HEARTH_Y + 12, 330, 46);
          glowG.fillStyle(0xfb923c, 0.2 * s.hearth * flick).fillEllipse(CX, HEARTH_Y + 10, 270, 30);
          fire(fireG, CX, HEARTH_Y + 10, 250, 330, t, s.hearth, 7);
          for (let k = 0; k < 9; k++) {
            const p = (t * (0.16 + rnd(k) * 0.14) + rnd(k + 5)) % 1;
            fxG.fillStyle(k % 2 ? 0xffd84d : 0xfb923c, (1 - p) * 0.75 * s.hearth).fillCircle(CX + (rnd(k + 1) - 0.5) * 380 + Math.sin(t * 1.6 + k) * 20, HEARTH_Y - p * 520, 2 + (k % 3));
          }
        }
        drawEyes(t);
        for (const o of eyes.list) if (o.name === 'glow') (o as Phaser.GameObjects.Image).setAlpha(0.5 * eye.open);
      },
    });

    // 1. The ember drifts down and lands.
    after(700, () => {
      s.ember = 1;
      scene.tweens.add({ targets: s, ey: EMBER_Y, duration: 1900, ease: 'Sine.easeIn' });
      scene.tweens.add({ targets: s, ex: CX, duration: 1900, ease: 'Sine.easeInOut' });
    });
    after(2600, () => {
      sfx.play('burnTick');
      scene.tweens.add({ targets: s, landed: 1, duration: 1400, ease: 'Sine.easeOut' });
      scene.tweens.add({ targets: vigG, alpha: 0.7, duration: 1800, ease: 'Sine.easeInOut' });
    });
    after(3300, () => sfx.play('burnTick', 0.6));

    // 2. Eyes open, look, blink.
    after(3500, () => {
      sfx.play('doomReveal', 0.7);
      scene.tweens.add({ targets: eye, open: 1, duration: 650, ease: 'Cubic.easeOut' });
      scene.tweens.add({ targets: eyes, y: EYE_Y - 10, duration: 1800, yoyo: true, ease: 'Sine.easeInOut' });
    });
    after(4500, () => scene.tweens.add({ targets: eye, open: 0.04, duration: 90, yoyo: true, hold: 60 }));

    // The models load while the dark holds.
    let dragon: LiveModel | null = null, human: LiveModel | null = null;
    let dragonImg: Phaser.GameObjects.Image | Phaser.GameObjects.Container | null = null;
    let humanImg: Phaser.GameObjects.Image | Phaser.GameObjects.Container | null = null;
    void searraModel(scene, 'dragon', 700).then((m) => {
      if (!back.scene) return void m?.destroy();
      dragon = m;
      // the picture has room around her for the wings and tail: drawn large, she fills the top of the screen
      if (m) { m.yaw = -0.5; dragonImg = m.image; m.image.setScale(m.image.scale * 1.9); }
      else { const ic = champIcon(scene, 0, 0, 'searra', 420); ic.setArt('searra_dragon'); dragonImg = ic.root; }
      dragonImg.setPosition(CX, 400).setAlpha(0);
      back.add(dragonImg);
    });
    void searraModel(scene, 'human', 460).then((m) => {
      if (!front.scene) return void m?.destroy();
      human = m;
      if (m) { m.yaw = -0.5; humanImg = m.image; }
      else humanImg = champIcon(scene, 0, 0, 'searra', 250).root;
      humanImg.setPosition(CX, HEARTH_Y - 120).setAlpha(0);
      front.add(humanImg);
    });

    // 3. The breath: fire climbs from below and shows what the eyes belong to.
    after(5200, () => {
      sfx.play('orbital', 0.5);
      scene.tweens.add({ targets: s, breath: 1, duration: 420, ease: 'Cubic.easeOut' });
      scene.tweens.add({ targets: s, ember: 0, duration: 300 });
      scene.tweens.add({ targets: eye, open: 0, duration: 260, delay: 120 });
      scene.tweens.add({ targets: flash, fillAlpha: { from: 0.5, to: 0 }, duration: 700, ease: 'Cubic.easeOut' });
      scene.tweens.add({ targets: vigG, alpha: 1, duration: 500 });
      if (dragonImg) {
        dragonImg.setScale(dragonImg.scale * 0.92);
        scene.tweens.add({ targets: dragonImg, alpha: 1, duration: 350 });
        scene.tweens.add({ targets: dragonImg, scale: dragonImg.scale / 0.92 * 1.06, duration: 1900, ease: 'Sine.easeOut' });
      }
    });
    after(5650, () => {
      dragon?.play('roar');
      sfx.play('crit', 0.8);
      scene.cameras.main.shake(700, 0.012);
    });
    after(6100, () => dragon?.play('roar'));

    // 4. The fire curls down into a hearth, and she is standing in front of it.
    after(6900, () => {
      scene.tweens.add({ targets: s, breath: 0, baseY: H + 260, duration: 900, ease: 'Sine.easeIn' });
      scene.tweens.add({ targets: s, hearth: 1, duration: 1100, delay: 250, ease: 'Sine.easeOut' });
      scene.tweens.add({ targets: vigG, alpha: 0.6, duration: 900 });
      if (dragonImg) scene.tweens.add({ targets: dragonImg, alpha: 0, y: 370, duration: 700, ease: 'Sine.easeIn', onComplete: () => { dragon?.destroy(); dragon = null; } });
      if (humanImg) {
        const y = humanImg.y;
        humanImg.setY(y + 26);
        scene.tweens.add({ targets: humanImg, alpha: 1, y, duration: 800, delay: 550, ease: 'Cubic.easeOut' });
      }
    });

    // 5. Her line, word by word.
    const QY = 650;
    const words = LINE.split(' ');
    const shown: Phaser.GameObjects.Text[] = [];
    const at = [0, 230, 470, 760, 1500, 1760];
    after(8100, () => {
      voice.say(LINE, { pitch: 0.85, rate: 0.95, voice: 'female' });
      human?.play('hurl');
      const made = words.map((w) => text(scene, 0, QY, w, 34, '#ffe8c2', { fontStyle: 'italic', stroke: '#1a0a06', strokeThickness: 6 }).setOrigin(0, 0.5).setAlpha(0));
      const gap = 11, total = made.reduce((n, m) => n + m.width, 0) + gap * (made.length - 1);
      let x = CX - total / 2;
      made.forEach((m, k) => {
        m.setX(x); x += m.width + gap;
        page.add(m); shown.push(m);
        if (k >= 4) m.setColor('#fb923c');
        scene.tweens.add({ targets: m, alpha: 1, y: { from: QY + 8, to: QY }, duration: 260, delay: at[k] ?? k * 250, ease: 'Cubic.easeOut' });
      });
    });

    // 6. Her page, lit by the hearth.
    after(10400, () => {
      const items: Phaser.GameObjects.GameObject[] = [];
      const put = <T extends Phaser.GameObjects.GameObject>(o: T): T => { items.push(o); page.add(o); return o; };
      // the quote shrinks back into a caption
      shown.forEach((m) => scene.tweens.add({ targets: m, alpha: 0.75, duration: 400 }));
      put(text(scene, CX, 728, 'SEARRA', 84, '#ffd9a0', { fontFamily: FONT_DISPLAY, fontStyle: 'bold', stroke: '#2a0d06', strokeThickness: 8, letterSpacing: 6 }).setOrigin(0.5));
      put(text(scene, CX, 790, 'T H E   H E A R T H W Y R M', 22, '#fb923c', { fontStyle: 'bold' }).setOrigin(0.5));
      const rule = scene.add.graphics();
      rule.lineStyle(1.5, 0xfb923c, 0.45).lineBetween(CX - 170, 826, CX - 16, 826).lineBetween(CX + 16, 826, CX + 170, 826);
      rule.fillStyle(0xffd84d, 0.9).fillCircle(CX, 826, 4);
      put(rule);
      const hook = (y: number, icon: string, head: string, body: string) => {
        const card = scene.add.graphics();
        card.fillStyle(0x1c0d09, 0.82).fillRoundedRect(70, y, W - 140, 84, 16);
        card.lineStyle(1.5, 0xfb923c, 0.3).strokeRoundedRect(70, y, W - 140, 84, 16);
        put(card);
        put(text(scene, 112, y + 42, icon, 34).setOrigin(0.5));
        put(text(scene, 152, y + 27, head, 22, '#ffd9a0', { fontStyle: 'bold' }).setOrigin(0, 0.5));
        put(text(scene, 152, y + 57, body, 19, '#d9c2b0').setOrigin(0, 0.5));
      };
      hook(850, '🔥', 'Scorched Earth', 'Her fire stays on the floor. It burns you and heals her.');
      hook(946, '🐉', 'Dragonborn', 'Keep her waiting and she stops being small.');
      put(text(scene, CX, 1064, 'She fights you now, against your final board.', 23, '#f1e3d3', { fontStyle: 'bold' }).setOrigin(0.5));
      put(text(scene, CX, 1094, 'Win or lose, she joins your champions after the fight.', 19, '#b39a8a').setOrigin(0.5));
      put(button(scene, CX, 1180, 440, 92, '🔥 Face Searra', onFight, { size: 34, fill: 0x9a3412 }));
      items.forEach((o, k) => {
        const g = o as unknown as Phaser.GameObjects.Components.Alpha & Phaser.GameObjects.GameObject;
        g.setAlpha(0);
        scene.tweens.add({ targets: g, alpha: 1, duration: 450, delay: Math.min(k, 12) * 55, ease: 'Sine.easeOut' });
      });
      sfx.play('unlock', 0.5);
    });
  },
};
export default v;
