/**
 * Replay links (Roger, Dec 5): send any fight; whoever opens the link watches it play out.
 * Fights are deterministic, so a link only needs both boards, both champions, the round and the seed.
 *
 * - Short link `?f=<runId>.<round>`: the run's row in Supabase (`ghost_runs`) already has the player's
 *   board for every round and the fight log; sending stores the opponent's board under `replays`.
 *   The seed comes from the run id. No SQL change.
 * - Long link `?f=<round>.<me>.<them>.<result>.<seed>.<name>.<enemy name>.<my board>.<enemy board>.<my ups>.<enemy ups>.<start rule>`,
 *   used when the run isn't stored online (the prototype, offline). Boards use the share-link encoding.
 */
import { CHAMPIONS } from '../data';
import type { Board, Upgrade } from './grid';
import type { RoundRecord } from './run';
import type { GhostRun } from './ghosts';
import { BY_LETTER, LETTER, decodeBoard, encodeBoard, shareBase } from './shareRun';
import { cleanName, safeName } from './playerName';
import { runSeedFromId } from './replay';
import { startRuleFrom } from '../sim/combat';

export const REPLAY_PARAM = 'f';

/** A fight opened from a link: the round to replay, the run it came from, and the sender's name. */
export interface SharedReplay {
  rec: RoundRecord;
  runId: string;
  playerName: string;
}

const UP_CODE: Record<string, string> = { a1: '1', a2: '2', ult: 'u' };
const UP_BY_CODE: Record<string, Upgrade> = { '1': 'a1', '2': 'a2', u: 'ult' };
const encUps = (b?: Board) => (b?.upgrades ?? []).map((u) => UP_CODE[u] ?? '').join('');
const decUps = (s: string | undefined): Upgrade[] => [...(s ?? '')].map((c) => UP_BY_CODE[c]).filter(Boolean);
const encName = (n: string) => cleanName(n).replace(/ /g, '_');
const decName = (n: string | undefined) => safeName((n ?? '').replace(/_/g, ' '));

export const shortReplayCode = (runId: string, round: number) => `${runId}.${round}`;
export const isShortReplay = (code: string) => /^[a-z0-9-]{6,40}\.\d{1,2}$/.test(code);

/** The self-contained code: everything the fight needs, in the URL. */
export function encodeReplay(rec: RoundRecord, seed: number, playerName = ''): string {
  const [me, them] = rec.champions ?? ['', ''];
  return [
    rec.round, LETTER[me] ?? '', LETTER[them] ?? '', (rec.won ? '1' : '0') + (rec.ghost ? 'g' : 'b'), (seed >>> 0).toString(36),
    encName(playerName), encName(rec.enemy), encodeBoard(rec.board), encodeBoard(rec.enemyBoard), encUps(rec.board), encUps(rec.enemyBoard), rec.startRule ?? 1,
  ].join('.');
}

export function decodeReplay(code: string | null | undefined): SharedReplay | null {
  if (!code) return null;
  const [round, me, them, res, seed, name, enemy, mine, theirs, myUps, theirUps, rule] = code.split('.');
  const champions: [string, string] = [BY_LETTER[me], BY_LETTER[them]];
  const n = Number(round), s = parseInt(seed ?? '', 36);
  if (!Number.isInteger(n) || n < 1 || !champions[0] || !champions[1] || !/^[01][gb]$/.test(res ?? '') || !Number.isFinite(s)) return null;
  const withUps = (b: Board | undefined, ups: string | undefined) => {
    const u = decUps(ups);
    return b && u.length ? { ...b, upgrades: u } : b;
  };
  const board = withUps(decodeBoard(mine), myUps), enemyBoard = withUps(decodeBoard(theirs), theirUps);
  if (!board || !enemyBoard) return null;
  const ghost = res[1] === 'g';
  return {
    runId: '',
    playerName: decName(name),
    rec: {
      round: n, won: res[0] === '1', enemy: decName(enemy) || (ghost ? 'Player ghost' : 'Bot'), ...(ghost ? { ghost: '?' } : {}),
      champions, board, enemyBoard, seed: s >>> 0, startRule: startRuleFrom(rule),
    },
  };
}

/** A fight from a stored run (short link): the player's board, the sent opponent board and the fight log. */
export function replayFromGhost(g: GhostRun, round: number): SharedReplay | null {
  const r = g?.rounds?.[String(round)];
  const sent = g?.replays?.[String(round)];
  const enemyBoard = sent?.enemyBoard;
  const opp = r?.fight?.opp;
  if (!r || !enemyBoard || !opp || !CHAMPIONS[g.championId] || !CHAMPIONS[opp.champion]) return null;
  const seed = runSeedFromId(g.runId);
  if (seed === null) return null;
  const ghost = opp.kind === 'ghost';
  return {
    runId: g.runId,
    // Names as the sender saw them when sending (Roger, Dec 5), else what the run recorded.
    playerName: safeName(sent?.names?.[0]) || safeName(g.playerName),
    rec: {
      round, won: !!r.won, enemy: safeName(sent?.names?.[1]) || (ghost ? safeName(opp.name) || 'Player ghost' : 'Bot'), ...(ghost ? { ghost: opp.runId ?? '?' } : {}),
      champions: [g.championId, opp.champion], board: r.board, enemyBoard, startRule: startRuleFrom(sent.startRule),
      ...(r.fight?.duration !== undefined ? { duration: r.fight.duration } : {}),
    },
  };
}

export const replayUrl = (code: string, base = shareBase()) => `${base}?${REPLAY_PARAM}=${code}`;

/** The text sent with a replay link. */
export function replayText(rec: RoundRecord, playerName: string, url: string): string {
  const champ = (id?: string) => (id && CHAMPIONS[id]?.name.split(/[ ,]/)[0]) || '?';
  const [me, them] = rec.champions ?? [];
  const who = playerName ? `${playerName}'s` : 'My';
  return [`Lootbag Legends ⚔ ${who} ${champ(me)} vs ${champ(them)}, round ${rec.round} ${rec.won ? '🟩' : '🟥'}`, `▶ Watch the fight: ${url}`].join('\n');
}

/** The replay code in this page's URL, if it was opened from a replay link. */
export function replayCodeFromUrl(): string | null {
  if (typeof location === 'undefined') return null;
  try {
    return new URLSearchParams(location.search).get(REPLAY_PARAM);
  } catch {
    return null;
  }
}

/** Drops the replay code from the address bar once the visitor moves on. */
export function clearReplayFromUrl() {
  try {
    const u = new URL(location.href);
    if (!u.searchParams.has(REPLAY_PARAM)) return;
    u.searchParams.delete(REPLAY_PARAM);
    history.replaceState(null, '', u.toString());
  } catch { /* sandboxed page: leave the URL */ }
}
