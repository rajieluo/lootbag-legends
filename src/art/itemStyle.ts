/**
 * Item art style pass (Dec 10 item art overhaul): turns the flat ink-outlined drawings from itemArt.ts into
 * a richer look without redrawing every item by hand. Works on the finished <svg> string from artSvg().
 *  - every solid fill becomes a per-shape gradient (lit top-left, shaded bottom-right), so each part reads as a form
 *  - the dark ink outline is dropped (painted) or recoloured (ink)
 *  - a soft shadow under the whole item lifts it off the slot
 */
export type ItemStyle = 'flat' | 'painted' | 'faceted' | 'ink';

const INK = '#241a14';

const hex = (c: string) => {
  let h = c.slice(1);
  if (h.length === 3) h = h.split('').map((x) => x + x).join('');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
};
const toHex = (rgb: number[]) => '#' + rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
/** k > 0 mixes toward a warm light, k < 0 toward a cool indigo shadow (matches the Arcane Night palette). */
export const shade = (c: string, k: number) => {
  const rgb = hex(c);
  const to = k > 0 ? [255, 246, 226] : [22, 12, 48];
  const a = Math.abs(k);
  return toHex(rgb.map((v, i) => v + (to[i] - v) * a));
};

function gradient(id: string, c: string, style: ItemStyle) {
  if (style === 'faceted') {
    // two hard planes: lit half and shaded half, like a cut gem
    const L = shade(c, 0.22), D = shade(c, -0.3);
    return `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${shade(c, 0.32)}"/><stop offset=".49" stop-color="${L}"/><stop offset=".51" stop-color="${c}"/><stop offset="1" stop-color="${D}"/></linearGradient>`;
  }
  const lit = style === 'ink' ? 0.2 : 0.3, dark = style === 'ink' ? -0.28 : -0.38;
  return `<linearGradient id="${id}" x1=".15" y1="0" x2=".85" y2="1"><stop offset="0" stop-color="${shade(c, lit)}"/><stop offset=".45" stop-color="${c}"/><stop offset="1" stop-color="${shade(c, dark)}"/></linearGradient>`;
}

/** Restyles one artSvg() output. `uid` keeps gradient ids unique when many items share one page. */
export function styleSvg(svg: string, style: ItemStyle, uid = 'i'): string {
  if (style === 'flat') return svg;
  const defs = new Map<string, string>();
  const p = `s${uid.replace(/[^a-z0-9]/gi, '')}`;
  let out = svg.replace(/fill="(#[0-9a-fA-F]{6}|#[0-9a-fA-F]{3})"/g, (_m, c: string) => {
    const key = c.toLowerCase();
    const id = `${p}-${key.slice(1)}`;
    if (!defs.has(id)) defs.set(id, gradient(id, key, style));
    return `fill="url(#${id})"`;
  });
  if (style === 'ink') {
    // thinner indigo ink instead of brown
    out = out.split(`stroke="${INK}" stroke-width="5"`).join(`stroke="#1b1233" stroke-width="4"`).split(`stroke="${INK}"`).join(`stroke="#1b1233"`);
  } else {
    // painted / faceted: no outline at all; outline-only strokes (rod() underlays) vanish too
    out = out.split(`stroke="${INK}" stroke-width="5"`).join(`stroke="none"`).split(`stroke="${INK}"`).join(`stroke="none"`);
  }
  const shadow = style === 'ink'
    ? `<filter id="${p}-f" x="-20%" y="-20%" width="140%" height="140%"><feMorphology in="SourceAlpha" operator="dilate" radius="3" result="d"/><feFlood flood-color="#ffcf6a" flood-opacity=".55"/><feComposite in2="d" operator="in"/><feGaussianBlur stdDeviation="4" result="g"/><feMerge><feMergeNode in="g"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`
    : `<filter id="${p}-f" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="0" stdDeviation="4" flood-color="#0b0618" flood-opacity=".75"/></filter>`;
  out = out.replace('<defs>', `<defs>${[...defs.values()].join('')}${shadow}`);
  // wrap the drawing (inside the cell clip) in the shadow/glow filter
  out = out.replace(/(<g clip-path="url\(#[^"]+\)"[^>]*>)/, `$1<g filter="url(#${p}-f)">`).replace(/<\/g><\/svg>$/, '</g></g></svg>');
  return out;
}
