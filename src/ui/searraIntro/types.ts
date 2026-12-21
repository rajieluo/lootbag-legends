/**
 * Searra's arrival, prototypes (Roger, Dec 21): several takes on the entry animation and the page that follows it,
 * shown side by side in the lab (scenes/SearraLabScene.ts, `?searra-lab`) so one can be picked. Like Doom's arrival
 * (EndScene.doomArrives), each plays over the results of the run that just ended and ends on a page with one way on:
 * her fight.
 */
import type Phaser from 'phaser';

export interface IntroCtx {
  scene: Phaser.Scene;
  /** Draw at this depth and above (the results screen is below it). */
  depth: number;
  /** Everything the variant creates goes in here (or is destroyed by the variant itself), so the lab can clear it. */
  layer: Phaser.GameObjects.Container;
  /** The player pressed the page's button ("Face Searra"). In the lab this goes back to the picker. */
  onFight(): void;
}

export interface IntroVariant {
  /** Short name for the picker, e.g. "Hearth goes out". */
  name: string;
  /** One line on what happens. */
  blurb: string;
  play(ctx: IntroCtx): void;
}
