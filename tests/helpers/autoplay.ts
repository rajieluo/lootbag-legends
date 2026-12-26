import { ITEM_BY_ID, getDef } from '../../src/data';
import { recipeFor, type Rot } from '../../src/game/grid';
import { applyResult, buy, buyTo, combineOnto, fight, isOver, move, reroll, rotate, sell, takeUpgrade, toggleLock, updateRun, type RunState } from '../../src/game/run';
import { needsUpgradePick, upgradeChoices } from '../../src/game/upgrades';
import { Rng } from '../../src/sim/rng';

/** Every kind of move, picked at random: most are refused by the game, the ones that work end up in the run's log. */
export function randomMoves(run: RunState, rng: Rng, n: number) {
  const pick = <T>(l: T[]): T | undefined => l[Math.floor(rng.next() * l.length)];
  const int = (k: number) => Math.floor(rng.next() * k);
  const spot = () => ({ where: 'board' as const, x: int(9), y: int(7), rot: int(4) as Rot });
  for (let i = 0; i < n; i++) {
    const pieces = [...run.board.items, ...run.board.bags, ...run.bench];
    const p = pick(pieces);
    switch (int(9)) {
      case 0: case 1: case 2: buy(run, int(run.shop.length)); break;
      case 3: buyTo(run, int(run.shop.length), rng.next() < 0.3 ? { where: 'bench', ...(rng.next() < 0.5 ? { rot: int(4) as Rot } : {}) } : p && rng.next() < 0.3 ? { combine: p.uid } : spot()); break;
      case 4: if (p) move(run, p.uid, rng.next() < 0.15 ? { where: 'bench' } : spot()); break;
      case 5: if (p) rotate(run, p.uid); break;
      case 6: if (rng.next() < 0.3) reroll(run); else toggleLock(run, int(run.shop.length)); break;
      case 7: if (p && rng.next() < 0.2) sell(run, p.uid); break;
      case 8: for (const a of pieces) for (const b of pieces) if (a !== b && ITEM_BY_ID[a.defId] && recipeFor(a.defId, b.defId) && getDef(b.defId).kind === 'item') { combineOnto(run, a.uid, b.uid); i = n; return; }
    }
  }
}

/** Plays a whole run (or `rounds` of it), saving and reloading it the way the game does. */
export function autoplay(run: RunState, seed: number, opts: { rounds?: number; moves?: number; ghosts?: boolean } = {}): RunState {
  const rng = new Rng(seed);
  for (let r = 0; r < (opts.rounds ?? 99) && !isOver(run); r++) {
    randomMoves(run, rng, opts.moves ?? 40);
    if (needsUpgradePick(run.championId, run.round, run.board)) takeUpgrade(run, upgradeChoices(run.board)[0]);
    // Closed during a fight: the saved run is from before it, or from its start.
    if (rng.next() < 0.1) { const saved = JSON.stringify(run); fight(run, opts.ghosts ?? true); if (rng.next() < 0.5) run = updateRun(JSON.parse(saved)); else run = updateRun(JSON.parse(JSON.stringify(run))); }
    applyResult(run, fight(run, opts.ghosts ?? true));
    if (rng.next() < 0.5) run = updateRun(JSON.parse(JSON.stringify(run)));
  }
  return run;
}
