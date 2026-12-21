// Dev page: one 3D fight without the rest of the game, for screenshots and tuning (scripts/arena3d-shot.mjs).
//   /dev/arena3d.html?a=brakka&b=lyra&round=6&seed=7&arena=ArenaSands&t=4.2
// With t the fight is held at that moment (step it from the console with __a3.step); without it, it plays.
import { simulate } from '../src/sim/combat';
import { botBoard } from '../src/game/bot';
import { Arena3D } from '../src/arena3d/arena3d';
import { ARENAS } from '../src/arena3d/stage';
import { dressOpts, arenaById } from '../src/arena3d/looks';

const q = new URLSearchParams(location.search);
const champs: [string, string] = [q.get('a') ?? 'brakka', q.get('b') ?? 'lyra'];
const round = Number(q.get('round') ?? 6);
const seed = Number(q.get('seed') ?? 7);
const W = 720, H = 1280;
const input = (i: 0 | 1) => ({ name: `P${i}`, championId: champs[i], round, board: botBoard(round, seed * 31 + i * 17 + 1, undefined, champs[i]).board });
const result = simulate(input(0), input(1), seed);

const host = document.getElementById('game')!;
const canvas = document.createElement('canvas');
canvas.width = W;
canvas.height = H;
const fit = () => {
  const s = Math.min(innerWidth / W, innerHeight / H);
  canvas.style.width = `${W * s}px`;
  canvas.style.height = `${H * s}px`;
  canvas.style.marginLeft = `${(innerWidth - W * s) / 2}px`;
  canvas.style.marginTop = `${(innerHeight - H * s) / 2}px`;
};
fit();
addEventListener('resize', fit);
host.appendChild(canvas);

const arenaName = q.get('arena');
const worn = (side: 0 | 1) => (q.get(side === 0 ? 'wa' : 'wb') ?? '').split(',').filter(Boolean);
const f0 = await dressOpts(champs[0], worn(0));
const f1 = await dressOpts(champs[1], worn(1));
const a3 = await Arena3D.create({
  canvas, size: { w: W, h: H }, rect: { x: 0, y: 218, w: W, h: 704 }, champions: champs, result, seed,
  arena: arenaName ? arenaById(arenaName) ?? ARENAS.find((a) => a.model === arenaName) : undefined,
  fighters: [f0, f1],
});
let t = Number(q.get('t') ?? -1);
const hold = t >= 0;
let last = performance.now();
const api = {
  a3, result,
  /** Play forward from `from` to `to` in fixed steps and stop there. */
  step(to: number, from = Math.max(0, to - 1.2), ms = 1000 / 60) {
    for (let x = from; x < to; x += ms / 1000) a3.frame(x, ms);
    a3.frame(to, ms);
    return a3.stats;
  },
};
(window as unknown as { __a3: typeof api }).__a3 = api;
if (hold) api.step(t, 0);
else {
  t = 0;
  const loop = (now: number) => {
    const dt = Math.min(100, now - last);
    last = now;
    t += dt / 1000;
    if (t > result.duration + 3) t = 0;
    a3.frame(t, dt);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
(window as unknown as { __ready: boolean }).__ready = true;
