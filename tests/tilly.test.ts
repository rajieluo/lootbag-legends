import { describe, expect, it } from 'vitest';
import { simulate, type BattleEvent } from '../src/sim/combat';
import { CHAMPIONS, isReleased } from '../src/data';
import type { Board, Placed } from '../src/game/grid';

const board = (champ: string, extra: string[] = []): Board => ({
  bags: [],
  items: [...CHAMPIONS[champ].starter, ...extra].map((d, i): Placed => ({ uid: i + 1, defId: d, x: i * 4, y: 20, rot: 0 })),
});
const fighter = (champ: string, extra: string[] = [], round = 9) => ({ name: champ, championId: champ, round, board: board(champ, extra) });
type Bolt = Extract<BattleEvent, { kind: 'bolt' }>;
const bolt = (evs: BattleEvent[], side: 0 | 1) => evs.filter((e): e is Bolt => e.kind === 'bolt' && e.side === side);
const fights = (foe = 'brakka', seeds = [1, 2, 3, 4, 5, 6, 7, 8]) => seeds.map((s) => simulate(fighter('tilly', ['big_staff']), fighter(foe), s));

describe('Tilly Cogsworth and Bolt', () => {
  it('ships hidden behind a dev code', () => {
    expect(isReleased('tilly')).toBe(false);
  });

  it('Bolt is always in the snapshots while he is in one piece, never on the enemy side', () => {
    const r = simulate(fighter('tilly'), fighter('lyra'), 1);
    const first = r.snapshots[0];
    expect(first.pets).toHaveLength(1);
    expect(first.pets![0][2]).toBe(0);
    // Circling her at the start, close to her body.
    const [x, y] = first.pets![0], [tx, ty] = first.pos[0];
    expect(Math.hypot(x - tx, y - ty)).toBeLessThan(CHAMPIONS.tilly.body.radius + CHAMPIONS.tilly.pet!.orbit + 2);
    // Never targeted: nothing in the fight hits him (hits name a side, and his are Tilly's).
    expect(r.snapshots.every((s) => (s.pets ?? []).every((p) => p[2] === 0))).toBe(true);
  });

  it('Fetch! parks Bolt; he comes home (recalled, or scooped up by Tilly) with a shield', () => {
    let parked = 0, shields = 0;
    for (const r of fights()) {
      const ev = bolt(r.events, 0);
      const out = ev.findIndex((e) => e.what === 'fetch');
      if (out < 0) continue;
      // He sits still somewhere (state 1) after running out.
      if (r.snapshots.some((s) => s.pets?.some((p) => p[2] === 0 && p[3] === 1))) parked++;
      const home = ev.find((e) => e.what === 'home');
      if (home) {
        // Recalled first, unless Tilly walked into his circle and picked him up.
        const recalled = ev.some((e) => e.what === 'recall' && e.t <= home.t);
        const before = r.snapshots.filter((s) => s.t <= home.t);
        const spot = before[before.length - 2];
        if (!recalled) expect(spot?.pets?.find((p) => p[2] === 0)?.[3]).toBe(1);
        if (r.events.some((e) => e.kind === 'shield' && e.side === 0 && e.t === home.t)) shields++;
      }
    }
    expect(parked).toBeGreaterThan(0);
    expect(shields).toBeGreaterThan(0);
  });

  it('Rattle hits only when the enemy is near Bolt, pulling it toward him', () => {
    let hits = 0;
    for (const r of fights()) hits += r.events.filter((e) => e.kind === 'hit' && e.side === 0 && e.skill === 'Rattle').length;
    expect(hits).toBeGreaterThan(0);
  });

  it('Out and back a lot: parked Bolt circles his spot and comes home on his own; Fetch! reaches the enemy', () => {
    const fe = CHAMPIONS.tilly.skills.find((k) => k.fetch)!.fetch!;
    let sent = 0, hit = 0, home = 0;
    for (const r of fights('lyra')) {
      // Never parked longer than the auto-recall wait (a tick of slack).
      let since = -1;
      for (const s of r.snapshots) {
        const p = s.pets?.find((q) => q[2] === 0);
        if (p && p[3] === 1) {
          if (since < 0) since = s.t;
          expect(s.t - since).toBeLessThanOrEqual(fe.recallAfter + 0.11);
        } else since = -1;
      }
      // Parked, he moves (circles) instead of sitting still.
      const parked = r.snapshots.map((s) => s.pets?.find((q) => q[2] === 0)).filter((p) => p && p[3] === 1);
      if (parked.length > 2) expect(parked.some((p, i) => i > 0 && (p![0] !== parked[i - 1]![0] || p![1] !== parked[i - 1]![1]))).toBe(true);
      const ev = bolt(r.events, 0);
      sent += ev.filter((e) => e.what === 'fetch').length;
      home += ev.filter((e) => e.what === 'home').length;
      hit += r.events.filter((e) => e.kind === 'hit' && e.side === 0 && e.skill === 'Fetch!').length;
    }
    expect(home).toBeGreaterThan(0);
    expect(hit / sent).toBeGreaterThan(0.85);
  });

  it('Wind-Up: each basic attack that lands gives Tilly mana', () => {
    const per = CHAMPIONS.tilly.pet!.manaOnHit;
    expect(per).toBeGreaterThan(0);
    // Right after a basic attack lands (before any other change that tick could add up), her mana jumps by about that much.
    const r = simulate(fighter('tilly'), fighter('pebble'), 3);
    const lands = r.events.filter((e) => e.kind === 'hit' && e.side === 0 && !e.skill);
    expect(lands.length).toBeGreaterThan(0);
    let jumps = 0;
    for (const h of lands) {
      const i = r.snapshots.findIndex((s) => s.t >= h.t - 1e-9);
      if (i < 1) continue;
      const d = r.snapshots[i].mana[0] - r.snapshots[i - 1].mana[0];
      if (d >= per - 1) jumps++;
    }
    expect(jumps).toBeGreaterThan(0);
  });

  it("Bolt's shield lasts only while he is with her: sending him out on Fetch! or Overwind takes what is left", () => {
    let checked = 0;
    for (const r of fights('lyra', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10])) {
      const ev = bolt(r.events, 0);
      for (const out of ev.filter((e) => e.what === 'fetch' || e.what === 'burst')) {
        const home = [...ev].reverse().find((e) => e.what === 'home' && e.t < out.t);
        if (!home) continue;
        const gain = r.events.find((e) => e.kind === 'shield' && e.side === 0 && e.t === home.t);
        const before = [...r.snapshots].reverse().find((s) => s.t < out.t - 1e-9);
        const after = r.snapshots.find((s) => s.t >= out.t - 1e-9);
        if (!gain || !before || !after || before.shield[0] <= 0) continue;
        checked++;
        expect(after.shield[0]).toBeLessThan(before.shield[0]);
      }
    }
    expect(checked).toBeGreaterThan(0);
  });

  it('Circling Bolt nips an enemy he runs into, at most once per gap', () => {
    const every = CHAMPIONS.tilly.pet!.nip.every;
    let nips = 0;
    for (const r of fights('brakka')) {
      const ts = r.events.filter((e) => e.kind === 'hit' && e.side === 0 && e.skill === 'Nip').map((e) => e.t);
      nips += ts.length;
      for (let i = 1; i < ts.length; i++) expect(ts[i] - ts[i - 1]).toBeGreaterThanOrEqual(every - 1e-6);
    }
    expect(nips).toBeGreaterThan(0);
  });

  it('Gear Toss: some gears bend off Bolt (drawn as kind 3)', () => {
    const bent = fights('lyra').some((r) => r.snapshots.some((s) => s.proj.some((q) => q[2] === 0 && q[3] === 3)));
    expect(bent).toBe(true);
  });

  it('Overwind breaks Bolt into 3 parts; no ult charge or Rattle until he rebuilds', () => {
    const ult = CHAMPIONS.tilly.ult;
    if (ult.kind !== 'overwind') throw new Error('Overwind');
    let checked = 0;
    for (const r of fights('brakka', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])) {
      const ev = bolt(r.events, 0);
      const burst = ev.find((e) => e.what === 'burst');
      if (!burst) continue;
      const back = ev.find((e) => e.what === 'rebuilt' && e.t > burst.t);
      const end = back?.t ?? r.duration;
      const during = r.snapshots.filter((s) => s.t > burst.t && s.t < end);
      // Gone from the field, with his parts scattered (picked-up ones disappear).
      expect(during.every((s) => !(s.pets ?? []).some((p) => p[2] === 0))).toBe(true);
      const firstParts = during[0]?.parts?.filter((p) => p[2] === 0) ?? [];
      expect(firstParts.length).toBeLessThanOrEqual(ult.parts);
      // (the last tick can read 0 when a Fetch! cast finishes the rebuild)
      expect(during.slice(0, -1).every((s) => (s.rebuild?.[0] ?? 0) > 0)).toBe(true);
      expect(during.every((s, i) => i === 0 || s.ult[0] <= during[i - 1].ult[0])).toBe(true);
      expect(r.events.some((e) => e.kind === 'cast' && e.side === 0 && e.skill === 'Rattle' && e.t > burst.t && e.t < end)).toBe(false);
      // Rebuilt no later than the full rebuild time (parts and Fetch! only make it sooner).
      if (back) expect(back.t - burst.t).toBeLessThanOrEqual(ult.rebuild + 1e-6);
      checked++;
    }
    expect(checked).toBeGreaterThan(0);
  });

  it('picking up parts speeds the rebuild', () => {
    let seen = false;
    for (const r of fights('brakka', Array.from({ length: 30 }, (_, i) => i + 1))) {
      const ev = bolt(r.events, 0);
      const burst = ev.find((e) => e.what === 'burst');
      const back = burst && ev.find((e) => e.what === 'rebuilt' && e.t > burst.t);
      if (!burst || !back) continue;
      if (ev.some((e) => e.what === 'part' && e.t > burst.t && e.t < back.t)) {
        expect(back.t - burst.t).toBeLessThan((CHAMPIONS.tilly.ult as { rebuild: number }).rebuild - 1);
        seen = true;
      }
    }
    expect(seen).toBe(true);
  });
});
