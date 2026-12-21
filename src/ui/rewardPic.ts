/**
 * A picture of a season pass reward (Roger, Dec 21): what you get, shown before you earn it. A small still for the
 * pass's rows, and a large one that moves for the reward opened up.
 *
 * A frame, trail or arena is drawn as the fight view in use shows it: the 3D ring, trail and arena in 3D mode, the
 * flat ones in classic. A champion's outfit piece is 3D in both (that is the only place it is seen), worn by its
 * champion with nothing else on. A device that cannot draw 3D keeps the flat stand-in.
 */
import Phaser from 'phaser';
import { CHAMPION_LIST } from '../data';
import { ARENAS_3D, cosmeticById, type CosmeticDef } from '../data/cosmetics';
import { GEAR_CHAMPIONS, gearById, type GearDef } from '../data/gear';
import type { Reward } from '../data/seasons';
import type { Preview } from '../arena3d/preview';
import { isArenaId } from '../art/arenaArt';
import { arenaKey } from './arenaView';
import { previewJob } from './champion3d';
import { champIcon } from './championView';
import { frameImage, makeTrail, trailSketch } from './cosmeticFx';
import { wakeRendering } from './frameRate';
import { icon } from './icons';
import { INK, text } from './theme';

const PICK_KEY = 'backpack-battler:champion';
const STILL = 240, LIVE = 360, LIVE_KEY = 'reward3d-live';

/** Who shows off a frame or trail: the champion picked on the menu, if it has a 3D model. */
function model(): string {
  let id = CHAMPION_LIST[0].id;
  try {
    const c = localStorage.getItem(PICK_KEY);
    if (c && CHAMPION_LIST.some((x) => x.id === c)) id = c;
  } catch { /* storage blocked */ }
  return id;
}
const model3d = () => { const id = model(); return GEAR_CHAMPIONS.includes(id) ? id : GEAR_CHAMPIONS[0]; };

type What =
  | { kind: 'dust' }
  | { kind: 'gear'; gear: GearDef }
  | { kind: 'frame' | 'trail' | 'floor'; def: CosmeticDef }
  | { kind: 'none' };

function what(r: Reward): What {
  if (r.dust) return { kind: 'dust' };
  const gear = gearById(r.id);
  if (gear) return { kind: 'gear', gear };
  const def = cosmeticById(r.id);
  return def ? { kind: def.type, def } : { kind: 'none' };
}

/** Whether this reward gets a 3D picture in this fight view. */
function is3d(w: What, three: boolean): boolean {
  if (w.kind === 'gear') return true;
  if (w.kind === 'frame' || w.kind === 'trail') return three;
  // An arena that only 3D fights have is shown in 3D in the classic view too: it has no flat picture.
  if (w.kind === 'floor') return ARENAS_3D.includes(w.def.arena ?? '') && (three || !isArenaId(w.def.arena));
  return false;
}

/** From which side a piece of gear is best seen. */
const gearYaw = (g: GearDef) => (g.type === 'back' || g.id.includes('tail') ? 2.4 : 0);

/** Sets the renderer up with the reward. False if it cannot be shown. */
async function show(p: Preview, w: What, champ: string): Promise<boolean> {
  if (w.kind === 'gear') return p.show(w.gear.champion, [w.gear], 'held');
  if (w.kind === 'frame') return p.show(champ, [], false, { frame: w.def });
  if (w.kind === 'trail') return p.show(champ, [], false, { trail: w.def });
  if (w.kind === 'floor') return p.arena(w.def.arena!);
  return false;
}

const making = new Map<string, Promise<string | null>>();
/** Counts up whenever the shared renderer is given something else, so a moving picture stops drawing. */
let turn = 0;

/** The still 3D picture of a reward, as a texture key. Made once and kept. */
function still(scene: Phaser.Scene, w: What, id: string, champ: string): Promise<string | null> {
  const key = `reward3d-${w.kind === 'frame' || w.kind === 'trail' ? `${champ}-` : ''}${id}`;
  if (scene.textures.exists(key)) return Promise.resolve(key);
  let made = making.get(key);
  if (!made) {
    made = new Promise<string | null>((done) => {
      let ok = false;
      previewJob(async (p) => {
        try {
          turn++;
          if (scene.textures.exists(key)) { ok = true; return; }
          if (!(await show(p, w, champ))) return;
          if (w.kind === 'trail') {
            // A trail is where the champion has been: walk a while before the picture is taken.
            for (let t = 0; t < 1.5; t += 1 / 30) p.step(t);
            p.render(1.5, 0);
          } else if (w.kind !== 'floor') p.render(0, w.kind === 'gear' ? gearYaw(w.gear) : 0);
          const tex = scene.textures.createCanvas(key, STILL, STILL);
          if (!tex) return;
          if (w.kind === 'floor') tex.context.drawImage(p.canvas, 0, 0, STILL, STILL);
          else fitted(p.canvas, tex.context);
          tex.refresh();
          ok = true;
        } finally {
          if (!ok) making.delete(key);
          done(ok ? key : null);
        }
      });
    });
    making.set(key, made);
  }
  return made;
}

let probe: CanvasRenderingContext2D | null = null;
/** Draws the renderer's picture so that what is in it fills the still: a small champion is not left small. */
function fitted(from: HTMLCanvasElement, to: CanvasRenderingContext2D) {
  const N = 120;
  if (!probe) {
    const c = document.createElement('canvas');
    c.width = c.height = N;
    probe = c.getContext('2d', { willReadFrequently: true })!;
  }
  probe.clearRect(0, 0, N, N);
  probe.drawImage(from, 0, 0, N, N);
  const px = probe.getImageData(0, 0, N, N).data;
  let x0 = N, y0 = N, x1 = -1, y1 = -1;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if (px[(y * N + x) * 4 + 3] < 24) continue;
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
  }
  if (x1 < 0) return void to.drawImage(from, 0, 0, STILL, STILL);
  const k = from.width / N, side = Math.min(N, Math.max(x1 - x0 + 1, y1 - y0 + 1) * 1.1) * k;
  const cx = ((x0 + x1 + 1) / 2) * k, cy = ((y0 + y1 + 1) / 2) * k;
  to.drawImage(from, cx - side / 2, cy - side / 2, side, side, 0, 0, STILL, STILL);
}

/** A reward's moving 3D picture on `im`: an outfit piece or a frame turns once round, a trail is walked. */
function live(scene: Phaser.Scene, im: Phaser.GameObjects.Image, w: What, champ: string, shown: () => void) {
  previewJob(async (p) => {
    if (!im.active || !(await show(p, w, champ)) || !im.active) return;
    const mine = ++turn;
    if (!scene.textures.exists(LIVE_KEY)) scene.textures.createCanvas(LIVE_KEY, LIVE, LIVE);
    const tex = scene.textures.get(LIVE_KEY) as Phaser.Textures.CanvasTexture;
    const walking = w.kind === 'trail';
    const from = w.kind === 'gear' ? gearYaw(w.gear) : 0;
    const draw = (t: number) => {
      if (mine !== turn || !im.active) return;
      if (walking) p.render(t * 5, 0);
      else p.render(t * 6, from + t * Math.PI * 2);
      tex.context.clearRect(0, 0, LIVE, LIVE);
      tex.context.drawImage(p.canvas, 0, 0, LIVE, LIVE);
      tex.refresh();
    };
    draw(0);
    im.setTexture(LIVE_KEY);
    shown();
    const at = { t: 0 };
    const tw = scene.tweens.add({ targets: at, t: 1, duration: walking ? 5000 : 6000, ease: walking ? 'Linear' : 'Sine.easeInOut', delay: 300, onUpdate: () => draw(at.t) });
    im.once('destroy', () => tw.stop());
  });
}

/**
 * The picture of a reward on a dark tile `d` px across, centred on (x, y). `three`: the fight view in use is 3D.
 * `big`: the opened-up picture, which moves (the small one is a still, made once and kept).
 */
export function rewardPic(scene: Phaser.Scene, x: number, y: number, d: number, r: Reward, three: boolean, big = false): Phaser.GameObjects.Container {
  const root = scene.add.container(x, y);
  const w = what(r);
  const tile = scene.add.graphics();
  tile.fillStyle(0x141029, 1).fillRoundedRect(-d / 2, -d / 2, d, d, d * 0.14);
  tile.lineStyle(1, 0x3a3170, 1).strokeRoundedRect(-d / 2, -d / 2, d, d, d * 0.14);
  root.add(tile);
  const from = root.list.length;
  const champ = model();

  // The flat picture: all there is in the classic view, and a stand-in until the 3D one is drawn.
  let stop: (() => void) | undefined;
  if (w.kind === 'dust') {
    root.add(icon(scene, 0, 0, 'stardust', d * 0.56, 0xbfa8ff));
  } else if (w.kind === 'gear') {
    root.add(champIcon(scene, 0, 0, w.gear.champion, d * 0.74).root);
  } else if (w.kind === 'frame') {
    root.add(champIcon(scene, 0, 0, champ, d * 0.62).root);
    const f = frameImage(scene, 0, 0, d * 0.62, w.def);
    if (f) root.add(f);
  } else if (w.kind === 'trail') {
    const tr = big && !three ? makeTrail(scene, w.def, 51) : null;
    if (tr) {
      // The opened-up trail in the classic view: a token runs a loop, as in a fight, so the real trail shows.
      const tok = scene.add.container(0, 0).setDepth(52);
      const td = d * 0.2;
      tok.add(champIcon(scene, 0, 0, champ, td).root);
      const path = { t: 0 };
      const place = () => {
        if (!root.active) return;
        const m = root.getWorldTransformMatrix(), a = path.t * Math.PI * 2;
        tok.setPosition(m.tx + Math.sin(a) * d * 0.33, m.ty + Math.sin(a * 2) * d * 0.17);
        tr.update(tok.x, tok.y, td / 2);
      };
      place();
      const tw = scene.tweens.add({ targets: path, t: 1, duration: 2600, repeat: -1, onUpdate: place });
      stop = () => { tw.stop(); tr.destroy(); tok.destroy(); };
    } else {
      root.add(trailSketch(scene, -d * 0.42, d * 0.06, d * 0.62, w.def));
      root.add(champIcon(scene, d * 0.24, -d * 0.04, champ, d * 0.36).root);
    }
  } else if (w.kind === 'floor' && isArenaId(w.def.arena) && scene.textures.exists(arenaKey(w.def.arena))) {
    root.add(scene.add.image(0, 0, arenaKey(w.def.arena)).setDisplaySize(d * 0.9, d * 0.9));
  } else {
    root.add(text(scene, 0, 0, w.kind === 'floor' ? '🏟️' : '🎁', d * 0.4, INK.main).setOrigin(0.5));
  }
  if (stop) root.once('destroy', stop);

  if (is3d(w, three) && r.id) {
    const flat = root.list.slice(from);
    const champ3 = model3d();
    // The model stands in the middle of a wider picture: an outfit piece is brought closer, a ring or trail needs the room.
    const zoom = w.kind === 'gear' ? 1.3 : 1.12;
    const im = scene.add.image(0, 0, '__DEFAULT').setVisible(false);
    root.add(im);
    const take = (still: boolean) => {
      if (!im.active) return;
      im.setCrop();
      if (still) im.setY(0).setDisplaySize(d * (w.kind === 'floor' ? 0.86 : 0.94), d * (w.kind === 'floor' ? 0.86 : 0.94)).setVisible(true);
      else {
        const lift = w.kind === 'gear' ? -d * 0.04 : 0;
        im.setY(lift).setDisplaySize(d * zoom, d * zoom).setVisible(true);
        // Cut to the tile: what the wider picture has past its edges is left out.
        const fw = im.frame.width, cut = fw / zoom;
        im.setCrop((fw - cut) / 2, (fw - cut) / 2 - (lift / (d * zoom)) * fw, cut, cut);
      }
      for (const o of flat) (o as Phaser.GameObjects.Image).setVisible(false);
      stop?.();
      wakeRendering();
    };
    void still(scene, w, r.id, champ3).then((key) => {
      if (!key || !im.active) return;
      // The still comes first, also in the big picture: it is there at once if the row has already drawn it.
      if (im.texture.key !== LIVE_KEY) { im.setTexture(key); take(true); }
    });
    if (big && w.kind !== 'floor') live(scene, im, w, champ3, () => take(false));
  }
  return root;
}
