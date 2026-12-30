/**
 * Async PvP ghosts (Backpack Battles style).
 *
 * Every round a player fights, we snapshot their whole board (champion, bags, item positions
 * and rotations, round, wins, lives) into a "ghost run". Later players at the same round fight
 * those snapshots instead of a bot. Bots are only the fallback when no ghost exists for a round.
 *
 * Snapshots store item ids only. When items change (renamed, removed, reshaped), a snapshot is
 * repaired on load: unknown ids are dropped, items whose shape no longer fits are moved to the
 * nearest free spot or dropped, and the dropped names are kept so the fight screen can say so.
 */
import { copiesOf, BAG_BY_ID, CHAMPIONS, ITEM_BY_ID, isConsumable, migrateId } from '../data';
import { canFace } from './devUnlock';
import { Rng, hashSeed } from '../sim/rng';
import type { StartRule } from '../sim/combat';
import { canPlaceBag, canPlaceItem, connectBags, findSpot, normRot, type Board, type Placed } from './grid';
import type { RoundRecord, RunState } from './run';
import { getPlayerName, safeName } from './playerName';
import type { MatchLog } from './matchLog';
import { ghostRoundProblem } from './ghostCheck';
import { KEEP, gearCap, gearScore, keepFor } from './gearScore';
import type { DailyTag } from './daily';

export const GHOST_VERSION = 1;
/** Stamped on every run this build records. Date-based, so builds compare as strings. */
export const GAME_BUILD = '2026-12-01.2';
/**
 * Runs recorded by older builds are ignored (never loaded as opponents). Bump this to GAME_BUILD
 * when items change so much that old boards no longer make sense, e.g. when basic components
 * became 2 cells (Roger, Nov 30) and the Dec 1 item tree restructure. Old rows stay in storage for analytics; they just aren't fought.
 */
export const POOL_MIN_BUILD = '2026-12-01.2';
export const isCurrentBuild = (build: unknown) => typeof build === 'string' && build >= POOL_MIN_BUILD;

export interface GhostRound {
  round: number;
  /** Record going into this fight. */
  wins: number;
  lives: number;
  board: Board;
  /** Result of this fight for the ghost's owner, once known. */
  won?: boolean;
  /** The fight itself: opponent, length, HP left and the review numbers (absent before match logging shipped, Dec 2026). */
  fight?: MatchLog;
  /** When the fight was played (ms since epoch). */
  at?: number;
}

export interface GhostRun {
  v: number;
  runId: string;
  championId: string;
  /** Viewer id of whoever played it (artifact user id), never a name. Absent for seeded or local runs. */
  ownerId?: string | null;
  /** Name the player chose on the menu (cleaned, max NAME_MAX). Shown to opponents; absent if none was set. */
  playerName?: string;
  source: 'player' | 'seed';
  build: string;
  createdAt: number;
  updatedAt: number;
  /** Keyed by round number as a string (JSON object keys). */
  rounds: Record<string, GhostRound>;
  done?: boolean;
  finalWins?: number;
  /** Set when the run is shared (Roger, Dec 4): the opponent's board in the last fight, for short links. */
  final?: { enemyBoard: Board };
  /** Sent replays (Roger, Dec 5), by round: the opponent's board in that fight, for short replay links. */
  replays?: Record<string, { enemyBoard: Board; names?: [string, string]; startRule?: StartRule }>;
  /** Daily challenge runs (Roger, Dec 12): the day and twist. Never fought as ghosts; read for the day's leaderboard. */
  daily?: DailyTag;
  /** Gauntlet runs (Roger, Dec 2): their own pool, only ever matched against other Gauntlet runs. Absent for normal runs. */
  mode?: 'gauntlet';
}

/** Where ghost runs are kept: the artifact's shared database, Supabase (hosted build), localStorage, or nothing (tests). */
export interface GhostBackend {
  kind: 'shared' | 'supabase' | 'local' | 'memory';
  load(): Promise<GhostRun[]>;
  save(run: GhostRun): Promise<void>;
  ownerId?: string | null;
  /** Display names for owner ids (resolved on demand, never stored). */
  names?(ids: string[]): Promise<Record<string, string>>;
  /** What these players have equipped now, by owner id (Supabase; ghostLooks.ts). */
  looks?(ids: string[]): Promise<Record<string, Record<string, string>>>;
  /** One stored run by id (Supabase), for runs from earlier sessions that aren't in the loaded pool. */
  fetchOne?(runId: string): Promise<GhostRun | null>;
  /** The day's daily challenge entries, light rows without boards (leaderboard). */
  dailyEntries?(day: string): Promise<DailyEntry[]>;
  /** Regular runs finished before `before` (ms), newest first, up to `limit`, of `champions` only if given: candidates for a day's daily opponents (dailyFoes.ts). */
  foeRuns?(before: number, limit: number, champions?: string[]): Promise<GhostRun[]>;
}

/** One player's daily run as the leaderboard lists it. */
export interface DailyEntry {
  runId: string;
  ownerId: string | null;
  name: string;
  championId: string;
  wins: number;
  lives: number;
  done: boolean;
  createdAt: number;
}

export interface GhostOpponent {
  runId: string;
  /** Whose run it is: the fight shows what they wear now. */
  ownerId?: string | null;
  championId: string;
  board: Board;
  name: string;
  wins: number;
  lives: number;
  /** Items in the snapshot that no longer exist or no longer fit. */
  dropped: string[];
}

/** Most bags + items a stored board may hold (a full board is well under 60). */
export const MAX_PIECES = 120;

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const cleanPiece = (p: unknown): Placed | null => {
  const o = p as Placed;
  if (!o || typeof o !== 'object' || typeof o.defId !== 'string' || o.defId.length > 60 || !isNum(o.x) || !isNum(o.y)) return null;
  return { defId: o.defId, x: o.x | 0, y: o.y | 0, rot: normRot(isNum(o.rot) ? o.rot : 0), uid: isNum(o.uid) ? o.uid : 0 } as Placed;
};

/**
 * A board from untrusted data (another player's upload, a link) in the shape the game expects, or
 * null if it isn't a board at all (security audit, Dec 5: one malformed upload used to crash the
 * shop for every player it was matched with). Pieces that aren't well formed are left out.
 */
export function cleanBoard(raw: unknown): Board | null {
  const b = raw as Board;
  if (!b || typeof b !== 'object' || !Array.isArray(b.bags) || !Array.isArray(b.items)) return null;
  if (b.bags.length + b.items.length > MAX_PIECES) return null;
  const bags = b.bags.map(cleanPiece).filter((p): p is Placed => !!p);
  const items = b.items.map(cleanPiece).filter((p): p is Placed => !!p);
  const ups = Array.isArray(b.upgrades) ? b.upgrades.filter((u) => u === 'a1' || u === 'a2' || u === 'ult') : [];
  return { bags, items, ...(ups.length ? { upgrades: ups } : {}) } as Board;
}

/**
 * Rebuilds a stored board against the current item data. `storedOrder` places the bags strictly in the order they
 * were stored, which loses some of them (see connectBags): only for dailies that were already played that way.
 */
export function restoreBoard(raw: Board, storedOrder = false): { board: Board; dropped: string[] } {
  const board: Board = { bags: [], items: [] };
  const stored = cleanBoard(raw);
  if (!stored) return { board, dropped: [] };
  const dropped: string[] = [];
  let uid = 1;
  const known = stored.bags.filter((b) => BAG_BY_ID[b.defId]).map((b) => ({ uid: 0, defId: b.defId, x: b.x | 0, y: b.y | 0, rot: normRot(b.rot) }));
  dropped.push(...stored.bags.filter((b) => !BAG_BY_ID[b.defId]).map((b) => b.defId));
  const order = storedOrder ? known : connectBags(known);
  for (const p of order) {
    if (canPlaceBag(board, p)) board.bags.push({ ...p, uid: uid++ });
    else dropped.push(p.defId);
  }
  dropped.push(...known.filter((p) => !order.includes(p)).map((p) => p.defId));
  const moved: string[] = [];
  for (const raw of stored.items) {
    const it = { ...raw, defId: migrateId(raw.defId) };
    // Stacks (stacks.ts) are an experiment: no recorded board can have one yet.
    if (!ITEM_BY_ID[it.defId] || copiesOf(it.defId) > 1) { dropped.push(it.defId); continue; }
    const p = { defId: it.defId, x: it.x | 0, y: it.y | 0, rot: normRot(it.rot) };
    if (canPlaceItem(board, p)) board.items.push({ ...p, uid: uid++ });
    else moved.push(it.defId);
  }
  // Items whose shape changed since the snapshot: put them wherever they still fit.
  for (const id of moved) {
    const spot = findSpot(board, id);
    if (spot) board.items.push({ ...spot, uid: uid++ });
    else dropped.push(id);
  }
  // Champion upgrades (Hektor) come back as they were; anything unknown is dropped.
  if (stored.upgrades?.length) board.upgrades = [...stored.upgrades];
  return { board, dropped: dropped.map((id) => ITEM_BY_ID[id]?.name ?? BAG_BY_ID[id]?.name ?? id) };
}

/**
 * The board a ghost fights with: only its first consumable (Potion or Food) stays (Roger, Dec 24). The same board if it
 * has one or none. The recorded run keeps them all.
 */
export function keepOneConsumable(board: Board): Board {
  const used = (p: Placed) => isConsumable(migrateId(p.defId));
  const first = board.items.find(used);
  const items = board.items.filter((p) => p === first || !used(p));
  return items.length === board.items.length ? board : { ...board, items };
}

const strip = (p: Placed) => ({ defId: p.defId, x: p.x, y: p.y, rot: p.rot });
export const snapshotBoard = (b: Board): Board => ({ bags: b.bags.map(strip), items: b.items.map(strip), ...(b.upgrades?.length ? { upgrades: [...b.upgrades] } : {}) }) as Board;

export const newRunId = (seed: number) => `${Date.now().toString(36)}-${(seed >>> 0).toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;

const NAME_FALLBACK = 'A player';
/** Rounds in which a board with a purple (Epic) or better item is too lucky to be an opponent (Roger, Dec 22). */
export const LUCKY_START_UNTIL = 2;
/**
 * True when a run's board at `round` is a rare lucky start: a purple or better on round 1 or 2. Those boards are
 * still recorded (sharing, replays) but never fought; the run's other rounds stay in the pool.
 */
export function isLuckyStart(r: GhostRun, round: number): boolean {
  if (round > LUCKY_START_UNTIL) return false;
  return !!r.rounds[String(round)]?.board?.items?.some((i) => {
    const rarity = ITEM_BY_ID[migrateId(i.defId)]?.rarity;
    return rarity === 'Epic' || rarity === 'Legendary';
  });
}

const gearScores = new WeakMap<GhostRound, number>();
/**
 * True when a run's board at `round` is above the gear score cap that lets `keep` of the round's boards through (gearScore.ts; Roger, Dec 24: players were
 * frustrated by opponents with insane builds). Like lucky starts, it is still recorded but never fought.
 */
export const isTooStrong = (r: GhostRun, round: number, keep = KEEP): boolean => recordedGear(r, round) > gearCap(round, keep);

/** Gear score of a run's board at `round` as it would be fought, with one consumable (-Infinity without a board). The shop redraws on every move, so each board is scored once. */
export function recordedGear(r: GhostRun, round: number): number {
  const g = r.rounds[String(round)];
  if (!g?.board?.items) return -Infinity;
  let score = gearScores.get(g);
  if (score === undefined) gearScores.set(g, score = gearScore(r.championId, round, keepOneConsumable(g.board)));
  return score;
}

/** A player on this long a win streak, with at most this many losses in the run, can meet boards over the cap (Roger, Dec 24). */
export const HOT_STREAK = 3;
export const HOT_MAX_LOSSES = 1;
export const isOnFire = (run: RunState): boolean =>
  run.history.length >= HOT_STREAK && run.history.slice(-HOT_STREAK).every((h) => h.won) && run.history.filter((h) => !h.won).length <= HOT_MAX_LOSSES;

/**
 * Share of the round's recorded boards this player can meet. New players (little mastery XP when the run started) get
 * the weaker ones, more of them as they gain XP (Roger, Dec 24). A hot streak lifts the limit one step: a new
 * player to the normal cap, everyone else to no cap.
 */
export function boardShare(run: RunState): number {
  const base = run.startXp === undefined ? KEEP : keepFor(run.startXp);
  if (!isOnFire(run)) return base;
  return base < KEEP ? KEEP : 1;
}

/** Opponent slots per round: the closest ghosts, topped up with bots. */
export const POOL_SIZE = 6;

export class GhostPool {
  private runs = new Map<string, GhostRun>();
  private names = new Map<string, string>();
  private looks = new Map<string, Record<string, string>>();
  /** Name saved with runs recorded from now on (the menu's name; tests swap it). */
  playerName: () => string = getPlayerName;
  private backend: GhostBackend = memoryBackend();
  private saving = new Map<string, Promise<void>>();
  private dirty = new Set<string>();
  /** Runs recorded this session that the server hasn't checked yet. Not fought where it checks runs: it knows only checked ones. */
  private unchecked = new Set<string>();
  /** Runs first recorded this session that may already be stored (continued after a reload): merged before the first save. */
  private unmerged = new Set<string>();
  loaded = false;

  get kind() { return this.backend.kind; }
  /** Ghosts in the pool (this device's own daily runs are kept in memory for sharing, but aren't ghosts). */
  get size() { let n = 0; for (const r of this.runs.values()) if (!r.daily) n++; return n; }
  /** Ghosts in one mode's pool (normal or Gauntlet). */
  sizeOf(mode?: 'gauntlet') {
    let n = 0;
    for (const r of this.runs.values()) if (!r.daily && (r.mode ?? null) === (mode ?? null)) n++;
    return n;
  }
  /** Number of runs that have a snapshot for this round. */
  countForRound(round: number) {
    let n = 0;
    for (const r of this.runs.values()) if (!r.daily && r.rounds[String(round)]) n++;
    return n;
  }
  all(): GhostRun[] { return [...this.runs.values()]; }

  async use(backend: GhostBackend): Promise<void> {
    this.backend = backend;
    await this.refresh();
    this.markReady();
  }

  private markReady!: () => void;
  /** Resolves once the game's backend (Supabase, shared db or this device) is chosen and first loaded. */
  readonly ready: Promise<void> = new Promise((res) => { this.markReady = res; });
  /** `ready`, but gives up after `ms` (offline, slow sign-in): screens go on with what they have. */
  readyWithin(ms: number): Promise<void> {
    return Promise.race([this.ready, new Promise<void>((res) => setTimeout(res, ms))]);
  }

  async refresh(): Promise<void> {
    try {
      const list = await this.backend.load();
      let rejected = 0;
      for (const r of list) if (isGhostRun(r) && isCurrentBuild(r.build) && !r.daily) {
        this.unchecked.delete(r.runId);
        const mine = this.runs.get(r.runId);
        // Keep our own newer in-memory copy.
        if (mine && mine.updatedAt > r.updatedAt) continue;
        // Boards no real run could have (uploaded by hand) are never fought.
        rejected += dropImpossibleRounds(r);
        if (Object.keys(r.rounds).length) this.runs.set(r.runId, r);
        else this.runs.delete(r.runId);
      }
      if (rejected) console.info(`[ghosts] skipped ${rejected} impossible ghost round(s)`);
      this.loaded = true;
      await this.resolveNames(this.all().map((r) => r.ownerId));
    } catch (e) {
      console.warn('[ghosts] load failed', e);
    }
  }

  /** Looks up these players' current names (asked again each time: a player can change theirs). */
  private async resolveNames(owners: (string | null | undefined)[]) {
    if (!this.backend.names) return;
    const ids = [...new Set(owners.filter((x): x is string => !!x))];
    if (!ids.length) return;
    try {
      const got = await this.backend.names(ids);
      for (const id of ids) if (got[id]) this.names.set(id, got[id]);
    } catch { /* names are cosmetic */ }
  }

  /**
   * Asks what these players wear now. The shop does this for the round's possible opponents, so their current looks
   * are here by the time a fight starts; until then (or offline) wornBy() has the last ones known.
   */
  async refreshLooks(owners: (string | null | undefined)[]): Promise<void> {
    const ids = [...new Set(owners.filter((x): x is string => !!x))];
    if (!this.backend.looks || !ids.length) return;
    try {
      const got = await this.backend.looks(ids);
      for (const id of ids) if (got[id]) this.looks.set(id, got[id]);
    } catch { /* looks are cosmetic: the ghost shows its plain champion */ }
  }

  /** What a player has equipped, as last asked (ghostLooks.ts reads it), or undefined if unknown. */
  wornBy(ownerId: string | null | undefined): Record<string, string> | undefined {
    return ownerId ? this.looks.get(ownerId) : undefined;
  }

  /**
   * The player's name, else "A player" (offensive names are hidden). On Supabase the account's current name wins over
   * the one stored with the run, so a renamed player's old runs follow (Roger, Dec 22). In the prototype the stored
   * name wins over the claude.ai profile name.
   */
  nameOf(r: GhostRun): string {
    if (r.source === 'seed') return 'Seeded run';
    const stored = safeName(r.playerName), current = safeName(r.ownerId && this.names.get(r.ownerId));
    return (this.backend.kind === 'supabase' ? current || stored : stored || current) || NAME_FALLBACK;
  }

  /** A recorded run by id (this session's own runs and loaded ghosts). */
  get(runId: string): GhostRun | undefined { return this.runs.get(runId); }

  /**
   * Short share links (Roger, Dec 4): makes sure the run is stored with its last fight's enemy
   * board. Resolves true once saved to Supabase; false if the run isn't here, isn't on Supabase,
   * or the save fails (the caller then falls back to a link that carries everything).
   */
  async storeForShare(runId: string, enemyBoard: Board | undefined, history?: RoundRecord[]): Promise<boolean> {
    if (this.backend.kind !== 'supabase') return false;
    let g = this.runs.get(runId);
    // A run from an earlier visit (daily runs never load into the pool): fetch our own stored copy.
    if (!g && this.backend.fetchOne) {
      try {
        const got = await this.backend.fetchOne(runId);
        if (got && isGhostRun(got) && (!got.ownerId || !this.backend.ownerId || got.ownerId === this.backend.ownerId)) g = got;
      } catch (e) {
        console.warn('[ghosts] share fetch failed', e);
      }
    }
    if (!g) return false;
    // Rounds a stored copy lost (a run continued after a reload, before the Dec 15 fix): the device's history still has them.
    if (history) fillFromHistory(g, history);
    if (enemyBoard && !g.final) g.final = { enemyBoard: snapshotBoard(enemyBoard) };
    await this.saving.get(runId);
    try {
      await this.backend.save(structuredClone(g));
      return true;
    } catch (e) {
      console.warn('[ghosts] share save failed', e);
      return false;
    }
  }

  /**
   * Replay links (Roger, Dec 5): stores the opponent's board of one fight with the run, so a short
   * link can replay it. Resolves true once saved to Supabase; false otherwise (the caller then makes
   * a link that carries everything). Runs from earlier visits are fetched first.
   */
  async storeReplay(runId: string, round: number, enemyBoard: Board, names?: [string, string], startRule?: StartRule): Promise<boolean> {
    if (this.backend.kind !== 'supabase') return false;
    let g = this.runs.get(runId);
    try {
      if (!g && this.backend.fetchOne) {
        const got = await this.backend.fetchOne(runId);
        // Not added to the pool: it may be from an older item set.
        if (got && isGhostRun(got)) g = got;
      }
      if (!g || !g.rounds[String(round)]) return false;
      // Only this player's own runs can be written (the database checks the owner too).
      if (g.ownerId && this.backend.ownerId && g.ownerId !== this.backend.ownerId) return false;
      (g.replays ??= {})[String(round)] = { enemyBoard: snapshotBoard(enemyBoard), ...(names ? { names } : {}), ...(startRule ? { startRule } : {}) };
      await this.saving.get(runId);
      await this.backend.save(structuredClone(g));
      return true;
    } catch (e) {
      console.warn('[ghosts] replay save failed', e);
      return false;
    }
  }

  /**
   * The day's daily challenge entries for the leaderboard: from the backend when it can list them
   * (Supabase, localStorage), plus this session's own daily runs, which may not have reached it yet.
   */
  async dailyEntries(day: string): Promise<DailyEntry[]> {
    let list: DailyEntry[] = [];
    try { list = (await this.backend.dailyEntries?.(day)) ?? []; } catch (e) { console.warn('[ghosts] daily entries failed', e); }
    const seen = new Set(list.map((e) => e.runId));
    for (const r of this.runs.values()) if (r.daily?.day === day && !seen.has(r.runId)) list.push(entryOf(r));
    // Our own run: the in-memory copy is newest.
    list = list.map((e) => (this.runs.get(e.runId)?.daily ? entryOf(this.runs.get(e.runId)!) : e));
    if (this.backend.kind !== 'supabase') return list;
    await this.resolveNames(list.map((e) => e.ownerId));
    return list.map((e) => ({ ...e, name: safeName(e.ownerId && this.names.get(e.ownerId)) || e.name }));
  }

  /**
   * Candidate runs for a day's daily opponents (dailyFoes.ts), or null if they can't be read right now.
   * Backends that can't query by time (the artifact's shared db) offer the loaded pool instead.
   */
  async dailyFoeRuns(before: number, limit: number, champions?: string[]): Promise<GhostRun[] | null> {
    try {
      if (this.backend.foeRuns) {
        const runs = await this.backend.foeRuns(before, limit, champions);
        await this.resolveNames(runs.map((r) => r.ownerId));
        return runs;
      }
      if (this.backend.kind === 'memory' && !this.loaded) return null;
      return this.backend.kind === 'local' ? await this.backend.load() : this.all();
    } catch (e) {
      console.warn('[ghosts] daily opponents failed', e);
      return null;
    }
  }

  /** A run with its boards: this session's copy, else the backend's (leaderboard checks, build views). */
  async fullRun(runId: string): Promise<GhostRun | null> {
    const mine = this.runs.get(runId);
    if (mine) return mine;
    try {
      const got = await this.backend.fetchOne?.(runId);
      if (got && isGhostRun(got)) return got;
      if (this.backend.kind === 'local') return (await this.backend.load()).find((r) => r.runId === runId) ?? null;
    } catch (e) { console.warn('[ghosts] fetch run failed', e); }
    return null;
  }

  get ownerId() { return this.backend.ownerId ?? null; }

  /** Adds runs directly (seeding, tests). */
  add(...runs: GhostRun[]) {
    for (const r of runs) if (isGhostRun(r)) this.runs.set(r.runId, r);
  }

  /**
   * Records the board a player took into this round's fight, with the result.
   * Called once per fight, after the result is known.
   */
  record(run: RunState, round: number, board: Board, won: boolean, before: { wins: number; lives: number }, fight?: MatchLog, over = run.wins >= 10 || run.lives <= 0) {
    if (!run.runId) return;
    const now = Date.now();
    let g = this.runs.get(run.runId);
    if (!g) {
      g = {
        v: GHOST_VERSION, runId: run.runId, championId: run.championId, ownerId: this.backend.ownerId ?? null,
        source: 'player', build: GAME_BUILD, createdAt: now, updatedAt: now, rounds: {},
        ...(run.mode ? { mode: run.mode } : {}),
        ...(run.daily ? { daily: { day: run.daily.day, twist: run.daily.twist } } : {}),
      };
      this.runs.set(run.runId, g);
      // A run continued after a reload (daily runs never load into the pool): its earlier fights aren't
      // in memory, and saving without them would wipe them from the stored copy (Roger, Dec 15: a shared
      // daily showed 10-0 with its first rounds gone). Fill them from the run's own history now, and
      // merge the stored copy (with its fight logs) before the first save.
      if (run.history.some((h) => h.round < round)) {
        fillFromHistory(g, run.history.filter((h) => h.round < round));
        this.unmerged.add(run.runId);
      }
    }
    g.rounds[String(round)] = { round, wins: before.wins, lives: before.lives, board: snapshotBoard(board), won, ...(fight ? { fight } : {}), at: now };
    g.updatedAt = now;
    g.build = GAME_BUILD;
    // Latest name each round, so a rename mid-run shows from the next fight on.
    const name = safeName(this.playerName());
    if (name) g.playerName = name; else delete g.playerName;
    if (over) { g.done = true; g.finalWins = run.wins; }
    this.unchecked.add(g.runId);
    void this.flush(g.runId);
  }

  /** Writes a run, one write at a time per run; a write that lands mid-save is queued. */
  private async flush(runId: string): Promise<void> {
    if (this.saving.has(runId)) { this.dirty.add(runId); return; }
    const g = this.runs.get(runId);
    if (!g) return;
    if (this.unmerged.delete(runId)) {
      this.saving.set(runId, this.mergeStored(g));
      await this.saving.get(runId);
    }
    const p = this.backend.save(structuredClone(g)).catch((e) => console.warn('[ghosts] save failed', e));
    this.saving.set(runId, p);
    await p;
    this.saving.delete(runId);
    if (this.dirty.delete(runId)) await this.flush(runId);
  }

  /** Adds what this device's stored copy of a run has and the in-memory one lacks (rounds, fight logs, share/replay boards). */
  private async mergeStored(g: GhostRun): Promise<void> {
    let stored: GhostRun | null | undefined;
    try {
      stored = this.backend.fetchOne
        ? await this.backend.fetchOne(g.runId)
        : (await this.backend.load()).find((r) => r.runId === g.runId);
    } catch (e) {
      console.warn('[ghosts] merge fetch failed', e);
      return;
    }
    if (!stored || !isGhostRun(stored)) return;
    if (stored.ownerId && g.ownerId && stored.ownerId !== g.ownerId) return;
    mergeRuns(g, stored);
  }

  /** Waits for pending saves (tests, scripts). */
  async settle() {
    while (this.saving.size) await Promise.all(this.saving.values());
  }

  /**
   * This round's opponent pool: up to POOL_SIZE ghosts at this round with the closest record (never
   * the current run, never the previous round's ghost), plus which of the POOL_SIZE slots the fight
   * will use. Slots past the ghosts are bots. Ghosts of unreleased champions only count on devices
   * that unlocked that champion (Roger, Dec 4), and lucky starts (isLuckyStart) and boards over the gear
   * score cap (isTooStrong; how high it is depends on the player, boardShare) are left out. Seeded by the run, so the shop can show the same pool
   * the fight draws from (as long as no new ghosts arrive in between).
   */
  matchup(run: RunState, opts: { salt?: number; avoid?: string[] } = {}): { ghosts: GhostRun[]; slot: number } {
    const key = String(run.round);
    // Duo Gauntlet: each champion's split-round fight draws with its own salt, and never meets the other's opponent.
    const rng = new Rng(opts.salt ? hashSeed(run.seed, 'ghost', run.round, run.history.length, opts.salt) : hashSeed(run.seed, 'ghost', run.round, run.history.length));
    const own = (r: GhostRun) => r.runId === run.runId || (!!run.runId && r.runId.startsWith(run.runId + '~'));
    const recDiff = (r: GhostRun) => {
      const s = r.rounds[key];
      return Math.abs(s.wins - run.wins) + 0.5 * Math.abs(s.lives - run.lives);
    };
    const lastGhost = run.history[run.history.length - 1]?.ghost;
    const keep = boardShare(run);
    const pool = this.all()
      // Gauntlet runs only meet Gauntlet runs, normal runs only normal ones.
      .filter((r) => (r.mode ?? null) === (run.mode ?? null))
      .filter((r) => !r.daily && !own(r) && !(this.kind === 'supabase' && this.unchecked.has(r.runId)) && r.runId !== lastGhost && !opts.avoid?.includes(r.runId) && r.rounds[key] && !isLuckyStart(r, run.round) && (keep >= 1 || !isTooStrong(r, run.round, keep)) && CHAMPIONS[r.championId] && canFace(r.championId))
      .map((r) => ({ r, d: recDiff(r), tie: rng.next() }))
      .sort((x, y) => x.d - y.d || x.tie - y.tie)
      .slice(0, POOL_SIZE)
      .map((x) => x.r);
    return { ghosts: pool, slot: Math.floor(rng.next() * POOL_SIZE) };
  }

  /** The opponent a pool ghost plays at the run's round, or null if its board is empty after repair. */
  opponent(run: RunState, chosen: GhostRun): GhostOpponent | null {
    return ghostAt(chosen, run.round, this.nameOf(chosen));
  }

  /**
   * Picks this round's opponent from the pool (see matchup). Each slot is equally likely, so with
   * 1 ghost you meet it about 1 round in 6: repeats happen, just not every time. Returns null for a bot.
   */
  pick(run: RunState): GhostOpponent | null {
    const { ghosts: pool, slot } = this.matchup(run);
    if (slot >= pool.length) return null; // a bot slot
    return this.opponent(run, pool[slot]);
  }
}

/** A recorded run as the opponent it is at `round`, or null if its board there is missing or empty after repair. */
export function ghostAt(chosen: GhostRun, round: number, name: string): GhostOpponent | null {
  const snap = chosen.rounds[String(round)];
  if (!snap) return null;
  let restored: ReturnType<typeof restoreBoard>;
  try {
    restored = restoreBoard(snap.board);
  } catch (e) {
    // Never let one bad ghost break the shop or the fight: that slot becomes a bot.
    console.warn('[ghosts] unusable ghost', chosen.runId, e);
    return null;
  }
  const { dropped } = restored;
  const board = keepOneConsumable(restored.board);
  if (!board.bags.length) return null;
  return { runId: chosen.runId, ownerId: chosen.ownerId, championId: chosen.championId, board, dropped, name, wins: snap.wins, lives: snap.lives };
}

/** Adds the rounds of `history` (with boards) that `g` doesn't have, with the record going into each fight. */
export function fillFromHistory(g: GhostRun, history: RoundRecord[]) {
  for (const h of history) {
    const key = String(h.round);
    if (g.rounds[key] || !h.board || typeof h.wins !== 'number' || typeof h.lives !== 'number') continue;
    g.rounds[key] = {
      round: h.round, wins: h.wins - (h.won ? 1 : 0), lives: h.lives + (h.won ? 0 : 1), board: snapshotBoard(h.board), won: h.won,
    };
  }
}

/** Adds `from`'s rounds that `into` lacks, or has without a fight log, plus its share/replay boards. */
export function mergeRuns(into: GhostRun, from: GhostRun) {
  for (const [key, r] of Object.entries(from.rounds ?? {})) {
    const mine = into.rounds[key];
    if (!mine || (!mine.fight && r.fight && mine.won === r.won)) into.rounds[key] = r;
  }
  into.createdAt = Math.min(into.createdAt, from.createdAt ?? into.createdAt);
  if (from.final && !into.final) into.final = from.final;
  if (from.replays) into.replays = { ...from.replays, ...into.replays };
}

/** Removes recorded rounds that fail the legality check (see ghostCheck.ts); returns how many. */
export function dropImpossibleRounds(r: GhostRun): number {
  let n = 0;
  for (const [key, g] of Object.entries(r.rounds)) {
    const board = g && typeof g === 'object' ? cleanBoard(g.board) : null;
    let ok = !!board && board.bags.length > 0 && Number(key) === g.round && isNum(g.wins) && isNum(g.lives);
    if (ok) {
      g.board = board!;
      try { ok = ghostRoundProblem(r.championId, g.round, g.wins, g.lives, board!) === null; } catch { ok = false; }
    }
    if (!ok) { delete r.rounds[key]; n++; }
  }
  return n;
}

export function isGhostRun(r: unknown): r is GhostRun {
  const g = r as GhostRun;
  return !!g && typeof g === 'object' && typeof g.runId === 'string' && g.runId.length <= 80 && typeof g.championId === 'string'
    && !!g.rounds && typeof g.rounds === 'object' && !Array.isArray(g.rounds) && isNum(g.updatedAt);
}

/** A stored daily run as a leaderboard entry (record after its last recorded fight). */
export function entryOf(r: GhostRun): DailyEntry {
  const rounds = Object.values(r.rounds).sort((a, b) => a.round - b.round);
  const last = rounds[rounds.length - 1];
  const wins = last ? last.wins + (last.won ? 1 : 0) : 0;
  const lives = last ? last.lives - (last.won === false ? 1 : 0) : 5;
  return {
    runId: r.runId, ownerId: r.ownerId ?? null, name: safeName(r.playerName) || NAME_FALLBACK, championId: r.championId,
    wins, lives, done: !!r.done, createdAt: r.createdAt,
  };
}

export function memoryBackend(): GhostBackend {
  return { kind: 'memory', load: async () => [], save: async () => {} };
}

const LOCAL_KEY = 'backpack-battler:ghosts:v1';
const LOCAL_MAX = 60;

/** Fallback when the shared database isn't available (local dev, a saved copy of the page). */
export function localBackend(): GhostBackend {
  const read = (): GhostRun[] => {
    try { return JSON.parse(localStorage.getItem(LOCAL_KEY) ?? '[]'); } catch { return []; }
  };
  return {
    kind: 'local',
    load: async () => read(),
    dailyEntries: async (day) => read().filter((r) => isGhostRun(r) && r.daily?.day === day).map(entryOf),
    save: async (run) => {
      try {
        const list = read().filter((r) => r.runId !== run.runId);
        list.push(run);
        list.sort((a, b) => b.updatedAt - a.updatedAt);
        localStorage.setItem(LOCAL_KEY, JSON.stringify(list.slice(0, LOCAL_MAX)));
      } catch { /* storage full or blocked */ }
    },
  };
}

/** The game's one pool. */
export const ghosts = new GhostPool();
