import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';

it('the wallet function is built as one file that runs without a browser, with this version\'s rules in it', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'engines-')), file = join(dir, 'fn.mjs');
  execFileSync('node', ['tools/build-wallet.mjs', dir, file]);
  const [{ id }] = JSON.parse(readFileSync(join(dir, 'index.json'), 'utf8'));
  expect(readdirSync(dir)).toContain(`${id}.js`);
  // Served in a process of its own, against no server: a preflight and a request without a player.
  const out = execFileSync('node', ['--input-type=module', '-e', `
    let h; globalThis.Deno = { env: { get: (n) => n === 'SUPABASE_URL' ? 'http://127.0.0.1:1' : 'sb_secret_x' }, serve: (fn) => { h = fn; } };
    await import(${JSON.stringify(`file://${file}`)});
    const a = await h(new Request('http://x/', { method: 'OPTIONS' })), b = await h(new Request('http://x/', { method: 'POST', body: '{"actions":[]}' }));
    console.log(a.status, b.status);`], { encoding: 'utf8' });
  expect(out.trim()).toBe('200 401');
});
