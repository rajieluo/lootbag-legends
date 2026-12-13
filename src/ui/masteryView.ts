/**
 * Champion mastery pieces (Roger, Dec 12): the small level crest on roster portraits, the XP bar on the hero card
 * and the run end strip with its fill animation. Numbers come from game/mastery.ts.
 */
import Phaser from 'phaser';
import { INK, text } from './theme';
import { MAX_LEVEL, levelOf, rewardsBetween, type MasteryGain, type MasteryLevel } from '../game/mastery';
import { wakeRendering } from './frameRate';

/** Crest fill and outline: violet below 5, silver-blue 5-9, gold at 10. */
export function crestColors(level: number): [number, number] {
  if (level >= MAX_LEVEL) return [0xb7791f, 0xfde68a];
  if (level >= 5) return [0x475d84, 0xcbd5e1];
  return [0x3b2f6e, 0xa092dc];
}

/** "4", or "10★2" past level 10. */
export const levelLabel = (m: MasteryLevel) => (m.stars ? `${m.level}★${m.stars}` : String(m.level));

/** A small round crest with the level number, for a roster portrait's lower right. */
export function masteryCrest(scene: Phaser.Scene, x: number, y: number, m: MasteryLevel, r = 15): Phaser.GameObjects.Container {
  const [fill, line] = crestColors(m.level);
  const g = scene.add.graphics();
  g.fillStyle(fill, 1).fillCircle(0, 0, r);
  g.lineStyle(2, line, 1).strokeCircle(0, 0, r);
  // Level only: stars past 10 show on the hero card, the crest just turns gold.
  const label = String(m.level);
  const t = text(scene, 0, 0, label, label.length > 1 ? Math.round(r * 0.9) : Math.round(r * 1.05), '#ffffff', { fontStyle: 'bold' }).setOrigin(0.5);
  return scene.add.container(x, y, [g, t]).setDepth(6);
}

/** Draws an XP bar (track + fill) into `g`. */
export function drawBar(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, frac: number, color = 0xe8c170) {
  g.clear();
  g.fillStyle(0x0d0a1f, 1).fillRoundedRect(x, y, w, h, h / 2);
  g.lineStyle(1.5, 0x5a4f96, 1).strokeRoundedRect(x, y, w, h, h / 2);
  const fw = Math.max(0, Math.min(1, frac)) * w;
  if (fw >= 2) g.fillStyle(color, 1).fillRoundedRect(x, y, Math.max(fw, h), h, h / 2);
}

/** XP line under a bar: "120 / 300 XP" or "★ 120 / 600 XP" past level 10. */
export const xpLine = (m: MasteryLevel) => `${m.stars || m.level >= MAX_LEVEL ? '★ ' : ''}${m.into} / ${m.span} XP`;

/**
 * Run end strip: "MASTERY 4", a bar that fills from before to after (wrapping on each level up), "+125 XP",
 * and a gold line naming what a level up paid. Returns the strip's container.
 */
export function masteryStrip(scene: Phaser.Scene, x: number, y: number, w: number, gain: MasteryGain): Phaser.GameObjects.Container {
  // Above the round list, so the level-up banner can sit over it.
  const root = scene.add.container(0, 0).setDepth(40);
  const lvT = text(scene, x, y, `MASTERY ${levelLabel(gain.before)}`, 18, INK.gold, { fontStyle: 'bold', letterSpacing: 1.5 }).setOrigin(0, 0.5);
  const xpT = text(scene, x + w, y, `+${gain.xp} XP`, 20, INK.good, { fontStyle: 'bold' }).setOrigin(1, 0.5);
  const bx = x + 150, bw = w - 150 - xpT.width - 16, bh = 14;
  const bar = scene.add.graphics();
  root.add([lvT, xpT, bar]);
  const shown = { total: gain.before.total };
  const paint = () => {
    const m = levelOf(Math.round(shown.total));
    drawBar(bar, bx, y - bh / 2, bw, bh, m.into / m.span);
    lvT.setText(`MASTERY ${levelLabel(m)}`);
    return m;
  };
  paint();
  const ups = rewardsBetween(gain.championId, gain.before, gain.after);
  let lastStep = gain.before.level + gain.before.stars;
  scene.tweens.addCounter({
    from: gain.before.total, to: gain.after.total, duration: 900 + 500 * ups.length, delay: 450, ease: 'Sine.easeInOut',
    onUpdate: (tw) => {
      shown.total = tw.getValue() ?? gain.after.total;
      const m = paint();
      if (m.level + m.stars > lastStep) {
        lastStep = m.level + m.stars;
        scene.tweens.add({ targets: lvT, scale: { from: 1.35, to: 1 }, duration: 320, ease: 'Back.easeOut' });
      }
      wakeRendering();
    },
  });
  if (ups.length) {
    // Level up: a gold banner drops in over the round list once the bar has filled, then stays until tapped.
    const dust = ups.reduce((n, u) => n + u.reward.stardust, 0);
    const named = ups.map((u) => u.reward.label).filter(Boolean);
    const head = gain.after.level === gain.before.level ? `★ Star ${gain.after.stars}!` : `Mastery ${gain.after.level}!`;
    const t1 = text(scene, 0, -16, head, 26, '#2a1c05', { fontStyle: 'bold' }).setOrigin(0.5);
    const t2 = text(scene, 0, 18, [...named, `+${dust} Stardust`].join(' · '), 19, '#2a1c05', { fontStyle: 'bold', align: 'center', wordWrap: { width: w - 60 } }).setOrigin(0.5);
    const bw2 = Math.max(t1.width, t2.width) + 60, bh2 = 92;
    const bg = scene.add.graphics();
    bg.fillStyle(0xe8c170, 1).fillRoundedRect(-bw2 / 2, -bh2 / 2, bw2, bh2, 18);
    bg.lineStyle(3, 0xfde68a, 1).strokeRoundedRect(-bw2 / 2, -bh2 / 2, bw2, bh2, 18);
    const banner = scene.add.container(x + w / 2, y + 150, [bg, t1, t2]).setAlpha(0).setScale(0.6);
    banner.setSize(bw2, bh2).setInteractive({ useHandCursor: true }).on('pointerup', () => banner.destroy());
    root.add(banner);
    scene.tweens.add({ targets: banner, alpha: 1, scale: 1, delay: 450 + 900 + 500 * ups.length - 150, duration: 380, ease: 'Back.easeOut', onUpdate: () => wakeRendering() });
  }
  return root;
}
