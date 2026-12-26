/**
 * The `wallet` Supabase Edge Function (Roger, Dec 21; checks runs itself since Dec 26): the only writer of player_wallets
 * and player_looks. The game posts { actions } with the player's own token; the function checks who is asking, plays
 * the runs they send again (referee.ts), applies the actions with the game's rules (walletRules.ts) and saves the
 * result with the project's secret key, which never leaves the server.
 *
 * Built by tools/build-wallet.mjs and deployed by .github/workflows/deploy.yml with every release of the game.
 */
import { dailyFor } from '../game/daily';
import type { Action, RunFacts, RunProof, ServerDoc } from '../game/walletActions';
import { judge, type EngineShelf, type Verdict } from './referee';
import { newTicket, newVoucher, readVoucher } from './tickets';
import { MAX_ACTIONS, MAX_JOINS, applyActions, checkWorn, emptyDoc, parseDoc, type Legacy } from './walletRules';

export interface Env { url: string; secret: string }
type Fetch = typeof fetch;

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
const MAX_BODY = 1_000_000;
const TRIES = 4;

/** Secret keys go in `apikey`; the older service_role key is a JWT and also goes in Authorization. */
const admin = (env: Env): Record<string, string> => ({
  apikey: env.secret,
  ...(env.secret.startsWith('sb_') ? {} : { Authorization: `Bearer ${env.secret}` }),
  'Content-Type': 'application/json',
});

/** Who is asking: any signed-in player. One without a profile is a guest. */
async function accountOf(req: Request, env: Env, f: Fetch): Promise<{ id: string; guest: boolean } | null> {
  const auth = req.headers.get('Authorization'), apikey = req.headers.get('apikey');
  if (!auth || !apikey) return null;
  const res = await f(`${env.url}/auth/v1/user`, { headers: { Authorization: auth, apikey } });
  if (!res.ok) return null;
  const id = (await res.json())?.id;
  if (typeof id !== 'string' || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  return { id, guest: !(await database(env, f).isAccount(id)) };
}

/** How long one request may spend playing runs again. Supabase stops a request at 2 seconds of work. */
const WORK_MS = 900;
/** Refused logs are kept to look into, up to this size. */
const MAX_REFUSED_LOG = 40_000;
const TICKETS = 5;

export interface Options { engines: EngineShelf; fetch?: Fetch; dice?: () => number; now?: () => number }

export async function handle(req: Request, env: Env, opts: Options): Promise<Response> {
  const f = opts.fetch ?? fetch, clock = opts.now ?? Date.now;
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json(405, { error: 'method' });
  try {
    const raw = await req.text();
    if (raw.length > MAX_BODY) return json(413, { error: 'too-large' });
    let actions: Action[];
    try { actions = JSON.parse(raw)?.actions; } catch { return json(400, { error: 'json' }); }
    if (!Array.isArray(actions) || actions.length > MAX_ACTIONS || !actions.every((a) => a && typeof a === 'object' && typeof a.id === 'string')) return json(400, { error: 'actions' });
    const who = await accountOf(req, env, f);
    if (!who) return json(401, { error: 'sign-in' });
    const db = database(env, f);

    // Slow answers are worked out once, even when another device writes in between and the rest is redone.
    const runs = new Map<string, Verdict>(), started = Date.now();
    let joins: Map<string, { uid: string; doc: ServerDoc } | null> | null = null;
    for (let attempt = 0; attempt < TRIES; attempt++) {
      const row = await db.wallet(who.id);
      const before = row?.doc ?? null;
      const legacy = before?.xp ? null : await db.legacy(who.id);
      if (!joins) {
        joins = new Map();
        if (!who.guest) for (const a of actions) if (a.t === 'join') joins.set(a.id, await takeGuest(db, env, a.voucher, who.id, before));
      }
      const owners = [who.id, ...(before?.from ?? []), ...[...joins.values()].flatMap((g) => (g ? [g.uid] : []))];
      const paid = new Set([...(before?.cosmetics.keys ?? []), ...(before?.applied ?? [])]);
      for (const a of actions) {
        // Emptied into an account: what this guest plays now would count twice.
        if (a.t === 'run' && before?.moved) runs.set(a.id, { refused: 'guest moved to an account' });
        if (a.t !== 'run' || runs.has(a.id) || paid.has(a.id) || paid.has(`run:${a.run?.runId}`)) continue;
        if (Date.now() - started > WORK_MS) { runs.set(a.id, 'busy'); continue; }
        const v = await judge(a.run, { secret: env.secret, engines: opts.engines, now: clock(), owners, foes: db.foes });
        runs.set(a.id, v);
        if (typeof v === 'object' && 'refused' in v) await db.refused(who.id, a.run, v.refused).catch((e) => console.warn('[wallet] refusal not kept', e));
      }
      // A run already paid has nothing left to check.
      for (const a of actions) if (a.t === 'run' && !runs.has(a.id)) runs.set(a.id, { refused: 'paid before' });
      const ghosts = actions.some((a) => a.t === 'ghosts') ? { ownerId: who.id, days: await db.ghostWins(who.id) } : undefined;
      const { doc, reply } = applyActions(before, actions, { dice: opts.dice ?? roll, now: clock(), guest: who.guest, legacy, runs, joins, ghosts });

      // A visitor who has done nothing yet needs no row.
      const idle = !row && !legacy && actions.every((a) => a.t === 'tickets' || a.t === 'wear');
      if (!idle && !(await db.save(who.id, doc, row?.version))) { runs.forEach((v, k) => { if (v === 'busy') runs.delete(k); }); continue; }

      for (const [i, a] of actions.entries()) {
        if (a.t === 'tickets') {
          const n = Math.max(0, Math.min(TICKETS, Math.floor(Number(a.n)) || 0));
          reply.results[i] = await Promise.all(Array.from({ length: n }, () => newTicket(env.secret, who.id, clock())));
        }
        if (a.t === 'wear') await db.wear(who.id, checkWorn(a.worn, reply.owned, reply.xp));
        const v = runs.get(a.id);
        if (a.t === 'run' && reply.results[i] === null && typeof v === 'object' && 'fights' in v && !v.challenge) {
          await db.settle(who.id, owners, v).catch((e) => console.warn('[wallet] run not kept as an opponent', e));
        }
      }
      if (who.guest) reply.voucher = await newVoucher(env.secret, who.id);
      return json(200, reply);
    }
    return json(409, { error: 'busy' });
  } catch (e) {
    console.error('[wallet]', e);
    return json(500, { error: 'server' });
  }
}

type Database = ReturnType<typeof database>;

/** Everything the function reads and writes, with the project's secret key. */
function database(env: Env, f: Fetch) {
  const rest = async (path: string, init: RequestInit & { prefer?: string } = {}) => {
    const res = await f(`${env.url}/rest/v1/${path}`, { ...init, headers: { ...admin(env), ...(init.prefer ? { Prefer: init.prefer } : {}) } });
    if (!res.ok) throw new Error(`${init.method ?? 'GET'} ${path.split('?')[0]}: ${res.status} ${(await res.text()).slice(0, 200)}`);
    const body = await res.text();
    return body ? JSON.parse(body) : null;
  };
  const post = (path: string, body: unknown, prefer = 'return=minimal') => rest(path, { method: 'POST', body: JSON.stringify(body), prefer });
  return {
    async isAccount(id: string): Promise<boolean> {
      return ((await rest(`profiles?select=id&id=eq.${id}`)) as unknown[]).length > 0;
    },
    async wallet(id: string): Promise<{ doc: ServerDoc; version: number } | null> {
      const row = ((await rest(`player_wallets?select=data,version&owner_id=eq.${id}`)) as { data: unknown; version: number }[])[0];
      if (!row) return null;
      const doc = parseDoc(row.data);
      if (!doc) throw new Error('stored wallet is unreadable');
      return { doc, version: row.version };
    },
    /** Written only if nobody else wrote in between (another device). `version` undefined: there was no row. */
    async save(id: string, doc: ServerDoc, version?: number): Promise<boolean> {
      const got = version === undefined
        ? await post('player_wallets', { owner_id: id, data: doc, version: 1 }, 'return=representation,resolution=ignore-duplicates')
        : await rest(`player_wallets?owner_id=eq.${id}&version=eq.${version}`, { method: 'PATCH', prefer: 'return=representation', body: JSON.stringify({ data: doc, version: version + 1 }) });
      return (got as unknown[]).length > 0;
    },
    async legacy(id: string): Promise<Legacy | null> {
      return ((await rest(`wallet_legacy?select=save,worn,runs&owner_id=eq.${id}`)) as Legacy[])[0] ?? null;
    },
    /** Recorded runs by id, of those this server has checked. The owner and id are the ones the database checked, not the ones inside the upload. */
    async foes(ids: string[], challenge?: string): Promise<Record<string, unknown>> {
      const list = ids.map((i) => `"${i}"`).join(',');
      type Row = { run_id: string; owner_id: string; data: object };
      const from = (table: string, who = '') => rest(`${table}?select=run_id,owner_id,data&checked_at=not.is.null${who}&run_id=in.(${encodeURIComponent(list)})`) as Promise<Row[]>;
      // A saved run is a copy the player made: the checked one is in ghost_runs, except for copies from before Dec 26.
      const rows = challenge ? (await Promise.all([from('ghost_runs', `&owner_id=eq.${challenge}`), from('saved_ghosts', `&owner_id=eq.${challenge}`)])).flat() : await from('ghost_runs');
      return Object.fromEntries(rows.map((r) => [r.run_id, { ...r.data, runId: r.run_id, ownerId: r.owner_id }]));
    },
    async ghostWins(id: string): Promise<{ day: string; wins: number }[]> {
      return (await post('rpc/ghost_wins', { owner: id })) ?? [];
    },
    /** Makes a checked run an opponent for others, with the boards this server saw, and counts its ghosts' fights. */
    async settle(id: string, owners: string[], v: RunFacts): Promise<void> {
      const rounds = Object.fromEntries(v.fights.map(({ round, wins, lives, board, won }) => [round, { round, wins, lives, board, won }]));
      await post('rpc/settle_run', {
        run: v.runId, owners, champ: v.championId, day: v.daily ?? null, twist: v.daily ? dailyFor(v.daily).twist : null,
        rounds, end_wins: v.wins, end_lives: v.lives, over: v.over,
      });
      const fights = v.fights.filter((x) => x.ghost).map((x) => ({ round: x.round, ghost: x.ghost, won: x.won }));
      if (fights.length) await post('rpc/record_ghost_fights', { run: v.runId, fighter: id, champ: v.championId, fights });
    },
    async refused(id: string, run: RunProof, reason: string): Promise<void> {
      const log = JSON.stringify(run ?? null);
      await post('wallet_refusals', { owner_id: id, run_id: String(run?.runId).slice(0, 80), reason: reason.slice(0, 300), run: log.length <= MAX_REFUSED_LOG ? run : null });
    },
    async wear(id: string, worn: Record<string, string>): Promise<void> {
      await post('player_looks?on_conflict=owner_id', { owner_id: id, worn }, 'resolution=merge-duplicates,return=minimal');
    },
  };
}

/**
 * Takes a guest's progress out of their own wallet for account `to`. The guest's wallet is emptied first and remembers
 * where it went, so it can go to one account only, and a request that broke off half way finishes the next time.
 */
async function takeGuest(db: Database, env: Env, voucher: unknown, to: string, account: ServerDoc | null): Promise<{ uid: string; doc: ServerDoc } | null> {
  const uid = await readVoucher(env.secret, voucher);
  if (!uid || uid === to || account?.from?.includes(uid) || (account?.from?.length ?? 0) >= MAX_JOINS || (await db.isAccount(uid))) return null;
  for (let i = 0; i < TRIES; i++) {
    const row = await db.wallet(uid);
    if (row?.doc.moved) return row.doc.moved.to === to ? { uid, doc: row.doc.moved.doc } : null;
    const legacy = row?.doc.xp ? null : await db.legacy(uid);
    const { doc } = applyActions(row?.doc ?? null, [], { legacy, guest: true });
    const left: ServerDoc = { ...emptyDoc(), xp: {}, cosmetics: { ...emptyDoc().cosmetics, keys: doc.cosmetics.keys }, moved: { to, doc } };
    if (await db.save(uid, left, row?.version)) return { uid, doc };
  }
  throw new Error('guest wallet is busy');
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

/** Starts the function on Supabase, with the engines built into it (tools/build-wallet.mjs). */
export function serveWallet(engines: EngineShelf) {
  const deno = (globalThis as { Deno?: DenoLike }).Deno!;
  const env: Env = { url: deno.env.get('SUPABASE_URL')!.replace(/\/+$/, ''), secret: secretKey((n) => deno.env.get(n)) };
  deno.serve((req) => handle(req, env, { engines }));
}
