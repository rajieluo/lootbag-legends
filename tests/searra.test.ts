import { describe, expect, it } from 'vitest';
import { simulate, FIRE_CELL, FIRE_COLS, FIRE_ROWS, type BattleEvent } from '../src/sim/combat';
import { CHAMPIONS, ITEM_BY_ID, UNLOCK_CODES, isReleased } from '../src/data';
import type { Board, Placed } from '../src/game/grid';

const board = (champ: string, extra: string[] = []): Board => ({
  bags: [],
  items: [...CHAMPIONS[champ].starter, ...extra].map((d, i): Placed => ({ uid: i + 1, defId: d, x: i * 4, y: 20, rot: 0 })),
});
const fighter = (champ: string, extra: string[] = [], round = 9) => ({ name: champ, championId: champ, round, board: board(champ, extra) });
const fireCells = (evs: BattleEvent[], side: 0 | 1) => evs.filter((e): e is Extract<BattleEvent, { kind: 'fire' }> => e.kind === 'fire' && e.side === side).flatMap((e) => e.cells);

describe('Searra, the Hearthwyrm', () => {
  it('is released (Dec 21), and each player unlocks her through her arrival', () => {
    expect(isReleased('searra')).toBe(true);
    expect('searra' in UNLOCK_CODES).toBe(true);
  });

  it('her abilities set cells on fire that stay lit, each cell once', () => {
    for (const seed of [1, 2, 3]) {
      const r = simulate(fighter('searra', ['big_staff']), fighter('brakka'), seed);
      const cells = fireCells(r.events, 0);
      expect(cells.length).toBeGreaterThan(20);
      expect(new Set(cells).size).toBe(cells.length);
      expect(cells.every((k) => k >= 0 && k < FIRE_COLS * FIRE_ROWS)).toBe(true);
      // The snapshot count only ever grows, and matches the events.
      const counts = r.snapshots.map((s) => s.scorch!.cells[0]);
      expect(counts.every((c, i) => i === 0 || c >= counts[i - 1])).toBe(true);
      expect(counts[counts.length - 1]).toBe(cells.length);
      // Brakka has no fire of his own.
      expect(fireCells(r.events, 1)).toEqual([]);
    }
  });

  it('enemies standing in her fire burn, and she heals', () => {
    let burn = 0, heal = 0;
    for (const seed of [1, 2, 3, 4]) {
      const r = simulate(fighter('searra', ['big_staff']), fighter('brakka'), seed);
      burn += r.events.filter((e) => e.kind === 'hit' && e.side === 0 && e.skill === 'Scorched Earth').length;
      heal += r.totals[0].healed.abilities;
    }
    expect(burn).toBeGreaterThan(0);
    expect(heal).toBeGreaterThan(0);
  });

  it('the burn stops as soon as the enemy leaves her fire', () => {
    let inFire = 0, left = 0;
    for (const foe of ['brakka', 'wren', 'varro']) for (const seed of [1, 2, 3, 4]) {
      const r = simulate(fighter('searra', ['big_staff']), fighter(foe), seed);
      const fires = r.events.filter((e): e is Extract<BattleEvent, { kind: 'fire' }> => e.kind === 'fire' && e.side === 0);
      const lit = new Set<number>();
      let next = 0, was = false;
      for (const s of r.snapshots) {
        while (next < fires.length && fires[next].t <= s.t) fires[next++].cells.forEach((k) => lit.add(k));
        const [x, y] = s.pos[1];
        // Positions in snapshots are rounded: skip a fighter right on a cell's edge.
        const edge = (v: number) => Math.min(v % FIRE_CELL, FIRE_CELL - (v % FIRE_CELL)) < 1;
        if (edge(x) || edge(y)) continue;
        const on = lit.has(Math.floor(x / FIRE_CELL) + Math.floor(y / FIRE_CELL) * FIRE_COLS);
        if (on) inFire++;
        else {
          if (was) left++;
          expect(s.scorch!.burn[1]).toBe(0);
        }
        was = on;
      }
    }
    expect(inFire).toBeGreaterThan(0);
    expect(left).toBeGreaterThan(0);
  });

  it('Dragonborn: dragon skills while it lasts, bigger body, no ult charge, then back to normal', () => {
    const S = CHAMPIONS.searra;
    const ult = S.ult;
    if (ult.kind !== 'dragon') throw new Error('Dragonborn is a dragon ultimate');
    let checked = false;
    for (const seed of [1, 2, 3, 4, 5]) {
      const r = simulate(fighter('searra', ['big_staff']), fighter('brakka'), seed);
      const u = r.events.find((e) => e.kind === 'ult' && e.side === 0);
      if (!u || u.t + ult.duration > r.duration) continue;
      const inForm = r.snapshots.filter((s) => s.t > u.t + 0.2 && s.t < u.t + ult.duration - 0.2);
      expect(inForm.every((s) => s.scorch!.dragon[0] === 1)).toBe(true);
      expect(inForm.every((s) => Math.abs(s.size[0] - S.body.radius * ult.size) < 0.2)).toBe(true);
      // The ult charge doesn't move while she is a dragon.
      expect(new Set(inForm.map((s) => s.ult[0])).size).toBe(1);
      const casts = r.events.filter((e) => e.kind === 'cast' && e.side === 0 && e.t > u.t && e.t < u.t + ult.duration);
      expect(casts.every((e) => e.kind === 'cast' && e.dragon)).toBe(true);
      const after = r.snapshots.find((s) => s.t > u.t + ult.duration + 0.1);
      if (after) {
        expect(after.scorch!.dragon[0]).toBe(0);
        expect(after.size[0]).toBe(S.body.radius);
      }
      checked = true;
    }
    expect(checked).toBe(true);
  });

  it('a Flame Wave cast right before Dragonborn rolls farther, so the drive no longer carries the enemy out of it', () => {
    const fw = CHAMPIONS.searra.skills[1].flameWave!;
    const preUltHits = (reach: number) => {
      const keep = fw.ultReach;
      fw.ultReach = reach;
      let casts = 0, hits = 0;
      try {
        for (const foe of ['brakka', 'lyra', 'wren', 'kesh', 'varro']) for (const seed of [1, 2, 3, 4, 5, 6]) {
          const r = simulate(fighter('searra', ['big_staff']), fighter(foe), seed);
          const ults = r.events.filter((e) => e.kind === 'ult' && e.side === 0).map((e) => e.t);
          const waves = r.events.filter((e) => e.kind === 'cast' && e.side === 0 && e.skill === 'Flame Wave').map((e) => e.t);
          const landed = r.events.filter((e) => e.kind === 'hit' && e.side === 0 && e.skill === 'Flame Wave').map((e) => e.t);
          for (const c of waves) {
            if (!ults.some((u) => u >= c && u - c < 1.3)) continue;
            const next = waves.find((q) => q > c) ?? Infinity;
            casts++;
            if (landed.some((h) => h >= c && h < next)) hits++;
          }
        }
      } finally {
        fw.ultReach = keep;
      }
      return { casts, hits };
    };
    expect(fw.ultReach).toBeGreaterThan(0);
    const before = preUltHits(0), after = preUltHits(fw.ultReach!);
    expect(after.casts).toBeGreaterThan(5);
    expect(after.hits).toBeGreaterThan(before.hits);
  });

  it('Emberwing Crest: a pin casts Fury Wing at once', () => {
    expect(ITEM_BY_ID.emberheart_crest.champion).toBe('searra');
    let pins = 0;
    for (let seed = 1; seed <= 8; seed++) {
      const r = simulate(fighter('searra', ['emberheart_crest', 'big_staff']), fighter('brakka'), seed);
      for (const pin of r.events.filter((e) => e.kind === 'hit' && e.side === 0 && e.skill === 'Dragonborn')) {
        pins++;
        expect(r.events.some((e) => e.kind === 'cast' && e.side === 0 && e.t === pin.t && e.skill === 'Fury Wing')).toBe(true);
      }
    }
    expect(pins).toBeGreaterThan(0);
  });
});
