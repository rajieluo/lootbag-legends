import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { GEAR, GEAR_CHAMPIONS } from '../src/data/gear';
import skins from '../src/arena3d/data/gearSkins.json';
import motion from '../src/arena3d/data/gearMotion.json';

/** The models in a pack (src/arena3d/models/<name>.llp), with each one's groups and the part colours of each group. */
function pack(name: string): Record<string, { groups: Record<string, { parts: [string, ...unknown[]][] }> }> {
  const buf = zlib.gunzipSync(fs.readFileSync(`src/arena3d/models/${name}.llp`));
  return JSON.parse(buf.subarray(4, 4 + buf.readUInt32LE(0)).toString()).models;
}

// Gear for the champions modelled in this repo (tools/web-gear.mjs): what the catalog sells is really in the packs.
describe('gear made here (Tilly, Bolt, Jinhou)', () => {
  const web = pack('champions-web');
  const colours = (model: string) => new Set(Object.values(web[model].groups).flatMap((g) => g.parts.map((p) => p[0])));
  const maps = skins as Record<string, Record<string, string>>;

  for (const [champ, model] of [['tilly', 'Tilly'], ['sage', 'Jinhou']] as const) {
    const gear = GEAR.filter((g) => g.champion === champ);
    const models = pack(`gear-${champ}`);

    it(`${champ} has as much as Searra, and is offered on the Outfits screen`, () => {
      expect(GEAR_CHAMPIONS).toContain(champ);
      expect(gear.length).toBeGreaterThanOrEqual(GEAR.filter((g) => g.champion === 'searra').length);
    });

    it(`${champ}: every skin has a colour map, every add-on and costume a model`, () => {
      for (const g of gear) {
        if (g.type === 'skin') expect(maps[g.id], g.id).toBeTruthy();
        if (g.type !== 'skin' || g.kit) expect(models[g.id], g.id).toBeTruthy();
      }
    });

    it(`${champ}: colour maps and hidden parts name colours the champion really has`, () => {
      const own = colours(model);
      for (const g of gear) {
        for (const hex of g.hide ?? []) expect(own.has(hex), `${g.id} hides ${hex}`).toBe(true);
        if (g.type === 'skin') for (const hex of Object.keys(maps[g.id])) expect(own.has(hex), `${g.id} maps ${hex}`).toBe(true);
      }
    });

    it(`${champ}: add-ons ride on groups the champion has`, () => {
      const groups = new Set(Object.keys(web[model].groups));
      for (const g of gear) {
        if (g.type === 'pet' || !models[g.id]) continue;
        const moved = new Set(((motion as Record<string, { group: string; into: string }[]>)[g.id] ?? []).map((m) => m.group));
        for (const m of (motion as Record<string, { group: string; into: string }[]>)[g.id] ?? []) expect(groups.has(m.into), `${g.id} ${m.group} into ${m.into}`).toBe(true);
        for (const name of Object.keys(models[g.id].groups)) if (!moved.has(name)) expect(groups.has(name), `${g.id} group ${name}`).toBe(true);
      }
    });
  }

  it('a companion in place of Bolt has every group his animation poses', () => {
    const bolt = Object.keys(web.Bolt.groups).sort();
    const models = pack('gear-tilly');
    for (const g of GEAR.filter((d) => d.champion === 'tilly' && d.type === 'pet')) expect(Object.keys(models[g.id].groups).sort(), g.id).toEqual(bolt);
  });

  it("Bolt's own maps and costume parts fit him", () => {
    const own = colours('Bolt'), groups = new Set(Object.keys(web.Bolt.groups));
    const models = pack('gear-tilly');
    for (const g of GEAR.filter((d) => d.champion === 'tilly' && d.type === 'skin')) {
      for (const hex of Object.keys(maps[`${g.id}_bolt`] ?? {})) expect(own.has(hex), `${g.id}_bolt maps ${hex}`).toBe(true);
      for (const name of Object.keys(models[`${g.id}_bolt`]?.groups ?? {})) expect(groups.has(name), `${g.id}_bolt group ${name}`).toBe(true);
    }
  });
});
