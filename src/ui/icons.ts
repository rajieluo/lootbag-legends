import Phaser from 'phaser';
import { paintedTexture } from './paint';

/** Drawn icons (24-unit SVG paths, even-odd fill) used in place of emoji in the new look (Roger, Dec 8). */
const PATHS = {
  heart: 'M12 21s-7.5-4.7-9.6-9.3C.9 8.3 2.9 4.5 6.6 4.5c2 0 3.6 1 5.4 3 1.8-2 3.4-3 5.4-3 3.7 0 5.7 3.8 4.2 7.2C19.5 16.3 12 21 12 21z',
  trophy: 'M7 3h10v2h3v3a4 4 0 0 1-4 4h-.4A5 5 0 0 1 13 14.9V18h3v3H8v-3h3v-3.1A5 5 0 0 1 8.4 12H8a4 4 0 0 1-4-4V5h3V3zm0 4H6v1a2 2 0 0 0 1 1.7V7zm10 0v2.7A2 2 0 0 0 18 8V7h-1z',
  sword: 'M20 2h2v2L11 15l2 2-1.5 1.5-2-2L6 20H4v-2l3.5-3.5-2-2L7 11l2 2z',
  bolt: 'M13 2 4 14h6l-1 8 9-12h-6z',
  shield: 'M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5z',
  ward: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 5a4 4 0 1 1 0 8 4 4 0 0 1 0-8z',
  book: 'M3 4h7a3 3 0 0 1 2 .8A3 3 0 0 1 14 4h7v15h-7a2 2 0 0 0-2 1 2 2 0 0 0-2-1H3zm2 2v11h5c.4 0 .7 0 1 .2V7a1 1 0 0 0-1-1zm14 0h-5a1 1 0 0 0-1 1v10.2c.3-.1.6-.2 1-.2h5z',
  scroll: 'M6 3h12a2 2 0 0 1 2 2v2h-3v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2h3V5zM9 8v2h6V8zm0 4v2h6v-2z',
  film: 'M4 4h16v16H4zm6 4.5v7l6-3.5z',
  user: 'M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zm-8 9a8 8 0 0 1 16 0z',
  edit: 'M4 17.2V20h2.8L18 8.8 15.2 6zM19.4 7.4l-2.8-2.8 1.3-1.3a1 1 0 0 1 1.4 0l1.4 1.4a1 1 0 0 1 0 1.4z',
  next: 'M9 4l8 8-8 8-1.8-1.8L13.4 12 7.2 5.8z',
  close: 'M5.6 4 12 10.4 18.4 4 20 5.6 13.6 12 20 18.4 18.4 20 12 13.6 5.6 20 4 18.4 10.4 12 4 5.6z',
  star: 'M12 2l3 6.5 7 .8-5.2 4.8 1.5 7L12 17.5 5.7 21l1.5-7L2 9.3l7-.8z',
  cap: 'M12 3 1 9l11 6 9-4.9V17h2V9zM5 13.2V17c0 1.7 3.1 3 7 3s7-1.3 7-3v-3.8l-7 3.8z',
  fight: 'M20 2h2v2L11 15l2 2-1.5 1.5-2-2L6 20H4v-2l3.5-3.5-2-2L7 11l2 2zM4 2H2v2l5.2 5.2 2-2zM14.8 16.8 18 20h2v-2l-3.2-3.2z',
  chart: 'M4 20V10h3.5v10zm6.3 0V4h3.5v16zm6.2 0v-7H20v7z',
  /** Stardust, the cosmetics currency: a four-point star with a small sparkle. */
  stardust: 'M11 2l2.1 7 7 2.1-7 2.1L11 20.2l-2.1-7-7-2.1 7-2.1zM19 2.5l.8 2.2 2.2.8-2.2.8L19 8.5l-.8-2.2-2.2-.8 2.2-.8z',
  palette: 'M12 3a9 9 0 0 0 0 18c1.1 0 2-.9 2-2 0-.5-.2-1-.5-1.3-.3-.4-.5-.8-.5-1.3 0-1.1.9-2 2-2h2.3A4.7 4.7 0 0 0 22 9.7C22 5.9 17.5 3 12 3zM6.5 12a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm3-4a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm5 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm3 4a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z',
} as const;

export type IconName = keyof typeof PATHS;

/** Icons are painted at this size and scaled down, so they stay sharp up to 2x screens. */
const PX = 72;

/** A drawn icon centred on (x, y), `size` px across, in one flat colour. */
export function icon(scene: Phaser.Scene, x: number, y: number, name: IconName, size = 24, color = 0xf1ecdf): Phaser.GameObjects.Image {
  const key = paintedTexture(scene, `icon:${name}:${color}`, PX, PX, (ctx) => {
    ctx.scale(PX / 24, PX / 24);
    ctx.fillStyle = '#' + color.toString(16).padStart(6, '0');
    ctx.fill(new Path2D(PATHS[name]), 'evenodd');
  });
  return scene.add.image(x, y, key).setDisplaySize(size, size);
}
