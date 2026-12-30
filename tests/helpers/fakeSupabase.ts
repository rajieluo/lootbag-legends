import type { ServerDoc } from '../../src/game/walletActions';

export interface GhostRow { run_id: string; owner_id: string; data: object; checked_at: string | null }
/** The calls the wallet function makes to Supabase, answered from memory: sign-in, its tables and its two functions. */
export function fakeSupabase(url: string, secret: string) {
  const db = {
    /** Signed-in players by token. */
    tokens: {} as Record<string, string>,
    profiles: new Set<string>(),
    wallets: new Map<string, { data: ServerDoc; version: number }>(),
    legacy: new Map<string, object>(),
    runs: [] as GhostRow[],
    saved: [] as GhostRow[],
    looks: new Map<string, object>(),
    refusals: [] as { owner_id: string; run_id: string; reason: string }[],
    settled: [] as Record<string, unknown>[],
    ghostWins: {} as Record<string, { day: string; wins: number }[]>,
    /** Another device writes first this many times. */
    clash: 0,
  };
  const ok = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });
  const f = (async (input: RequestInfo | URL, init: RequestInit = {}) => {
    const u = new URL(String(input)), method = init.method ?? 'GET', headers = init.headers as Record<string, string>;
    if (!String(input).startsWith(url)) throw new Error(`unexpected host ${u.host}`);
    if (u.pathname === '/auth/v1/user') {
      const id = db.tokens[headers.Authorization?.replace('Bearer ', '')];
      return id ? ok({ id }) : new Response('{}', { status: 401 });
    }
    if (headers.apikey !== secret) return new Response('no', { status: 401 });
    const table = u.pathname.replace('/rest/v1/', ''), body = init.body ? JSON.parse(String(init.body)) : null;
    const eq = (k: string) => u.searchParams.get(k)?.replace(/^eq\./, '');
    const rows = (l: GhostRow[]) => {
      const ids = [...u.searchParams.get('run_id')!.matchAll(/"([^"]*)"/g)].map((m) => m[1]);
      return ok(l.filter((r) => ids.includes(r.run_id) && r.checked_at && (!eq('owner_id') || r.owner_id === eq('owner_id'))));
    };
    switch (table) {
      case 'profiles': return ok(db.profiles.has(eq('id')!) ? [{ id: eq('id') }] : []);
      case 'wallet_legacy': return ok(db.legacy.has(eq('owner_id')!) ? [db.legacy.get(eq('owner_id')!)] : []);
      case 'ghost_runs': return rows(db.runs);
      case 'saved_ghosts': return rows(db.saved);
      case 'player_looks': db.looks.set(body.owner_id, body.worn); return new Response(null, { status: 201 });
      case 'wallet_refusals': db.refusals.push(body); return new Response(null, { status: 201 });
      case 'rpc/ghost_wins': return ok(db.ghostWins[body.owner] ?? []);
      case 'rpc/settle_run': db.settled.push(body); return new Response(null, { status: 204 });
      case 'rpc/record_ghost_fights': return new Response(null, { status: 204 });
      case 'player_wallets': {
        if (method === 'GET') { const w = db.wallets.get(eq('owner_id')!); return ok(w ? [w] : []); }
        if (method === 'POST') {
          if (db.wallets.has(body.owner_id)) return ok([]);
          db.wallets.set(body.owner_id, { data: body.data, version: 1 });
          return ok([{}]);
        }
        const w = db.wallets.get(eq('owner_id')!)!;
        if (db.clash > 0) { db.clash--; w.version++; return ok([]); }
        if (String(w.version) !== eq('version')) return ok([]);
        db.wallets.set(eq('owner_id')!, { data: body.data, version: body.version });
        return ok([{}]);
      }
    }
    return new Response(`no ${table}`, { status: 404 });
  }) as typeof fetch;
  return { db, fetch: f };
}
