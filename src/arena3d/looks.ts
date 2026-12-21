import type { Arena3D } from './arena3d';
import type { FighterOpts } from './fighter';
import type { ArenaDef, Stage } from './stage';

/** Arena cosmetics by id. */
const ARENA: Record<string, ArenaDef> = {
  forge: { model: 'ArenaForge', ground: 0x1b181e },
  frost: { model: 'ArenaFrost', ground: 0xe3eef6 },
  hall: { model: 'ArenaHall', ground: 0x2f2b38 },
};

export const arenaById = (id: string | undefined): ArenaDef | undefined => (id ? ARENA[id] : undefined);

/** What a fighter needs to wear the given gear (ids from data/gear.ts). */
export async function dressOpts(_championId: string, _worn: string[]): Promise<Partial<FighterOpts>> {
  return {};
}

export interface FightLooks {
  arena?: ArenaDef;
  fighters: [Partial<FighterOpts>, Partial<FighterOpts>];
  onStage?: (a: Arena3D, stage: Stage) => void;
}

/** Everything cosmetic about a fight: the arena, and what each fighter wears. */
export async function fightLooks(_champions: [string, string], _seed: number | undefined, _cosmetics: boolean): Promise<FightLooks> {
  return { fighters: [{}, {}] };
}
