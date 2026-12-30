import * as THREE from 'three';
import { instance } from './assets';
import { Batches, lookQuat } from './batch';

/**
 * One-shot fight effects (a port of the Roblox version's ArenaFx): the flashes that go with skills (rings, bursts,
 * thrusts, streaks), sparks, smoke, explosions, Pebble's stone and Brakka's iron. Each effect is a small function
 * that draws itself into the frame's batches while it lasts. Positions are world positions on the arena floor;
 * sizes are studs; angles are radians in the sim's convention (0 is +X, a quarter turn is +Z).
 */
type V3 = THREE.Vector3;
type At = () => V3;
type Col = THREE.ColorRepresentation;
interface Running { t0: number; dur: number; step: (q: number, dt: number) => void; done?: () => void }

const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const easeOut = (q: number) => 1 - (1 - q) ** 3;
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const rnd = Math.random;
const mix = (a: Col, b: Col, k: number) => new THREE.Color(a).lerp(new THREE.Color(b), k);

const T1 = v(), T2 = v(), T3 = v(), T4 = v(), T5 = v();
const Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion();
const M1 = new THREE.Matrix4(), M2 = new THREE.Matrix4(), M3 = new THREE.Matrix4();
const E1 = new THREE.Euler();
const Y = v(0, 1, 0);

const FIRE = [0xffec82, 0xffa032, 0xf0501e];
const DEBRIS = [0x3c383e, 0x605854, 0x282428];
export const STONE = [0x5b4e42, 0x8a7a66, 0xb3a58f];
export const SAND = 0xd6a76c;
export const IRON = [0xbac2ce, 0x78808e, 0xe2e8f0];
const CHALLENGE_RED = 0xef4444;

export interface ChunkOpts { speed?: number; life?: number; size?: number; up?: number; gravity?: number; lit?: boolean; flat?: boolean }
export interface SpikeOpts { height?: number; width?: number; dur?: number; delay?: number; turn?: number; grow?: number; colors?: number[] }

export class Fx {
  /** Seconds of effect time: runs with the frames that are drawn, so a paused fight holds its effects still. */
  clock = 0;
  private list: Running[] = [];
  private loops: ((dt: number) => boolean)[] = [];
  private timers: { at: number; fn: () => void }[] = [];

  constructor(readonly b: Batches, private scene: THREE.Object3D) {}

  /** Calls step(q) every frame with q going 0..1 over dur seconds, then done(). */
  run(dur: number, step: (q: number, dt: number) => void, done?: () => void) {
    this.list.push({ t0: this.clock, dur, step, done });
  }

  /** Calls step every frame until it returns false. */
  loop(step: (dt: number) => boolean) {
    this.loops.push(step);
  }

  after(seconds: number, fn: () => void) {
    this.timers.push({ at: this.clock + seconds, fn });
  }

  /** Draws every running effect into the batches. Call between Batches.begin() and end(). */
  update(dt: number) {
    this.clock += dt;
    for (let i = this.timers.length - 1; i >= 0; i--) {
      if (this.timers[i].at <= this.clock) this.timers.splice(i, 1)[0].fn();
    }
    for (let i = this.list.length - 1; i >= 0; i--) {
      const e = this.list[i];
      const q = (this.clock - e.t0) / e.dur;
      if (q >= 1) {
        this.list.splice(i, 1);
        e.done?.();
      } else e.step(Math.max(0, q), dt);
    }
    for (let i = this.loops.length - 1; i >= 0; i--) if (!this.loops[i](dt)) this.loops.splice(i, 1);
  }

  /** True while anything is still playing. */
  get busy() {
    return this.list.length > 0 || this.loops.length > 0 || this.timers.length > 0;
  }

  clear() {
    for (const e of this.list) e.done?.();
    this.list.length = this.loops.length = this.timers.length = 0;
  }

  /** A thin ring on the floor growing from r0 to r1 and fading out. at() gives its centre each frame. */
  ring(at: At, r0: number, r1: number, color: Col, dur = 0.35) {
    this.run(dur, (q) => {
      const c = at();
      this.b.ring(T1.set(c.x, c.y + 0.12, c.z), Math.max(0.05, r0 + (r1 - r0) * easeOut(q)), color, 1 - Math.max(0, (q - 0.5) / 0.5));
    });
  }

  /** A ball of light (or shadow, when lit) swelling to radius r and fading. */
  burst(pos: V3, r: number, color: Col, dur = 0.35, lit = false) {
    const p = pos.clone();
    this.run(dur, (q) => this.b.ball(p, 2 * r * easeOut(q), color, 0.75 * (1 - q), lit));
  }

  /** A streak of light along the floor from a to b that thins out (a dash). */
  streak(a: V3, b: V3, color: Col, width = 1.6, dur = 0.4) {
    if (a.distanceTo(b) < 0.1) return;
    const p0 = a.clone().setY(a.y + 0.4), p1 = b.clone().setY(b.y + 0.4);
    this.run(dur, (q) => this.b.beam(p0, p1, width * (1 - q), 0.3, color, 0.7 * (1 - q)));
  }

  /** Something shoved from one fighter into the other: a flat plate (a shield bash) or a ball (a fist). */
  thrust(from: At, to: At, r: number, color: Col, shape: 'plate' | 'ball', dur = 0.26) {
    this.run(dur, (q) => {
      const a = T1.copy(from()).setY(from().y + 2), b = T2.copy(to()).setY(to().y + 2);
      const k = Math.min(1, q / 0.6);
      const pos = T3.lerpVectors(a, b, k * k);
      const op = 1 - Math.max(0, (q - 0.6) / 0.4);
      if (shape === 'ball') this.b.ball(pos, 2 * r, color, op, true);
      else if (a.distanceTo(b) > 0.05) this.b.add('box', pos, lookQuat(Q1, a, b), 2.4 * r, 2.4 * r, 0.5, color, op);
    });
  }

  /**
   * A bag weapon whipped once around its owner (Varrie's My Best Weapon): grip at the body's edge, pointing out,
   * sized so it spans the swing's reach. start: the angle the swing begins at; sweep: how far it turns. With no
   * model for the weapon only the arc is shown.
   */
  swing(at: At, bodyR: number, reach: number, start: number, sweep: number, weaponId: string | null, dur = 0.34) {
    const mats: [THREE.Material, THREE.Material] = [
      new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true }),
      new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, toneMapped: false }),
    ];
    const m = weaponId ? instance(weaponId, { materials: mats }) : null;
    if (m) {
      const box = new THREE.Box3().setFromObject(m.root);
      m.root.scale.setScalar(clamp((reach + 1) / Math.max(1, box.max.x), 0.4, 4));
      this.scene.add(m.root);
    }
    this.run(dur, (q) => {
      const a = start + sweep * easeOut(q);
      const c = at();
      const out = Math.max(0, (q - 0.7) / 0.3);
      if (m) {
        m.root.position.set(c.x + Math.cos(a) * bodyR, c.y + 1.8, c.z + Math.sin(a) * bodyR);
        m.root.rotation.set(0, -a, 0);
        mats[0].opacity = mats[1].opacity = 1 - out;
      }
      this.b.ball(T1.set(c.x + Math.cos(a) * (bodyR + reach), c.y + 1.8, c.z + Math.sin(a) * (bodyR + reach)), 1.2, 0xf0f4ff, 0.8 * (1 - out));
    }, () => {
      if (m) this.scene.remove(m.root);
      mats[0].dispose();
      mats[1].dispose();
    });
    this.ring(at, bodyR, bodyR + reach, 0xe2e8f0, dur);
  }

  /** n chunky shards flung out from pos that fall, shrink and vanish. colors: one is picked per shard. */
  chunks(pos: V3, n: number, colors: Col[], o: ChunkOpts = {}) {
    const speed = o.speed ?? 14, life = o.life ?? 0.45, size = o.size ?? 0.6, g = o.gravity ?? 40;
    const list = [] as { pos: V3; vel: V3; s: number; color: Col; rot: THREE.Quaternion; spin: THREE.Quaternion }[];
    for (let i = 0; i < n; i++) {
      const a = rnd() * 2 * Math.PI;
      const sp = speed * (0.45 + 0.55 * rnd());
      list.push({
        pos: pos.clone(),
        vel: v(Math.cos(a) * sp, o.flat ? 0 : (o.up ?? 8) * (0.4 + rnd()), Math.sin(a) * sp),
        s: size * (0.6 + 0.8 * rnd()),
        color: colors[Math.floor(rnd() * colors.length)],
        rot: new THREE.Quaternion().setFromEuler(E1.set(rnd() * 6, rnd() * 6, rnd() * 6)),
        spin: new THREE.Quaternion().setFromEuler(E1.set(rnd() * 0.3, rnd() * 0.3, 0)),
      });
    }
    this.run(life, (q, dt) => {
      const step = Math.min(0.05, dt);
      for (const c of list) {
        c.vel.y -= g * step;
        c.pos.addScaledVector(c.vel, step);
        c.rot.multiply(c.spin);
        const s = Math.max(0.05, c.s * (1 - q * q));
        this.b.add('box', c.pos, c.rot, s, s, s, c.color, 1, o.lit);
      }
    });
  }

  /** Grey puffs that drift up, swell and thin out. */
  smoke(pos: V3, r: number, n = 5, color: Col = 0x68626a, dur = 0.9) {
    const list = [] as { at: V3; rise: number; s: number; color: THREE.Color }[];
    for (let i = 0; i < n; i++) {
      const a = rnd() * 2 * Math.PI, d = r * 0.5 * rnd();
      list.push({ at: v(pos.x + Math.cos(a) * d, pos.y + 0.6, pos.z + Math.sin(a) * d), rise: 3 + 4 * rnd(), s: r * (0.5 + 0.5 * rnd()), color: mix(color, 0x000000, rnd() * 0.3) });
    }
    this.run(dur, (q) => {
      for (const c of list) this.b.ball(T1.set(c.at.x, c.at.y + c.rise * q, c.at.z), c.s * (0.4 + 0.9 * easeOut(q)), c.color, 0.6 * (1 - q), true);
    });
  }

  /** A dark patch burnt into the floor that fades away. */
  scorch(pos: V3, r: number, dur = 2.5, color: Col = 0x1c181a) {
    const p = pos.clone().setY(pos.y + 0.08);
    this.run(dur, (q) => this.b.disc(p, r, 0.1, color, 0.65 * (1 - Math.max(0, (q - 0.4) / 0.6)), true));
  }

  /** A bomb going off: white flash, fireball, shockwave on the floor, burning shards, debris, smoke and a scorch mark. */
  explosion(pos: V3, r: number) {
    const c = pos.clone().setY(pos.y + 1.2);
    const p = pos.clone();
    this.burst(c, r * 0.55, 0xfffae1, 0.14);
    this.burst(c, r * 0.95, 0xff9628, 0.34);
    this.burst(c, r * 0.7, 0xe6461e, 0.45);
    this.ring(() => p, r * 0.3, r * 1.7, 0xffdc96, 0.4);
    this.chunks(c, 12, FIRE, { speed: 5 * r, life: 0.55, size: 0.22 * r, up: 14 });
    this.chunks(c, 7, DEBRIS, { speed: 3.5 * r, life: 0.7, size: 0.2 * r, up: 18, lit: true });
    this.smoke(p, r * 0.6, 5);
    this.scorch(p, r * 0.8);
  }

  /** Sparks where a blow lands. big: a critical hit. */
  impact(pos: V3, color: Col, big = false) {
    this.chunks(pos, big ? 10 : 5, [color, mix(color, 0xffffff, 0.6)], { speed: big ? 22 : 13, life: big ? 0.4 : 0.28, size: big ? 0.6 : 0.4, up: 6 });
    if (big) this.burst(pos, 2.4, mix(color, 0xffffff, 0.5), 0.2);
  }

  /**
   * The bright crescent a blade leaves in the air: an arc at radius r around at(), centred on angle and reaching
   * half to each side. It is drawn in the direction of the cut and then thins out.
   */
  slash(at: At, r: number, angle: number, half: number, color: Col, dur = 0.28, height = 2.6) {
    const n = 9;
    const len = Math.abs((2 * half * r) / n) * 1.15;
    this.run(dur, (q) => {
      const c = at();
      const head = Math.min(1, q / 0.45);
      for (let i = 1; i <= n; i++) {
        const u = (i - 0.5) / n;
        if (u > head) continue;
        const a = angle - half + 2 * half * u;
        // thick in the middle, pointed at both ends
        const w = 1.5 * Math.sin(Math.PI * u) + 0.15;
        Q1.setFromAxisAngle(Y, -a);
        this.b.add('box', T1.set(c.x + Math.cos(a) * r, c.y + height, c.z + Math.sin(a) * r), Q1, w * (1 - 0.6 * q), 0.25, len, color, 0.9 * (1 - Math.max(0, (q - 0.4) / 0.6)));
      }
    });
  }

  // ---------- stone (Pebble) ----------

  /** Stone chips flying out of a point (a boulder landing, blocking or crumbling). spread: how far they fly. */
  rubble(pos: V3, n: number, spread: number, size = 0.55) {
    this.chunks(T4.set(pos.x, pos.y + 0.5, pos.z), n, STONE, { speed: Math.max(8, spread * 3.2), life: 0.6, size, up: 13, gravity: 46, lit: true });
  }

  /** A low cloud of dust kicked up at a point on the floor. */
  dust(pos: V3, r: number, n = 5) {
    this.smoke(pos, r, n, 0xc4b08e, 0.7);
  }

  /** Cracks split the floor: n jagged dark lines fanning out from pos around `angle`, each about len long. */
  cracks(pos: V3, angle: number, len: number, n = 5, dur = 0.8) {
    const segs = [] as { a: V3; b: V3; w: number; glow: boolean }[];
    for (let i = 1; i <= n; i++) {
      const a = angle + (i - (n + 1) / 2) * 0.42 + (rnd() - 0.5) * 0.2;
      let at = pos.clone().setY(pos.y + 0.09);
      const seg = (len / 3) * (0.8 + 0.5 * rnd());
      for (let j = 1; j <= 3; j++) {
        const aj = a + (rnd() - 0.5) * 0.7;
        const nxt = v(at.x + Math.cos(aj) * seg, at.y, at.z + Math.sin(aj) * seg);
        segs.push({ a: at, b: nxt, w: 0.75 - 0.17 * j, glow: j === 1 });
        at = nxt;
      }
    }
    this.run(dur, (q) => {
      const op = 0.9 * (1 - Math.max(0, (q - 0.4) / 0.6));
      for (const s of segs) {
        this.b.beam(s.a, s.b, s.w, 0.06, 0x1c1712, op, true);
        // a glowing seam inside the widest part of each crack
        if (s.glow) this.b.beam(s.a, s.b, s.w * 0.35, 0.07, 0xfdba74, op * 0.9);
      }
    });
  }

  /**
   * A ring of n stone shards that burst out of the floor around at() at radius r and sink back. Each is a chunky
   * pointed slab that juts up and outward, so it reads as a spike from the fight camera above; every other one is longer.
   */
  spikes(at: At, r: number, n: number, o: SpikeOpts = {}) {
    const height = o.height ?? 2.4, width = o.width ?? 1.1, dur = o.dur ?? 0.5;
    const turn = o.turn ?? rnd() * 2 * Math.PI;
    const set = o.colors ?? STONE;
    const list = [] as { color: THREE.Color; dark: THREE.Color; ang: number; len: number; tilt: number; w: number }[];
    for (let i = 1; i <= n; i++) {
      const color = new THREE.Color(set[i % set.length]);
      // two wedges back to back make one pointed slab; the second is a shade darker so the ridge shows
      list.push({ color, dark: mix(color, 0x000000, 0.18), ang: turn + (i / n) * 2 * Math.PI + (rnd() - 0.5) * 0.25, len: height * (i % 2 === 0 ? 1 : 0.68), tilt: 0.75 + 0.3 * rnd(), w: width * (0.85 + 0.3 * rnd()) });
    }
    const play = () => this.run(dur, (q) => {
      const c = at();
      // out fast, hold, sink back
      const up = q < 0.22 ? easeOut(q / 0.22) : q < 0.6 ? 1 : 1 - ((q - 0.6) / 0.4) ** 2;
      const rr = r + (o.grow ?? 0) * q;
      for (const k of list) {
        const len = Math.max(0.1, k.len * up);
        const out = T1.set(Math.cos(k.ang), 0, Math.sin(k.ang));
        const dir = T2.set(out.x * Math.cos(k.tilt), Math.sin(k.tilt), out.z * Math.cos(k.tilt));
        const side = T3.set(-out.z, 0, out.x);
        // the slab's frame: -Z runs to the tip, Y across its width, X through its thickness
        const zAxis = T4.copy(dir).negate();
        M1.makeBasis(T5.crossVectors(side, zAxis), side, zAxis);
        M1.setPosition(c.x + out.x * rr + dir.x * (len / 2 - 0.3), c.y + dir.y * (len / 2 - 0.3), c.z + out.z * rr + dir.z * (len / 2 - 0.3));
        M3.makeScale(k.w * 0.6, k.w / 2, len);
        M2.makeTranslation(0, k.w / 4, 0);
        this.b.put('wedge', M2.premultiply(M1).multiply(M3), k.color, 1, true);
        M2.makeRotationZ(Math.PI).setPosition(0, -k.w / 4, 0);
        this.b.put('wedge', M2.premultiply(M1).multiply(M3), k.dark, 1, true);
      }
    });
    if ((o.delay ?? 0) > 0) this.after(o.delay!, play);
    else play();
  }

  /** Growth (Pebble): stone shards push up around him and a band of sand spreads as he gets bigger. */
  growth(at: At, r: number) {
    this.ring(at, r + 0.4, r + 2.4, SAND, 0.45);
    this.spikes(at, r + 0.2, 8, { height: 2 + r * 0.6, width: 0.9 + r * 0.25, dur: 0.55, grow: 0.6 });
  }

  /**
   * Rockfist (Pebble): a great stone fist drops out of the sky onto the enemy. to() is the enemy's ground position
   * each frame (the fist follows them), from() the puncher's, size the fist's width. onLand(pos, angle) runs once
   * when it hits: angle is the direction of the punch.
   */
  fist(from: At, to: At, size: number, onLand: (pos: V3, angle: number) => void) {
    // Built pointing along -Z (the knuckles lead), 2.2 wide. The camera looks down on the back of the hand.
    const blocks: [number, number, number, number, number, number, number][] = [
      [2.2, 1.5, 2.0, 0, 0, 0, STONE[2]],
      [1.6, 1.3, 1.1, 0, 0, 1.5, STONE[1]], // wrist
      [1.9, 1.5, 0.35, 0, 0, 0.95, 0xd6a76c], // a bronze band round the wrist
      [0.6, 0.7, 1.3, 1.35, -0.2, -0.45, STONE[2]], // thumb
    ];
    for (let i = 0; i < 4; i++) {
      blocks.push([0.48, 0.62, 0.7, -0.81 + i * 0.54, 0.5, -1.15, 0xe2d8c6]); // knuckles
      blocks.push([0.48, 0.8, 0.5, -0.81 + i * 0.54, -0.3, -1.2, STONE[1]]); // fingers curled under
    }
    const s = size / 2.2;
    let landed = false;
    const DROP = 0.3;
    this.run(0.6, (q) => {
      const a = from(), b = to();
      const dx = b.x - a.x, dz = b.z - a.z;
      const k = Math.min(1, q / DROP);
      const fall = (1 - k * k) * (7 + size * 2);
      // squash as it lands
      const bump = q >= DROP && q < 0.42 ? Math.sin(((q - DROP) / 0.12) * Math.PI) * 0.14 : 0;
      if (Math.hypot(dx, dz) > 0.05) lookQuat(Q1, b, T1.set(b.x + dx, b.y, b.z + dz));
      else Q1.identity();
      // knuckles down and forward: a punch from above
      M1.compose(b, Q1, T2.set(1, 1, 1));
      M2.makeRotationX(-0.9).setPosition(0, 2.6 + size * 0.3 + fall - bump * size, -size * 0.15);
      M1.multiply(M2);
      const op = 1 - (q < 0.65 ? 0.35 * (1 - k) : (q - 0.65) / 0.35);
      for (const bl of blocks) {
        M2.makeScale(bl[0] * s, bl[1] * s, bl[2] * s).setPosition(bl[3] * s, bl[4] * s, bl[5] * s);
        this.b.put('box', M3.multiplyMatrices(M1, M2), bl[6], op, true);
      }
      if (!landed && q >= DROP) {
        landed = true;
        onLand(b.clone(), Math.atan2(dz, dx));
      }
    });
  }

  /**
   * Landslide (Pebble's ultimate): the ground heaves outward from him. A wave of earth spreads from r0 to R while
   * two rings of stone shards erupt as it passes, with rubble and dust.
   */
  landslide(at: At, r0: number, R: number) {
    const c = at().clone();
    this.ring(at, r0, R, SAND, 0.6);
    this.ring(at, r0 * 0.6, R * 0.82, 0x5c3a1a, 0.6);
    this.burst(T1.set(c.x, c.y + 1, c.z), r0 + 1.5, 0xfbbf24, 0.35);
    // the earth itself: a brown disc that swells under the wave and fades
    this.run(0.6, (q) => {
      const p = at();
      this.b.disc(T1.set(p.x, p.y + 0.07, p.z), r0 + (R - r0) * easeOut(q), 0.1, 0xa16207, 0.5 * (1 - q), true);
    });
    const turn = rnd() * 2 * Math.PI;
    this.spikes(at, r0 + (R - r0) * 0.45, 7, { height: 4.2, width: 2, dur: 0.7, delay: 0.05, turn });
    this.spikes(at, r0 + (R - r0) * 0.85, 9, { height: 5.6, width: 2.5, dur: 0.75, delay: 0.2, turn: turn + 0.35 });
    this.rubble(c, 12, R * 0.8, 0.7);
    for (let i = 1; i <= 5; i++) {
      const a = turn + (i / 5) * 2 * Math.PI;
      this.dust(T1.set(c.x + Math.cos(a) * R * 0.6, c.y, c.z + Math.sin(a) * R * 0.6), 2.2, 2);
    }
  }

  // ---------- iron (Brakka) ----------

  /**
   * Ironclad Challenge (Brakka's ultimate): a red war cry rolls out from him to radius R while iron thorns burst
   * out of the floor around him (his Thorns) and a steel-blue flash marks the shield.
   */
  challenge(at: At, r0: number, R: number) {
    const c = at().clone();
    this.ring(at, r0, R, CHALLENGE_RED, 0.5);
    this.ring(at, r0 * 0.5, R * 0.75, 0x7f1d1d, 0.5);
    this.ring(at, r0 + 2.2, r0 + 0.2, 0x93c5fd, 0.4);
    this.burst(T1.set(c.x, c.y + r0, c.z), r0 + 1.6, 0xfca5a5, 0.3);
    this.spikes(at, r0 + 0.1, 10, { height: 2.6 + r0 * 0.4, width: 0.8, dur: 0.75, turn: rnd() * 2 * Math.PI, colors: IRON });
    this.chunks(T1.set(c.x, c.y + 0.6, c.z), 10, [CHALLENGE_RED, 0xffffff], { speed: 20, life: 0.4, size: 0.45, flat: true });
  }

  /**
   * The taunt's chain (Ironclad Challenge): Brakka throws a chain that flies to the enemy, whips around them and
   * pulls tight, and holds them on it until alive() turns false; then it snaps into flying links.
   * from() is the thrower's chest, to() the centre of the enemy's body and rad() its radius, all read every frame.
   * onCatch() runs once, when the chain first reaches the enemy.
   */
  chain(from: At, to: At, rad: () => number, alive: () => boolean, onCatch?: () => void) {
    const THROW = 0.2, WRAP = 0.26, TURNS = 2.25, GAP = 0.72, MAX_SPAN = 46;
    const nWrap = clamp(Math.ceil((TURNS * 2 * Math.PI * (rad() + 0.3)) / GAP), 12, 44);
    let s = 0, caught = false;
    const a = v(), c = v(), b = v(), p0 = v(), p1 = v();
    const link = (at: V3, toward: V3, i: number) => {
      if (at.distanceTo(toward) < 0.01) return;
      lookQuat(Q1, at, toward);
      if (i % 2 === 0) Q1.multiply(Q2.setFromAxisAngle(T4.set(0, 0, 1), Math.PI / 2));
      this.b.add('box', at, Q1, 0.5, 0.2, 0.82, IRON[i % 2 === 0 ? 0 : 1], 1, true);
    };
    this.loop((dt) => {
      s += dt;
      if (s > THROW && !alive()) {
        // it lets go: the links fly apart
        this.chunks(c, 10, IRON, { speed: 15, life: 0.45, size: 0.5, up: 9, lit: true });
        this.chunks(T1.lerpVectors(a, c, 0.5), 5, IRON, { speed: 9, life: 0.4, size: 0.45, up: 7, lit: true });
        return false;
      }
      a.copy(from());
      c.copy(to());
      const r = rad(), rr = r + 0.3;
      const fx = a.x - c.x, fz = a.z - c.z;
      const a0 = Math.hypot(fx, fz) > 0.05 ? Math.atan2(fz, fx) : 0;
      // a point on the coil around the enemy: u 0..1 from where the chain arrives, winding down the body
      const squeeze = s > THROW + WRAP ? 0.12 * Math.abs(Math.sin((s - THROW - WRAP) * 9)) : 0;
      const coil = (out: V3, u: number) => {
        const th = a0 + u * TURNS * 2 * Math.PI;
        return out.set(c.x + Math.cos(th) * (rr - squeeze), c.y + r * (0.35 - 0.7 * u), c.z + Math.sin(th) * (rr - squeeze));
      };
      const hq = easeOut(Math.min(1, s / THROW));
      const wq = clamp((s - THROW) / WRAP, 0, 1);
      // thrown in an arc, pulled straight as it wraps, and it shivers a little while it holds
      const arc = 2.6 * (1 - wq) + (wq >= 1 ? 0.12 * Math.sin(s * 22) : 0);
      coil(b, 0);
      const len = a.distanceTo(b);
      const along = (out: V3, u: number) => out.lerpVectors(a, b, u).setY(out.y + Math.sin(Math.PI * u) * arc);
      const n = Math.min(MAX_SPAN, Math.max(1, Math.ceil(len / GAP)));
      if (len > 0.3) {
        for (let i = 1; i <= n; i++) {
          const u = (i - 0.5) / n;
          if (u <= hq) link(along(p0, u), along(p1, u + 0.5 / n), i);
        }
      }
      for (let i = 1; i <= nWrap; i++) {
        const u = (i - 0.5) / nWrap;
        if (u <= wq) link(coil(p0, u), coil(p1, u + 0.5 / nWrap), i);
      }
      // the weight on the end of the chain, and the red glow along it once it is tight
      this.b.ball(wq > 0 ? coil(p0, wq) : along(p0, hq), 0.95, IRON[1], 1, true);
      if (wq >= 1 && len > 0.3) {
        const w = 0.3 + 0.12 * Math.sin(s * 14);
        this.b.beam(a, b, w, w, CHALLENGE_RED, 0.45);
      }
      if (!caught && s >= THROW) {
        caught = true;
        this.chunks(b, 7, [IRON[2], CHALLENGE_RED], { speed: 15, life: 0.3, size: 0.4, up: 6 });
        onCatch?.();
      }
      return true;
    });
  }

  // ---------- fire (Searra) ----------

  /** One tongue of flame at age q (0 just lit, 1 burnt out): a chunk that shrinks and reddens as it rises. */
  private tongue(x: number, y: number, z: number, size: number, q: number, turn: number) {
    const s = size * (1.4 - 1.1 * q);
    Q1.setFromAxisAngle(Y, turn).multiply(Q2.setFromEuler(E1.set(0.5, 0, 0.6)));
    const c = q < 0.35 ? mix(0xffec82, 0xff962d, q / 0.35) : mix(0xff962d, 0xbe2818, (q - 0.35) / 0.65);
    this.b.add('box', T1.set(x, y, z), Q1, s, s * 1.5, s, c, 0.95 - 0.75 * q * q);
  }

  /**
   * n tongues of flame that leap up and burn out. place(i, out) puts each one's foot (it is asked again every
   * frame, so the fire can follow something); each starts a little after the one before, over `stagger` seconds.
   */
  flames(n: number, place: (i: number, out: V3) => void, o: { size?: number; rise?: number; life?: number; stagger?: number } = {}) {
    const size = o.size ?? 1.2, rise = o.rise ?? 4, life = o.life ?? 0.45, stagger = o.stagger ?? 0;
    const seeds = Array.from({ length: n }, () => rnd());
    const total = life + stagger;
    const at = v();
    this.run(total, (q) => {
      const t = q * total;
      for (let i = 0; i < n; i++) {
        const k = (t - (stagger * i) / n) / life;
        if (k < 0 || k >= 1) continue;
        place(i, at);
        this.tongue(at.x, at.y + 0.4 + rise * k * (0.7 + 0.6 * seeds[i]), at.z, size * (0.75 + 0.5 * seeds[i]), k, seeds[i] * 6 + t * 3);
      }
    });
  }

  /**
   * Claw marks (Searra's basic attack): three gashes side by side raked across the enemy, drawn in from one end and
   * fading. at() is the middle of the enemy's body, angle the direction of the blow, size the body's radius.
   */
  claws(at: At, angle: number, size: number, color: Col = 0xff3b30, dur = 0.3) {
    // the gashes cross the line of the blow at a slant, like a swipe from the attacker's weapon hand
    const phi = angle + Math.PI / 2 - 0.55;
    const ux = Math.cos(phi), uz = Math.sin(phi);
    const L = size * 2.1, gap = size * 0.5, n = 6;
    const hot = mix(color, 0xfff0d0, 0.7);
    Q2.setFromAxisAngle(Y, -(phi - Math.PI / 2));
    const q2 = Q2.clone();
    this.run(dur, (q) => {
      const c = at();
      const head = Math.min(1, q / 0.4);
      const fade = 1 - Math.max(0, (q - 0.45) / 0.55);
      for (let m = -1; m <= 1; m++) {
        // the middle claw reaches a little farther
        const len = L * (m === 0 ? 1 : 0.82);
        const ox = -uz * gap * m + Math.cos(angle) * 0.15 * size * Math.abs(m), oz = ux * gap * m + Math.sin(angle) * 0.15 * size * Math.abs(m);
        for (let i = 1; i <= n; i++) {
          const u = (i - 0.5) / n;
          if (u > head) continue;
          const w = (0.16 + 0.5 * Math.sin(Math.PI * u)) * Math.max(0.6, size / 3);
          const d = (u - 0.5) * len;
          T1.set(c.x + ox + ux * d, c.y + size * 0.75, c.z + oz + uz * d);
          this.b.add('box', T1, q2, w, 0.22, (len / n) * 1.12, color, 0.95 * fade);
          this.b.add('box', T1.setY(T1.y + 0.06), q2, w * 0.4, 0.22, (len / n) * 1.12, hot, fade);
        }
      }
    });
  }

  /** Fireblast landing: a flash, fire leaping up over a circle of radius r, embers and a scorch mark. */
  fireBurst(pos: V3, r: number) {
    const p = pos.clone();
    const c = pos.clone().setY(pos.y + 1.4);
    this.burst(c, r * 0.45, 0xfff3c0, 0.16);
    this.burst(c, r * 0.8, 0xff8a1e, 0.36);
    this.ring(() => p, r * 0.3, r * 1.15, 0xffc850, 0.4);
    const spots = Array.from({ length: 12 }, (_, i) => {
      const a = i * 2.39996, d = r * 0.95 * Math.sqrt((i + 0.5) / 12);
      return [Math.cos(a) * d, Math.sin(a) * d];
    });
    this.flames(12, (i, out) => out.set(p.x + spots[i][0], p.y, p.z + spots[i][1]), { size: 1.5, rise: 5, life: 0.5, stagger: 0.18 });
    this.chunks(c, 9, FIRE, { speed: 4 * r, life: 0.5, size: 0.5, up: 13 });
    this.scorch(p, r * 0.7, 1.6);
  }

  /**
   * Dragonborn (Searra's ultimate): she bursts into the dragon. A white-hot flash, rings of fire rolling out to R,
   * a crown of flames around her and two wings of flame that snap open to either side of her (as the camera sees her).
   */
  dragonRoar(at: At, r0: number, R: number) {
    const c0 = at().clone();
    this.burst(T2.set(c0.x, c0.y + r0, c0.z), r0 + 2.5, 0xfff6d0, 0.22);
    this.burst(T2.set(c0.x, c0.y + r0, c0.z), r0 + 4.5, 0xff7a1a, 0.5);
    this.ring(at, r0, R, 0xffd84d, 0.55);
    this.ring(at, r0 * 0.5, R * 0.75, 0xff5a14, 0.6);
    const turn = rnd() * 6.28;
    this.flames(18, (i, out) => {
      const c = at(), a = turn + (i / 18) * 2 * Math.PI;
      out.set(c.x + Math.cos(a) * (r0 + 1.2), c.y, c.z + Math.sin(a) * (r0 + 1.2));
    }, { size: 1.9, rise: 6.5, life: 0.55, stagger: 0.25 });
    const a = v(), b = v();
    this.run(0.6, (q) => {
      const c = at();
      const open = Math.min(1, q / 0.3), fade = 1 - Math.max(0, (q - 0.5) / 0.5);
      for (const sd of [1, -1]) {
        for (let i = 0; i < 3; i++) {
          // feathers fan from straight back out to the side
          const th = sd * (0.45 + i * 0.5) * open;
          const L = (r0 * 3 - i * r0 * 0.45) * (0.4 + 0.6 * open);
          a.set(c.x + sd * r0 * 0.4, c.y + r0 * 1.5, c.z);
          b.set(a.x + Math.sin(th) * L, a.y + 1.2, a.z - Math.cos(th) * L);
          this.b.beam(a, b, 1.5 - i * 0.25, 0.3, i % 2 ? 0xff7a1a : 0xdc2626, 0.85 * fade);
          this.b.beam(a, T3.lerpVectors(a, b, 0.62), 0.6, 0.34, 0xfde047, 0.8 * fade);
        }
      }
    });
    this.chunks(T2.set(c0.x, c0.y + 1, c0.z), 16, FIRE, { speed: 22, life: 0.6, size: 0.6, up: 15 });
  }

  /**
   * Gorge (Searra's dragon): two rows of fangs snap shut on the enemy from either side of the blow, with a red
   * flash as they meet. at() is the middle of the enemy's body, rad its radius, angle the direction of the bite.
   */
  bite(at: At, rad: number, angle: number, dur = 0.42) {
    const n = 5;
    let snapped = false;
    this.run(dur, (q) => {
      const c = at();
      // open wide, slam shut, hold, fade
      const k = q < 0.3 ? (q / 0.3) ** 2 : 1;
      const gapR = rad + 2.6 - (rad + 2.2) * k;
      const fade = 1 - Math.max(0, (q - 0.6) / 0.4);
      for (const sd of [1, -1]) {
        for (let i = 0; i < n; i++) {
          // a row of fangs across the line of the bite, the middle ones longest, points toward the other row
          const u = i - (n - 1) / 2;
          const len = (1.9 - 0.28 * Math.abs(u)) * Math.max(0.8, rad / 3);
          const nx = -Math.sin(angle) * sd, nz = Math.cos(angle) * sd;
          const px = Math.cos(angle) * u * rad * 0.44 + nx * (gapR + len / 2);
          const pz = Math.sin(angle) * u * rad * 0.44 + nz * (gapR + len / 2);
          // a wedge on its side: from above it is a triangle, its point toward the other row
          Q1.setFromAxisAngle(Y, Math.atan2(nx, nz)).multiply(Q2.setFromAxisAngle(T4.set(0, 0, 1), Math.PI / 2));
          this.b.add('wedge', T1.set(c.x + px, c.y + rad * 0.55, c.z + pz), Q1, 0.55, rad * 0.4, len, i % 2 ? 0xfff3dc : 0xffffff, fade);
          Q1.setFromAxisAngle(Y, Math.atan2(nx, nz)).multiply(Q2.setFromAxisAngle(T4.set(0, 0, 1), -Math.PI / 2));
          this.b.add('wedge', T1, Q1, 0.55, rad * 0.4, len, 0xe8d8bc, fade);
        }
      }
      if (!snapped && q >= 0.3) {
        snapped = true;
        this.burst(c, rad + 1.5, 0xff3b30, 0.22);
        this.chunks(c, 8, [0xff3b30, 0xffe0c0], { speed: 16, life: 0.35, size: 0.45, up: 8 });
      }
    });
  }

  /**
   * Fury Wing (Searra's dragon): a claw crescent across her front, then fire breath that rolls out over a half
   * circle from r0 to R, centred on `angle`.
   */
  breath(at: At, angle: number, r0: number, R: number, dur = 0.55) {
    this.slash(at, r0 + 2, angle, 1.35, 0xffe6b0, 0.3, 2.8);
    const n = 15;
    const seeds = Array.from({ length: n * 3 }, () => rnd());
    this.run(dur, (q) => {
      const c = at();
      const fade = 1 - Math.max(0, (q - 0.6) / 0.4);
      // the floor under the breath lights up
      for (let row = 0; row < 3; row++) {
        // three waves of flame, one behind the other
        const k = clamp(q * 1.25 - row * 0.14, 0, 1);
        if (k <= 0) continue;
        const r = r0 + (R - r0) * easeOut(k);
        for (let i = 0; i < n; i++) {
          const sd = seeds[row * n + i];
          const a = angle + (((i + 0.5) / n) * 2 - 1) * (Math.PI / 2) * 0.96 + (sd - 0.5) * 0.1;
          const age = clamp(k * 0.75 + (1 - fade) * 0.6 + sd * 0.15, 0, 0.98);
          this.tongue(c.x + Math.cos(a) * r, c.y + 0.6 + 2.2 * k * sd + row * 0.3, c.z + Math.sin(a) * r, 2.1 - row * 0.35, age, sd * 6 + q * 5);
        }
      }
    });
    const p = at().clone();
    this.chunks(T2.set(p.x + Math.cos(angle) * (r0 + 2), p.y + 1.5, p.z + Math.sin(angle) * (r0 + 2)), 10, FIRE, { speed: 24, life: 0.5, size: 0.5, up: 9 });
  }

  /** The dragon form ends: it goes up in smoke and a last ring of embers. */
  formPuff(pos: V3, r: number) {
    const p = pos.clone();
    this.smoke(p, r + 1.5, 7, 0x5a4a48, 0.8);
    this.ring(() => p, r * 0.5, r + 3, 0xff8a3d, 0.4);
    this.chunks(T2.set(p.x, p.y + r, p.z), 10, FIRE, { speed: 12, life: 0.5, size: 0.45, up: 12 });
  }

  // ---- Jinhou

  /** Ruyi Thrust: the staff shoots out of `from` to where the enemy stood and snaps back. */
  staffThrust(from: V3, to: V3, thick = 1, gold = false) {
    const a = from.clone().setY(3), b = to.clone().setY(2.6);
    const dir = b.clone().sub(a);
    const len = dir.length();
    if (len < 0.1) return;
    dir.divideScalar(len);
    const turn = new THREE.Quaternion().setFromUnitVectors(Y, dir);
    const w = 0.62 * thick;
    this.run(0.34, (q) => {
      const u = q < 0.32 ? easeOut(q / 0.32) : q < 0.6 ? 1 : 1 - (q - 0.6) / 0.4;
      const L = Math.max(0.1, len * u);
      this.b.add('cyl', T1.copy(a).addScaledVector(dir, L / 2), turn, w, L, w, gold ? 0xf59e0b : 0xdc2626, 1, true);
      this.b.add('cyl', T1.copy(a).addScaledVector(dir, L), turn, w * 1.6, 1.1, w * 1.6, 0xfbbf24, 1, true);
      this.b.add('cyl', T1.copy(a).addScaledVector(dir, L / 2), turn, w * 2.6, L, w * 2.6, 0xffb060, 0.28 * (1 - q));
    });
    this.after(0.1, () => {
      this.ring(() => b, 0.4, 2.6 * thick, 0xfbbf24, 0.25);
      this.burst(b, 1.6 * thick, 0xffe08a, 0.2);
    });
  }

  /** A clone of his appears or goes: a puff of cloud and a spray of golden hairs. */
  hairs(pos: V3, n: number) {
    const p = pos.clone();
    this.smoke(p, 3, 4, 0xf4e6c8, 0.5);
    const list = Array.from({ length: n }, (_, i) => ({ a: (i / n) * 2 * Math.PI + rnd() * 0.5, up: 3 + 5 * rnd(), d: 3 + 2.5 * rnd(), roll: rnd() * 6 }));
    this.run(0.55, (q) => {
      for (const h of list) {
        const d = h.d * easeOut(q);
        T1.set(p.x + Math.cos(h.a) * d, p.y + 1.5 + h.up * q - 7 * q * q, p.z + Math.sin(h.a) * d);
        this.b.add('box', T1, Q1.setFromEuler(E1.set(h.roll + q * 6, h.a, 0)), 0.16, 1.1, 0.16, hairColor(h.roll), 1 - q * q);
      }
    });
  }

  /** Seventy-Two Changes: golden hairs circle him for as long as he attacks faster. */
  changes(at: At, r: number, alive: () => boolean) {
    this.ring(at, r + 3, r, 0xfde68a, 0.4);
    this.loop(() => {
      if (!alive()) return false;
      const c = at();
      for (let i = 0; i < 6; i++) {
        const a = this.clock * 7 + (i / 6) * 2 * Math.PI, h = 1 + 3.5 * ((this.clock * 0.9 + i / 6) % 1);
        T1.set(c.x + Math.cos(a) * (r + 0.4), h, c.z + Math.sin(a) * (r + 0.4));
        this.b.add('box', T1, Q1.setFromEuler(E1.set(0, -a, 0.4)), 0.16, 0.9, 0.16, 0xfcd34d, 0.9 - 0.15 * h);
      }
      return true;
    });
  }

  // ---- Tilly and Bolt

  /** Rattle: the air shakes out to R and is dragged back in toward him, bolts and nuts with it. */
  rattle(at: V3, R: number) {
    const p = at.clone();
    this.burst(T2.copy(p).setY(1.5), 2.6, 0xfff3b0, 0.25);
    this.ring(() => p, 1, R, 0xfde68a, 0.22);
    for (let i = 0; i < 3; i++) this.after(0.12 + i * 0.09, () => this.ring(() => p, R * (1 - i * 0.12), 1.5, i % 2 ? 0xfcd34d : 0xd4a64a, 0.34));
    const n = 14;
    this.run(0.5, (q) => {
      const d = q < 0.35 ? R * easeOut(q / 0.35) : R * (1 - ((q - 0.35) / 0.65) ** 2);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 2 * Math.PI + Math.sin(this.clock * 60 + i) * 0.05;
        T1.set(p.x + Math.cos(a) * d, 0.7 + Math.sin(q * 25 + i * 2) * 0.3, p.z + Math.sin(a) * d);
        this.b.add('box', T1, Q1.setFromEuler(E1.set(q * 12, a, q * 9)), 0.5, 0.28, 0.5, i % 2 ? 0xd4a64a : 0x9aa7b4, 1, true);
      }
    });
  }

  /** Overwind: Bolt goes up in a brass fireball out to R. His parts are drawn by the arena. */
  overwind(at: V3, R: number) {
    const p = at.clone();
    this.explosion(p, Math.min(8, R * 0.6));
    this.ring(() => p, 1, R, 0xfcd34d, 0.4);
    this.ring(() => p, 1, R * 0.7, 0xffffff, 0.3);
    this.chunks(T2.copy(p).setY(1.5), 16, [0xd4a64a, 0xb8862e, 0xfcd34d, 0x9aa7b4], { speed: 22, life: 0.7, size: 0.7, up: 16, lit: true });
  }

  /** Brass sparks: a part picked up, or Bolt whole again. */
  brassSparks(at: V3, big = false) {
    const p = at.clone();
    this.ring(() => p, 0.5, big ? 5 : 3, 0xfde68a, 0.35);
    this.chunks(T2.copy(p).setY(1.2), big ? 14 : 7, [0xfcd34d, 0xfff7d6], { speed: 9, life: 0.45, size: 0.35, up: 13 });
  }
}

const HAIR = [0xfbbf24, 0xfde68a, 0xc98a3c];
const hairColor = (x: number) => HAIR[Math.floor(x) % HAIR.length];
