/**
 * Arena floors: flat 2D backdrops for the fight screen, hand-authored as SVG like the item and champion art.
 *
 * Each one is a 664 x 664 picture: the 640 x 640 arena plus the 12 px rim around it, with the same cut
 * corners as the walls. They are rasterised once into a texture (src/ui/arenaView.ts) and drawn as a
 * single image, so a detailed floor costs the same per frame as a plain one.
 *
 * Rules for a floor: keep the middle calm and mid-to-dark so fighters, range rings, fire and damage
 * numbers read on top of it; put the detail at the edges and in the rim.
 */

const S = 664;
const PAD = 12;
const CUT = 34;

/** The arena octagon, grown (negative) or shrunk (positive) by `inset` px. Same shape as the wall rims. */
function oct(inset: number): string {
  const a = PAD + CUT + inset * 0.4, b = PAD + inset, far = S - PAD - inset, farC = S - PAD - CUT - inset * 0.4;
  return `M${a} ${b}L${farC} ${b}L${far} ${a}L${far} ${farC}L${farC} ${far}L${a} ${far}L${b} ${farC}L${b} ${a}Z`;
}

/** Small seeded generator so scattered details land in the same place every time. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const f = (n: number) => n.toFixed(1);
const M = S / 2;

/** `n` points scattered over the floor; `edge` 0..1 pushes them away from the middle. */
function scatter(seed: number, n: number, edge = 0): { x: number; y: number; r: () => number }[] {
  const r = rng(seed);
  const out = [];
  let guard = 0;
  while (out.length < n && guard++ < n * 40) {
    const x = PAD + r() * (S - PAD * 2), y = PAD + r() * (S - PAD * 2);
    const d = Math.hypot(x - M, y - M) / (S / 2);
    if (d < edge * (0.75 + r() * 0.35)) continue;
    out.push({ x, y, r });
  }
  return out;
}

/** A jagged line from (x, y) heading `ang`, in `steps` segments of about `len` px. */
function crack(r: () => number, x: number, y: number, ang: number, steps: number, len: number, wobble = 0.7): string {
  let d = `M${f(x)} ${f(y)}`;
  for (let i = 0; i < steps; i++) {
    ang += (r() - 0.5) * wobble;
    x += Math.cos(ang) * len * (0.6 + r() * 0.8);
    y += Math.sin(ang) * len * (0.6 + r() * 0.8);
    d += `L${f(x)} ${f(y)}`;
  }
  return d;
}

interface Floor {
  name: string;
  /** One line for the picker. */
  blurb: string;
  /** Rim colours, outside in. */
  rim: [string, string];
  defs: string;
  /** Drawn clipped to the floor octagon. */
  floor: string;
  /** Drawn on top of everything, unclipped (rim studs and the like). */
  over?: string;
}

// ---------------------------------------------------------------------------------------------------------

function sands(): Floor {
  const rings = [70, 130, 190, 250, 310, 370].map((rad, i) => `<circle cx="${M}" cy="${M}" r="${rad}" fill="none" stroke="#e8c98a" stroke-opacity="${0.1 - i * 0.008}" stroke-width="${i % 2 ? 5 : 9}"/>`).join('');
  const specks = scatter(11, 150).map((p) => `<circle cx="${f(p.x)}" cy="${f(p.y)}" r="${f(1 + p.r() * 2.2)}" fill="${p.r() < 0.5 ? '#3d2c17' : '#c9a66b'}" fill-opacity="${f(0.25 + p.r() * 0.3)}"/>`).join('');
  const stones = scatter(12, 16, 0.85).map((p) => {
    const w = 7 + p.r() * 9;
    return `<ellipse cx="${f(p.x)}" cy="${f(p.y)}" rx="${f(w)}" ry="${f(w * 0.7)}" fill="#4a3a26"/><ellipse cx="${f(p.x - 1.5)}" cy="${f(p.y - 2)}" rx="${f(w * 0.8)}" ry="${f(w * 0.5)}" fill="#8f7a58"/>`;
  }).join('');
  const scuffs = scatter(13, 14, 0.3).map((p) => {
    const a = p.r() * 6.28, l = 18 + p.r() * 26;
    return `<path d="M${f(p.x)} ${f(p.y)}q${f(Math.cos(a) * l * 0.5 + 6)} ${f(Math.sin(a) * l * 0.5 - 6)} ${f(Math.cos(a) * l)} ${f(Math.sin(a) * l)}" fill="none" stroke="#3d2c17" stroke-opacity=".22" stroke-width="4" stroke-linecap="round"/>`;
  }).join('');
  // Rim: sandstone blocks, with a bronze stud on each cut corner.
  const blocks: string[] = [];
  for (let i = 0; i < 12; i++) {
    const t = 60 + i * 49.5;
    blocks.push(`<path d="M${t} 0v12M${t} ${S - 12}v12M0 ${t}h12M${S - 12} ${t}h12" stroke="#7a6440" stroke-width="2.5"/>`);
  }
  const studs = [[24, 24], [S - 24, 24], [24, S - 24], [S - 24, S - 24]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="#5b4320"/><circle cx="${x - 1.5}" cy="${y - 1.5}" r="6" fill="#d9a441"/><circle cx="${x - 3}" cy="${y - 3}" r="2" fill="#fde9a8"/>`).join('');
  return {
    name: 'Colosseum Sands',
    blurb: 'Raked gladiator sand inside a sandstone wall.',
    rim: ['#d6c193', '#7a6440'],
    defs: `<radialGradient id="g" cx=".5" cy=".5" r=".72"><stop offset="0" stop-color="#96733f"/><stop offset=".6" stop-color="#7c5c31"/><stop offset="1" stop-color="#4f3a1f"/></radialGradient>`,
    floor: `<rect width="${S}" height="${S}" fill="url(#g)"/>${rings}${scuffs}${specks}${stones}
      <g opacity=".5" fill="none" stroke="#3d2c17" stroke-width="5" stroke-linecap="round"><circle cx="${M}" cy="${M}" r="34" stroke-opacity=".5"/><path d="M${M - 18} ${M - 18}l36 36M${M + 18} ${M - 18}l-36 36" stroke-opacity=".5"/></g>
      <path d="${oct(0)}" fill="none" stroke="#2e2110" stroke-opacity=".55" stroke-width="22"/>`,
    over: blocks.join('') + studs,
  };
}

function sanctum(): Floor {
  const r = rng(21);
  // Irregular flagstones: rows of slabs with varied widths and a slight tint each.
  let slabs = '';
  for (let y = 0, row = 0; y < S; row++) {
    const h = 58 + r() * 26;
    for (let x = -r() * 60; x < S;) {
      const w = 70 + r() * 70;
      const tint = ['#2c3145', '#30364c', '#282d40', '#343a52'][Math.floor(r() * 4)];
      slabs += `<rect x="${f(x + 2)}" y="${f(y + 2)}" width="${f(w - 4)}" height="${f(h - 4)}" rx="5" fill="${tint}"/>`;
      x += w;
    }
    y += h;
  }
  const chips = scatter(22, 26).map((p) => `<path d="${crack(p.r, p.x, p.y, p.r() * 6.28, 3, 9)}" fill="none" stroke="#151826" stroke-opacity=".7" stroke-width="2"/>`).join('');
  // Rune ring: glyphs made of a few short strokes each.
  let glyphs = '';
  const gr = rng(23);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    let d = '';
    for (let k = 0; k < 3; k++) {
      const x0 = (gr() - 0.5) * 12, y0 = (gr() - 0.5) * 18, x1 = (gr() - 0.5) * 12, y1 = (gr() - 0.5) * 18;
      d += `M${f(x0)} ${f(y0)}L${f(x1)} ${f(y1)}`;
    }
    glyphs += `<path transform="translate(${f(M + Math.cos(a) * 213)} ${f(M + Math.sin(a) * 213)}) rotate(${f((a * 180) / Math.PI + 90)})" d="M0 -10V10${d}"/>`;
  }
  const star = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8, b = a + (Math.PI * 2 * 3) / 8;
    return `M${f(M + Math.cos(a) * 190)} ${f(M + Math.sin(a) * 190)}L${f(M + Math.cos(b) * 190)} ${f(M + Math.sin(b) * 190)}`;
  }).join('');
  const gems = [[24, 24], [S - 24, 24], [24, S - 24], [S - 24, S - 24]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="14" fill="#22d3ee" fill-opacity=".25"/><path d="M${x} ${y - 9}l8 9l-8 9l-8-9z" fill="#67e8f9"/><path d="M${x} ${y - 9}l8 9h-16z" fill="#cffafe"/>`).join('');
  return {
    name: 'Runestone Sanctum',
    blurb: 'Slate flagstones around a softly glowing rune circle.',
    rim: ['#8b93ad', '#3a4059'],
    defs: `<radialGradient id="g" cx=".5" cy=".5" r=".7"><stop offset="0" stop-color="#22d3ee" stop-opacity=".16"/><stop offset=".55" stop-color="#22d3ee" stop-opacity=".04"/><stop offset="1" stop-color="#0b0d18" stop-opacity=".6"/></radialGradient>`,
    floor: `<rect width="${S}" height="${S}" fill="#1a1d2c"/>${slabs}${chips}
      <g fill="none" stroke="#22d3ee" stroke-linecap="round">
        <circle cx="${M}" cy="${M}" r="236" stroke-opacity=".1" stroke-width="12"/><circle cx="${M}" cy="${M}" r="236" stroke-opacity=".45" stroke-width="2.5"/>
        <circle cx="${M}" cy="${M}" r="190" stroke-opacity=".4" stroke-width="2.5"/>
        <path d="${star}" stroke-opacity=".16" stroke-width="2"/>
        <circle cx="${M}" cy="${M}" r="58" stroke-opacity=".3" stroke-width="2.5"/>
        <g stroke-opacity=".5" stroke-width="2.5">${glyphs}</g>
      </g>
      <rect width="${S}" height="${S}" fill="url(#g)"/>`,
    over: gems,
  };
}

function glade(): Floor {
  const tufts = scatter(31, 170, 0.15).map((p) => {
    const h = 6 + p.r() * 7, c = p.r() < 0.5 ? '#6fa55a' : '#234a2a';
    return `<path d="M${f(p.x - 4)} ${f(p.y)}l2 ${f(-h)}M${f(p.x)} ${f(p.y)}v${f(-h - 3)}M${f(p.x + 4)} ${f(p.y)}l-1 ${f(-h)}" stroke="${c}" stroke-opacity=".55"/>`;
  }).join('');
  const patches = scatter(32, 12).map((p) => `<ellipse cx="${f(p.x)}" cy="${f(p.y)}" rx="${f(40 + p.r() * 60)}" ry="${f(24 + p.r() * 34)}" fill="${p.r() < 0.5 ? '#4f8246' : '#2c5a33'}" fill-opacity=".35"/>`).join('');
  const flowers = scatter(33, 30, 0.8).map((p) => {
    const c = ['#fde68a', '#f9a8d4', '#e0e7ff', '#fca5a5'][Math.floor(p.r() * 4)];
    return `<g transform="translate(${f(p.x)} ${f(p.y)})"><circle cx="-3.5" r="3" fill="${c}"/><circle cx="3.5" r="3" fill="${c}"/><circle cy="-3.5" r="3" fill="${c}"/><circle cy="3.5" r="3" fill="${c}"/><circle r="2.2" fill="#f59e0b"/></g>`;
  }).join('');
  const shrooms = scatter(34, 9, 0.95).map((p) => {
    const k = 0.8 + p.r() * 0.6;
    return `<g transform="translate(${f(p.x)} ${f(p.y)}) scale(${f(k)})"><ellipse cy="9" rx="10" ry="3" fill="#12301a" fill-opacity=".5"/><rect x="-3" y="-2" width="6" height="11" rx="3" fill="#f3e9d2"/><path d="M-11 0a11 10 0 0 1 22 0z" fill="#c2410c"/><circle cx="-4" cy="-4" r="1.8" fill="#fff7ed"/><circle cx="3" cy="-6" r="1.5" fill="#fff7ed"/><circle cx="5" cy="-2" r="1.2" fill="#fff7ed"/></g>`;
  }).join('');
  // Standing stones on the rim corners, and a mossy edge.
  const stones = [[24, 24], [S - 24, 24], [24, S - 24], [S - 24, S - 24]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="13" fill="#3f4a44"/><circle cx="${x - 2}" cy="${y - 2}" r="9.5" fill="#8a968c"/><path d="M${x - 5} ${y - 1}q5 -7 9 0" fill="none" stroke="#5eead4" stroke-width="2" stroke-linecap="round"/>`).join('');
  const moss = scatter(35, 70, 1.25).map((p) => `<circle cx="${f(p.x)}" cy="${f(p.y)}" r="${f(8 + p.r() * 14)}" fill="#1f4426" fill-opacity=".55"/>`).join('');
  return {
    name: 'Mossy Glade',
    blurb: 'A forest clearing with a trampled ring, flowers and toadstools at the edge.',
    rim: ['#8a6b45', '#4a3a26'],
    defs: `<radialGradient id="g" cx=".5" cy=".5" r=".72"><stop offset="0" stop-color="#4a7b40"/><stop offset=".65" stop-color="#376536"/><stop offset="1" stop-color="#1f4428"/></radialGradient>`,
    floor: `<rect width="${S}" height="${S}" fill="url(#g)"/>${patches}
      <ellipse cx="${M}" cy="${M}" rx="150" ry="140" fill="#7a6a3e" fill-opacity=".22"/><ellipse cx="${M + 6}" cy="${M - 4}" rx="96" ry="88" fill="#8d7a48" fill-opacity=".2"/>
      <g fill="none" stroke-width="2" stroke-linecap="round">${tufts}</g>${moss}${flowers}${shrooms}
      <path d="${oct(0)}" fill="none" stroke="#12301a" stroke-opacity=".6" stroke-width="20"/>`,
    over: stones,
  };
}

const BUILDERS = { sands, sanctum, glade } as const;
export type ArenaId = keyof typeof BUILDERS;
export const ARENA_IDS = Object.keys(BUILDERS) as ArenaId[];

const built = new Map<ArenaId, Floor>();
function floorOf(id: ArenaId): Floor {
  let fl = built.get(id);
  if (!fl) built.set(id, (fl = BUILDERS[id]()));
  return fl;
}

export const arenaName = (id: ArenaId) => floorOf(id).name;
export const arenaBlurb = (id: ArenaId) => floorOf(id).blurb;
export const isArenaId = (s: string | null | undefined): s is ArenaId => !!s && s in BUILDERS;
/** The texture is this many px square; the arena itself starts ARENA_ART_PAD px in. */
export const ARENA_ART_SIZE = S;
export const ARENA_ART_PAD = PAD;

/** The whole picture for one floor: rim, floor (clipped to the walls) and rim ornaments. */
export function arenaSvg(id: ArenaId): string {
  const fl = floorOf(id);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}" width="${S}" height="${S}"><defs>${fl.defs}<clipPath id="oct"><path d="${oct(0)}"/></clipPath></defs>` +
    `<path d="${oct(-12)}" fill="${fl.rim[0]}"/><path d="${oct(-6)}" fill="${fl.rim[1]}"/>` +
    `<g clip-path="url(#oct)">${fl.floor}</g>` +
    `<path d="${oct(0)}" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="3"/>${fl.over ?? ''}</svg>`;
}
