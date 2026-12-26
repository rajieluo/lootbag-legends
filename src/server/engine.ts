/**
 * The rules of a run, as the server plays them again (Roger, Dec 26). Bundled on its own, once per version of the game
 * (tools/engine.mjs), and the wallet function keeps the recent versions: a run is checked with the rules it was played on.
 * A run in progress when the game updated goes from one version to the next as plain data.
 */
import { CHAMPIONS } from '../data';
import { challengeOpponent } from '../game/challenge';
import { dailyFor, type TwistId } from '../game/daily';
import { dropImpossibleRounds, ghostAt, isGhostRun, snapshotBoard, type GhostRun } from '../game/ghosts';
import { applyResult, buy, buyTo, combineOnto, fight, isOver, knownBot, move, newRun, reroll, rotate, sell, takeUpgrade, toggleLock, updateRun, type KnownOpponent, type RunState } from '../game/run';
import { readTarget, type LogEntry } from '../game/runLog';
import type { Board, Upgrade } from '../game/grid';

export interface RunStart { runId: string; seed: number; championId: string; daily?: string; challenge?: string }
/** One fight: the record and board going in, and how it ended. */
export interface EngineFight { round: number; wins: number; lives: number; board: Board; won: boolean; ghost?: string }
export interface EngineResult { state: RunState; fights: EngineFight[]; over: boolean; wins: number; lives: number }
export interface Engine {
  start(s: RunStart): RunState;
  play(state: RunState, log: LogEntry[], foes: Record<string, unknown>): EngineResult;
}

/** A run that can't have happened. */
export class Impossible extends Error {}
const need = (ok: unknown, why: string) => { if (!ok) throw new Impossible(why); };
const own = (o: object, k: unknown): k is string => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);

export function start(s: RunStart): RunState {
  need(own(CHAMPIONS, s.championId), 'unknown champion');
  if (s.daily) {
    const d = dailyFor(s.daily);
    need(d.championId === s.championId, "not the day's champion");
    return newRun(d.seed, d.championId, { daily: { day: d.day, twist: d.twist as TwistId }, ticket: { runId: s.runId, seed: d.seed, token: '' } });
  }
  const run = newRun(s.seed, s.championId, { ticket: { runId: s.runId, seed: s.seed, token: '' } });
  if (s.challenge) run.challenge = { ownerId: s.challenge, ownerName: '', runs: [], target: 0 };
  return run;
}

function opponent(run: RunState, id: unknown, champion: unknown, foes: Record<string, unknown>): KnownOpponent {
  if (id === 0) {
    need(own(CHAMPIONS, champion), 'unknown bot');
    return knownBot(run, champion as string);
  }
  const row = own(foes, id) ? foes[id] : null;
  need(isGhostRun(row) && own(CHAMPIONS, (row as GhostRun).championId), 'unknown opponent');
  const ghost = structuredClone(row) as GhostRun;
  need(ghost.runId !== run.runId, 'own run as opponent');
  let g;
  if (run.challenge) g = challengeOpponent({ ownerId: run.challenge.ownerId, ownerName: '', runs: [ghost], target: 0 }, run.seed, run.round);
  else {
    need(!ghost.daily, 'daily run as opponent');
    dropImpossibleRounds(ghost);
    g = ghostAt(ghost, run.round, '');
  }
  need(g && g.championId === champion, 'opponent has no board at this round');
  return { g: g!, championId: g!.championId, board: g!.board, name: '' };
}

/** Plays `log` from `state` on. Throws Impossible at the first move the game would not allow, or a fight that ends differently. */
export function play(state: RunState, log: LogEntry[], foes: Record<string, unknown>): EngineResult {
  // Whatever version it comes from, it goes on from here with this version's items.
  const run = updateRun(state);
  delete run.log;
  const fights: EngineFight[] = [];
  let battle: ReturnType<typeof fight> | null = null;
  log.forEach((e, i) => {
    const at = `move ${i + 1} (${e?.[0]}, round ${run.round})`;
    need(Array.isArray(e) && !isOver(run), `${at}: not possible`);
    const [kind, a, b] = e;
    const slot = () => { need(Number.isInteger(a) && run.shop[a as number], `${at}: no such slot`); return a as number; };
    let ok: boolean;
    switch (kind) {
      case 'b': ok = buy(run, slot()).ok; break;
      case 't': { const to = readTarget(e.slice(2)); ok = !!to && buyTo(run, slot(), to).ok; break; }
      case 's': ok = sell(run, a as number); break;
      case 'm': { const to = readTarget(e.slice(2)); ok = !!to && !('combine' in to) && move(run, a as number, to); break; }
      case 'r': ok = rotate(run, a as number); break;
      case 'R': ok = reroll(run); break;
      case 'l': ok = !!run.shop[slot()].defId; toggleLock(run, a as number); break;
      case 'c': ok = combineOnto(run, a as number, b as number).ok; break;
      case 'u': ok = (a === 'a1' || a === 'a2' || a === 'ult') && takeUpgrade(run, a as Upgrade); break;
      case 'f': battle = fight(run, false, opponent(run, a, b, foes)); ok = true; break;
      case 'a': {
        need(battle, `${at}: no fight`);
        const won = battle!.result.winner === 0;
        need(won === (a === 1), `${at}: the fight ends differently`);
        fights.push({ round: run.round, wins: run.wins, lives: run.lives, board: snapshotBoard(battle!.playerBoard), won, ...(battle!.ghost ? { ghost: battle!.ghost.runId } : {}) });
        applyResult(run, battle!, false);
        battle = null;
        ok = true;
        break;
      }
      default: ok = false;
    }
    need(ok, `${at}: not allowed`);
    // Moving on in the shop after a fight that never counted (the game was closed during it) starts the round over.
    if (kind !== 'f') battle = null;
  });
  return { state: run, fights, over: isOver(run), wins: run.wins, lives: run.lives };
}
