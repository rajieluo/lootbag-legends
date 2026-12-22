import { describe, expect, it } from 'vitest';
import { ANIM, CHAMP_MODEL } from '../src/arena3d/fighter';

const files = import.meta.glob('../src/arena3d/models/champions*.llp', { query: '?url&inline', import: 'default', eager: true }) as Record<string, string>;

/** A pack's header: what tools/llp.mjs wrote (model name -> groups). */
async function models(pack: string): Promise<Record<string, { groups: Record<string, unknown> }>> {
  const url = files[`../src/arena3d/models/${pack}.llp`];
  const packed = Uint8Array.from(atob(url.slice(url.indexOf(',') + 1)), (c) => c.charCodeAt(0));
  const buf = await new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const n = new DataView(buf).getUint32(0, true);
  return JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))).models;
}

describe('3D champion models', async () => {
  const theirs = await models('champions'), ours = await models('champions-web');
  const all = { ...theirs, ...ours };

  it('has a model with a body, a head and a team ring for every champion that names one', () => {
    for (const [id, name] of Object.entries(CHAMP_MODEL)) {
      expect(all[name], id).toBeDefined();
      for (const g of ['Torso', 'Head', 'ArmR', 'Ring']) expect(Object.keys(all[name].groups), `${id} ${g}`).toContain(g);
    }
  });

  it('the two packs never define the same model', () => {
    expect(Object.keys(ours).filter((n) => n in theirs)).toEqual([]);
  });

  it('Jinhou holds a staff that circles him', () => {
    expect(ANIM.sage.spin).toBe(true);
    expect(Object.keys(all.Jinhou.groups)).toContain('Staff');
  });

  it("has Tilly's gears, Bolt and five different parts of him", () => {
    for (const n of ['Bolt', 'Proj_Gear', 'Proj_GearWound', 'Part_Cog', 'Part_Head', 'Part_Spring', 'Part_Key', 'Part_Leg']) expect(ours[n], n).toBeDefined();
  });
});
