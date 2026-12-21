/**
 * The `wallet` Supabase Edge Function (Roger, Dec 21): the only writer of player_wallets
 * (supabase/migrations/0006_player_wallets.sql). The game posts { actions } with the player's own token; the
 * function checks who is asking, applies the actions with the game's rules (walletRules.ts) and saves the result
 * with the project's secret key, which never leaves the server.
 *
 * This file is bundled into supabase/functions/wallet/index.ts by `npm run build:wallet`; deploy that file.
 */
import { MAX_ACTIONS, applyActions, parseDoc } from './walletRules';
import type { ServerDoc } from '../game/walletActions';

export interface Env { url: string; secret: string }
type Fetch = typeof fetch;

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
const MAX_BODY = 400_000;
const TRIES = 4;

/** Secret keys go in `apikey`; the older service_role key is a JWT and also goes in Authorization. */
const admin = (env: Env): Record<string, string> => ({
  apikey: env.secret,
  ...(env.secret.startsWith('sb_') ? {} : { Authorization: `Bearer ${env.secret}` }),
  'Content-Type': 'application/json',
});

/** The account behind a request: a signed-in user with a profile (anonymous players have no server wallet). */
async function accountOf(req: Request, env: Env, f: Fetch): Promise<string | null> {
  const auth = req.headers.get('Authorization'), apikey = req.headers.get('apikey');
  if (!auth || !apikey) return null;
  const res = await f(`${env.url}/auth/v1/user`, { headers: { Authorization: auth, apikey } });
  if (!res.ok) return null;
  const id = (await res.json())?.id;
  if (typeof id !== 'string' || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  const profile = await f(`${env.url}/rest/v1/profiles?select=id&id=eq.${id}`, { headers: admin(env) });
  if (!profile.ok) throw new Error(`profiles: ${profile.status}`);
  return ((await profile.json()) as unknown[]).length ? id : null;
}

export async function handle(req: Request, env: Env, f: Fetch = fetch, dice: () => number = roll): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json(405, { error: 'method' });
  try {
    const raw = await req.text();
    if (raw.length > MAX_BODY) return json(413, { error: 'too-large' });
    let actions: unknown;
    try { actions = JSON.parse(raw)?.actions; } catch { return json(400, { error: 'json' }); }
    if (!Array.isArray(actions) || actions.length > MAX_ACTIONS) return json(400, { error: 'actions' });
    const account = await accountOf(req, env, f);
    if (!account) return json(401, { error: 'sign-in' });

    const table = `${env.url}/rest/v1/player_wallets`;
    for (let attempt = 0; attempt < TRIES; attempt++) {
      const got = await f(`${table}?select=data,version&owner_id=eq.${account}`, { headers: admin(env) });
      if (!got.ok) throw new Error(`load: ${got.status}`);
      const row = ((await got.json()) as { data: unknown; version: number }[])[0];
      const before: ServerDoc | null = row ? parseDoc(row.data) : null;
      if (row && !before) throw new Error('stored wallet is unreadable');
      const { doc, reply } = applyActions(before, actions, dice);
      // Written only if nobody else wrote in between (another device): otherwise read again and redo.
      const saved = row
        ? await f(`${table}?owner_id=eq.${account}&version=eq.${row.version}`, {
            method: 'PATCH', headers: { ...admin(env), Prefer: 'return=representation' },
            body: JSON.stringify({ data: doc, version: row.version + 1 }),
          })
        : await f(table, {
            method: 'POST', headers: { ...admin(env), Prefer: 'return=representation,resolution=ignore-duplicates' },
            body: JSON.stringify({ owner_id: account, data: doc, version: 1 }),
          });
      if (!saved.ok) throw new Error(`save: ${saved.status}`);
      if (((await saved.json()) as unknown[]).length) return json(200, reply);
    }
    return json(409, { error: 'busy' });
  } catch (e) {
    console.error('[wallet]', e);
    return json(500, { error: 'server' });
  }
}

/** Lootbag dice from the platform's secure random numbers. */
function roll(): number {
  const n = new Uint32Array(1);
  crypto.getRandomValues(n);
  return n[0] / 2 ** 32;
}

/** The project's secret key: a new-style secret key if the project has one, else the older service_role key. */
function secretKey(get: (name: string) => string | undefined): string {
  const keys = get('SUPABASE_SECRET_KEYS');
  if (keys) {
    try {
      const all = JSON.parse(keys) as Record<string, string>;
      const key = all.default ?? Object.values(all)[0];
      if (typeof key === 'string' && key) return key;
    } catch { /* not a list */ }
  }
  return get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
}

interface DenoLike { env: { get(name: string): string | undefined }; serve(handler: (req: Request) => Promise<Response>): unknown }
const deno = (globalThis as { Deno?: DenoLike }).Deno;
if (deno?.serve && deno.env.get('SUPABASE_URL')) {
  const env: Env = { url: deno.env.get('SUPABASE_URL')!.replace(/\/+$/, ''), secret: secretKey((n) => deno.env.get(n)) };
  deno.serve((req) => handle(req, env));
}
