import Phaser from 'phaser';

/**
 * One interaction at a time (Roger, Dec 1).
 *
 * The first finger down owns the input. Any finger that lands while another one is already down is a
 * "second touch": it never reaches buttons, items, drags or scene pointer handlers, so it can't start a
 * second drag or tap anything. If it is a quick tap, the scene gets a `secondarytap` event instead
 * (the shop uses it to rotate the item being dragged). Each touch is classified when it goes down and
 * keeps that role until it lifts, so nothing stays stuck if the first finger lifts first.
 */

/** Max movement (px) and duration (ms) for a second touch to count as a tap. */
const TAP_MOVE = 14;
const TAP_MS = 450;

export const SECONDARY_TAP = 'secondarytap';

type Tagged = Phaser.Input.Pointer & { _secDown?: number; _sec?: boolean };

function isSecondary(p: Tagged, all: Phaser.Input.Pointer[]): boolean {
  if (p._secDown !== p.downTime) {
    p._secDown = p.downTime;
    p._sec = all.some((o) => o !== p && o.isDown && o.downTime <= p.downTime);
  }
  return !!p._sec;
}

export function installSingleTouch() {
  const proto = Phaser.Input.InputPlugin.prototype as unknown as {
    update(this: Phaser.Input.InputPlugin, type: number, pointers: Phaser.Input.Pointer[]): boolean;
  };
  const update = proto.update;
  proto.update = function (type, pointers) {
    const all = this.manager.pointers;
    const primary: Phaser.Input.Pointer[] = [];
    for (const p of pointers) {
      if (!isSecondary(p as Tagged, all)) {
        primary.push(p);
        continue;
      }
      const up = type === Phaser.Input.TOUCH_END || type === Phaser.Input.MOUSE_UP;
      if (up && this.isActive() && p.getDistance() <= TAP_MOVE && p.upTime - p.downTime <= TAP_MS) this.emit(SECONDARY_TAP, p);
    }
    return primary.length ? update.call(this, type, primary) : false;
  };
}

/**
 * PC: right-clicking while the left button holds a drag acts like the second-finger tap, so it rotates
 * the dragged item (Roger, Dec 7). The right press is caught on window in the capture phase and never
 * reaches Phaser, so it can't touch the drag or click anything under the cursor. A right-click without
 * a drag goes through as before. The browser's context menu is off over the game (disableContextMenu).
 */
export function installRightClickRotate(game: Phaser.Game) {
  let swallowUp = false;
  window.addEventListener('mousedown', (e) => {
    if (e.button !== 2) return;
    const mouse = game.input?.mousePointer;
    if (!mouse?.primaryDown) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    swallowUp = true;
    for (const scene of game.scene.getScenes(true)) if (scene.input.isActive()) scene.input.emit(SECONDARY_TAP, mouse);
  }, true);
  window.addEventListener('mouseup', (e) => {
    if (e.button !== 2 || !swallowUp) return;
    swallowUp = false;
    e.preventDefault();
    e.stopImmediatePropagation();
    // If the left button was let go first, Phaser still thinks a button is held: clear it here.
    const mouse = game.input?.mousePointer;
    if (mouse && e.buttons === 0) {
      mouse.buttons = 0;
      mouse.isDown = false;
    }
  }, true);
}
