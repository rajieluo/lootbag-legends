/**
 * Drawing kit for the painted item art (Dec 10 overhaul, style A "Painted"): small SVG builders plus a gradient context.
 * Painted rules: no ink outline, light from the top-left (lit plane left, shaded plane right), soft glows on magic parts.
 * Glows, highlights and small details pass `NS` (stroke="none") so an optional outline pass skips them.
 */
import { shade } from './itemStyle';
export { shade };

export type Stop = [number, string, number?];
/** Gradient factory: each call adds a gradient to the current drawing's <defs> and returns its `url(#id)`. */
export type Ctx = {
  lin(stops: Stop[], x1?: number, y1?: number, x2?: number, y2?: number): string;
  rad(stops: Stop[], cx?: number, cy?: number, r?: number): string;
};
export type Draw = (c: Ctx) => string;

export function makeCtx(prefix: string): { c: Ctx; defs: () => string } {
  const out: string[] = [];
  let k = 0;
  const st = (s: Stop[]) => s.map(([o, col, a]) => `<stop offset="${o}" stop-color="${col}"${a !== undefined ? ` stop-opacity="${a}"` : ''}/>`).join('');
  const c: Ctx = {
    lin: (s, x1 = 0, y1 = 0, x2 = 0, y2 = 1) => { const id = `${prefix}g${k++}`; out.push(`<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${st(s)}</linearGradient>`); return `url(#${id})`; },
    rad: (s, cx = 0.5, cy = 0.5, r = 0.5) => { const id = `${prefix}g${k++}`; out.push(`<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${st(s)}</radialGradient>`); return `url(#${id})`; },
  };
  return { c, defs: () => out.join('') };
}

export const NS = 'stroke="none"';
const f = (n: number) => +n.toFixed(1);
export const pts = (p: number[]) => p.map(f).join(' ');
export const poly = (p: number[], fill: string, extra = '') => `<polygon points="${pts(p)}" fill="${fill}" ${extra}/>`;
export const path = (d: string, fill: string, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
export const circ = (cx: number, cy: number, r: number, fill: string, extra = '') => `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="${fill}" ${extra}/>`;
export const rect = (x: number, y: number, w: number, h: number, fill: string, rx = 0, extra = '') => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${rx}" fill="${fill}" ${extra}/>`;
export const ell = (cx: number, cy: number, rx: number, ry: number, fill: string, extra = '') => `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(rx)}" ry="${f(ry)}" fill="${fill}" ${extra}/>`;
/** An open stroke (detail line); never outlined. */
export const line = (d: string, color: string, w: number, extra = '') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
export const g = (t: string, b: string, extra = '') => `<g transform="${t}" ${extra}>${b}</g>`;
/** A 4-point sparkle. */
export const spark = (x: number, y: number, r: number, fill = '#fff6c9') =>
  poly([x, y - r, x + r * 0.22, y - r * 0.22, x + r, y, x + r * 0.22, y + r * 0.22, x, y + r, x - r * 0.22, y + r * 0.22, x - r, y, x - r * 0.22, y - r * 0.22], fill, NS);
/** A 5-point star. */
export const star = (x: number, y: number, r: number, fill: string, ir = 0.45, extra = '') => {
  const p: number[] = [];
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * ir : r; p.push(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  return poly(p, fill, extra);
};
export const heartD = (x: number, y: number, r: number) =>
  `M${x} ${y + r} C${x - r * 1.6} ${y - r * 0.1} ${x - r * 0.9} ${y - r * 1.3} ${x} ${y - r * 0.45} C${x + r * 0.9} ${y - r * 1.3} ${x + r * 1.6} ${y - r * 0.1} ${x} ${y + r}Z`;
/** A soft radial glow (no outline). */
export const glow = (c: Ctx, cx: number, cy: number, rx: number, ry: number, col: string, a = 0.45) =>
  ell(cx, cy, rx, ry, c.rad([[0, col, a], [0.55, col, a * 0.35], [1, col, 0]]), NS);
/** Light comes from the top-left: how lit a facet facing angle a (radians, SVG coords) is, -1..1. */
export const lightK = (a: number) => Math.cos(a - (225 * Math.PI) / 180);
/** Spikes around a circle, each split into a lit half and a shaded half. */
export const spikes2 = (cx: number, cy: number, r0: number, r1: number, n: number, half: number, lit: string, dark: string, rot = -Math.PI / 2) => {
  let s = '';
  for (let i = 0; i < n; i++) {
    const a = rot + (i / n) * Math.PI * 2;
    const P = (ang: number, r: number) => [cx + Math.cos(ang) * r, cy + Math.sin(ang) * r];
    const k = lightK(a);
    const left = [...P(a - half, r0), ...P(a, r1), ...P(a, r0 - 4)], right = [...P(a, r0 - 4), ...P(a, r1), ...P(a + half, r0)];
    const leftLit = lightK(a - Math.PI / 2) > lightK(a + Math.PI / 2);
    s += poly(left, shade(leftLit ? lit : dark, k * 0.15)) + poly(right, shade(leftLit ? dark : lit, k * 0.15));
  }
  return s;
};
/** Common gradients: a metal/material lit top-left to shaded bottom-right, from one base colour. */
export const lit = (c: Ctx, base: string, amt = 1, x2 = 1, y2 = 1) => c.lin([[0, shade(base, 0.35 * amt)], [0.45, base], [1, shade(base, -0.4 * amt)]], 0, 0, x2, y2);
/** A sphere-ish radial fill from one base colour. */
export const ball = (c: Ctx, base: string, amt = 1) => c.rad([[0, shade(base, 0.5 * amt)], [0.55, base], [1, shade(base, -0.45 * amt)]], 0.35, 0.3, 0.75);
