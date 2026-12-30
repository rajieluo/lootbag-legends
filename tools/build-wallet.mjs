// Builds the wallet Edge Function (src/server/walletFunction.ts) into the one file Supabase runs,
// supabase/functions/wallet/index.ts, together with the rules of the recent versions of the game: a run is checked with
// the rules it was played on. The deploy workflow runs this; nothing here is edited or deployed by hand.
//
//   node tools/build-wallet.mjs [folder] [output file]
//
// `folder` keeps the rules between releases, one <id>.js each and index.json with when each was added. This version's
// are added to it, and the ones no run can still need are dropped. Without a folder only this version's go in.
import { build } from 'esbuild';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { buildEngine } from './engine.mjs';

/** A run counts for 14 days (TICKET_MS in src/server/tickets.ts), and the function has a size limit. */
const KEEP_MS = 15 * 86_400_000, KEEP_MOST = 16;

const out = process.argv[3] ?? 'supabase/functions/wallet/index.ts';
const dir = process.argv[2] ? resolve(process.argv[2]) : mkdtempSync(join(tmpdir(), 'engines-'));
mkdirSync(dir, { recursive: true });
const indexFile = join(dir, 'index.json');
/** @type {{ id: string; at: number }[]} */
let list = existsSync(indexFile) ? JSON.parse(readFileSync(indexFile, 'utf8')) : [];
const { id, code } = await buildEngine();
writeFileSync(join(dir, `${id}.js`), code);
// The newest first. A version that comes back (a revert) moves to the front again.
list = [{ id, at: Date.now() }, ...list.filter((e) => e.id !== id && existsSync(join(dir, `${e.id}.js`)))];
const keep = list.filter((e, i) => i === 0 || (i < KEEP_MOST && Date.now() - e.at < KEEP_MS));
for (const e of list) if (!keep.includes(e)) rmSync(join(dir, `${e.id}.js`), { force: true });
writeFileSync(indexFile, `${JSON.stringify(keep, null, 1)}\n`);

const entry = [
  `import { serveWallet } from ${JSON.stringify(resolve('src/server/walletFunction.ts'))};`,
  ...keep.map((e, i) => `import * as e${i} from ${JSON.stringify(join(dir, `${e.id}.js`))};`),
  `const all = new Map([${keep.map((e, i) => `[${JSON.stringify(e.id)}, e${i}]`).join(', ')}]);`,
  `serveWallet({ newest: ${JSON.stringify(id)}, get: (id) => all.get(id) });`,
].join('\n');
await build({
  stdin: { contents: entry, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, minify: true, format: 'esm', platform: 'neutral', target: 'es2022', outfile: out,
  define: { 'import.meta.env': '{}' }, legalComments: 'none', logOverride: { 'import-is-undefined': 'silent' },
  banner: { js: '// @ts-nocheck\n// Built by tools/build-wallet.mjs. Do not edit by hand.' },
});
console.log(`wrote ${out}: ${keep.length} version(s) of the rules, newest ${id}`);
