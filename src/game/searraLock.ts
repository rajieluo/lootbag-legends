/**
 * Whether this player has unlocked Searra (game/searraEvent.ts has the rule and her fight). Kept apart, with nothing
 * but the release list behind it, because the champion picker's checks (game/devUnlock.ts) are also bundled into the
 * wallet server function, which must not drag the whole game in.
 */
import { isReleased } from '../data/release';

export const SEARRA_ID = 'searra';
const KEY = 'backpack-battler:searra-unlocked';

export function searraEarned(): boolean {
  try { return localStorage.getItem(KEY) === '1'; } catch { return false; }
}

export function markSearraEarned(): void {
  try { localStorage.setItem(KEY, '1'); } catch { /* storage blocked: she comes back after the next run */ }
}

/** Searra is locked behind her arrival: released, but this player hasn't met her yet. */
export const searraLocked = () => isReleased(SEARRA_ID) && !searraEarned();
