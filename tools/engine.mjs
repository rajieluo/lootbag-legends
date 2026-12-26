// The rules of the game as one small file (src/server/engine.ts), named by a hash of what is in it. The game writes that
// name into every run, and the wallet function checks the run with the same file.
import { createHash } from 'node:crypto';
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));

export async function buildEngine() {
  const out = await build({
    absWorkingDir: root,
    entryPoints: ['src/server/engine.ts'],
    bundle: true, minify: true, write: false, format: 'esm', platform: 'neutral', target: 'es2022',
    define: { 'import.meta.env': '{}' },
    legalComments: 'none',
  });
  const code = out.outputFiles[0].text;
  return { id: createHash('sha256').update(code).digest('hex').slice(0, 12), code };
}
