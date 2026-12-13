import Phaser from 'phaser';
import type { CosmeticDef } from '../data/cosmetics';
import { paintedTexture, rgba } from './paint';

/**
 * How cosmetics look (Roger, Dec 12). Frames and trails are drawn from a catalog entry's style + colours, so a
 * new one (a mastery reward, say) needs no new art.
 */

/** Frame textures are this many px square; the portrait hole in the middle is FRAME_HOLE px across. */
const FRAME_PX = 256;
const FRAME_HOLE = 196;

function framePaint(def: CosmeticDef) {
  const c1 = def.color ?? 0xe8c170, c2 = def.color2 ?? 0x8a6420;
  const m = FRAME_PX / 2, inner = FRAME_HOLE / 2;
  return (ctx: CanvasRenderingContext2D) => {
    const band = (r0: number, r1: number, fill: string | CanvasGradient) => {
      ctx.beginPath();
      ctx.arc(m, m, r1, 0, Math.PI * 2);
      ctx.arc(m, m, r0, 0, Math.PI * 2, true);
      ctx.fillStyle = fill;
      ctx.fill();
    };
    const grad = (a: string, b: string) => {
      const g = ctx.createLinearGradient(0, 0, FRAME_PX, FRAME_PX);
      g.addColorStop(0, a);
      g.addColorStop(1, b);
      return g;
    };
    switch (def.style) {
      case 'runes': {
        const glow = ctx.createRadialGradient(m, m, inner, m, m, m);
        glow.addColorStop(0, rgba(c1, 0.45));
        glow.addColorStop(1, rgba(c1, 0));
        band(inner, m, glow);
        band(inner - 1, inner + 9, grad(rgba(c2), rgba(c1)));
        ctx.strokeStyle = rgba(c1, 0.9);
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        // Eight little rune marks around the band.
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          ctx.save();
          ctx.translate(m + Math.cos(a) * (inner + 18), m + Math.sin(a) * (inner + 18));
          ctx.rotate(a + Math.PI / 2);
          ctx.beginPath();
          const k = i % 4;
          ctx.moveTo(0, -7); ctx.lineTo(0, 7);
          if (k === 0) { ctx.moveTo(0, -7); ctx.lineTo(6, -2); ctx.moveTo(0, -1); ctx.lineTo(6, 4); }
          if (k === 1) { ctx.moveTo(-5, -4); ctx.lineTo(5, 4); }
          if (k === 2) { ctx.moveTo(0, -7); ctx.lineTo(-6, -1); ctx.lineTo(0, 5); }
          if (k === 3) { ctx.moveTo(-6, 0); ctx.lineTo(6, 0); }
          ctx.stroke();
          ctx.restore();
        }
        break;
      }
      case 'thorns': {
        band(inner - 1, inner + 8, grad(rgba(c1), rgba(0x1f3d1d)));
        ctx.fillStyle = rgba(c1);
        for (let i = 0; i < 18; i++) {
          const a = (i / 18) * Math.PI * 2;
          const tip = inner + 22, base = inner + 6;
          ctx.beginPath();
          ctx.moveTo(m + Math.cos(a - 0.08) * base, m + Math.sin(a - 0.08) * base);
          ctx.lineTo(m + Math.cos(a + 0.05) * tip, m + Math.sin(a + 0.05) * tip);
          ctx.lineTo(m + Math.cos(a + 0.12) * base, m + Math.sin(a + 0.12) * base);
          ctx.fill();
        }
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
          const x = m + Math.cos(a) * (inner + 6), y = m + Math.sin(a) * (inner + 6);
          ctx.fillStyle = rgba(c2);
          for (let p = 0; p < 5; p++) {
            const pa = (p / 5) * Math.PI * 2;
            ctx.beginPath();
            ctx.arc(x + Math.cos(pa) * 6, y + Math.sin(pa) * 6, 5.5, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = '#fde68a';
          ctx.beginPath();
          ctx.arc(x, y, 4, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case 'scales': {
        band(inner - 1, inner + 24, rgba(c1));
        // Two rows of overlapping scales.
        for (const [rr, n, off] of [[inner + 19, 22, 0], [inner + 9, 22, 0.5]] as const) {
          for (let i = 0; i < n; i++) {
            const a = ((i + off) / n) * Math.PI * 2;
            const x = m + Math.cos(a) * rr, y = m + Math.sin(a) * rr;
            const g = ctx.createRadialGradient(x, y, 1, x, y, 10);
            g.addColorStop(0, rgba(c2));
            g.addColorStop(1, rgba(c1));
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(x, y, 9, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = 'rgba(40,10,5,0.55)';
            ctx.lineWidth = 1.5;
            ctx.stroke();
          }
        }
        band(inner - 1, inner + 3, rgba(c2));
        break;
      }
      default: { // 'ring'
        band(inner - 1, inner + 14, grad(rgba(c1), rgba(c2)));
        band(inner + 3, inner + 6, rgba(0xffffff, 0.35));
        ctx.strokeStyle = rgba(c2);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(m, m, inner + 14, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  };
}

/**
 * A frame around a round portrait centred on (x, y) whose picture is `d` px across. With `spin`, runic frames turn slowly.
 * Returns the image (or null for no frame); add it to a container yourself if the portrait lives in one.
 */
export function frameImage(scene: Phaser.Scene, x: number, y: number, d: number, def: CosmeticDef | undefined, spin = false): Phaser.GameObjects.Image | null {
  if (!def || def.type !== 'frame') return null;
  const key = paintedTexture(scene, `frame:${def.id}`, FRAME_PX, FRAME_PX, framePaint(def));
  const img = scene.add.image(x, y, key);
  sizeFrame(img, d);
  // Only where the screen is animating anyway (fights): an endless tween would keep still screens awake.
  if (spin && def.style === 'runes') scene.tweens.add({ targets: img, angle: 360, duration: 24000, repeat: -1 });
  return img;
}

/** Resizes a frame from frameImage() for a portrait `d` px across. */
export function sizeFrame(img: Phaser.GameObjects.Image, d: number) {
  const s = (d * FRAME_PX) / FRAME_HOLE;
  img.setDisplaySize(s, s);
}

// ---------------------------------------------------------------------------------------------------------
// Trails

function particleTex(scene: Phaser.Scene, def: CosmeticDef): string {
  const key = `trail:${def.style}`;
  return paintedTexture(scene, key, 32, 32, (ctx) => {
    ctx.fillStyle = '#ffffff';
    switch (def.style) {
      case 'mist': {
        const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
        g.addColorStop(0, 'rgba(255,255,255,0.8)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 32, 32);
        break;
      }
      case 'petals':
        ctx.beginPath();
        ctx.ellipse(16, 16, 12, 6, 0.6, 0, Math.PI * 2);
        ctx.fill();
        break;
      case 'stars':
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 4 : 15;
          ctx.lineTo(16 + Math.cos(a) * r, 16 + Math.sin(a) * r);
        }
        ctx.fill();
        break;
      default: { // sparks
        const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 9);
        g.addColorStop(0, 'rgba(255,255,255,1)');
        g.addColorStop(0.5, 'rgba(255,255,255,0.8)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 32, 32);
      }
    }
  });
}

export interface Trail {
  /** Call every frame with the token's screen position and radius. */
  update(x: number, y: number, r: number): void;
  setVisible(on: boolean): void;
  destroy(): void;
}

/** A trail behind a moving token. Drawn below the tokens (`depth`). Emits only while the token moves. */
export function makeTrail(scene: Phaser.Scene, def: CosmeticDef | undefined, depth = 9.4): Trail | null {
  if (!def || def.type !== 'trail') return null;
  const c1 = def.color ?? 0xffffff, c2 = def.color2 ?? c1;
  let lastX = NaN, lastY = NaN;

  if (def.style === 'ribbon') {
    // A soft ribbon through the last positions, fading toward the tail.
    const g = scene.add.graphics().setDepth(depth);
    const pts: { x: number; y: number }[] = [];
    return {
      update(x, y, r) {
        const last = pts[pts.length - 1];
        if (!last || Math.hypot(x - last.x, y - last.y) > 3) pts.push({ x, y });
        else if (pts.length > 1) pts.shift(); // standing still: the tail catches up
        if (pts.length > 26) pts.shift();
        g.clear();
        for (let i = 1; i < pts.length; i++) {
          const t = i / pts.length;
          g.lineStyle(r * 0.9 * t, c1, 0.5 * t).lineBetween(pts[i - 1].x, pts[i - 1].y, pts[i].x, pts[i].y);
          g.lineStyle(Math.max(1, r * 0.2 * t), c2 === c1 ? 0xffffff : 0xd8c8ff, 0.5 * t).lineBetween(pts[i - 1].x, pts[i - 1].y, pts[i].x, pts[i].y);
        }
      },
      setVisible: (on) => void g.setVisible(on),
      destroy: () => g.destroy(),
    };
  }

  const cfg: Phaser.Types.GameObjects.Particles.ParticleEmitterConfig = {
    lifespan: { min: 380, max: 650 },
    speed: { min: 4, max: 26 },
    scale: { start: 0.8, end: 0.1 },
    alpha: { start: 0.9, end: 0 },
    tint: [c1, c2],
    frequency: 28,
    blendMode: Phaser.BlendModes.ADD,
  };
  if (def.style === 'mist') Object.assign(cfg, { lifespan: { min: 600, max: 900 }, scale: { start: 0.9, end: 2.2 }, alpha: { start: 0.35, end: 0 }, frequency: 45, blendMode: Phaser.BlendModes.NORMAL });
  if (def.style === 'petals') Object.assign(cfg, { lifespan: { min: 700, max: 1000 }, rotate: { min: 0, max: 360 }, scale: { start: 0.55, end: 0.3 }, speedY: { min: 10, max: 35 }, frequency: 60, blendMode: Phaser.BlendModes.NORMAL });
  if (def.style === 'stars') Object.assign(cfg, { lifespan: { min: 500, max: 800 }, scale: { start: 0.55, end: 0 }, frequency: 55 });
  // The emitter stays at (0, 0) and particles are placed by hand, so they stay where they were dropped
  // instead of moving with the token.
  const every = cfg.frequency as number;
  cfg.frequency = -1;
  const em = scene.add.particles(0, 0, particleTex(scene, def), cfg).setDepth(depth);
  let owed = 0, lastT = 0;
  return {
    update(x, y, r) {
      const now = scene.time.now;
      const moved = Number.isFinite(lastX) && Math.hypot(x - lastX, y - lastY) > 0.6;
      if (moved) {
        owed += Math.min(100, now - lastT);
        // Spread the particles along the path moved since last frame.
        for (; owed >= every; owed -= every) {
          const t = Math.random(), a = Math.random() * Math.PI * 2, d = Math.random() * r * 0.6;
          em.emitParticleAt(lastX + (x - lastX) * t + Math.cos(a) * d, lastY + (y - lastY) * t + Math.sin(a) * d, 1);
        }
      } else owed = 0;
      lastT = now;
      lastX = x;
      lastY = y;
    },
    setVisible: (on) => void em.setVisible(on),
    destroy: () => em.destroy(),
  };
}

/**
 * A still picture of a trail for shop cards: the trail's marks along a gentle curve from (x, y) running `len` px
 * to the right, fading toward the left (the tail).
 */
export function trailSketch(scene: Phaser.Scene, x: number, y: number, len: number, def: CosmeticDef): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics();
  const c1 = def.color ?? 0xffffff, c2 = def.color2 ?? c1;
  const at = (t: number) => ({ x: x + t * len, y: y + Math.sin(t * Math.PI * 1.3) * -14 });
  if (def.style === 'ribbon') {
    for (let i = 1; i <= 24; i++) {
      const t0 = (i - 1) / 24, t1 = i / 24, a = at(t0), b = at(t1);
      g.lineStyle(22 * t1, c1, 0.55 * t1).lineBetween(a.x, a.y, b.x, b.y);
      g.lineStyle(Math.max(1, 4 * t1), 0xd8c8ff, 0.5 * t1).lineBetween(a.x, a.y, b.x, b.y);
    }
    return g;
  }
  // Fixed scatter (same picture every time).
  let s = 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const n = def.style === 'mist' ? 9 : 16;
  for (let i = 0; i < n; i++) {
    const t = (i + rnd() * 0.6) / n, p = at(t), col = rnd() < 0.5 ? c1 : c2;
    const ox = (rnd() - 0.5) * 16, oy = (rnd() - 0.5) * 22, k = 0.35 + 0.65 * t;
    switch (def.style) {
      case 'mist': g.fillStyle(col, 0.22 * k).fillCircle(p.x + ox, p.y + oy, 9 + 10 * t); break;
      case 'petals': g.fillStyle(col, 0.95 * k).fillEllipse(p.x + ox, p.y + oy, 11, 6); break;
      case 'stars': {
        const r = 3 + 5 * t, cx = p.x + ox, cy = p.y + oy;
        g.fillStyle(col, k).fillPoints([0, 1, 2, 3, 4, 5, 6, 7].map((j) => {
          const a = (j / 8) * Math.PI * 2 - Math.PI / 2, rr = j % 2 ? r * 0.3 : r;
          return new Phaser.Math.Vector2(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
        }), true);
        break;
      }
      default: g.fillStyle(col, 0.3 * k).fillCircle(p.x + ox, p.y + oy, 4 + 2 * t).fillStyle(col, k).fillCircle(p.x + ox, p.y + oy, 1.5 + 1.5 * t);
    }
  }
  return g;
}
