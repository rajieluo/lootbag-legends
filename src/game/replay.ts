/**
 * Fight replays (Roger, Dec 5): fights are deterministic, so a replay re-runs the simulation from
 * both recorded boards and the fight's seed instead of storing a recording.
 * A replay is only watched: it never goes through applyResult, so it gives no gold, trophies or lives,
 * and is never recorded as a ghost, logged as a match or counted in player stats.
 */
import type Phaser from 'phaser';
import { BAG_BY_ID, ITEM_BY_ID, migrateId } from '../data';
import { simulate } from '../sim/combat';
import { canPlaceBag, canPlaceItem, type Board } from './grid';
import { cleanBoard } from './ghosts';
import { battleSeed, type BattleSetup, type RoundRecord } from './run';

/** What the fight screen needs to play a replay, and where to go afterwards. */
export interface Replay {
  setup: BattleSetup;
  round: number;
  /** The re-run doesn't match the recorded result (items changed since), so it plays out differently. */
  outdated: boolean;
  /** Names shown for each side: [you, enemy]. A replay someone sent shows the sender's name instead of "You". */
  names?: [string, string];
  /** The recorded round and its run, so the replay can be sent as a link or saved. */
  rec: RoundRecord;
  runId?: string;
  /** Label and action of the button that leaves the replay. */
  exit: { label: string; go: (from: Phaser.Scene) => void };
  /** Opened from someone's link: only Watch again and the way out (no Send or Save). */
  shared?: boolean;
}

/** Seed of the run a round belongs to, read from the run id (`<time>-<seed b36>-<rand>` or `local-<seed>`). */
export function runSeedFromId(runId: string | undefined): number | null {
  if (!runId) return null;
  const m = /^local-(\d+)$/.exec(runId);
  if (m) return Number(m[1]) >>> 0;
  const parts = runId.split('-');
  if (parts.length !== 3) return null;
  const n = parseInt(parts[1], 36);
  return Number.isFinite(n) ? n >>> 0 : null;
}

/** A stored board made safe to fight with: renamed items mapped, removed ones left out, Hektor's picks kept. */
function fightBoard(raw: Board): Board {
  // Boards from links and other players' rows are untrusted (security audit, Dec 5): only pieces that
  // really fit are kept, so a crafted link can't stack thousands of items and freeze the fight.
  const board = cleanBoard(raw) ?? { bags: [], items: [] };
  const out: Board = { bags: [], items: [], ...(board.upgrades ? { upgrades: [...board.upgrades] } : {}) };
  for (const b of board.bags) if (BAG_BY_ID[b.defId] && canPlaceBag(out, b)) out.bags.push({ ...b });
  board.items.forEach((p, i) => {
    // Stored boards (ghost rows) drop item uids; the fight tells copies apart by uid, so give them back.
    const it = { ...p, uid: p.uid || 1000 + i, defId: migrateId(p.defId) };
    if (ITEM_BY_ID[it.defId] && canPlaceItem(out, it)) out.items.push(it);
  });
  return out;
}

/** Whether a round can be replayed: both boards and both champions were recorded. */
export const canReplay = (rec: RoundRecord | undefined) => !!(rec?.board && rec.enemyBoard && rec.champions);

/**
 * Re-runs a recorded fight. `runId` gives the seed for rounds recorded before the seed was stored.
 * Returns null when the round can't be replayed.
 */
export function replaySetup(rec: RoundRecord, runId: string | undefined): { setup: BattleSetup; outdated: boolean } | null {
  if (!canReplay(rec)) return null;
  const runSeed = rec.seed === undefined ? runSeedFromId(runId) : null;
  const seed = rec.seed ?? (runSeed === null ? null : battleSeed(runSeed, rec.round));
  if (seed === null) return null;
  const [me, them] = rec.champions!;
  const playerBoard = fightBoard(rec.board!);
  const enemyBoard = fightBoard(rec.enemyBoard!);
  const startRule = rec.startRule ?? 1;
  const result = simulate(
    { name: 'You', championId: me, round: rec.round, board: structuredClone(playerBoard) },
    { name: rec.enemy, championId: them, round: rec.round, board: structuredClone(enemyBoard) },
    seed,
    startRule,
  );
  return {
    setup: {
      enemyName: rec.enemy,
      enemySource: rec.ghost ? 'ghost' : 'bot',
      champions: [me, them],
      playerBoard,
      enemyBoard,
      result,
      merged: [],
      seed,
      startRule,
    },
    // Items rebalanced since the fight: the same boards and seed no longer give the same fight.
    outdated: (result.winner === 0) !== rec.won || (rec.duration !== undefined && Math.abs(result.duration - rec.duration) > 0.15),
  };
}
