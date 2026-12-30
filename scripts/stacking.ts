/**
 * Balance of stacking (src/data/stacks.ts, experiment): `npx vite-node scripts/stacking.ts`.
 *   MODE=bots   bots that stack against bots that don't, same champion and gold, by round and stack power
 *   MODE=slot   one item of a full board: what a stack is worth next to one copy, and next to a second copy in its own space
 *   MODE=champs per champion, stacking bot against plain bots of every champion, next to a plain bot doing the same
 * POWERS=1.25,1.5  ROUNDS=6,9  N=fights per cell  SHARD=0/4 (run shards side by side and add up the JSON lines)
 */
import { simulate } from '../src/sim/combat';
import { botBoard, type BotPersona } from '../src/game/bot';
import { ITEM_BY_ID, CHAMPION_LIST, buildStacks, canStack, copiesOf, isReleased, stackId } from '../src/data';
import { BOARD_H, BOARD_W, canPlaceBag, findSpot, type Board } from '../src/game/grid';

const list = (v: string | undefined, d: string) => (v ?? d).split(',').map(Number);
const POWERS = list(process.env.POWERS, '1.25,1.4,1.5,1.6,1.75,2');
const ROUNDS = list(process.env.ROUNDS, '3,6,9,12,14');
const N = +(process.env.N ?? 200);
const [shard, shards] = (process.env.SHARD ?? '0/1').split('/').map(Number);
const MODE = process.env.MODE ?? 'bots';
const champs = CHAMPION_LIST.filter((c) => isReleased(c.id)).map((c) => c.id);
const out = (o: object) => console.log(JSON.stringify(o));
const fight = (a: string, A: Board, b: string, B: Board, round: number, seed: number) => {
  // Each side starts on the left half the time.
  const f = (championId: string, board: Board) => ({ name: championId, championId, round, board });
  const r = seed % 2 ? simulate(f(b, B), f(a, A), seed) : simulate(f(a, A), f(b, B), seed);
  return { won: (r.winner === 0) !== !!(seed % 2), s: r.duration };
};
const persona = (i: number): BotPersona => (i % 2 ? 'opportunistic' : 'focused');
/** A player's full income, like the strongest real boards. */
const bot = (c: string, round: number, seed: number, stacking: number) => botBoard(round, seed, 1, c, persona(seed), stacking).board;

/** Boards are built once, at the shipped power; only the fights are run again for each power. */
const tally: Record<string, Record<string, number>> = {};
const add = (key: object, v: Record<string, number>) => {
  const t = (tally[JSON.stringify(key)] ??= {});
  for (const [k, x] of Object.entries(v)) t[k] = (t[k] ?? 0) + x;
};
const atPowers = (f: (power: number) => void) => { for (const p of POWERS) { buildStacks(p); f(p); } buildStacks(); };

for (const round of ROUNDS) {
  if (MODE === 'bots') {
    for (const c of champs) for (let i = shard; i < N; i += shards) {
      const S = bot(c, round, i * 7 + 1, 2), P = bot(c, round, i * 13 + 5, 1), Q = bot(c, round, i * 7 + 1, 1);
      const plain = fight(c, Q, c, P, round, i);
      const stacks = S.items.filter((x) => copiesOf(x.defId) > 1).length;
      atPowers((power) => {
        const r = fight(c, S, c, P, round, i);
        add({ round, power }, { w: +r.won, base: +plain.won, n: 1, stacks, dur: r.s, durPlain: plain.s });
      });
    }
  } else if (MODE === 'champs') {
    for (const c of champs) for (let i = shard; i < N; i += shards) {
      const foe = champs[(i / shards | 0) % champs.length];
      const F = bot(foe, round, i * 13 + 5, 1), S = bot(c, round, i * 7 + 1, 2);
      const base = +fight(c, bot(c, round, i * 7 + 1, 1), foe, F, round, i).won;
      atPowers((power) => add({ round, power, c }, { w: +fight(c, S, foe, F, round, i).won, base, n: 1 }));
    }
  } else {
    // A plain board against another plain board of the round: stack one item, or all of them.
    const stacked = (A: Board, only?: Board['items'][0]): Board => ({
      ...A, items: A.items.map((x) => ((!only || x === only) && canStack(ITEM_BY_ID[x.defId]) ? { ...x, defId: stackId(x.defId, 2) } : x)),
    });
    for (let i = shard; i < N; i += shards) {
      const c = champs[i % champs.length], foe = champs[(i * 5 + 3) % champs.length];
      const A = bot(c, round, i * 7 + 1, 1), F = bot(foe, round, i * 13 + 5, 1);
      const one = +fight(c, A, foe, F, round, i).won;
      const all = stacked(A);
      atPowers((power) => add({ round, power, tier: 'All' }, { one, stack: +fight(c, all, foe, F, round, i).won, n: 1 }));
      for (const tier of ['Common', 'Rare', 'Epic']) {
        const pick = A.items.find((x) => ITEM_BY_ID[x.defId].rarity === tier && canStack(ITEM_BY_ID[x.defId]) && !ITEM_BY_ID[x.defId].tags.some((t) => t === 'Potion' || t === 'Food'));
        if (!pick) continue;
        const S = stacked(A, pick);
        // A second copy on extra room of its own: as if the bag were bigger.
        const T: Board = { ...A, bags: [...A.bags], items: [...A.items] };
        let uid = 9000;
        for (let y = 0; y < BOARD_H; y++) for (let x = 0; x < BOARD_W; x++) {
          const b = { uid: uid++, defId: 'pouch', x, y, rot: 0 as const };
          if (canPlaceBag(T, b)) T.bags.push(b);
        }
        const spot = findSpot(T, pick.defId);
        if (!spot) continue;
        T.items.push({ ...spot, uid: 9999 });
        const two = +fight(c, T, foe, F, round, i).won;
        atPowers((power) => add({ round, power, tier }, { one, two, stack: +fight(c, S, foe, F, round, i).won, n: 1 }));
      }
    }
  }
}
for (const [k, v] of Object.entries(tally)) out({ ...JSON.parse(k), ...v });
