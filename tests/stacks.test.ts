import { describe, expect, it } from 'vitest';
import { ITEMS, ITEM_BY_ID, RECIPES, canStack, comboFor, copiesOf, craftCost, priceOf, sellValue } from '../src/data';
import { computeStats } from '../src/sim/combat';
import { BENCH_SIZE, buyTo, combineOnto, fight, applyResult, newRun, type RunState } from '../src/game/run';
import { restoreBoard } from '../src/game/ghosts';
import { cellsOf, type Board } from '../src/game/grid';
import { botBoard } from '../src/game/bot';
import { decodeBoard, encodeBoard } from '../src/game/shareRun';
import { planFor } from '../src/game/target';

const make = (stacking?: number): RunState => {
  const run = newRun(7, 'brakka', { stacking });
  run.board.items = [];
  run.bench = [];
  return run;
};
let uid = 500;
const bench = (run: RunState, ...ids: string[]) => ids.map((defId) => { run.bench.push({ uid: ++uid, defId, rot: 0 }); return uid; });
const onBench = (run: RunState) => run.bench.map((b) => b.defId).sort();

describe('stacking (experiment)', () => {
  it('is off in normal runs', () => {
    const run = make();
    const [a, b] = bench(run, 'wooden_sword', 'wooden_sword');
    expect(combineOnto(run, a, b).ok).toBe(false);
    expect(run.test).toBeUndefined();
  });

  it('merges two of the same item into one 1.5x item in the same space', () => {
    const run = make(2);
    const [a, b] = bench(run, 'wooden_sword', 'wooden_sword');
    expect(combineOnto(run, a, b)).toMatchObject({ ok: true, result: 'wooden_sword@2' });
    expect(onBench(run)).toEqual(['wooden_sword@2']);
    expect(ITEM_BY_ID['wooden_sword@2'].stats!.ad).toBe(12);
    expect(ITEM_BY_ID['wooden_sword@2'].desc).toBe('+12 AD.');
    const at = (defId: string) => cellsOf({ defId, x: 0, y: 0, rot: 1 });
    expect(at('boundless_edge@2')).toEqual(at('boundless_edge'));
  });

  it('a stacked and a plain part make a plain item and refund one copy', () => {
    const run = make(2);
    const [a, b] = bench(run, 'wooden_sword@2', 'quill_dagger');
    expect(combineOnto(run, a, b)).toMatchObject({ ok: true, result: 'twinquiver', refund: ['wooden_sword'] });
    expect(onBench(run)).toEqual(['twinquiver', 'wooden_sword']);
    // Either way round.
    const other = make(2);
    const [c, d] = bench(other, 'quill_dagger', 'wooden_sword@2');
    combineOnto(other, c, d);
    expect(onBench(other)).toEqual(['twinquiver', 'wooden_sword']);
  });

  it('two stacked parts make a stacked item, and a stack does not stack again by default', () => {
    for (const r of RECIPES) expect(comboFor(`${r.a}@2`, `${r.b}@2`, 2)).toEqual({ result: `${r.result}@2`, refund: [] });
    expect(comboFor('wooden_sword@2', 'wooden_sword@2', 2)).toBeNull();
    expect(comboFor('wooden_sword@2', 'wooden_sword', 2)).toBeNull();
    expect(comboFor('wooden_sword@2', 'wooden_sword@2', 4)?.result).toBe('wooden_sword@4');
    expect(comboFor('wooden_sword@4', 'quill_dagger', 4)?.refund).toEqual(['wooden_sword', 'wooden_sword@2']);
  });

  it('never loses the spare copy: with no room for it the combine is refused and nothing changes', () => {
    const run = make(2);
    // Backpack with exactly the 2x2 the result needs, and storage full.
    run.board.bags = [{ uid: ++uid, defId: 'pouch', x: 0, y: 0, rot: 0 }, { uid: ++uid, defId: 'pouch', x: 0, y: 1, rot: 0 }];
    run.board.items.push({ uid: ++uid, defId: 'iron_plate@2', x: 0, y: 0, rot: 0 });
    const target = uid;
    run.shop[0] = { defId: 'warded_bracer', locked: false };
    run.gold = 50;
    bench(run, ...Array(BENCH_SIZE).fill('iron_plate'));
    const before = structuredClone(run);
    expect(buyTo(run, 0, { combine: target })).toMatchObject({ ok: false, reason: 'No room for the spare copy' });
    expect(run).toEqual(before);
  });

  it('buying onto a twin stacks it', () => {
    const run = make(2);
    const [a] = bench(run, 'iron_plate');
    run.shop[0] = { defId: 'iron_plate', locked: false };
    run.gold = 50;
    expect(buyTo(run, 0, { combine: a })).toMatchObject({ ok: true, result: 'iron_plate@2' });
    expect(run.gold).toBe(50 - priceOf('iron_plate'));
  });

  it('every stackable item gets stronger, its text says so, and it is worth its copies', () => {
    for (const d of ITEMS) {
      const s = ITEM_BY_ID[`${d.id}@2`];
      if (!canStack(d)) { expect(s, d.id).toBeUndefined(); continue; }
      expect(s.desc, d.id).not.toBe(d.desc);
      expect(s.desc).not.toMatch(/~|NaN|undefined/);
      for (const [k, v] of Object.entries(d.stats ?? {})) expect((s.stats as Record<string, number>)[k], `${d.id} ${k}`).toBeGreaterThan(v as number);
      expect(sellValue(s.id)).toBe(2 * sellValue(d.id));
      expect(craftCost(s.id)).toBe(2 * Math.min(priceOf(d.id), craftCost(d.id) ?? Infinity));
    }
  });

  it('of a Unique item the biggest stack counts', () => {
    const board = (...ids: string[]): Board => ({ bags: [], items: ids.map((defId, i) => ({ uid: i + 1, defId, x: i * 4, y: 0, rot: 0 })) });
    const ap = (...ids: string[]) => computeStats('lyra', 1, board(...ids)).ap;
    expect(ap('wizards_overhat', 'wizards_overhat@2')).toBe(ap('wizards_overhat@2'));
    expect(ap('wizards_overhat@2')).toBeGreaterThan(ap('wizards_overhat'));
  });

  it('stacks never reach other players, but a test run can be fought and shared', () => {
    const run = make(2);
    run.board.items.push({ uid: ++uid, defId: 'wooden_sword@2', x: 2, y: 1, rot: 0 });
    expect(run.test).toBe(true);
    const f = fight(run, false);
    applyResult(run, f, false);
    expect(restoreBoard(run.board).dropped).toHaveLength(1);
    expect(decodeBoard(encodeBoard(run.board))!.items[0].defId).toBe('wooden_sword@2');
  });

  it('a stack covers as many target parts as it has copies', () => {
    expect(planFor('twinquiver', [{ uid: 1, defId: 'wooden_sword@2' }]).missing).toEqual(['quill_dagger']);
  });

  it('bots stack only when asked to', () => {
    const has = (stacking?: number) => Array.from({ length: 12 }, (_, i) => botBoard(14, i, 1, 'wren', 'opportunistic', stacking).board.items).flat().some((i) => copiesOf(i.defId) > 1);
    expect(has()).toBe(false);
    expect(has(2)).toBe(true);
  });
});
