/**
 * Player accounts, saved ghosts and ghost challenges (Roger, Dec 3).
 *
 * - Account: a name + password. Names can change and can be shared (Roger, Dec 22): the account's id never changes,
 *   and players tell each other apart by its short public form, the number in "Roger#4821". In the hosted game (Supabase) it upgrades the player's
 *   anonymous user in place, so its id, ghost runs and everything else carry over. Signing in on
 *   another device brings the same account back. In the prototype artifact, the claude.ai profile
 *   is the account (no sign-up).
 * - Profile: up to MAX_SAVED finished runs the player saved (every round's board), each named.
 * - Challenges ("Beat my profile", Roger): a player's profile sent to another player by username, or
 *   shared as a link. The challenger plays a normal run where every round's opponent is one of the
 *   profile's runs at random, at that round (game/challenge.ts). They beat the profile with more
 *   wins than its runs' average, and the result goes back to the profile's owner.
 *
 * Tables and policies: supabase/migrations/0003_accounts.sql.
 */
import type { GhostRun, GhostRound } from './ghosts';
import { GAME_BUILD, GHOST_VERSION } from './ghosts';
import type { PastRun } from './runHistory';
import { cleanName, safeName, setPlayerName } from './playerName';
import { isOffensiveName } from './nameFilter';
import { AuthError, RestError, fetchNames, supabaseAuth, supabaseConfig, supabaseRest, type AnonAuth, type SupabaseConfig } from './supabaseStore';

export const MAX_SAVED = 5;
export const USERNAME_MIN = 3;
export const GHOST_NAME_MAX = 30;
export const PASSWORD_MIN = 6;

export interface Profile {
  id: string;
  username: string;
  /** The player's permanent public number (missing until 0007_change_name.sql is run, and in the artifact). */
  tag?: number;
}

/** A player as others can address them: "Roger#4821". */
export const handleOf = (p: { username: string; tag?: number }) => (p.tag ? `${p.username}#${p.tag}` : p.username);

/** Reads what a player typed to find someone: "Roger", "Roger#4821" or "#4821". */
export function parseHandle(raw: string): { name: string; tag: number | null } {
  const m = /^([^#]*)#\s*(\d{4,9})\s*$/.exec(raw);
  return m ? { name: cleanName(m[1]), tag: Number(m[2]) } : { name: cleanName(raw), tag: null };
}

export interface SavedGhost {
  id: string;
  ownerId: string;
  ownerName: string;
  name: string;
  championId: string;
  /** Final record of the run. */
  wins: number;
  lives: number;
  rounds: number;
  createdAt: number;
  run: GhostRun;
}

export interface Challenge {
  id: string;
  fromId: string;
  fromName: string;
  fromTag?: number;
  createdAt: number;
}

export interface ChallengeResult {
  id: string;
  /** The profile that was challenged. */
  ownerId: string;
  ownerName: string;
  playerName: string;
  championId: string;
  wins: number;
  lives: number;
  /** The profile's average wins when the run started. */
  target: number;
  beat: boolean;
  createdAt: number;
  /** Played by you (vs. someone playing your ghost). */
  mine: boolean;
}

/** An opened password reset link. */
export interface ResetLink {
  /** The account it is for. */
  email: string | null;
  /** This device is signed in as (or playing as a guest under) someone else, whom saving would replace. */
  replaces: boolean;
  /** Sets the new password and signs this device in to the account. */
  save(password: string): Promise<void>;
}

export interface AccountService {
  kind: 'supabase' | 'shared';
  /** Username + password sign-up and sign-in (hosted game). False in the artifact, where the claude.ai profile is the account. */
  passwords: boolean;
  /** Sending to a player by username, and challenge links. */
  sendByName: boolean;
  links: boolean;
  me(): Promise<Profile | null>;
  /** `email` is required (Roger, Dec 11): it's the sign-in and "Forgot password" address. */
  register(username: string, password: string, email: string): Promise<Profile>;
  /** Signs in with the account's email (or, for an account without one, its name). */
  signIn(nameOrEmail: string, password: string): Promise<Profile>;
  /** Changes the account's name (Roger, Dec 22). The id, and everything tied to it, stays the same. */
  rename(username: string): Promise<Profile>;
  /** The account's recovery email, or null if it has none. */
  recoveryEmail(): Promise<string | null>;
  setRecoveryEmail(email: string): Promise<void>;
  /** Emails a reset link for the account with this recovery email. */
  forgotPassword(email: string): Promise<void>;
  /** Sets a new password (after opening a reset link). */
  setPassword(password: string): Promise<void>;
  /** Opens a reset link's URL hash, or null if it isn't a working one. Nothing changes on this device until save(). */
  openRecovery?(hash: string): Promise<ResetLink | null>;
  signOut(): Promise<void>;
  myGhosts(): Promise<SavedGhost[]>;
  /** Everyone's saved runs, newest first (artifact only: there are no links or names to send to there). */
  browse?(): Promise<SavedGhost[]>;
  saveGhost(run: GhostRun, name: string): Promise<SavedGhost>;
  deleteGhost(id: string): Promise<void>;
  /** A player's profile and its saved runs (for a challenge), or null if there's no such player. */
  profile(ownerId: string): Promise<{ owner: Profile; ghosts: SavedGhost[] } | null>;
  /** Sends your profile to a player's challenge inbox ("Roger", "Roger#4821" or "#4821"); returns who got it. */
  send(player: string): Promise<Profile>;
  inbox(): Promise<Challenge[]>;
  dismiss(challengeId: string): Promise<void>;
  /** Results on your profile and your own challenge runs, newest first. */
  results(): Promise<ChallengeResult[]>;
  postResult(r: Omit<ChallengeResult, 'id' | 'createdAt' | 'mine' | 'ownerName'>): Promise<void>;
}

/** A message for the player (wrong password, name taken, ...). */
export class AccountError extends Error {}

/** Why a username can't be used, or null. Same characters as player names (Roger): letters, numbers, spaces. */
export function usernameProblem(raw: string): string | null {
  const n = cleanName(raw);
  if (n.length < USERNAME_MIN) return `At least ${USERNAME_MIN} letters or numbers.`;
  if (isOffensiveName(n)) return 'Please pick a different name.';
  return null;
}

/**
 * Supabase sign-in needs an email, so the username becomes a placeholder address that nobody
 * receives mail at ("Confirm email" is off). Hex-encoded so any name maps to a valid address,
 * case-insensitively, the same way the unique index on profiles compares names.
 */
export const EMAIL_DOMAIN = (import.meta.env?.VITE_ACCOUNT_EMAIL_DOMAIN as string | undefined)?.trim() || 'players.backpackbattler.app';
export function usernameEmail(username: string): string {
  const hex = [...new TextEncoder().encode(cleanName(username).toLowerCase())].map((b) => b.toString(16).padStart(2, '0')).join('');
  return `u${hex}@${EMAIL_DOMAIN}`;
}

/**
 * A saved-ghost copy of a finished run, rebuilt from its round history (each round's board and
 * record going into that fight). Rounds without a stored board are left out. Null if none have one.
 */
export function ghostFromPastRun(past: PastRun, ownerId: string | null = null, playerName?: string): GhostRun | null {
  // Daily runs get twist bonuses (extra gold, bags, shops ahead), so they never go on a profile (Roger, Dec 13).
  if (past.daily) return null;
  const rounds: Record<string, GhostRound> = {};
  for (const h of past.history) {
    if (!h.board || h.wins === undefined || h.lives === undefined) continue;
    rounds[String(h.round)] = {
      round: h.round, won: h.won, board: h.board,
      wins: h.wins - (h.won ? 1 : 0), lives: h.lives + (h.won ? 0 : 1),
    };
  }
  if (!Object.keys(rounds).length) return null;
  return {
    v: GHOST_VERSION, runId: past.runId, championId: past.championId, ownerId,
    ...(playerName ? { playerName } : {}),
    source: 'player', build: GAME_BUILD, createdAt: past.endedAt, updatedAt: past.endedAt,
    rounds, done: true, finalWins: past.wins,
  };
}

/** A plausible email address (the server checks it properly), trimmed and lower-cased, or null. */
export function cleanEmail(raw: string): string | null {
  const e = raw.trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e) && !e.endsWith(`@${EMAIL_DOMAIN}`) ? e : null;
}

/** True for a URL hash that came back from a Supabase email link: a reset session, or its error (expired link). */
export const isAuthLinkHash = (hash: string) => /(^|[#&])type=recovery(&|$)/.test(hash) || /(^|[#&])error_code=/.test(hash);

/** Where a reset link sends the player back to: this page, without query or hash. */
export function resetRedirect(): string {
  return location.origin + location.pathname;
}

export function cleanGhostName(raw: string): string {
  return raw.replace(/[^A-Za-z0-9 '!?.,&-]+/g, '').replace(/ +/g, ' ').trim().slice(0, GHOST_NAME_MAX).trim();
}

const roundCount = (run: GhostRun) => Object.keys(run.rounds).length;

// --- Supabase --------------------------------------------------------------------------------

const PROFILE_KEY = 'backpack-battler:account:v1';

function readCachedProfile(): Profile | null {
  try { return JSON.parse(localStorage.getItem(PROFILE_KEY) ?? 'null'); } catch { return null; }
}
function writeCachedProfile(p: Profile | null) {
  try { p ? localStorage.setItem(PROFILE_KEY, JSON.stringify(p)) : localStorage.removeItem(PROFILE_KEY); } catch { /* blocked */ }
}

interface GhostRow {
  id: string; owner_id: string; name: string; champion: string; wins: number; lives: number; rounds: number;
  created_at: string; data: GhostRun; owner?: { username: string } | null;
}
const fromGhostRow = (r: GhostRow): SavedGhost => ({
  id: r.id, ownerId: r.owner_id, ownerName: safeName(r.owner?.username) || 'A player', name: r.name,
  championId: r.champion, wins: r.wins, lives: r.lives, rounds: r.rounds, createdAt: Date.parse(r.created_at), run: r.data,
});
// Profiles are read with select=*: `tag` doesn't exist until 0007_change_name.sql is run, and naming it would fail.
interface ProfileRow { id: string; username: string; tag?: number | null }
const fromProfileRow = (r: ProfileRow): Profile => ({ id: r.id, username: r.username, ...(r.tag ? { tag: r.tag } : {}) });
/** A name refused because another player has it: only before 0007_change_name.sql, which lets players share names. */
const nameTaken = (e: unknown) => e instanceof RestError && e.status === 409 && /profiles_username_key/.test(e.message);
const GHOST_SELECT = 'id,owner_id,name,champion,wins,lives,rounds,created_at,data,owner:profiles(username)';

export function supabaseAccounts(cfg: SupabaseConfig, auth: AnonAuth = supabaseAuth(cfg)): AccountService {
  const rest = supabaseRest(auth);
  const json = async (path: string, init?: RequestInit) => (await rest(path, init)).json();
  let profile: Profile | null = readCachedProfile();
  if (profile && auth.userId && profile.id !== auth.userId) profile = null;

  const loadProfile = async (id: string): Promise<Profile | null> => {
    const rows: ProfileRow[] = await json(`profiles?select=*&id=eq.${id}`);
    return rows[0] ? fromProfileRow(rows[0]) : null;
  };
  /** The id whose name was read from the server on this page (the cached one may have been changed on another device). */
  let checkedId: string | null = null;
  const setProfile = (p: Profile | null) => { profile = p; writeCachedProfile(p); return p; };
  const needProfile = async () => {
    const p = await svc.me();
    if (!p) throw new AccountError('Create an account first.');
    return p;
  };

  const svc: AccountService = {
    kind: 'supabase',
    passwords: true,
    sendByName: true,
    links: true,

    async me() {
      await auth.token();
      const id = auth.userId;
      if (!id) return null;
      if (profile?.id === id && checkedId === id) return profile;
      const cached = profile?.id === id ? profile : null;
      let now: Profile | null;
      try {
        now = await loadProfile(id);
      } catch (e) {
        if (cached) return cached; // offline: go on with the name we know
        throw e;
      }
      // A rename on this page may have finished while we were asking.
      if (checkedId === id) return profile;
      checkedId = id;
      // Renamed on another device: this device's new runs use the new name too.
      if (now && cached && now.username !== cached.username) setPlayerName(now.username);
      return setProfile(now);
    },

    async register(username, password, email) {
      const name = cleanName(username);
      const problem = usernameProblem(name);
      if (problem) throw new AccountError(problem);
      const recovery = cleanEmail(email ?? '');
      if (!recovery) throw new AccountError(email?.trim() ? "That email doesn't look right." : 'Enter your email. You sign in with it, and it lets you reset a forgotten password.');
      if (password.length < PASSWORD_MIN) throw new AccountError(`Password: at least ${PASSWORD_MIN} characters.`);
      if (await svc.me()) throw new AccountError('You already have an account. Sign out first.');
      // Make the profile first, as the current anonymous user. The database gives it its number.
      const create = () => rest('profiles', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ id: auth.userId, username: name }) });
      try {
        await create().catch((e) => {
          // Two sign-ups drew the same number at the same moment: try once more.
          if (e instanceof RestError && e.status === 409 && /profiles_tag_key/.test(e.message)) return create();
          throw e;
        });
      } catch (e) {
        if (nameTaken(e)) throw new AccountError('That name is taken.');
        throw e;
      }
      // Then make the anonymous user permanent: placeholder email, then the password.
      try {
        await auth.updateUser({ email: recovery });
        await auth.updateUser({ password });
        await auth.refreshNow();
      } catch (e) {
        await rest(`profiles?id=eq.${auth.userId}`, { method: 'DELETE' }).catch(() => {});
        throw authMessage(e, recovery ? 'That email is already used by another account.' : 'That name is taken.');
      }
      return setProfile((await loadProfile(auth.userId!).catch(() => null)) ?? { id: auth.userId!, username: name })!;
    },

    async signIn(nameOrEmail, password) {
      const byEmail = nameOrEmail.includes('@');
      const email = byEmail ? cleanEmail(nameOrEmail) : null;
      const name = byEmail ? '' : cleanName(nameOrEmail);
      if ((!email && !name) || !password) throw new AccountError('Enter your email and password.');
      try {
        await auth.signIn(email ?? usernameEmail(name), password);
      } catch (e) {
        const err = authMessage(e);
        // Accounts with a recovery email sign in with it (the email replaces the name-based login).
        if (err.message === 'Wrong name or password.') throw new AccountError(byEmail ? 'Wrong email or password.' : 'Sign in with your email, not your player name.');
        throw err;
      }
      const p = await loadProfile(auth.userId!);
      if (!p) { auth.signOut(); throw new AccountError('Wrong name or password.'); }
      return setProfile(p)!;
    },

    async rename(username) {
      const me = await needProfile();
      const name = cleanName(username);
      const problem = usernameProblem(name);
      if (problem) throw new AccountError(problem);
      if (name === me.username) return me;
      let rows: ProfileRow[];
      try {
        rows = await json(`profiles?id=eq.${me.id}&select=*`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ username: name }) });
      } catch (e) {
        if (nameTaken(e)) throw new AccountError('That name is taken.');
        // 0007_change_name.sql hasn't been run yet: the database refuses the update.
        if (e instanceof RestError && (e.status === 401 || e.status === 403)) throw new AccountError("Names can't be changed right now. Try again later.");
        throw e;
      }
      if (!rows[0]) throw new AccountError("Names can't be changed right now. Try again later.");
      checkedId = me.id;
      setPlayerName(rows[0].username); // new runs from this device carry the new name
      return setProfile(fromProfileRow(rows[0]))!;
    },

    async recoveryEmail() {
      if (!(await svc.me())) return null;
      const e = await auth.email();
      return e && !e.endsWith(`@${EMAIL_DOMAIN}`) ? e : null;
    },

    async setRecoveryEmail(raw) {
      await needProfile();
      const email = cleanEmail(raw);
      if (!email) throw new AccountError("That email doesn't look right.");
      try {
        await auth.updateUser({ email });
        await auth.refreshNow();
      } catch (e) {
        throw authMessage(e, 'That email is already used by another account.');
      }
    },

    async forgotPassword(raw) {
      const email = cleanEmail(raw);
      if (!email) throw new AccountError('Enter the recovery email you added to your account.');
      try {
        await auth.recover(email, resetRedirect());
      } catch (e) {
        throw authMessage(e);
      }
    },

    async openRecovery(hash) {
      const link = await auth.readRecovery(hash);
      if (!link) return null;
      return {
        email: link.user.email ?? null,
        replaces: !!auth.userId && auth.userId !== link.user.id,
        async save(password) {
          if (password.length < PASSWORD_MIN) throw new AccountError(`Password: at least ${PASSWORD_MIN} characters.`);
          try {
            await auth.finishRecovery(link, password);
          } catch (e) {
            throw authMessage(e);
          }
          setProfile(await loadProfile(auth.userId!));
        },
      };
    },

    async setPassword(password) {
      if (password.length < PASSWORD_MIN) throw new AccountError(`Password: at least ${PASSWORD_MIN} characters.`);
      try {
        await auth.updateUser({ password });
        await auth.refreshNow();
      } catch (e) {
        throw authMessage(e);
      }
    },

    async signOut() {
      auth.signOut();
      setProfile(null);
      await auth.token(); // a fresh anonymous player
    },

    async myGhosts() {
      const p = await svc.me();
      if (!p) return [];
      const rows: GhostRow[] = await json(`saved_ghosts?select=${GHOST_SELECT}&owner_id=eq.${p.id}&order=created_at.desc`);
      return rows.map(fromGhostRow);
    },

    async saveGhost(run, name) {
      const p = await needProfile();
      const label = cleanGhostName(name) || 'My run';
      const row = {
        owner_id: p.id, name: label, run_id: run.runId, champion: run.championId,
        wins: run.finalWins ?? 0, lives: lastLives(run), rounds: roundCount(run), build: run.build,
        data: { ...run, ownerId: p.id, playerName: p.username },
      };
      try {
        const rows: GhostRow[] = await json(`saved_ghosts?select=${GHOST_SELECT}`, { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify(row) });
        return fromGhostRow(rows[0]);
      } catch (e) {
        if (e instanceof RestError && e.status === 409) throw new AccountError('This run is already saved.');
        if (e instanceof RestError && /up to 5 runs/.test(e.message)) throw new AccountError(`Your profile holds up to ${MAX_SAVED} runs. Delete one first.`);
        throw e;
      }
    },

    async deleteGhost(id) {
      await rest(`saved_ghosts?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' });
    },

    async profile(ownerId) {
      if (!/^[0-9a-f-]{36}$/i.test(ownerId)) return null;
      const owner = await loadProfile(ownerId);
      if (!owner) return null;
      const rows: GhostRow[] = await json(`saved_ghosts?select=${GHOST_SELECT}&owner_id=eq.${ownerId}&order=created_at.desc`);
      return { owner, ghosts: rows.map(fromGhostRow) };
    },

    async send(player) {
      const me = await needProfile();
      const { name, tag } = parseHandle(player);
      if (!name && !tag) throw new AccountError('Enter a player name.');
      const rows: ProfileRow[] = await json(tag ? `profiles?select=*&tag=eq.${tag}` : `profiles?select=*&username=ilike.${encodeURIComponent(name)}&limit=3`);
      const found = rows.map(fromProfileRow);
      if (!found.length) throw new AccountError(tag ? `No player has the number #${tag}.` : `No player called "${name}".`);
      const others = found.filter((f) => f.id !== me.id);
      if (!others.length) throw new AccountError("That's you!");
      if (others.length > 1) throw new AccountError(`More than one player is called ${name}. Add their number, like ${name}#4821.`);
      const to = others[0];
      // A mistyped number would reach a stranger.
      if (tag && name && to.username.toLowerCase() !== name.toLowerCase()) throw new AccountError(`#${tag} is called ${safeName(to.username) || 'something else'}. Check the name and number.`);
      if (!(await svc.myGhosts()).length) throw new AccountError('Save a run to your profile first.');
      try {
        await rest('challenges', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ from_id: me.id, to_id: to.id }) });
      } catch (e) {
        if (e instanceof RestError && e.status === 409) throw new AccountError(`Already sent to ${handleOf(to)}.`);
        throw e;
      }
      return to;
    },

    async inbox() {
      const p = await svc.me();
      if (!p) return [];
      const rows: { id: string; from_id: string; created_at: string; from: { username: string; tag?: number | null } | null }[] = await json(
        `challenges?select=id,from_id,created_at,from:profiles!challenges_from_id_fkey(*)&to_id=eq.${p.id}&order=created_at.desc&limit=50`);
      return rows.map((r) => ({ id: r.id, fromId: r.from_id, fromName: safeName(r.from?.username) || 'A player', ...(r.from?.tag ? { fromTag: r.from.tag } : {}), createdAt: Date.parse(r.created_at) }));
    },

    async dismiss(id) {
      await rest(`challenges?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' });
    },

    async results() {
      await auth.token();
      const me = auth.userId;
      const rows: { id: string; owner_id: string; player_id: string; player_name: string | null; champion: string; wins: number; lives: number; target: number; beat: boolean; created_at: string; owner: { username: string } | null }[] =
        await json('challenge_results?select=*,owner:profiles(username)&order=created_at.desc&limit=100');
      // The name stored with a result is the one the player had then: show their current one.
      const names = await fetchNames(cfg, rows.map((r) => r.player_id)).catch((): Record<string, string> => ({}));
      return rows.map((r) => ({
        id: r.id, ownerId: r.owner_id, ownerName: safeName(r.owner?.username) || 'A player', target: Number(r.target), playerName: safeName(names[r.player_id]) || safeName(r.player_name) || 'A player', championId: r.champion,
        wins: r.wins, lives: r.lives, beat: r.beat, createdAt: Date.parse(r.created_at), mine: r.player_id === me,
      }));
    },

    async postResult(r) {
      await auth.token();
      await rest('challenge_results', {
        method: 'POST', headers: { Prefer: 'return=minimal' },
        body: JSON.stringify({ owner_id: r.ownerId, player_id: auth.userId, player_name: safeName(r.playerName) || null, champion: r.championId, wins: r.wins, lives: r.lives, target: r.target, beat: r.beat }),
      });
    },
  };
  return svc;
}

/** Lives left at the end of a run (the last round's lives going in, minus a loss). */
export function lastLives(run: GhostRun): number {
  const last = Object.values(run.rounds).sort((a, b) => b.round - a.round)[0];
  return last ? last.lives - (last.won ? 0 : 1) : 0;
}

function authMessage(e: unknown, taken = 'That name is taken.'): Error {
  if (!(e instanceof AuthError)) return e as Error;
  const code = e.code;
  if (code === 'invalid_credentials' || /invalid login/i.test(e.body)) return new AccountError('Wrong name or password.');
  if (code === 'weak_password') return new AccountError('Pick a longer password.');
  if (code === 'email_exists' || code === 'user_already_exists') return new AccountError(taken);
  if (code === 'email_address_invalid') return new AccountError("That email can't be used. Try another.");
  if (code === 'same_password') return new AccountError('That is already your password.');
  if (code === 'over_email_send_rate_limit') return new AccountError('Too many emails sent. Wait a while and try again.');
  if (code === 'over_request_rate_limit' || e.status === 429) return new AccountError('Too many tries. Wait a minute and try again.');
  console.warn('[accounts]', e);
  return new AccountError("Couldn't reach the account server. Try again.");
}

// --- Prototype artifact (claude.ai profile is the account) -----------------------------------

type Use = (name: string) => Promise<any>;
const GHOSTS_COL = 'savedGhosts1';
const RESULTS_COL = 'challengeResults1';

async function sharedAccounts(): Promise<AccountService | null> {
  const use: Use | undefined = (window as any).claude?.use?.bind((window as any).claude);
  if (!use) return null;
  const [db, user] = await Promise.all([use('db').catch(() => null), use('user').catch(() => null)]);
  const id: string | null = user ? await user.id().catch(() => null) : null;
  if (!db || !id) return null;
  const myName = async () => safeName(await user.name().catch(() => '')) || 'You';
  const names = async (ids: string[]): Promise<Record<string, string>> => {
    try {
      const ps = await user.profiles([...new Set(ids)]);
      const out: Record<string, string> = {};
      for (const i of ids) out[i] = safeName(ps?.[i]?.name) || 'A player';
      return out;
    } catch { return {}; }
  };
  const ghostsCol = db.collection(GHOSTS_COL);
  const resultsCol = db.collection(RESULTS_COL);
  type Doc = Omit<SavedGhost, 'ownerName'>;
  const withNames = async (docs: Doc[]): Promise<SavedGhost[]> => {
    const n = await names(docs.map((d) => d.ownerId));
    return docs.map((d) => ({ ...d, ownerName: n[d.ownerId] || 'A player' }));
  };
  const read = (snap: any): Doc[] => snap.docs.filter((d: any) => d.exists).map((d: any) => d.data() as Doc);
  const no = async () => { throw new AccountError('Not available here.'); };
  const svc: AccountService = {
    kind: 'shared',
    passwords: false,
    sendByName: false,
    links: false,
    me: async () => ({ id, username: await myName() }),
    register: no,
    signIn: no,
    rename: no,
    recoveryEmail: async () => null,
    setRecoveryEmail: no,
    forgotPassword: no,
    setPassword: no,
    signOut: async () => {},
    async myGhosts() {
      return withNames(read(await ghostsCol.where('ownerId', '==', id).get()).sort((a, b) => b.createdAt - a.createdAt));
    },
    async browse() {
      return withNames(read(await ghostsCol.orderBy('createdAt', 'desc').limit(60).get()));
    },
    async saveGhost(run, name) {
      const mine = await svc.myGhosts();
      if (mine.some((g) => g.run.runId === run.runId)) throw new AccountError('This run is already saved.');
      if (mine.length >= MAX_SAVED) throw new AccountError(`Your profile holds up to ${MAX_SAVED} runs. Delete one first.`);
      const doc: Doc = {
        id: `${id.slice(0, 12)}-${run.runId}`.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 80), ownerId: id, name: cleanGhostName(name) || 'My run',
        championId: run.championId, wins: run.finalWins ?? 0, lives: lastLives(run), rounds: roundCount(run),
        createdAt: Date.now(), run: { ...run, ownerId: id },
      };
      await ghostsCol.doc(doc.id).set(doc);
      return (await withNames([doc]))[0];
    },
    async deleteGhost(gid) { await ghostsCol.doc(gid).delete(); },
    async profile(ownerId) {
      const list = await withNames(read(await ghostsCol.where('ownerId', '==', ownerId).get()));
      if (!list.length) return null;
      return { owner: { id: ownerId, username: list[0].ownerName }, ghosts: list.sort((a, b) => b.createdAt - a.createdAt) };
    },
    send: no,
    inbox: async () => [],
    dismiss: async () => {},
    async results() {
      const all = read(await resultsCol.orderBy('createdAt', 'desc').limit(200).get()) as unknown as (ChallengeResult & { playerId: string })[];
      const mineOrOnMe = all.filter((r) => r.playerId === id || r.ownerId === id);
      const n = await names([...mineOrOnMe.map((r) => r.playerId), ...mineOrOnMe.map((r) => r.ownerId)]);
      return mineOrOnMe.map((r) => ({ ...r, playerName: n[r.playerId] || 'A player', ownerName: n[r.ownerId] || 'A player', mine: r.playerId === id }));
    },
    async postResult(r) {
      const rid = `${id.slice(0, 12)}-${Date.now().toString(36)}`.replace(/[^A-Za-z0-9_-]/g, '');
      await resultsCol.doc(rid).set({ ...r, id: rid, playerId: id, playerName: '', createdAt: Date.now() });
    },
  };
  return svc;
}

// --- The game's one account service ----------------------------------------------------------

let service: Promise<AccountService | null> | null = null;

/** The account service for this page, or null when there is none (local dev, a saved copy). */
export function accounts(): Promise<AccountService | null> {
  service ??= (async () => {
    try {
      const shared = await sharedAccounts();
      if (shared) return shared;
    } catch (e) { console.warn('[accounts] artifact database unavailable', e); }
    const cfg = supabaseConfig();
    return cfg ? supabaseAccounts(cfg) : null;
  })();
  return service;
}

/** Tests only. */
export function resetAccountsForTests() { service = null; }
