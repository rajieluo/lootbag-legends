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

// Floors sold as cosmetics (Roger, Dec 12): only used when a player equips one, never in the random rotation.
function forge(): Floor {
  // Basalt hex plates.
  let hexes = '';
  const r = rng(41);
  const R = 46, hw = R * Math.sqrt(3);
  for (let row = -1; row * R * 1.5 < S + R; row++) {
    for (let col = -1; col * hw < S + hw; col++) {
      const cx = col * hw + (row % 2 ? hw / 2 : 0), cy = row * R * 1.5;
      const pts = Array.from({ length: 6 }, (_, i) => `${f(cx + Math.cos(Math.PI / 6 + (i * Math.PI) / 3) * (R - 3))},${f(cy + Math.sin(Math.PI / 6 + (i * Math.PI) / 3) * (R - 3))}`).join(' ');
      hexes += `<polygon points="${pts}" fill="${['#2b2428', '#30282c', '#262024', '#352b2e'][Math.floor(r() * 4)]}"/>`;
    }
  }
  // Lava seams creeping in from the walls; none reach the middle.
  let seams = '';
  const sr = rng(42);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + sr() * 0.3;
    const x = M + Math.cos(a) * 345, y = M + Math.sin(a) * 345;
    seams += crack(sr, x, y, a + Math.PI, 4 + Math.floor(sr() * 3), 26, 0.9);
  }
  const embers = scatter(43, 40, 0.75).map((p) => `<circle cx="${f(p.x)}" cy="${f(p.y)}" r="${f(1.2 + p.r() * 1.8)}" fill="#fdba74" fill-opacity="${f(0.4 + p.r() * 0.5)}"/>`).join('');
  const braziers = [[24, 24], [S - 24, 24], [24, S - 24], [S - 24, S - 24]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="20" fill="#f97316" fill-opacity=".22"/><circle cx="${x}" cy="${y}" r="12" fill="#1c1517"/><circle cx="${x}" cy="${y}" r="8" fill="#ea580c"/><circle cx="${x - 1}" cy="${y - 1}" r="4.5" fill="#fde047"/>`).join('');
  return {
    name: 'Ember Forge',
    blurb: 'Black basalt plates with lava seams glowing in from the walls.',
    rim: ['#6b5a5a', '#231a1c'],
    defs: `<radialGradient id="g" cx=".5" cy=".5" r=".72"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset=".62" stop-color="#7c2d12" stop-opacity=".05"/><stop offset="1" stop-color="#ea580c" stop-opacity=".4"/></radialGradient>`,
    floor: `<rect width="${S}" height="${S}" fill="#17110f"/>${hexes}
      <g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${seams}" stroke="#ea580c" stroke-opacity=".35" stroke-width="11"/><path d="${seams}" stroke="#f97316" stroke-width="4.5"/><path d="${seams}" stroke="#fde047" stroke-width="1.6"/></g>
      <g fill="none" stroke="#584a4d" stroke-opacity=".55" stroke-width="4"><circle cx="${M}" cy="${M}" r="64"/><path d="M${M - 26} ${M + 14}h52l-8 -14h-36zM${M - 16} ${M}v-12h40l-10 12" stroke-linejoin="round"/></g>
      ${embers}<rect width="${S}" height="${S}" fill="url(#g)"/>`,
    over: braziers,
  };
}

function frost(): Floor {
  const r = rng(51);
  let cracks = '';
  for (let i = 0; i < 9; i++) {
    const x = PAD + r() * 640, y = PAD + r() * 640, a = r() * 6.28;
    cracks += crack(r, x, y, a, 5, 34, 0.8) + crack(r, x, y, a + 2 + r(), 3, 26, 0.8);
  }
  const sheen = scatter(52, 9).map((p) => `<path d="M${f(p.x)} ${f(p.y)}l${f(50 + p.r() * 60)} ${f(-30 - p.r() * 30)}" stroke="#e0f2fe" stroke-opacity=".13" stroke-width="${f(8 + p.r() * 10)}" stroke-linecap="round"/>`).join('');
  const drifts = scatter(53, 60, 1.42).map((p) => {
    const w = 14 + p.r() * 22;
    return `<ellipse cx="${f(p.x)}" cy="${f(p.y)}" rx="${f(w)}" ry="${f(w * 0.62)}" fill="#c7dcec"/><ellipse cx="${f(p.x - 4)}" cy="${f(p.y - 5)}" rx="${f(w * 0.8)}" ry="${f(w * 0.45)}" fill="#eef6fb"/>`;
  }).join('');
  const flakes = scatter(54, 60).map((p) => `<circle cx="${f(p.x)}" cy="${f(p.y)}" r="${f(1 + p.r() * 1.6)}" fill="#f0f9ff" fill-opacity="${f(0.25 + p.r() * 0.35)}"/>`).join('');
  const crystals = [[24, 24], [S - 24, 24], [24, S - 24], [S - 24, S - 24]].map(([x, y]) => `<path d="M${x} ${y - 15}l9 13l-9 15l-9-15z" fill="#7dd3fc"/><path d="M${x} ${y - 15}l9 13h-9z" fill="#e0f2fe"/><path d="M${x} ${y - 2}v15l-9-15z" fill="#38bdf8"/>`).join('');
  return {
    name: 'Frostpeak Lake',
    blurb: 'A frozen lake with hairline cracks and snowdrifts along the walls.',
    rim: ['#dbe7f0', '#7d94a8'],
    defs: `<radialGradient id="g" cx=".5" cy=".5" r=".72"><stop offset="0" stop-color="#3d6a8c"/><stop offset=".6" stop-color="#335a7a"/><stop offset="1" stop-color="#24425c"/></radialGradient>`,
    floor: `<rect width="${S}" height="${S}" fill="url(#g)"/>${sheen}
      <g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${cracks}" stroke="#1b3247" stroke-opacity=".5" stroke-width="4"/><path d="${cracks}" stroke="#dbeafe" stroke-opacity=".55" stroke-width="1.4"/></g>
      ${flakes}${drifts}`,
    over: crystals,
  };
}

function hall(): Floor {
  // Diamond marble tiles, a round woven rug in the middle of the room.
  let tiles = '';
  const T = 64;
  for (let row = -1; row < 12; row++) {
    for (let col = -1; col < 12; col++) {
      if ((row + col) % 2) continue;
      tiles += `<rect x="${col * T + 2}" y="${row * T + 2}" width="${T}" height="${T}" fill="#3a3157"/>`;
    }
  }
  const veins = scatter(61, 26).map((p) => `<path d="${crack(p.r, p.x, p.y, p.r() * 6.28, 3, 16, 1.2)}" fill="none" stroke="#8b7fb8" stroke-opacity=".18" stroke-width="1.5"/>`).join('');
  const scallops = Array.from({ length: 24 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2;
    return `<circle cx="${f(M + Math.cos(a) * 168)}" cy="${f(M + Math.sin(a) * 168)}" r="7" fill="#c9a23f"/>`;
  }).join('');
  const rays = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2, b = a + Math.PI / 12;
    return `M${M} ${M}L${f(M + Math.cos(a) * 128)} ${f(M + Math.sin(a) * 128)}L${f(M + Math.cos(b) * 96)} ${f(M + Math.sin(b) * 96)}Z`;
  }).join('');
  const lions = [[24, 24], [S - 24, 24], [24, S - 24], [S - 24, S - 24]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="13" fill="#6b4f12"/><circle cx="${x}" cy="${y}" r="10" fill="#e3b341"/><path d="M${x} ${y - 6}l2 4h4l-3 3l1 5l-4-3l-4 3l1-5l-3-3h4z" fill="#7a1f2b"/>`).join('');
  return {
    name: 'Royal Hall',
    blurb: 'Dark marble checkers with a crimson and gold rug.',
    rim: ['#e3b341', '#6b4f12'],
    defs: `<radialGradient id="g" cx=".5" cy=".5" r=".72"><stop offset=".45" stop-color="#0d0a18" stop-opacity="0"/><stop offset="1" stop-color="#0d0a18" stop-opacity=".7"/></radialGradient>`,
    floor: `<rect width="${S}" height="${S}" fill="#2a2342"/><g transform="rotate(45 ${M} ${M}) translate(-30 -30)">${tiles}</g>${veins}
      <circle cx="${M}" cy="${M}" r="176" fill="#a8862f"/><circle cx="${M}" cy="${M}" r="168" fill="#4a1420"/>${scallops}
      <circle cx="${M}" cy="${M}" r="156" fill="#561826"/><circle cx="${M}" cy="${M}" r="136" fill="none" stroke="#c9a23f" stroke-opacity=".7" stroke-width="3"/>
      <path d="${rays}" fill="#451019"/><circle cx="${M}" cy="${M}" r="40" fill="#4a1420" stroke="#c9a23f" stroke-opacity=".7" stroke-width="3"/>
      <rect width="${S}" height="${S}" fill="url(#g)"/>`,
    over: lions,
  };
}

// Second set of sold floors (Roger, Dec 15).
function reef(): Floor {
  // Sea-floor sand under deep water: wavy light ripples, coral and shells along the walls.
  const ripples = Array.from({ length: 13 }, (_, i) => {
    const y = 20 + i * 50, r = rng(70 + i);
    let d = `M-10 ${y}`;
    for (let x = -10; x < S + 40; x += 40) d += `q20 ${f(-8 - r() * 6)} 40 0`;
    return d;
  }).join('');
  const caustics = scatter(71, 26).map((p) => `<ellipse cx="${f(p.x)}" cy="${f(p.y)}" rx="${f(18 + p.r() * 26)}" ry="${f(6 + p.r() * 6)}" fill="none" stroke="#a5f3fc" stroke-opacity="${f(0.06 + p.r() * 0.08)}" stroke-width="3" transform="rotate(${f(p.r() * 40 - 20)} ${f(p.x)} ${f(p.y)})"/>`).join('');
  const coral = scatter(72, 44, 1.22).map((p) => {
    const col = ['#f472b6', '#fb7185', '#f59e0b', '#c084fc', '#2dd4bf'][Math.floor(p.r() * 5)];
    if (p.r() < 0.45) {
      // Branching coral.
      let d = '';
      for (let k = 0; k < 4; k++) d += crack(p.r, p.x, p.y, p.r() * 6.28, 3, 8, 0.9);
      return `<path d="${d}" fill="none" stroke="${col}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
    // Brain / fan coral blobs.
    const w = 10 + p.r() * 14;
    return `<ellipse cx="${f(p.x)}" cy="${f(p.y)}" rx="${f(w)}" ry="${f(w * 0.75)}" fill="${col}"/><path d="M${f(p.x - w * 0.6)} ${f(p.y)}q${f(w * 0.3)} -6 ${f(w * 0.6)} 0t${f(w * 0.6)} 0" fill="none" stroke="#000" stroke-opacity=".2" stroke-width="2"/>`;
  }).join('');
  const shells = scatter(73, 14, 0.55).map((p) => `<path d="M${f(p.x)} ${f(p.y)}l-7 -9a9 9 0 0 1 14 0z" fill="#fde7d4" fill-opacity=".75" transform="rotate(${f(p.r() * 360)} ${f(p.x)} ${f(p.y)})"/>`).join('');
  const bubbles = scatter(74, 30).map((p) => `<circle cx="${f(p.x)}" cy="${f(p.y)}" r="${f(1.5 + p.r() * 3)}" fill="none" stroke="#e0f7ff" stroke-opacity="${f(0.25 + p.r() * 0.3)}" stroke-width="1.2"/>`).join('');
  const pearls = [[24, 24], [S - 24, 24], [24, S - 24], [S - 24, S - 24]].map(([x, y]) => `<path d="M${x - 15} ${y + 4}a15 12 0 0 1 30 0z" fill="#7dd3fc"/><path d="M${x - 15} ${y + 4}a15 9 0 0 0 30 0z" fill="#0e7490"/><circle cx="${x}" cy="${y}" r="6" fill="#fdf4ff"/><circle cx="${x - 2}" cy="${y - 2}" r="2" fill="#fff"/>`).join('');
  return {
    name: 'Sunken Reef',
    blurb: 'Rippled sea sand under deep water, with coral along the walls.',
    rim: ['#5eead4', '#115e59'],
    defs: `<radialGradient id="g" cx=".5" cy=".5" r=".72"><stop offset="0" stop-color="#2d6b78"/><stop offset=".65" stop-color="#245a69"/><stop offset="1" stop-color="#173f4f"/></radialGradient>`,
    floor: `<rect width="${S}" height="${S}" fill="url(#g)"/><path d="${ripples}" fill="none" stroke="#0f3440" stroke-opacity=".35" stroke-width="4"/>${caustics}${shells}${coral}${bubbles}`,
    over: pearls,
  };
}

function vault(): Floor {
  // Stone flagstones in a vault, gold coins and gems spilled in from the walls.
  let flags = '';
  const fr = rng(81);
  const T = 83;
  for (let row = 0; row * T < S; row++) {
    const off = row % 2 ? T / 2 : 0;
    for (let x = -off; x < S; x += T) {
      const sh = ['#3b3346', '#362f40', '#40384b', '#332c3c'][Math.floor(fr() * 4)];
      flags += `<rect x="${f(x + 3)}" y="${row * T + 3}" width="${T - 6}" height="${T - 6}" rx="6" fill="${sh}"/>`;
    }
  }
  const coins = scatter(82, 220, 1.18).map((p) => {
    const w = 6 + p.r() * 4;
    return `<ellipse cx="${f(p.x)}" cy="${f(p.y + 1.5)}" rx="${f(w)}" ry="${f(w * 0.72)}" fill="#8a5d12"/><ellipse cx="${f(p.x)}" cy="${f(p.y)}" rx="${f(w)}" ry="${f(w * 0.72)}" fill="${p.r() < 0.5 ? '#f5c542' : '#e8a320'}"/><ellipse cx="${f(p.x - w * 0.25)}" cy="${f(p.y - w * 0.2)}" rx="${f(w * 0.35)}" ry="${f(w * 0.2)}" fill="#fff3c4" fill-opacity=".7"/>`;
  }).join('');
  const gems = scatter(83, 22, 1.15).map((p) => {
    const col = ['#ef4444', '#3b82f6', '#22c55e', '#a855f7'][Math.floor(p.r() * 4)], s = 6 + p.r() * 4;
    return `<path d="M${f(p.x)} ${f(p.y - s)}l${f(s)} ${f(s)}l${f(-s)} ${f(s)}l${f(-s)} ${f(-s)}z" fill="${col}"/><path d="M${f(p.x)} ${f(p.y - s)}l${f(s)} ${f(s)}h${f(-s)}z" fill="#fff" fill-opacity=".45"/>`;
  }).join('');
  const loose = scatter(84, 18, 0.5).map((p) => `<ellipse cx="${f(p.x)}" cy="${f(p.y)}" rx="6" ry="4.3" fill="#d9a52e" fill-opacity=".55"/>`).join('');
  const chests = [[24, 24], [S - 24, 24], [24, S - 24], [S - 24, S - 24]].map(([x, y]) => `<rect x="${x - 15}" y="${y - 10}" width="30" height="22" rx="3" fill="#7c4a1e"/><path d="M${x - 15} ${y - 4}a15 9 0 0 1 30 0z" fill="#9a5b25"/><rect x="${x - 15}" y="${y - 5}" width="30" height="3" fill="#e3b341"/><rect x="${x - 3}" y="${y - 3}" width="6" height="7" rx="1" fill="#e3b341"/>`).join('');
  return {
    name: 'Treasure Vault',
    blurb: 'Stone flagstones with gold and gems heaped against the walls.',
    rim: ['#e3b341', '#4a3510'],
    defs: `<radialGradient id="g" cx=".5" cy=".5" r=".72"><stop offset=".4" stop-color="#0d0a18" stop-opacity="0"/><stop offset="1" stop-color="#f59e0b" stop-opacity=".18"/></radialGradient>`,
    floor: `<rect width="${S}" height="${S}" fill="#231d2c"/>${flags}${loose}
      <g fill="none" stroke="#5b5070" stroke-opacity=".5" stroke-width="4"><circle cx="${M}" cy="${M}" r="70"/><circle cx="${M}" cy="${M}" r="58"/><path d="M${M} ${M - 70}v140M${M - 70} ${M}h140"/></g>
      ${coins}${gems}<rect width="${S}" height="${S}" fill="url(#g)"/>`,
    over: chests,
  };
}

function astral(): Floor {
  // Deep space: soft nebula clouds at the edges, a field of stars, faint constellation lines.
  const nebula = scatter(91, 14, 1.2).map((p) => {
    const col = ['#7c3aed', '#db2777', '#2563eb', '#0d9488'][Math.floor(p.r() * 4)];
    return `<circle cx="${f(p.x)}" cy="${f(p.y)}" r="${f(60 + p.r() * 70)}" fill="${col}" fill-opacity="${f(0.12 + p.r() * 0.1)}" filter="url(#blur)"/>`;
  }).join('');
  const stars = scatter(92, 170).map((p) => `<circle cx="${f(p.x)}" cy="${f(p.y)}" r="${f(0.6 + p.r() * p.r() * 2.4)}" fill="${p.r() < 0.8 ? '#ffffff' : '#fde68a'}" fill-opacity="${f(0.35 + p.r() * 0.6)}"/>`).join('');
  const sparkles = scatter(93, 10, 0.9).map((p) => {
    const s = 6 + p.r() * 6;
    return `<path d="M${f(p.x)} ${f(p.y - s)}Q${f(p.x)} ${f(p.y)} ${f(p.x + s)} ${f(p.y)}Q${f(p.x)} ${f(p.y)} ${f(p.x)} ${f(p.y + s)}Q${f(p.x)} ${f(p.y)} ${f(p.x - s)} ${f(p.y)}Q${f(p.x)} ${f(p.y)} ${f(p.x)} ${f(p.y - s)}z" fill="#fff"/>`;
  }).join('');
  const lr = rng(94);
  let lines = '', dots = '';
  for (let c = 0; c < 4; c++) {
    const a = (c / 4) * Math.PI * 2 + 0.6, x0 = M + Math.cos(a) * 230, y0 = M + Math.sin(a) * 230;
    let x = x0, y = y0, d = `M${f(x)} ${f(y)}`;
    for (let k = 0; k < 4; k++) {
      x += (lr() - 0.5) * 90; y += (lr() - 0.5) * 90;
      d += `L${f(x)} ${f(y)}`;
      dots += `<circle cx="${f(x)}" cy="${f(y)}" r="3" fill="#e0e7ff"/>`;
    }
    lines += d;
    dots += `<circle cx="${f(x0)}" cy="${f(y0)}" r="3" fill="#e0e7ff"/>`;
  }
  const moons = [[24, 24], [S - 24, 24], [24, S - 24], [S - 24, S - 24]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="13" fill="#e0e7ff"/><circle cx="${x + 5}" cy="${y - 3}" r="11" fill="#1e1b4b"/>`).join('');
  return {
    name: 'Astral Rift',
    blurb: 'Open space with nebulae, a sea of stars and faint constellations.',
    rim: ['#a5b4fc', '#1e1b4b'],
    defs: `<radialGradient id="g" cx=".5" cy=".5" r=".72"><stop offset="0" stop-color="#1a1740"/><stop offset=".7" stop-color="#110f2e"/><stop offset="1" stop-color="#0a0820"/></radialGradient><filter id="blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="28"/></filter>`,
    floor: `<rect width="${S}" height="${S}" fill="url(#g)"/>${nebula}${stars}
      <path d="${lines}" fill="none" stroke="#c7d2fe" stroke-opacity=".3" stroke-width="1.5"/>${dots}${sparkles}`,
    over: moons,
  };
}

const BUILDERS = { sands, sanctum, glade, forge, frost, hall, reef, vault, astral } as const;
export type ArenaId = keyof typeof BUILDERS;
/** Every floor that can be drawn. */
export const ALL_ARENA_IDS = Object.keys(BUILDERS) as ArenaId[];
/** The free floors in the random rotation (Roger, Dec 8). */
export const ARENA_IDS: ArenaId[] = ['sands', 'sanctum', 'glade'];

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
