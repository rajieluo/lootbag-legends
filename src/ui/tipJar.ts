/** Roger's Ko-fi page (Dec 5): players can tip the developer. */
export const KOFI_URL = 'https://ko-fi.com/rogerluo';

/** Opens the tip page in a new tab; if a popup blocker stops it, go there in this tab (runs are saved). */
export function openTipJar() {
  // No 'noopener' feature here: with it window.open always returns null, which would look like a block.
  const w = window.open(KOFI_URL, '_blank');
  if (w) w.opener = null;
  else {
    try { window.location.href = KOFI_URL; } catch { /* nothing more to try */ }
  }
}
