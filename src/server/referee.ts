/**
 * Checks the runs a player sends in (Roger, Dec 26): is the ticket ours, are the opponents real recorded boards, and
 * does the whole run, played again move by move with the rules it was played on, end the way the player says?
 */
import { dayKey } from '../game/daily';
import type { LogEntry } from '../game/runLog';
import type { RunFacts, RunProof } from '../game/walletActions';
import type { Engine } from './engine';
import { TICKET_MS, readTicket } from './tickets';

/** The rules of the recent versions of the game, by id, the newest first. */
export interface EngineShelf { newest: string; get(id: string): Engine | undefined }

/** `later`: can't be checked yet. `busy`: this request has used its time, send it again. */
export type Verdict = RunFacts | { refused: string } | 'later' | 'busy';

/** Longest log taken: a real run has a few hundred moves. */
const MAX_LOG = 6000;
/** No one shops and fights a round faster than this. */
export const MIN_ROUND_MS = 4000;
/** A daily counts until this many days later (played offline, or finished after midnight). */
export const DAILY_GRACE_DAYS = 7;
const CLOCK_SLACK_MS = 10 * 60_000;
const ID = /^[\w-]{1,80}$/;
const UUID = /^[0-9a-f-]{36}$/i;

export interface RefereeEnv {
  secret: string;
  engines: EngineShelf;
  now: number;
  /** Whose tickets count: the player, and guests that joined them. */
  owners: string[];
  /** Recorded runs by id; for a challenge, the challenged profile's saved runs. */
  foes(ids: string[], challenge?: string): Promise<Record<string, unknown>>;
}

/** The run's log cut where the game updated, with the rules each part was played on. */
function parts(p: RunProof): { engine: string; log: LogEntry[] }[] {
  const out = [{ engine: p.engine, log: [] as LogEntry[] }];
  for (const e of p.log) {
    if (Array.isArray(e) && e[0] === 'e') out.push({ engine: String(e[1]), log: [] });
    else out[out.length - 1].log.push(e);
  }
  return out;
}

export async function judge(p: RunProof, env: RefereeEnv): Promise<Verdict> {
  if (!p || typeof p !== 'object' || !ID.test(String(p.runId)) || typeof p.championId !== 'string' || typeof p.engine !== 'string' || !Array.isArray(p.log)) return { refused: 'not a run' };
  if (p.log.length > MAX_LOG) return { refused: 'log too long' };
  let seed = 0, at = 0;
  if (p.daily !== undefined) {
    if (typeof p.daily !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(p.daily) || p.challenge) return { refused: 'not a day' };
    if (p.daily > dayKey(env.now + CLOCK_SLACK_MS) || p.daily < dayKey(env.now - DAILY_GRACE_DAYS * 86_400_000)) return { refused: 'day is over' };
  } else {
    const t = await readTicket(env.secret, p.ticket);
    if (!t || t.runId !== p.runId || !env.owners.includes(t.uid)) return { refused: 'no ticket' };
    if (env.now - t.at > TICKET_MS) return { refused: 'ticket too old' };
    ({ seed, at } = t);
  }
  if (p.challenge !== undefined && !UUID.test(String(p.challenge))) return { refused: 'not a profile' };

  const ids = [...new Set(p.log.filter((e) => Array.isArray(e) && e[0] === 'f' && e[1] !== 0).map((e) => String(e[1])))];
  if (ids.length > 40 || !ids.every((id) => ID.test(id))) return { refused: 'opponents' };
  const foes = ids.length ? await env.foes(ids, p.challenge) : {};

  const cut = parts(p);
  const known = cut.every((c) => env.engines.get(c.engine));
  const engineFor = (id: string) => env.engines.get(id) ?? env.engines.get(env.engines.newest)!;
  try {
    let state = engineFor(cut[0].engine).start({ runId: p.runId, seed, championId: p.championId, daily: p.daily, challenge: p.challenge });
    const fights: RunFacts['fights'] = [];
    let end = { over: false, wins: 0, lives: 0 };
    for (const c of cut) {
      const r = engineFor(c.engine).play(state, c.log, foes);
      // Between versions a run travels as plain data, as it does through the player's own save.
      state = JSON.parse(JSON.stringify(r.state));
      fights.push(...r.fights);
      end = r;
    }
    if (at && env.now - at < fights.length * MIN_ROUND_MS) return { refused: 'too fast' };
    return { runId: p.runId, championId: p.championId, wins: end.wins, lives: end.lives, over: end.over, fights, ...(p.daily ? { daily: p.daily } : {}), ...(p.challenge ? { challenge: true } : {}) };
  } catch (e) {
    const why = e instanceof Error ? e.message.slice(0, 200) : 'error';
    // A version this server doesn't have (yet): not the player's fault, so it is tried again until the ticket runs out.
    return known ? { refused: why } : 'later';
  }
}
