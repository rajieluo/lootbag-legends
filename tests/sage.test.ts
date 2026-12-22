import { describe, expect, it } from 'vitest';
import { simulate, staffSweepHits, tangentRod, weaponEnd, weaponHits, type BattleEvent } from '../src/sim/combat';
import { CHAMPIONS } from '../src/data';
import type { Board, Placed } from '../src/game/grid';

const board = (champ: string, extra: string[] = []): Board => ({
  bags: [],
  items: [...CHAMPIONS[champ].starter, ...extra].map((d, i): Placed => ({ uid: i + 1, defId: d, x: i * 4, y: 20, rot: 0 })),
});
const fighter = (champ: string, round = 5) => ({ name: champ, championId: champ, round, board: board(champ) });
const fights = (foe: string, n = 12) => Array.from({ length: n }, (_, i) => simulate(fighter('sage'), fighter(foe), i + 1));
const of = <K extends BattleEvent['kind']>(evs: BattleEvent[], kind: K) => evs.filter((e): e is Extract<BattleEvent, { kind: K }> => e.kind === kind);

describe('the Great Sage', () => {
  it('his staff hits with both ends', () => {
    const me = { x: 0, y: 0, radius: 30 }, foe = { x: -100, y: 0, radius: 30 };
    // A quarter turn from straight up: only the far end crosses an enemy on the left.
    expect(staffSweepHits(me, foe, Math.PI / 2 - 0.2, Math.PI / 2 + 0.2, 100, 1)).toBe(false);
    expect(staffSweepHits(me, foe, -Math.PI / 2 - 0.2, -Math.PI / 2 + 0.2, 100, 2)).toBe(false);
    expect(staffSweepHits(me, foe, -0.2, 0.2, 100, 2)).toBe(true);
  });

  it('Hair Clone drops clones (at most 2 at a time) that spin their own staffs', () => {
    let staffHits = 0;
    for (const r of fights('brakka')) {
      const ev = r.events;
      staffHits += of(ev, 'hit').filter((e) => e.side === 0 && e.skill === 'Clone Staff').length;
      for (const s of r.snapshots) expect((s.clones ?? []).filter((c) => c[3] === 0 && c[7] === 0).length).toBeLessThanOrEqual(2);
      for (const c of of(ev, 'clone').filter((e) => !e.temp)) expect(c.side).toBe(0);
    }
    expect(staffHits).toBeGreaterThan(0);
  });

  it('one enemy bump, shot or ability pops a Hair Clone; spinning weapons pass through (Roger, Dec 22)', () => {
    let popped = 0;
    for (const foe of ['wren', 'lyra', 'kesh']) {
      for (const r of fights(foe)) {
        const temps = new Set(of(r.events, 'clone').filter((c) => c.temp).map((c) => c.id));
        // Clones have no HP pool any more: nothing chips them, they just pop.
        expect(of(r.events, 'cloneHit').length).toBe(0);
        popped += of(r.events, 'cloneGone').filter((g) => g.broke && !temps.has(g.id)).length;
      }
    }
    expect(popped).toBeGreaterThan(0);
  });

  it('Seventy-Two Changes: each clone the enemy bumps into gives +10% attack speed for the rest of the fight (Roger, Dec 22)', () => {
    let seen = 0;
    for (const foe of ['brakka', 'kesh', 'pebble']) for (const r of fights(foe, 20)) {
      const buffs = of(r.events, 'buff').filter((b) => b.side === 0);
      // Stacks only go up, 10% at a time, and each comes with a clone going at that moment.
      buffs.forEach((b, i) => {
        expect(b.as).toBeCloseTo(0.1 * (i + 1));
        expect(of(r.events, 'cloneGone').some((g) => g.t === b.t && g.side === 0)).toBe(true);
      });
      seen += buffs.length;
    }
    expect(seen).toBeGreaterThan(0);
  });

  it('Ruyi Thrust: clones near the enemy thrust too, 40% for the nearest and half as much for each extra one', () => {
    let echoes = 0;
    for (const r of fights('pebble', 20)) {
      for (const main of of(r.events, 'hit').filter((m) => m.side === 0 && m.skill === 'Ruyi Thrust')) {
        // The nearest clone thrusts for 40%, each extra one for half the one before (Roger, Dec 22).
        const echo = of(r.events, 'hit').filter((h) => h.t === main.t && h.side === 0 && h.skill === 'Clone Thrust');
        echo.forEach((h, i) => expect(Math.abs(h.amount - Math.round(main.amount * 0.4 * 0.5 ** i))).toBeLessThanOrEqual(1));
        echoes += echo.length;
      }
    }
    expect(echoes).toBeGreaterThan(0);
  });

  it('Thousand Hairs: 4 clones ring the enemy, all thrust, and fade within 5s', () => {
    let ults = 0;
    for (const r of fights('brakka')) {
      for (const u of of(r.events, 'ult').filter((e) => e.side === 0)) {
        ults++;
        const temps = of(r.events, 'clone').filter((c) => c.t === u.t && c.temp);
        expect(temps).toHaveLength(4);
        const hits = of(r.events, 'hit').filter((h) => h.t === u.t && h.skill === 'Thousand Hairs');
        expect(hits.length).toBeGreaterThan(0);
        for (const c of temps) {
          const gone = of(r.events, 'cloneGone').find((g) => g.id === c.id);
          // Faded at 5s (Roger, Dec 22: was 3s), or vanished sooner when the enemy touched it.
          if (gone && !gone.broke) expect(gone.t - c.t).toBeLessThanOrEqual(5.05);
        }
      }
    }
    expect(ults).toBeGreaterThan(0);
  });
});

describe('the Great Sage: tangent staff and breakable Thousand Hairs (Roger, Dec 22)', () => {
  it('the staff lies against his side and touches enemies with either end', () => {
    const me = { x: 300, y: 300, radius: 32 };
    // Angle 0: the rod meets the body at its right edge and runs up and down from there.
    const [x0, y0, x1, y1] = tangentRod(me, 0, 110);
    expect([x0, x1]).toEqual([332, 332]);
    expect(Math.abs(y1 - y0)).toBeCloseTo(220);
    const orbit = { length: 110, ends: 2, tangent: true };
    expect(weaponHits(me, { x: 340, y: 200, radius: 20 }, 0, 0, orbit)).toBe(true); // near the front end
    expect(weaponHits(me, { x: 340, y: 400, radius: 20 }, 0, 0, orbit)).toBe(true); // near the back end
    expect(weaponHits(me, { x: 200, y: 300, radius: 20 }, 0, 0, orbit)).toBe(false); // on the far side
    // Each end keeps its own hit timer, so the back end isn't blocked right after a front-end hit.
    expect(weaponEnd(me, { x: 340, y: 200 }, 0, orbit)).not.toBe(weaponEnd(me, { x: 340, y: 400 }, 0, orbit));
  });

  it('a Thousand Hairs clone vanishes when touched and never heals him', () => {
    let vanished = 0;
    for (const r of fights('brakka', 20)) {
      const temps = new Set(of(r.events, 'clone').filter((c) => c.temp).map((c) => c.id));
      const gone = of(r.events, 'cloneGone');
      for (const g of gone.filter((e) => temps.has(e.id))) {
        expect(g.broke).toBe(false);
        const born = of(r.events, 'clone').find((c) => c.id === g.id)!;
        if (g.t - born.t < 4.9) vanished++;
      }
      // Every Seventy-Two Changes stack comes from a clone the enemy touched at that moment.
      for (const b of of(r.events, 'buff').filter((e) => e.side === 0)) {
        expect(gone.some((g) => g.t === b.t)).toBe(true);
      }
    }
    expect(vanished).toBeGreaterThan(0);
  });

  it('Golden Circlet: Thousand Hairs clones stay until popped, and he holds up to 5 clones', () => {
    let lasted = 0;
    for (let i = 0; i < 12; i++) {
      const me = { name: 'sage', championId: 'sage', round: 10, board: board('sage', ['golden_circlet']) };
      const r = simulate(me, fighter('lyra', 10), i + 1);
      for (const s of r.snapshots) expect((s.clones ?? []).filter((c) => c[3] === 0).length).toBeLessThanOrEqual(5);
      const born = new Map(of(r.events, 'clone').filter((c) => c.temp).map((c) => [c.id, c.t]));
      for (const g of of(r.events, 'cloneGone')) if (born.has(g.id) && g.t - born.get(g.id)! > 5.2) lasted++;
      // Golden Circlet: every clone gives its attack speed stack the moment it appears.
      for (const c of of(r.events, 'clone').filter((e) => e.side === 0)) expect(of(r.events, 'buff').some((b) => b.side === 0 && b.t === c.t)).toBe(true);
    }
    expect(lasted).toBeGreaterThan(0);
  });
});
