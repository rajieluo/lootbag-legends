/**
 * Player settings for the 3D fight. Kept apart from the 3D code so the menu and the game loop can read them without
 * loading Three.js.
 */
const KEY_3D = 'backpack-battler:arena3d';
const KEY_BATTERY = 'backpack-battler:battery-saver';

const read = (key: string): string | null => {
  try { return localStorage.getItem(key); } catch { return null; }
};
const write = (key: string, v: string) => {
  try { localStorage.setItem(key, v); } catch { /* ignore */ }
};

/**
 * Whether fights are shown in the 3D arena. `?arena=3d` or `?arena=2d` in the address wins, then the player's own
 * choice (the home screen's 3D fights button), then the build's default: 3D (Roger, Dec 21), unless the build sets
 * VITE_ARENA3D=0. A device that cannot draw the 3D arena shows the classic one for that fight (BattleScene.start3d).
 */
export function arena3dEnabled(): boolean {
  if (typeof location !== 'undefined') {
    const q = new URLSearchParams(location.search).get('arena');
    if (q === '3d') return true;
    if (q === '2d') return false;
  }
  const own = read(KEY_3D);
  if (own === '1') return true;
  if (own === '0') return false;
  return import.meta.env.VITE_ARENA3D !== '0';
}

export const setArena3d = (on: boolean) => write(KEY_3D, on ? '1' : '0');

let saver: boolean | undefined;
/** Battery saver: fights draw 30 times a second instead of 60. Read every frame by ui/frameRate.ts, so it is cached. */
export const batterySaver = () => (saver ??= read(KEY_BATTERY) === '1');
export const setBatterySaver = (on: boolean) => {
  saver = on;
  write(KEY_BATTERY, on ? '1' : '0');
};
