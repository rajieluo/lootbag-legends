/**
 * Unreleased champions (Roger, Dec 4): hidden from the champion picker, from bot opponents and from
 * other players' ghost pools until they're released. A dev can still play one on live, against the
 * current ghosts, by entering the champion's code as their player name (see game/devUnlock.ts).
 *
 * Each entry maps a champion id to a hash of its code (devCodeHash), so the code itself isn't
 * sitting in the page source. This is only obscurity: the game runs in the player's browser, so
 * anyone who digs into it can unlock a champion for themselves. It never changes what other players
 * see, because the pool filter runs on their own device.
 *
 * To release a champion, delete its line. Its recorded dev runs then join everyone's pool. The daily doesn't
 * pick it up by itself: add it to a new rotation there (ROTATION_V2 in game/daily.ts).
 */
export const UNRELEASED: Record<string, string> = {
  rex: '60c189b5',
  burdock: 'd62efbb6',
  sage: '737be2a4',
  tilly: '8b5cf646',
};

/**
 * Released champions that each player still unlocks in game (Hektor: Doom's arrival, game/doomEvent.ts; Searra: her
 * own arrival after the third run, game/searraEvent.ts). Their dev code keeps working, so a dev can skip the unlock
 * on a fresh device (Roger).
 */
export const UNLOCK_CODES: Record<string, string> = {
  hektor: '2f31396b',
  searra: '82413835', // released Dec 21 (Roger)
};

/**
 * Modes still in testing (Roger, Dec 30): hidden on live until their code is entered as the player name, like a
 * champion's. The Duo Gauntlet's card, screen and Gauntlet-only items show only on devices that entered its code.
 * To release a mode, delete its line.
 */
export const FEATURE_CODES: Record<string, string> = {
  gauntlet: '48a162f4',
};

/** FNV-1a (32-bit) of the lowercased code, as 8 hex digits. */
export function devCodeHash(code: string): string {
  let h = 0x811c9dc5;
  const s = `bb-dev:${code.trim().toLowerCase()}`;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

export const isReleased = (championId: string) => !(championId in UNRELEASED);
