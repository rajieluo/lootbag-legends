import Phaser from 'phaser';
import { MenuScene } from './scenes/MenuScene';
import { ShopScene } from './scenes/ShopScene';
import { RecipesScene } from './scenes/RecipesScene';
import { IndexScene } from './scenes/IndexScene';
import { BattleScene } from './scenes/BattleScene';
import { EndScene } from './scenes/EndScene';
import { DailyScene } from './scenes/DailyScene';
import { CosmeticsScene } from './scenes/CosmeticsScene';
import { OutfitsScene } from './scenes/OutfitsScene';
import { SeasonScene } from './scenes/SeasonScene';
import { SEARRA_LAB, SearraLabScene } from './scenes/SearraLabScene';
import { C, H, W } from './ui/theme';
import { initGhostStore } from './game/ghostStore';
import { installCloudSave } from './game/cloudSave';
import { loadItemArt } from './ui/artTextures';
import { loadChampionArt } from './ui/championView';
import { loadArenaArt } from './ui/arenaView';
import { installFrameRate } from './ui/frameRate';
import { installRightClickRotate, installSingleTouch } from './ui/singleTouch';
import { arena3dEnabled } from './arena3d/settings';
import cinzelUrl from '@fontsource/cinzel/files/cinzel-latin-700-normal.woff2?url';

installSingleTouch();

// Load other players' recorded runs (async PvP) in the background; bots fill in until then.
void initGhostStore();
// Stardust, cosmetics and mastery follow a signed-in player across devices (Roger, Dec 13).
installCloudSave();

/**
 * The display face (Cinzel, bundled into the page) must be ready before the first screen draws its text:
 * canvas text does not redraw when a font arrives later. A slow or blocked load falls back to a serif.
 */
async function loadFonts() {
  try {
    const face = new FontFace('Cinzel', `url(${cinzelUrl}) format("woff2")`, { weight: '700' });
    (document.fonts as unknown as { add(f: FontFace): void }).add(face);
    await Promise.race([face.load(), new Promise((r) => setTimeout(r, 1500))]);
  } catch { /* keep the fallback serif */ }
}

void loadFonts().then(() => {
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    backgroundColor: C.bg,
    // With 3D fights the arena is drawn on its own canvas under this one, so this canvas must be see-through
    // (the page behind it is the same colour as backgroundColor, so every other screen looks the same).
    transparent: arena3dEnabled(),
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH, width: W, height: H },
    resolution: Math.min(window.devicePixelRatio || 1, 2),
    // The lab for Searra's arrival prototypes opens instead of the menu when asked for (scenes/SearraLabScene.ts).
    scene: [...(SEARRA_LAB ? [SearraLabScene] : []), MenuScene, ShopScene, RecipesScene, IndexScene, BattleScene, EndScene, CosmeticsScene, DailyScene, OutfitsScene, SeasonScene, ...(SEARRA_LAB ? [] : [SearraLabScene])],
    // Two touches are tracked so a second-finger tap can rotate a dragged item; ui/singleTouch.ts
    // keeps the second finger away from everything else (one interaction at a time).
    input: { activePointers: 2 },
    // Right-click rotates a dragged item on PC (ui/singleTouch.ts), so no browser menu over the game.
    disableContextMenu: true,
    // Capped (and paused on still screens) to keep phones cool; see ui/frameRate.ts.
    fps: { limit: 30 },
  } as Phaser.Types.Core.GameConfig);
  installFrameRate(game);
  installRightClickRotate(game);

  // Placeholder item art (SVG -> textures); items show their emoji until it is ready.
  loadItemArt(game);
  // Placeholder champion portraits, same approach.
  loadChampionArt(game);
  // Arena floors, same approach.
  loadArenaArt(game);

  // Dev builds only: lets scripts/power.mjs drive scenes and read the loop state.
  if (import.meta.env.DEV) (window as unknown as { __game: Phaser.Game }).__game = game;
});
