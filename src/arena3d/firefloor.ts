import * as THREE from 'three';
import { ARENA } from '../sim/combat';
import { FIRE_COLS, FIRE_ROWS } from '../sim/combat';
import { SCALE } from './fighter';

/**
 * Searra's burning floor: one quad over the arena, one draw call however much of it is alight.
 *
 * The lit cells live in a tiny texture (one texel a cell, red = side 0's fire, green = side 1's). The shader reads it
 * smoothed and bent by slow noise, so a patch has a ragged, creeping edge instead of the grid's corners, and paints
 * a bed of fire: red at its coolest, orange through most of it, yellow in the hottest veins, with a red rim where it
 * meets clean floor. It covers most of the floor's own colour, because a thin red over sand or ice turns to brown.
 * It is meant to sit quietly under the fight: it drifts slowly and nothing flashes.
 *
 * Cost: one texture read and three cheap noise lookups a pixel, and nothing at all until the first cell is lit.
 */

/** Coolest, body and hottest colour of a fire. */
export type FirePalette = readonly [number, number, number];
export const FIRE_ORANGE: FirePalette = [0xd9260a, 0xff7a14, 0xffd23c];
/** The opponent's fire in a mirror match. */
export const FIRE_VIOLET: FirePalette = [0x6a22d0, 0xa855f7, 0xe9c4ff];

const rgb = (hex: number) => new THREE.Vector3(((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255);

const VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const FRAG = /* glsl */ `
precision highp float;
uniform sampler2D map;
uniform float t;
uniform vec2 cells;
uniform vec3 dark[2];
uniform vec3 mid[2];
uniform vec3 hot[2];
varying vec2 vUv;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
void main() {
  vec2 p = vUv * cells;
  // bend the lookup a little, slowly, so the edge of a patch is ragged and creeps
  float w = noise(p * 1.3 + vec2(0.0, t * 0.2));
  float w2 = noise(p * 1.3 + vec2(7.3, -t * 0.15));
  vec2 m = texture2D(map, vUv + (vec2(w, w2) - 0.5) * 0.9 / cells).rg;
  float a0 = smoothstep(0.3, 0.62, m.r), a1 = smoothstep(0.3, 0.62, m.g);
  float a = max(a0, a1);
  if (a < 0.01) discard;
  // whose fire: where both burn, they share the ground in bands
  float k = a1 / (a0 + a1 + 1e-4);
  if (a0 > 0.5 && a1 > 0.5) k = smoothstep(0.45, 0.55, noise(p * 0.35 + 3.1));
  vec3 D = mix(dark[0], dark[1], k), M = mix(mid[0], mid[1], k), H = mix(hot[0], hot[1], k);
  // hot veins drifting through the red
  float n = noise(p * 1.5 + vec2(t * 0.12, -t * 0.3)) * 0.65 + w * 0.35;
  float body = smoothstep(0.22, 0.58, n);
  float vein = smoothstep(0.56, 0.86, n);
  float rim = a * (1.0 - a) * 4.0;
  vec3 col = mix(D, M, body * (1.0 - rim * 0.8));
  col = mix(col, H, vein * 0.8);
  gl_FragColor = vec4(col, a * (0.8 + 0.12 * vein));
}`;

export class FireFloor {
  readonly mesh: THREE.Mesh;
  private data = new Uint8Array(FIRE_COLS * FIRE_ROWS * 4);
  private tex: THREE.DataTexture;
  private mat: THREE.ShaderMaterial;

  /** palettes: each side's fire colours. */
  constructor(palettes: readonly [FirePalette, FirePalette]) {
    this.tex = new THREE.DataTexture(this.data, FIRE_COLS, FIRE_ROWS, THREE.RGBAFormat);
    this.tex.magFilter = this.tex.minFilter = THREE.LinearFilter;
    this.tex.needsUpdate = true;
    this.mat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: {
        map: { value: this.tex }, t: { value: 0 }, cells: { value: new THREE.Vector2(FIRE_COLS, FIRE_ROWS) },
        dark: { value: palettes.map((q) => rgb(q[0])) }, mid: { value: palettes.map((q) => rgb(q[1])) }, hot: { value: palettes.map((q) => rgb(q[2])) },
      },
    });
    // The arena's floor in world space; uv runs with the sim's x and y, so a texel is a fire cell.
    const hw = ARENA.w / 2 / SCALE, hh = ARENA.h / 2 / SCALE;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([-hw, 0, -hh, hw, 0, -hh, -hw, 0, hh, hw, 0, hh], 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1], 2));
    geo.setIndex([0, 2, 1, 1, 2, 3]);
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.position.y = 0.06;
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1;
    this.mesh.visible = false;
  }

  /** Light a cell of a side's grid. */
  light(side: number, cell: number) {
    this.data[cell * 4 + side] = 255;
    this.tex.needsUpdate = true;
    this.mesh.visible = true;
  }

  tick(clock: number) {
    this.mat.uniforms.t.value = clock;
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.mat.dispose();
    this.tex.dispose();
  }
}
