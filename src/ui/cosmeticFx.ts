import Phaser from 'phaser';
import type { CosmeticDef } from '../data/cosmetics';
import type { Emblem, MasteryFrame } from '../data/masteryCosmetics';
import { paintedTexture, rgba } from './paint';

/**
 * How cosmetics look (Roger, Dec 12). Frames and trails are drawn from a catalog entry's style + colours, so a
 * new one (a mastery reward, say) needs no new art.
 */

/** Frame textures are this many px square; the portrait hole in the middle is FRAME_HOLE px across. */
const FRAME_PX = 256;
const FRAME_HOLE = 196;

/**
 * A champion's mastery emblem, `r` px to its edge, drawn round (0, 0) with its top pointing away from the portrait.
 * Filled in the champion's colour and edged in the frame's metal.
 */
function paintEmblem(ctx: CanvasRenderingContext2D, emblem: Emblem, r: number, color: number, metal: number) {
  const ink = '#1a1430', light = rgba(lighten(color)), body = rgba(color), rim = rgba(metal);
  ctx.save();
  ctx.scale(r / 10, r / 10); // the shapes below are drawn for a radius of 10
  ctx.lineJoin = ctx.lineCap = 'round';
  /** Fills a shape with a dark outer edge and a metal rim, so it reads on any background. */
  const shape = (path: () => void, fill = body, edge = rim) => {
    ctx.beginPath(); path();
    ctx.strokeStyle = ink; ctx.lineWidth = 4.4; ctx.stroke();
    ctx.strokeStyle = edge; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.fillStyle = fill; ctx.fill();
  };
  const poly = (...p: number[]) => () => { for (let i = 0; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]); ctx.closePath(); };
  const dot = (x: number, y: number, q: number, fill: string) => { ctx.beginPath(); ctx.arc(x, y, q, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill(); };
  const line = (w: number, col: string, ...p: number[]) => { ctx.beginPath(); for (let i = 0; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); };
  switch (emblem) {
    case 'shield':
      shape(() => { ctx.moveTo(-8, -8); ctx.quadraticCurveTo(0, -5, 8, -8); ctx.quadraticCurveTo(9, 4, 0, 10); ctx.quadraticCurveTo(-9, 4, -8, -8); });
      line(2, light, 0, -5, 0, 6); line(2, light, -5, -1, 5, -1);
      break;
    case 'star':
      shape(poly(...Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2 - Math.PI / 2, d = i % 2 ? 3.6 : 10.5; return [Math.cos(a) * d, Math.sin(a) * d]; }).flat()));
      dot(0, 0, 2.2, '#ffffff');
      break;
    case 'rock':
      shape(poly(-9, 3, -6, -6, 1, -9, 8, -4, 9, 4, 3, 8, -5, 8));
      ctx.fillStyle = light; ctx.beginPath(); poly(-6, -5, 1, -8, 3, -2, -3, 1)(); ctx.fill();
      break;
    case 'arrow':
      line(5, ink, 0, 10, 0, 0); line(2.4, rim, 0, 10, 0, 0);
      shape(poly(0, -11, 8, 4, 0, 0.5, -8, 4));
      line(1.6, light, 0, -8, 0, -1);
      break;
    case 'fangs':
      for (const s of [-1, 1]) shape(() => { ctx.moveTo(s * 9, 7); ctx.quadraticCurveTo(s * 11, -3, s * 3, -10); ctx.quadraticCurveTo(s * 4.5, -1, s * 1.5, 7); ctx.closePath(); });
      break;
    case 'bomb':
      line(4.6, ink, 2, -5, 5, -9); line(2.2, rim, 2, -5, 5, -9);
      shape(() => ctx.arc(-1, 2.5, 7, 0, Math.PI * 2));
      dot(-3.5, 0, 2, light); dot(6, -9.5, 2.8, '#ffb347'); dot(6, -9.5, 1.3, '#fff3c4');
      break;
    case 'sword':
      shape(poly(0, -13, 3.2, -8, 3.2, 3, -3.2, 3, -3.2, -8), light);
      shape(poly(-7.5, 3, 7.5, 3, 7.5, 5, -7.5, 5));
      shape(poly(-1.2, 5, 1.2, 5, 1.2, 10, -1.2, 10));
      break;
    case 'reticle':
      ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fillStyle = ink; ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 5.4; ctx.stroke(); ctx.strokeStyle = body; ctx.lineWidth = 2.8; ctx.stroke();
      for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2; line(2.4, rim, Math.cos(a) * 4.5, Math.sin(a) * 4.5, Math.cos(a) * 10.5, Math.sin(a) * 10.5); }
      dot(0, 0, 2.2, light);
      break;
    case 'flame':
      shape(() => { ctx.moveTo(1, -12); ctx.quadraticCurveTo(9, -3, 7.5, 4); ctx.quadraticCurveTo(5, 10, 0, 10); ctx.quadraticCurveTo(-7, 10, -7.5, 3); ctx.quadraticCurveTo(-7, -2, -3.5, -5); ctx.quadraticCurveTo(-2, -2, -1, -2); ctx.quadraticCurveTo(2, -6, 1, -12); });
      ctx.beginPath(); ctx.moveTo(1, -3); ctx.quadraticCurveTo(5, 4, 0, 8); ctx.quadraticCurveTo(-5, 5, 1, -3); ctx.fillStyle = '#fff3c4'; ctx.fill();
      break;
    case 'coin':
      shape(() => ctx.arc(0, 0, 8.5, 0, Math.PI * 2));
      ctx.beginPath(); ctx.moveTo(3.4, -3.4); ctx.bezierCurveTo(-1, -6.5, -6, -1.6, 0, 0); ctx.bezierCurveTo(6, 1.6, 1, 6.5, -3.4, 3.4);
      ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.stroke();
      line(1.8, ink, 0, -6.4, 0, 6.4);
      break;
    case 'leaf':
      line(4.6, ink, 0, 10, 0, 1); line(2.2, rim, 0, 10, 0, 1);
      for (const s of [-1, 1]) {
        shape(() => { ctx.moveTo(0, 3); ctx.quadraticCurveTo(s * 1, -8, s * 10, -9); ctx.quadraticCurveTo(s * 11, 2, 0, 3); });
        line(1.3, light, s * 2, 0.5, s * 7, -6);
      }
      break;
    default:
      shape(poly(0, -10, 7.5, 0, 0, 10, -7.5, 0));
      ctx.fillStyle = light; ctx.beginPath(); poly(0, -8, 0, 0, -5.5, 0)(); ctx.fill();
  }
  ctx.restore();
}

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
      case 'mastery': {
        // A champion's own frame: a metal band inlaid with its colour, with one emblem on bronze, four on silver and
        // eight on a wider, glowing gold.
        const { emblem, tier } = def as MasteryFrame;
        const gold = tier === 'gold', w = gold ? 15 : tier === 'silver' ? 13 : 11, dark = shade(c2, 0.45);
        if (tier !== 'bronze') {
          const shine = ctx.createRadialGradient(m, m, inner, m, m, m);
          shine.addColorStop(0, rgba(c1, gold ? 0.75 : 0.4));
          shine.addColorStop(1, rgba(c1, 0));
          band(inner, m, shine);
        }
        band(inner - 2, inner + w + 1.5, rgba(0x1a1430));
        const metal = ctx.createLinearGradient(0, 0, FRAME_PX, FRAME_PX);
        for (const [at, col] of [[0.1, lighten(c2)], [0.32, c2], [0.5, dark], [0.68, c2], [0.9, lighten(c2)]] as const) metal.addColorStop(at, rgba(col));
        band(inner - 1, inner + w, metal);
        band(inner + w * 0.4, inner + w * 0.62, rgba(c1));
        const at = (a: number, r: number, paint: () => void) => {
          ctx.save();
          ctx.translate(m + Math.cos(a) * r, m + Math.sin(a) * r);
          ctx.rotate(a + Math.PI / 2);
          paint();
          ctx.restore();
        };
        // Rivets between the emblems.
        const n = gold ? 8 : tier === 'silver' ? 4 : 1, rivets = gold ? 8 : 12;
        for (let i = 0; i < rivets; i++) {
          at(((i + 0.5) / rivets) * Math.PI * 2 - Math.PI / 2, inner + w / 2, () => {
            ctx.beginPath(); ctx.arc(0, 0, 3.4, 0, Math.PI * 2);
            ctx.fillStyle = rgba(lighten(c2)); ctx.fill();
            ctx.strokeStyle = rgba(dark); ctx.lineWidth = 1.4; ctx.stroke();
          });
        }
        for (let i = 0; i < n; i++) {
          const r = gold && i % 2 ? 10 : 14;
          at((i / n) * Math.PI * 2 - Math.PI / 2, inner + 12, () => paintEmblem(ctx, emblem, r, c1, c2));
        }
        break;
      }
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
      case 'forge':
      case 'flames': {
        // Tongues of fire licking outward from a hot band, long and short in turn.
        const heat = ctx.createRadialGradient(m, m, inner, m, m, m);
        heat.addColorStop(0, rgba(c2, 0.5));
        heat.addColorStop(1, rgba(c2, 0));
        band(inner, m, heat);
        for (const [len, w, col, n] of [[30, 0.2, c2, 16], [20, 0.14, c1, 16], [10, 0.08, 0xfff3c4, 16]] as const) {
          for (let i = 0; i < n; i++) {
            const a = ((i + (len === 20 ? 0.5 : 0)) / n) * Math.PI * 2;
            const tip = inner + 6 + len * (i % 2 ? 0.7 : 1);
            const lean = 0.09;
            ctx.fillStyle = rgba(col);
            ctx.beginPath();
            ctx.moveTo(m + Math.cos(a - w) * (inner + 2), m + Math.sin(a - w) * (inner + 2));
            ctx.quadraticCurveTo(m + Math.cos(a - w * 0.2) * (inner + len * 0.6), m + Math.sin(a - w * 0.2) * (inner + len * 0.6), m + Math.cos(a + lean) * tip, m + Math.sin(a + lean) * tip);
            ctx.quadraticCurveTo(m + Math.cos(a + w) * (inner + len * 0.4), m + Math.sin(a + w) * (inner + len * 0.4), m + Math.cos(a + w) * (inner + 2), m + Math.sin(a + w) * (inner + 2));
            ctx.fill();
          }
        }
        band(inner - 1, inner + 6, grad(rgba(0xfff3c4), rgba(c2)));
        break;
      }
      case 'gems': {
        // A thick metal band set with six cut gems.
        band(inner - 1, inner + 16, grad(rgba(c1), rgba(0x5a4210)));
        band(inner + 2, inner + 4, rgba(0xffffff, 0.3));
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
          const x = m + Math.cos(a) * (inner + 8), y = m + Math.sin(a) * (inner + 8);
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(a + Math.PI / 2);
          ctx.fillStyle = rgba(c1);
          ctx.beginPath();
          ctx.arc(0, 0, 14, 0, Math.PI * 2);
          ctx.fill();
          const g = ctx.createLinearGradient(-9, -11, 9, 11);
          g.addColorStop(0, '#ffffff');
          g.addColorStop(0.35, rgba(c2));
          g.addColorStop(1, rgba(c2, 0.75));
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo(0, -11); ctx.lineTo(9, 0); ctx.lineTo(0, 11); ctx.lineTo(-9, 0); ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(0,0,0,0.35)';
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.restore();
        }
        break;
      }
      case 'halo': {
        // A thin glowing ring with little four-point stars hung on it.
        const glow = ctx.createRadialGradient(m, m, inner, m, m, inner + 30);
        glow.addColorStop(0, rgba(c1, 0.4));
        glow.addColorStop(1, rgba(c1, 0));
        band(inner, inner + 30, glow);
        band(inner - 1, inner + 5, grad(rgba(c1), rgba(c2)));
        band(inner + 13, inner + 15, rgba(c1, 0.7));
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
          const r = i % 2 ? 6 : 10, rr = inner + 14;
          const x = m + Math.cos(a) * rr, y = m + Math.sin(a) * rr;
          ctx.fillStyle = i % 2 ? rgba(c2) : '#ffffff';
          ctx.beginPath();
          for (let j = 0; j < 8; j++) {
            const b = (j / 8) * Math.PI * 2, d = j % 2 ? r * 0.28 : r;
            ctx.lineTo(x + Math.cos(b) * d, y + Math.sin(b) * d);
          }
          ctx.fill();
        }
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
 * A frame around a round portrait centred on (x, y) whose picture is `d` px across. With `spin`, runic and gold mastery frames turn slowly.
 * Returns the image (or null for no frame); add it to a container yourself if the portrait lives in one.
 */
export function frameImage(scene: Phaser.Scene, x: number, y: number, d: number, def: CosmeticDef | undefined, spin = false): Phaser.GameObjects.Image | null {
  if (!def || def.type !== 'frame') return null;
  const key = paintedTexture(scene, `frame:${def.id}`, FRAME_PX, FRAME_PX, framePaint(def));
  const img = scene.add.image(x, y, key);
  sizeFrame(img, d);
  // Only where the screen is animating anyway (fights): an endless tween would keep still screens awake.
  if (spin && (def.style === 'runes' || (def as MasteryFrame).tier === 'gold')) scene.tweens.add({ targets: img, angle: 360, duration: 24000, repeat: -1 });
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
      case 'coins': {
        // A coin seen a little edge-on: rim, face, a bright glint. Tinted gold by the trail colours.
        ctx.fillStyle = '#9a9a9a';
        ctx.beginPath(); ctx.ellipse(16, 17, 13, 10, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.ellipse(16, 15, 13, 10, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#b8b8b8'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(16, 15, 8.5, 6, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#cfcfcf';
        ctx.fillRect(14.5, 11, 3, 8);
        break;
      }
      case 'bubbles':
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(16, 16, 12, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        ctx.beginPath(); ctx.arc(16, 16, 11, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.ellipse(11, 11, 3.5, 2.2, -0.7, 0, Math.PI * 2); ctx.fill();
        break;
      case 'hearts':
        ctx.beginPath();
        ctx.moveTo(16, 27);
        ctx.bezierCurveTo(2, 18, 3, 6, 10, 6);
        ctx.bezierCurveTo(13, 6, 15, 8, 16, 11);
        ctx.bezierCurveTo(17, 8, 19, 6, 22, 6);
        ctx.bezierCurveTo(29, 6, 30, 18, 16, 27);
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

/** A colour darkened to `k` of itself. */
const shade = (c: number, k: number) => (Math.round(((c >> 16) & 255) * k) << 16) | (Math.round(((c >> 8) & 255) * k) << 8) | Math.round((c & 255) * k);

/** Halfway from a colour to white (a ribbon's bright core). */
const lighten = (c: number) => (((((c >> 16) & 255) + 255) >> 1) << 16) | (((((c >> 8) & 255) + 255) >> 1) << 8) | (((c & 255) + 255) >> 1);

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
    // A soft ribbon through the last positions, fading toward the tail, with a bright core.
    const core = lighten(c1);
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
          g.lineStyle(Math.max(1, r * 0.2 * t), core, 0.5 * t).lineBetween(pts[i - 1].x, pts[i - 1].y, pts[i].x, pts[i].y);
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
  if (def.style === 'coins') Object.assign(cfg, { lifespan: { min: 550, max: 800 }, rotate: { min: -40, max: 40 }, scale: { start: 0.5, end: 0.35 }, alpha: { start: 1, end: 0 }, speedY: { min: 20, max: 60 }, frequency: 70, blendMode: Phaser.BlendModes.NORMAL });
  if (def.style === 'bubbles') Object.assign(cfg, { lifespan: { min: 700, max: 1000 }, scale: { start: 0.25, end: 0.6 }, alpha: { start: 0.85, end: 0 }, speedY: { min: -40, max: -15 }, frequency: 60, blendMode: Phaser.BlendModes.NORMAL });
  if (def.style === 'hearts') Object.assign(cfg, { lifespan: { min: 600, max: 900 }, scale: { start: 0.55, end: 0.15 }, alpha: { start: 1, end: 0 }, speedY: { min: -30, max: -8 }, frequency: 65, blendMode: Phaser.BlendModes.NORMAL });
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
      g.lineStyle(Math.max(1, 4 * t1), lighten(c1), 0.5 * t1).lineBetween(a.x, a.y, b.x, b.y);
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
      case 'coins': {
        const cx = p.x + ox, cy = p.y + oy;
        g.fillStyle(0x7a5a12, k).fillEllipse(cx, cy + 1.5, 13, 10).fillStyle(col, k).fillEllipse(cx, cy, 13, 10).fillStyle(0xfff3c4, 0.8 * k).fillRect(cx - 1, cy - 3, 2, 6);
        break;
      }
      case 'bubbles': {
        const r = 3 + 6 * (1 - t);
        g.lineStyle(1.8, col, 0.9 * k).strokeCircle(p.x + ox, p.y + oy - 8 * (1 - t), r).fillStyle(0xffffff, 0.8 * k).fillCircle(p.x + ox - r * 0.4, p.y + oy - 8 * (1 - t) - r * 0.4, 1.4);
        break;
      }
      case 'hearts': {
        const r = 3 + 3 * t, cx = p.x + ox, cy = p.y + oy;
        g.fillStyle(col, k).fillCircle(cx - r * 0.5, cy - r * 0.2, r * 0.6).fillCircle(cx + r * 0.5, cy - r * 0.2, r * 0.6).fillTriangle(cx - r * 1.05, cy, cx + r * 1.05, cy, cx, cy + r * 1.1);
        break;
      }
      default: g.fillStyle(col, 0.3 * k).fillCircle(p.x + ox, p.y + oy, 4 + 2 * t).fillStyle(col, k).fillCircle(p.x + ox, p.y + oy, 1.5 + 1.5 * t);
    }
  }
  return g;
}
