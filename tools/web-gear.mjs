// Gear built in code: all of it for the champions whose models are made here (Tilly and Bolt, Jinhou), and Searra's
// newer pieces.
//
//   node tools/web-gear.mjs
//
// Every file in tools/gear/ describes some pieces: their catalog entries, the colour maps of skins, how add-ons move,
// and the models of add-ons and costume skins (tools/model-kit.mjs). This writes the models to
// src/arena3d/models/gear-<champion>.llp and puts the rest into src/data/gearList.json,
// src/arena3d/data/gearSkins.json and src/arena3d/data/gearMotion.json, replacing what it wrote there before.
//
// A file exports any of:
//   catalog   [{ id, type, champion, name, blurb, price, ... }]   (src/data/gear.ts says what the fields mean)
//             with hold: '<why>' a piece is kept here but not put in the game
//   skins     { <skin id>: { <part colour>: <new colour>[_n glows | _m metal | _x removed] } }
//   motion    { <piece id>: [{ group, into, steps }] }             (src/arena3d/looks.ts: spin, swing, bob)
//   models(build)   builds one model per add-on or costume skin, named by its id. A model's groups are named after
//                   the champion's groups they ride on (Head, Torso, ArmL...), or anything else with a motion entry.
// Bolt wears Tilly's skin: its colour map, or the map named <skin id>_bolt; a costume's parts for him are the model
// of that name, with his groups (Torso, Head, Jaw, ArmL, ArmR, LegL, LegR, Tail, Key).
// Searra's dragon works the same way: the map and the model named <skin id>_dragon.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { writePack } from './llp.mjs';
import { modelSet } from './model-kit.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const OWNERS = ['tilly', 'sage', 'searra'];
// Searra came with gear from the Blender files (gear-searra.llp); those pieces are left alone, and what is made here
// goes into a pack of its own beside them.
const BLENDER = ['frost', 'jade', 'obsidian', 'void', 'geode', 'crown', 'toque', 'hoard', 'egg'];
const PACK = { searra: 'gear-searra-web.llp' };
const { models, build } = modelSet();
const catalog = [], skins = {}, motion = {};
for (const file of fs.readdirSync(path.join(here, 'gear')).filter((f) => f.endsWith('.mjs')).sort()) {
  const m = await import(pathToFileURL(path.join(here, 'gear', file)).href);
  const part = m.default ?? m;
  catalog.push(...(part.catalog ?? []));
  Object.assign(skins, part.skins ?? {});
  Object.assign(motion, part.motion ?? {});
  part.models?.(build);
}
// Held pieces stay out of the game: `hold` says why ('pass' is kept for a battle pass). Take it off to release one.
const held = catalog.filter((d) => d.hold).map((d) => d.id);
const isHeld = (name) => held.some((id) => name === id || name.startsWith(`${id}_`));
catalog.splice(0, catalog.length, ...catalog.filter((d) => !d.hold));
for (const m of [skins, motion]) for (const id of Object.keys(m)) if (isHeld(id)) delete m[id];
for (const name of [...models.keys()]) if (isHeld(name)) models.delete(name);
const owner = (id) => id.split('_')[1];
// Tilly's bun has colours of its own (so headgear can hide it): in a skin it goes wherever her hair goes.
const BUN = { e0763a: 'e0763b', b94d1c: 'b94d1d' };
for (const [id, map] of Object.entries(skins)) {
  if (owner(id) !== 'tilly') continue;
  for (const [hair, bun] of Object.entries(BUN)) if (map[hair] && !map[bun]) map[bun] = map[hair];
}
for (const d of catalog) if (!OWNERS.includes(d.champion) || owner(d.id) !== d.champion) throw new Error(`${d.id}: ids are <type>_<champion>_<name>`);
for (const who of OWNERS) {
  const set = new Map([...models].filter(([n]) => owner(n) === who));
  if (set.size) writePack(PACK[who] ?? `gear-${who}.llp`, set);
}

const ours = (id) => OWNERS.includes(owner(id)) && !(owner(id) === 'searra' && BLENDER.includes(id.split('_')[2]));
const root = path.join(here, '..');
const merge = (file, add) => {
  const p = path.join(root, file);
  const old = JSON.parse(fs.readFileSync(p, 'utf8'));
  const out = Object.fromEntries(Object.entries(old).filter(([id]) => !ours(id)));
  fs.writeFileSync(p, `${JSON.stringify({ ...out, ...add })}\n`);
};
merge('src/arena3d/data/gearSkins.json', skins);
merge('src/arena3d/data/gearMotion.json', motion);
const listPath = path.join(root, 'src/data/gearList.json');
const list = JSON.parse(fs.readFileSync(listPath, 'utf8')).filter((d) => !ours(d.id)).concat(catalog);
fs.writeFileSync(listPath, `[\n${list.map((d) => `  ${JSON.stringify(d)}`).join(',\n')}\n]\n`);
console.log(`${catalog.length} pieces, ${Object.keys(skins).length} colour maps, ${Object.keys(motion).length} with moving parts${held.length ? `; held back: ${held.join(', ')}` : ''}`);
