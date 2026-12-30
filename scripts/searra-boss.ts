// Searra's arrival builds against bots, beside Doom's: `N=40 npx vite-node scripts/searra-boss.ts` (ROUNDS=9,11,13).
// Each cell is how often the PLAYER's bot board beats the boss at that tier.
import { simulate } from '../src/sim/combat';
import { botBoard } from '../src/game/bot';
import { doomBoard } from '../src/game/doomEvent';
import { searraBoard } from '../src/game/searraEvent';
const N = +(process.env.N ?? 40);
const ROUNDS = (process.env.ROUNDS ?? '7,9,11,13').split(',').map(Number);
const foes = ['brakka', 'lyra', 'pebble', 'wren', 'kesh', 'fizzwick', 'varro', 'hektor'];
for (const [boss, make] of [['searra', searraBoard], ['hektor', doomBoard]] as const) {
  for (const tier of [4, 5, 6] as const) {
    const row: string[] = [];
    for (const round of ROUNDS) {
      let w = 0, n = 0;
      for (const foe of foes) for (let i = 0; i < N; i++) {
        const P = botBoard(round, i * 13 + 5, undefined, foe, i % 3 ? 'focused' : 'opportunistic').board;
        const r = simulate({ name: 'You', championId: foe, round, board: P }, { name: 'Boss', championId: boss, round, board: make(tier) }, i);
        if (r.winner === 0) w++;
        n++;
      }
      row.push(`r${round} ${Math.round((100 * w) / n)}%`);
    }
    console.log(`${boss} tier ${tier}: player wins ${row.join('  ')}`);
  }
}
