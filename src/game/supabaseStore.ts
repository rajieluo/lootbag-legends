/**
 * Supabase backend for the ghost pool (the hosted game on GitHub Pages).
 *
 * Talks to Supabase's REST API with plain fetch (no SDK, keeps the single-file build small).
 * Each browser signs in once as an anonymous Supabase user, so row-level security can let a
 * player insert and update only their own runs. Nobody can delete runs from the client.
 * Table and policies: supabase/migrations/0001_ghost_runs.sql.
 */
import { POOL_MIN_BUILD, type DailyEntry, type GhostBackend, type GhostRun } from './ghosts';
import { safeName } from './playerName';

const TABLE = 'ghost_runs';
const LOAD_LIMIT = 400;
const SESSION_KEY = 'backpack-battler:supabase-session:v1';

export interface SupabaseConfig { url: string; key: string }

/** Reads the Vite env vars baked in at build time. Null when the game wasn't built for Supabase. */
export function supabaseConfig(): SupabaseConfig | null {
  const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim().replace(/\/+$/, '');
  const key = (import.meta.env.VITE_SUPABASE_KEY as string | undefined)?.trim();
  return url && key ? { url, key } : null;
}

/** An opened password reset link: a session for its account, not in use on this device yet. */
export interface Recovery {
  access_token: string; refresh_token: string | null; expires_at?: number; expires_in: number;
  user: { id: string; email?: string };
}

interface Session { access_token: string; refresh_token: string; expires_at: number; user_id: string }

function readSession(): Session | null {
  try { return JSON.parse(localStorage.getItem(SESSION_KEY) ?? 'null'); } catch { return null; }
}
function writeSession(s: Session | null) {
  try { s ? localStorage.setItem(SESSION_KEY, JSON.stringify(s)) : localStorage.removeItem(SESSION_KEY); } catch { /* blocked */ }
}

/**
 * Keeps a Supabase session alive (sign up once, refresh before expiry). Starts as an anonymous
 * user; an account (game/accounts.ts) upgrades that same user with a username and password, or
 * signs in to an existing account, which replaces the session.
 */
export class AnonAuth {
  private session: Session | null = readSession();
  private pending: Promise<Session> | null = null;
  constructor(readonly cfg: SupabaseConfig) {}

  get userId() { return this.session?.user_id ?? null; }

  /** Signs in to an existing account (email + password). The session replaces the current one. */
  async signIn(email: string, password: string): Promise<string> {
    return this.store(await this.auth('token?grant_type=password', { email, password })).user_id;
  }

  /** Forgets the session; the next token() signs in as a new anonymous player. */
  signOut() {
    this.session = null;
    writeSession(null);
  }

  /** Updates the signed-in user (PUT /auth/v1/user), e.g. to add an email and password. */
  async updateUser(body: object, token?: string): Promise<void> {
    const res = await fetch(`${this.cfg.url}/auth/v1/user`, {
      method: 'PUT',
      headers: { apikey: this.cfg.key, Authorization: `Bearer ${token ?? await this.token()}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new AuthError(res.status, await res.text());
  }

  /** The signed-in user's email (a placeholder one for accounts without a recovery email). */
  async email(): Promise<string | null> {
    const res = await fetch(`${this.cfg.url}/auth/v1/user`, { headers: { apikey: this.cfg.key, Authorization: `Bearer ${await this.token()}` } });
    if (!res.ok) throw new AuthError(res.status, await res.text());
    return (await res.json()).email ?? null;
  }

  /** Emails a password reset link that comes back to `redirectTo`. */
  async recover(email: string, redirectTo: string): Promise<void> {
    await this.auth(`recover?redirect_to=${encodeURIComponent(redirectTo)}`, { email });
  }

  /**
   * Reads a password reset link (`#access_token=...&type=recovery` in the URL), or null if it isn't one. The session
   * on this device stays as it is until finishRecovery(): anyone can make such a link for their own account, and
   * opening one must not cost a guest their player (Roger, Dec 26 security review).
   */
  async readRecovery(hash: string): Promise<Recovery | null> {
    const h = new URLSearchParams(hash.replace(/^#/, ''));
    if (h.get('type') !== 'recovery' || !h.get('access_token')) return null;
    const access_token = h.get('access_token')!;
    const res = await fetch(`${this.cfg.url}/auth/v1/user`, { headers: { apikey: this.cfg.key, Authorization: `Bearer ${access_token}` } });
    if (!res.ok) throw new AuthError(res.status, await res.text());
    const user = await res.json();
    if (typeof user?.id !== 'string') return null;
    return { access_token, refresh_token: h.get('refresh_token'), expires_at: Number(h.get('expires_at')) || undefined, expires_in: Number(h.get('expires_in')) || 3600, user };
  }

  /** Sets the new password on the link's account, then signs this device in to it. */
  async finishRecovery(r: Recovery, password: string): Promise<void> {
    await this.updateUser({ password }, r.access_token);
    this.store(r);
  }

  /** Fetches a fresh token now (after an update, so claims like is_anonymous are current). */
  async refreshNow(): Promise<void> {
    if (this.session) this.session = { ...this.session, expires_at: 0 };
    await this.token();
  }

  async token(): Promise<string> {
    const s = this.session;
    if (s && s.expires_at - 60 > Date.now() / 1000) return s.access_token;
    this.pending ??= this.renew().finally(() => { this.pending = null; });
    return (await this.pending).access_token;
  }

  private async renew(): Promise<Session> {
    if (this.session?.refresh_token) {
      try { return this.store(await this.auth('token?grant_type=refresh_token', { refresh_token: this.session.refresh_token })); }
      catch (e) { console.warn('[ghosts] session refresh failed, signing in again', e); }
    }
    // Anonymous sign-in (must be enabled in Supabase: Authentication > Sign In / Providers).
    return this.store(await this.auth('signup', { data: {} }));
  }

  private async auth(path: string, body: object) {
    const res = await fetch(`${this.cfg.url}/auth/v1/${path}`, {
      method: 'POST',
      headers: { apikey: this.cfg.key, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new AuthError(res.status, await res.text());
    return res.json();
  }

  private store(r: any): Session {
    const s: Session = {
      access_token: r.access_token, refresh_token: r.refresh_token,
      expires_at: r.expires_at ?? Math.floor(Date.now() / 1000) + (r.expires_in ?? 3600),
      user_id: r.user?.id,
    };
    if (!s.access_token || !s.user_id) throw new Error('auth: no session in response');
    this.session = s;
    writeSession(s);
    return s;
  }
}

export class AuthError extends Error {
  constructor(readonly status: number, readonly body: string) {
    super(`auth ${status}: ${body}`);
  }
  /** Supabase's error code (e.g. invalid_credentials, weak_password, email_exists), if any. */
  get code(): string {
    try { const j = JSON.parse(this.body); return j.error_code ?? j.code ?? j.error ?? ''; } catch { return ''; }
  }
}

let shared: AnonAuth | null = null;
/** The one Supabase session for this page (ghost pool and accounts share it). */
export function supabaseAuth(cfg: SupabaseConfig): AnonAuth {
  if (!shared || shared.cfg.url !== cfg.url || shared.cfg.key !== cfg.key) shared = new AnonAuth(cfg);
  return shared;
}

/** REST call with the player's token; throws on a non-2xx answer. */
export function supabaseRest(auth: AnonAuth) {
  return async (path: string, init: RequestInit = {}) => {
    const res = await fetch(`${auth.cfg.url}/rest/v1/${path}`, {
      ...init,
      headers: {
        apikey: auth.cfg.key,
        Authorization: `Bearer ${await auth.token()}`,
        'Content-Type': 'application/json',
        ...(init.headers ?? {}),
      },
    });
    if (!res.ok) throw new RestError(res.status, `${init.method ?? 'GET'} ${path}: ${res.status} ${await res.text()}`);
    return res;
  };
}
export class RestError extends Error {
  constructor(readonly status: number, message: string) { super(message); }
}

/** Flat columns for SQL analytics, alongside the full run in `data`. */
export function toRow(run: GhostRun, ownerId: string) {
  const rounds = Object.values(run.rounds).sort((a, b) => a.round - b.round);
  const last = rounds[rounds.length - 1];
  // Record after the latest fight (each round stores the record going into it, plus the result).
  const wins = last ? last.wins + (last.won ? 1 : 0) : 0;
  return {
    run_id: run.runId,
    owner_id: ownerId,
    champion: run.championId,
    build: run.build,
    source: run.source,
    rounds_played: rounds.length,
    last_round: last?.round ?? 0,
    wins: run.finalWins ?? wins,
    lives: last ? Math.max(0, last.lives - (last.won === false ? (run.mode === 'gauntlet' && [6, 12, 18].includes(last.round) ? 2 : 1) : 0)) : null,
    done: !!run.done,
    // Gauntlet runs (data.mode = 'gauntlet'): won = beat the round 15 boss.
    won: !!run.done && (run.mode === 'gauntlet' ? last?.round === 18 && !!last.won : (run.finalWins ?? wins) >= 10),
    created_at: new Date(run.createdAt).toISOString(),
    updated_at: new Date(run.updatedAt).toISOString(),
    data: { ...run, ownerId },
  };
}

/** Columns read with a stored run. */
const RUN_COLS = 'run_id,owner_id,data';
interface RunRow { run_id: string; owner_id: string; data: GhostRun }
/**
 * A stored run under the id and owner the database checked. `data` is whatever the uploader sent, so its own copy
 * of them could name another player (Roger, Dec 26 security review).
 */
const runOf = (r: RunRow): GhostRun =>
  (r.data && typeof r.data === 'object' ? { ...r.data, runId: r.run_id, ownerId: r.owner_id } : r.data);

/**
 * One run by id, for short share links. Reads need only the public key (RLS lets anyone read runs),
 * so a visitor opening a link doesn't create an anonymous account.
 */
export async function fetchRun(cfg: SupabaseConfig, runId: string, f: typeof fetch = fetch): Promise<GhostRun | null> {
  const res = await f(`${cfg.url}/rest/v1/${TABLE}?select=${RUN_COLS}&run_id=eq.${encodeURIComponent(runId)}&limit=1`, {
    headers: { apikey: cfg.key, Authorization: `Bearer ${cfg.key}` },
  });
  if (!res.ok) throw new Error(`fetch run: ${res.status}`);
  const rows: RunRow[] = await res.json();
  return rows[0] ? runOf(rows[0]) : null;
}

/** Owner ids per name lookup, so the URL stays short. */
const NAMES_PER_CALL = 80;

/**
 * Current account names by player id. The id never changes but the name can (Roger, Dec 22), so names stored
 * with runs are only a fallback. Ids without an account are left out. Public reads, like share links.
 */
export async function fetchNames(cfg: SupabaseConfig, ids: string[], f: typeof fetch = fetch): Promise<Record<string, string>> {
  const want = [...new Set(ids)].filter((id) => /^[0-9a-f-]{36}$/i.test(id));
  const calls: Promise<{ id: string; username: string }[]>[] = [];
  for (let i = 0; i < want.length; i += NAMES_PER_CALL) {
    calls.push(f(`${cfg.url}/rest/v1/profiles?select=id,username&id=in.(${want.slice(i, i + NAMES_PER_CALL).join(',')})`, {
      headers: { apikey: cfg.key, Authorization: `Bearer ${cfg.key}` },
    }).then((res) => {
      if (!res.ok) throw new Error(`names: ${res.status}`);
      return res.json();
    }));
  }
  const out: Record<string, string> = {};
  for (const p of (await Promise.all(calls)).flat()) out[p.id] = p.username;
  return out;
}

/** What these players wear now, by player id (ghostLooks.ts). Players who never published any are left out. Public reads. */
export async function fetchLooks(cfg: SupabaseConfig, ids: string[], f: typeof fetch = fetch): Promise<Record<string, Record<string, string>>> {
  const want = [...new Set(ids)].filter((id) => /^[0-9a-f-]{36}$/i.test(id)).slice(0, NAMES_PER_CALL);
  if (!want.length) return {};
  const res = await f(`${cfg.url}/rest/v1/player_looks?select=owner_id,worn&owner_id=in.(${want.join(',')})`, {
    headers: { apikey: cfg.key, Authorization: `Bearer ${cfg.key}` },
  });
  if (!res.ok) throw new Error(`looks: ${res.status}`);
  const rows: { owner_id: string; worn: Record<string, string> }[] = await res.json();
  return Object.fromEntries(rows.map((r) => [r.owner_id, r.worn]));
}

/** Most daily entries read for one day's leaderboard. */
export const DAILY_LIMIT = 2000;

/**
 * The day's daily challenge runs as light rows (flat columns plus name and champion, no boards), so a
 * busy day stays a small download. Reads need only the public key, like share links.
 */
export async function fetchDailyEntries(cfg: SupabaseConfig, day: string, f: typeof fetch = fetch): Promise<DailyEntry[]> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return [];
  const cols = 'run_id,owner_id,champion,wins,lives,done,created_at,name:data->>playerName';
  const res = await f(`${cfg.url}/rest/v1/${TABLE}?select=${cols}&data->daily->>day=eq.${day}&order=created_at.asc&limit=${DAILY_LIMIT}`, {
    headers: { apikey: cfg.key, Authorization: `Bearer ${cfg.key}` },
  });
  if (!res.ok) throw new Error(`daily entries: ${res.status}`);
  const rows: { run_id: string; owner_id: string | null; champion: string; wins: number; lives: number | null; done: boolean; created_at: string; name: string | null }[] = await res.json();
  return rows.map((r) => ({
    runId: r.run_id, ownerId: r.owner_id, name: safeName(r.name) || 'A player', championId: r.champion,
    wins: r.wins | 0, lives: r.lives ?? 5, done: !!r.done, createdAt: Date.parse(r.created_at) || 0,
  }));
}

/**
 * Candidates for a day's daily opponents (dailyFoes.ts): regular player runs from the current item set
 * that the server had checked before `before`, newest first. Checked runs never change, so every device reads
 * the same list all day. `champions` limits it to their runs. Public reads, like share links.
 */
export async function fetchFoeRuns(cfg: SupabaseConfig, before: number, limit: number, champions?: string[], f: typeof fetch = fetch): Promise<GhostRun[]> {
  const at = encodeURIComponent(new Date(before).toISOString());
  const who = champions?.length ? `&champion=in.(${champions.map(encodeURIComponent).join(',')})` : '';
  const q = `select=${RUN_COLS}&build=gte.${encodeURIComponent(POOL_MIN_BUILD)}&data->daily=is.null&source=eq.player&done=is.true${who}&checked_at=lt.${at}&order=updated_at.desc,run_id.asc&limit=${limit | 0}`;
  const res = await f(`${cfg.url}/rest/v1/${TABLE}?${q}`, { headers: { apikey: cfg.key, Authorization: `Bearer ${cfg.key}` } });
  if (!res.ok) throw new Error(`daily opponents: ${res.status}`);
  const rows: RunRow[] = await res.json();
  return rows.map(runOf);
}

export async function supabaseBackend(cfg: SupabaseConfig): Promise<GhostBackend> {
  const auth = supabaseAuth(cfg);
  await auth.token(); // fail fast (and fall back to local) if sign-in doesn't work
  const rest = supabaseRest(auth);
  return {
    kind: 'supabase',
    // A getter: signing in to an account switches the user id.
    get ownerId() { return auth.userId; },
    async load() {
      // Only runs the server has checked (supabase/migrations/0011_checked_runs.sql), from the current item set (older builds are kept for analytics but not fought).
      // Daily challenge runs (data.daily set) are never ghosts, so they don't take up pool slots.
      const res = await rest(`${TABLE}?select=${RUN_COLS}&build=gte.${encodeURIComponent(POOL_MIN_BUILD)}&data->daily=is.null&checked_at=not.is.null&order=updated_at.desc&limit=${LOAD_LIMIT}`);
      const rows: RunRow[] = await res.json();
      return rows.map(runOf);
    },
    names: (ids) => fetchNames(cfg, ids),
    looks: (ids) => fetchLooks(cfg, ids),
    fetchOne: (runId) => fetchRun(cfg, runId),
    dailyEntries: (day) => fetchDailyEntries(cfg, day),
    foeRuns: (before, limit, champions) => fetchFoeRuns(cfg, before, limit, champions),
    async save(run) {
      // Upsert: insert the first round, update the same row each round after.
      await rest(`${TABLE}?on_conflict=run_id`, {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify(toRow(run, (await auth.token(), auth.userId!))),
      });
    },
  };
}
