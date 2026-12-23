import { describe, expect, it } from 'vitest';
import { GEAR, GEAR_CHAMPIONS } from '../src/data/gear';
import skins from '../src/arena3d/data/gearSkins.json';
import motion from '../src/arena3d/data/gearMotion.json';

type Models = Record<string, { groups: Record<string, { parts: [string, ...unknown[]][] }> }>;
// Node's own modules, loaded by name at run time: the project has no typings for them.
const node = (name: string) => import(/* @vite-ignore */ name);
const fs = await node('node:fs'), zlib = await node('node:zlib');

/** The models in a pack (src/arena3d/models/<name>.llp), with each one's groups and the part colours of each group. */
async function pack(name: string): Promise<Models> {
  const buf = zlib.gunzipSync(fs.readFileSync(`src/arena3d/models/${name}.llp`));
  return JSON.parse(buf.subarray(4, 4 + buf.readUInt32LE(0)).toString()).models;
}
const web = await pack('champions-web');
const gearPacks: Record<string, Models> = { tilly: await pack('gear-tilly'), sage: await pack('gear-sage') };

// Gear for the champions modelled in this repo (tools/web-gear.mjs): what the catalog sells is really in the packs.
describe('gear made here (Tilly, Bolt, Jinhou)', () => {
  const colours = (model: string) => new Set(Object.values(web[model].groups).flatMap((g) => g.parts.map((p) => p[0])));
  const maps = skins as Record<string, Record<string, string>>;

  for (const [champ, model] of [['tilly', 'Tilly'], ['sage', 'Jinhou']] as const) {
    const gear = GEAR.filter((g) => g.champion === champ);
    const models = gearPacks[champ];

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
    const models = gearPacks.tilly;
    for (const g of GEAR.filter((d) => d.champion === 'tilly' && d.type === 'pet')) expect(Object.keys(models[g.id].groups).sort(), g.id).toEqual(bolt);
  });

  it('a companion in place of Bolt leaves loose parts of its own after Overwind', () => {
    const models = gearPacks.tilly;
    const parts = Object.keys(web).filter((n) => n.startsWith('Part_'));
    expect(parts.length).toBe(5);
    for (const g of GEAR.filter((d) => d.champion === 'tilly' && d.type === 'pet')) for (const name of parts) expect(models[`${g.id}_${name}`]?.groups.Body, `${g.id}_${name}`).toBeTruthy();
  });

  it("Bolt's own maps and costume parts fit him", () => {
    const own = colours('Bolt'), groups = new Set(Object.keys(web.Bolt.groups));
    const models = gearPacks.tilly;
    for (const g of GEAR.filter((d) => d.champion === 'tilly' && d.type === 'skin')) {
      for (const hex of Object.keys(maps[`${g.id}_bolt`] ?? {})) expect(own.has(hex), `${g.id}_bolt maps ${hex}`).toBe(true);
      for (const name of Object.keys(models[`${g.id}_bolt`]?.groups ?? {})) expect(groups.has(name), `${g.id}_bolt group ${name}`).toBe(true);
    }
  });
});
