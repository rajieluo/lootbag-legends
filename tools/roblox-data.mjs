// Brings the Roblox version's gear and season cosmetics catalog over to the web game.
// Usage: node tools/roblox-data.mjs <roblox repo>/src/shared/Data
// Reads Gear.luau, GearDreams.luau, SeasonSet.luau, GearSkins.json and GearMotion.json, and writes
// src/data/gearList.json (the catalog), src/arena3d/data/gearSkins.json and src/arena3d/data/gearMotion.json.
// Run it again when gear is added on the Roblox side; from then on the web files are the ones to edit.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const dir = process.argv[2];
if (!dir) throw new Error('usage: node tools/roblox-data.mjs <Data folder>');
const read = (f) => readFileSync(join(dir, f), 'utf8');

/** A one-line Lua table literal ({ id = "x", price = 400, kit = true }) as an object. */
function luaTable(src) {
  let out = '';
  for (let i = 0; i < src.length; ) {
    const c = src[i];
    if (c === '"') {
      let j = i + 1;
      while (src[j] !== '"') j += src[j] === '\\' ? 2 : 1;
      out += src.slice(i, j + 1);
      i = j + 1;
    } else {
      const m = /^([A-Za-z_]\w*)\s*=\s*/.exec(src.slice(i));
      if (m) { out += `"${m[1]}":`; i += m[0].length; } else { out += c; i++; }
    }
  }
  return JSON.parse(out.replace(/,\s*}/g, '}'));
}

const list = [];
const rows = (file, each) => {
  for (const line of read(file).split('\n')) {
    const t = line.trim();
    if (t.startsWith('{ id = ')) each(luaTable(t.replace(/,\s*$/, '')), null);
    const m = /^s(\d+)\("(\w+)", "(\w+)", (\d+), (\{.*\})\),?$/.exec(t);
    if (m) each({ ...luaTable(m[5]), season: Number(m[1]), src: m[2], rarity: m[3], cost: Number(m[4]) }, m);
  }
};
rows('Gear.luau', (d) => list.push(d));
rows('SeasonSet.luau', (d) => list.push(d));
rows('GearDreams.luau', (d) => list.push({ ...d, set: 'dreams' }));
for (const d of list) for (const k of ['color', 'color2']) if (typeof d[k] === 'string') d[k] = parseInt(d[k], 16);

const json = (v) => '[\n' + v.map((d) => '  ' + JSON.stringify(d)).join(',\n') + '\n]\n';
writeFileSync('src/data/gearList.json', json(list));
mkdirSync('src/arena3d/data', { recursive: true });
writeFileSync('src/arena3d/data/gearSkins.json', JSON.stringify(JSON.parse(read('GearSkins.json'))) + '\n');
writeFileSync('src/arena3d/data/gearMotion.json', JSON.stringify(JSON.parse(read('GearMotion.json'))) + '\n');
const n = (f) => list.filter(f).length;
console.log(`${list.length} pieces: ${n((d) => d.champion)} champion gear, ${n((d) => !d.champion)} frames, trails and arenas; ${n((d) => d.season)} belong to a season`);
