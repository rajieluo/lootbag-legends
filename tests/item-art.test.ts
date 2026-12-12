import { describe, expect, it } from 'vitest';
import { ITEMS, BAGS } from '../src/data';
import { shapeCells, size } from '../src/game/grid';
import { artSvg, hasArt } from '../src/art/itemArt';
import { PAINTED_ART } from '../src/art/paintedItems';

describe('item art (painted overhaul)', () => {
  it('every item and bag has art', () => {
    for (const d of [...ITEMS, ...BAGS]) expect(hasArt(d.id), d.id).toBe(true);
  });
  it('painted drawings only name real items', () => {
    const ids = new Set(ITEMS.map((i) => i.id));
    for (const id of Object.keys(PAINTED_ART)) expect(ids.has(id), id).toBe(true);
  });
  it('produces clean svg with unique gradient ids and no outline', () => {
    for (const d of [...ITEMS, ...BAGS]) {
      const { w, h } = size(d.id, 0);
      const svg = artSvg(d.id, shapeCells(d.id, 0), w, h, 128)!;
      expect(svg, d.id).not.toMatch(/NaN|undefined/);
      expect(svg, d.id).not.toContain('stroke="#241a14"');
      const ids = [...svg.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
      expect(new Set(ids).size, d.id).toBe(ids.length);
    }
  });
});
