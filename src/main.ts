import Phaser from 'phaser';
import { MenuScene } from './scenes/MenuScene';
import { ShopScene } from './scenes/ShopScene';
import { RecipesScene } from './scenes/RecipesScene';
import { IndexScene } from './scenes/IndexScene';
import { BattleScene } from './scenes/BattleScene';
import { EndScene } from './scenes/EndScene';
import { C, H, W } from './ui/theme';
import { initGhostStore } from './game/ghostStore';
import { loadItemArt } from './ui/artTextures';
import { loadChampionArt } from './ui/championView';
import { loadArenaArt } from './ui/arenaView';
import { installFrameRate } from './ui/frameRate';
import { installRightClickRotate, installSingleTouch } from './ui/singleTouch';

installSingleTouch();

// Load other players' recorded runs (async PvP) in the background; bots fill in until then.
void initGhostStore();

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: C.bg,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH, width: W, height: H },
  resolution: Math.min(window.devicePixelRatio || 1, 2),
  scene: [MenuScene, ShopScene, RecipesScene, IndexScene, BattleScene, EndScene],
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
// Arena floor, same approach (only when one is chosen).
loadArenaArt(game);

// Dev builds only: lets scripts/power.mjs drive scenes and read the loop state.
if (import.meta.env.DEV) (window as unknown as { __game: Phaser.Game }).__game = game;
