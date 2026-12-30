/**
 * Saved replays (Roger, Dec 5): fights kept on this device to watch again from the menu.
 * Each one stores what the fight needs (both boards, champions, round, seed), not a recording.
 */
import type { RoundRecord } from './run';

export const MAX_SAVED = 15;
const KEY = 'backpack-battler:replays:v1';

export interface SavedReplay {
  /** `<runId>.<round>` (or a fresh id for fights without a run id). */
  id: string;
  savedAt: number;
  runId?: string;
  /** Who fought on the left: empty for your own fights, the sender's name for a fight someone sent. */
  playerName?: string;
  rec: RoundRecord;
}

export const replayId = (runId: string | undefined, rec: RoundRecord) => `${runId || `x${rec.seed ?? 0}`}.${rec.round}`;

/** Saved replays, newest first. */
export function loadSavedReplays(): SavedReplay[] {
  try {
    const raw = localStorage.getItem(KEY);
    const list = raw ? (JSON.parse(raw) as SavedReplay[]) : [];
    return Array.isArray(list) ? list.filter((r) => r && r.rec && r.rec.board && r.rec.enemyBoard) : [];
  } catch {
    return [];
  }
}

function write(list: SavedReplay[]): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}

export const isSaved = (id: string) => loadSavedReplays().some((r) => r.id === id);

/** Keeps a fight (once per id); the oldest drops off past MAX_SAVED. Returns false if storage is unavailable. */
export function saveReplay(rec: RoundRecord, runId: string | undefined, playerName = ''): boolean {
  const id = replayId(runId, rec);
  const { round, won, enemy, ghost, champions, duration, board, enemyBoard, seed, startRule } = rec;
  const entry: SavedReplay = {
    id, savedAt: Date.now(), ...(runId ? { runId } : {}), ...(playerName ? { playerName } : {}),
    rec: { round, won, enemy, ...(ghost ? { ghost } : {}), champions, ...(duration !== undefined ? { duration } : {}), board, enemyBoard, ...(seed !== undefined ? { seed } : {}), ...(startRule ? { startRule } : {}) },
  };
  return write([entry, ...loadSavedReplays().filter((r) => r.id !== id)].slice(0, MAX_SAVED));
}

export function deleteReplay(id: string): void {
  write(loadSavedReplays().filter((r) => r.id !== id));
}
