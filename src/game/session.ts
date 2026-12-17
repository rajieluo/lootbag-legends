import type { BattleSetup, RunState } from './run';

/**
 * The run in progress, shared between scenes.
 * `duo`: a Duo Gauntlet round's fights (split rounds play two back to back); `index` is the one on screen.
 */
export const session: { run: RunState | null; battle: BattleSetup | null; duo?: { setups: BattleSetup[]; index: number } | null } = { run: null, battle: null, duo: null };
