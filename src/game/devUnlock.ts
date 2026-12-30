/**
 * Dev unlocks (Roger, Dec 4): entering an unreleased champion's code as your player name unlocks
 * that champion on this device (entering it again locks it). Your real name is left as it was.
 * Unlocked champions show in the picker with a 🧪 tag; their runs are recorded as usual, but only
 * devices that have unlocked the champion are ever matched against them (see GhostPool.matchup).
 */
import { CHAMPION_LIST, FEATURE_CODES, UNLOCK_CODES, UNRELEASED, devCodeHash, isReleased, type ChampionDef } from '../data';
import { DOOM_ID, doomLocked } from './doomEvent';
import { SEARRA_ID, searraLocked } from './searraLock';

/** Released, but this player still has to meet the champion in game (Doom's arrival, Searra's arrival). */
const eventLocked = (championId: string) => (championId === DOOM_ID && doomLocked()) || (championId === SEARRA_ID && searraLocked());

const KEY = 'backpack-battler:dev-unlocks';

function load(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
  } catch { return []; }
}

function save(ids: string[]) {
  try {
    if (ids.length) localStorage.setItem(KEY, JSON.stringify(ids));
    else localStorage.removeItem(KEY);
  } catch { /* storage blocked */ }
}

/** True if this device may play the champion and meet its ghosts: released, or dev-unlocked here. */
export const isUnlocked = (championId: string) => isReleased(championId) || load().includes(championId);

/** Unreleased champions unlocked on this device (that exist in this build). */
export const devUnlocked = (): ChampionDef[] => CHAMPION_LIST.filter((c) => !isReleased(c.id) && load().includes(c.id));

/**
 * May this player pick the champion? Released ones, except Hektor until this player has met Doom (game/doomEvent.ts)
 * and Searra until she has arrived (game/searraEvent.ts),
 * plus this device's dev unlocks.
 */
export const isPlayable = (championId: string) =>
  (isReleased(championId) && !eventLocked(championId)) || load().includes(championId);

/**
 * May this player meet the champion as an opponent (ghost or bot)? Same as picking it (Roger, Dec 9): no Hektor
 * opponents until this player has met Doom, and unreleased champions only on devices that dev-unlocked them.
 */
export const canFace = (championId: string) => isPlayable(championId);

/**
 * May this player see the item (Roger, Dec 13)? Items tied to a champion they can't pick yet (unreleased champions'
 * Legendaries and seeds, Hektor's before Doom) stay out of the Item index and recipe popups until it is unlocked.
 */
export const isItemVisible = (def: { champion?: string; gauntletOnly?: boolean } | undefined) =>
  (!def?.champion || isPlayable(def.champion)) && (!def?.gauntletOnly || gauntletUnlocked());

/** May this device play the Duo Gauntlet (Roger, Dec 30: locked on live behind a code until it is released)? */
export const gauntletUnlocked = () => !('gauntlet' in FEATURE_CODES) || load().includes('gauntlet');

/** Champions in the picker: released ones plus this device's dev unlocks. */
export const playableChampions = (): ChampionDef[] => CHAMPION_LIST.filter((c) => isPlayable(c.id));

/** Released champions this player hasn't unlocked yet (Hektor before Doom's arrival): shown locked in the picker. */
export const lockedChampions = (): ChampionDef[] => CHAMPION_LIST.filter((c) => isReleased(c.id) && !isPlayable(c.id));

/** Champions bots may play: released only, so no one meets an unreleased champion through a bot. */
export const releasedChampions = (): ChampionDef[] => CHAMPION_LIST.filter((c) => isReleased(c.id));

/**
 * If the text is an unreleased (or in-game-unlocked) champion's code, or a mode's (FEATURE_CODES), toggles that unlock
 * and says what happened; otherwise null (it's an ordinary name). `feature` is set for a mode.
 */
export function tryDevCode(raw: string): { championId: string; name: string; unlocked: boolean; feature?: boolean } | null {
  const h = devCodeHash(raw);
  const feature = Object.keys(FEATURE_CODES).find((k) => FEATURE_CODES[k] === h);
  if (feature) {
    const ids = load();
    const unlocked = !ids.includes(feature);
    save(unlocked ? [...ids, feature] : ids.filter((x) => x !== feature));
    return { championId: feature, name: feature === 'gauntlet' ? 'Duo Gauntlet' : feature, unlocked, feature: true };
  }
  const codes = { ...UNLOCK_CODES, ...UNRELEASED };
  const id = Object.keys(codes).find((k) => codes[k] === h);
  if (!id) return null;
  const ids = load();
  const unlocked = !ids.includes(id);
  save(unlocked ? [...ids, id] : ids.filter((x) => x !== id));
  const name = CHAMPION_LIST.find((c) => c.id === id)?.name ?? id;
  return { championId: id, name, unlocked };
}
