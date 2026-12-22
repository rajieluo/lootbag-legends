// Bundles the wallet Edge Function (src/server/walletFunction.ts and the game rules it runs) into the one file
// Supabase deploys: supabase/functions/wallet/index.ts. Run `npm run build:wallet` after changing prices, lootbags,
// the season pass or anything else under src/server, then deploy the file again.
import { build } from 'esbuild';

const out = 'supabase/functions/wallet/index.ts';
await build({
  entryPoints: ['src/server/walletFunction.ts'],
  bundle: true,
  format: 'esm',
  platform: 'neutral',
  target: 'es2022',
  outfile: out,
  define: { 'import.meta.env': '{}' },
  legalComments: 'none',
  banner: { js: '// @ts-nocheck\n// Built by `npm run build:wallet` from src/server/walletFunction.ts. Do not edit by hand.' },
});
console.log(`wrote ${out}`);
