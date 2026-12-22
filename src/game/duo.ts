/**
 * Duo Gauntlet (Roger, Dec 15): two champions share one run (see game/gauntlet.ts for the rules).
 *
 * The run's own championId, board, bench, shop and target always belong to the champion on screen, so every
 * shop action (buy, sell, combine, reroll, build target) works unchanged. The other champion's copy of those
 * fields waits in `run.duo.other`; switching tabs swaps the two. Gold, lives, round and history are shared.
 */
import { CHAMPIONS, ITEM_BY_ID, PRICE } from '../data';
import { starterBoard } from './bot';
import type { Board } from './grid';
import { grantUpgrades } from './upgrades';
import {
  BENCH_SIZE, SHOP_SIZE, START_GOLD, fight, incomeFor, isOver, matchupFor, newRun, nextUid, recordFight, rollShop, slotOpponent,
  spoilsFor, winGold, type BattleSetup, type Offer, type Owned, type PoolSlot, type RunState,
} from './run';
import { damageProfile } from '../sim/damageProfile';
import { GAUNTLET_LIVES, TOGETHER_BONUS_ROUNDS, dayKey, roundKind, type RoundKind } from './gauntlet';

/** One champion's own part of a Duo Gauntlet run. */
export interface DuoSlot {
  championId: string;
  board: Board;
  bench: Owned[];
  shop: Offer[];
  target?: string;
  /** Each champion's own gold (Roger, Dec 22: separate money pools) and rerolls this round. */
  gold: number;
  rerolls: number;
}

/** An item one champion gave the other this round (it can be taken back until the fight starts). */
export interface DuoGift {
  from: string;
  to: string;
  uid: number;
  defId: string;
}

export interface DuoState {
  /** The two champions in pick order; split rounds fight in this order. */
  order: [string, string];
  /** The champion not on screen. */
  other: DuoSlot;
  /** Items given this round (together rounds only: each champion may give one). */
  gifts?: DuoGift[];
  /** Rounds still to come that pay a together round's extra income. */
  bonus?: number;
  /** Split rounds (Roger, Dec 22): 1 once the first champion has shopped and fought; the second shops and fights next. */
  turn?: number;
  /** Split rounds: the ghost the first champion met, so the second never meets it too. */
  avoid?: string[];
}

export type DuoRun = RunState & { duo: DuoState };
export const isDuo = (run: RunState | null | undefined): run is DuoRun => !!run?.duo;

/** A new Duo Gauntlet run: both champions' starters, shops and starting gold (each its own purse), 15 shared lives. */
export function newDuoRun(seed: number, champions: [string, string], opts: { day?: string } = {}): DuoRun {
  if (champions[0] === champions[1]) throw new Error('A duo needs two different champions');
  const run = newRun(seed, champions[0], { mode: 'gauntlet', day: opts.day ?? dayKey() });
  run.lives = GAUNTLET_LIVES;
  const other: DuoSlot = {
    championId: champions[1],
    board: starterBoard(() => nextUid(run), champions[1]),
    bench: [],
    shop: Array.from({ length: SHOP_SIZE }, () => ({ defId: null, locked: false })),
    gold: START_GOLD,
    rerolls: 0,
  };
  const duo = Object.assign(run, { duo: { order: [...champions] as [string, string], other } });
  // The second champion's shop rolls for its own champion.
  withOther(duo, () => rollShop(duo));
  return duo;
}

/** Swaps the champion on screen with the parked one. */
export function swapChampion(run: DuoRun): void {
  const o = run.duo.other;
  const here: DuoSlot = {
    championId: run.championId, board: run.board, bench: run.bench, shop: run.shop, gold: run.gold, rerolls: run.rerolls,
    ...(run.target ? { target: run.target } : {}),
  };
  run.championId = o.championId;
  run.board = o.board;
  run.bench = o.bench;
  run.shop = o.shop;
  run.gold = o.gold ?? 0;
  run.rerolls = o.rerolls ?? 0;
  if (o.target) run.target = o.target;
  else delete run.target;
  run.duo.other = here;
}

/** Puts `championId` on screen (no-op if it already is). */
export function showChampion(run: DuoRun, championId: string): void {
  if (run.championId !== championId && run.duo.other.championId === championId) swapChampion(run);
}

/** Runs `f` with the parked champion on screen, then swaps back. */
export function withOther<T>(run: DuoRun, f: () => T): T {
  swapChampion(run);
  try {
    return f();
  } finally {
    swapChampion(run);
  }
}

export const duoKind = (run: RunState): RoundKind => roundKind(run.round);
/** Fight order slot (0 or 1) of a champion: also the salt its split-round opponent is drawn with. */
export const duoSlotOf = (run: DuoRun, championId: string) => (run.duo.order[1] === championId ? 1 : 0);

// ---- Giving items (together rounds) ----

/** Has this champion already given an item this round? */
export const hasGiven = (run: DuoRun, championId: string) => !!run.duo.gifts?.some((g) => g.from === championId);

/** Why the champion on screen can't give `uid` to the other right now, or null if it can. */
export function giveProblem(run: DuoRun, uid: number): string | null {
  if (duoKind(run) !== 'together') return 'Items can only be given on together rounds';
  if (hasGiven(run, run.championId)) return `${shortName(run.championId)} already gave an item this round`;
  const it = run.board.items.find((i) => i.uid === uid) ?? run.bench.find((i) => i.uid === uid);
  if (!it || !ITEM_BY_ID[it.defId]) return 'Only items can be given, not bags';
  if (ITEM_BY_ID[it.defId].rarity === 'Legendary') return 'Legendaries stay with their champion';
  if (run.duo.other.bench.length >= BENCH_SIZE) return `${shortName(run.duo.other.championId)}'s storage is full`;
  return null;
}

/** Gives an item from the champion on screen (backpack or storage) to the other champion's storage. */
export function giveItem(run: DuoRun, uid: number): { ok: boolean; reason?: string } {
  const why = giveProblem(run, uid);
  if (why) return { ok: false, reason: why };
  const onBoard = run.board.items.find((i) => i.uid === uid);
  const it = onBoard ?? run.bench.find((i) => i.uid === uid)!;
  if (onBoard) run.board.items = run.board.items.filter((i) => i.uid !== uid);
  else run.bench = run.bench.filter((i) => i.uid !== uid);
  run.duo.other.bench.push({ uid, defId: it.defId, rot: it.rot });
  // A build target the giver no longer has parts toward stays: the player can clear it.
  (run.duo.gifts ??= []).push({ from: run.championId, to: run.duo.other.championId, uid, defId: it.defId });
  return { ok: true };
}

/**
 * Takes back a gift made this round, if the receiver still has it (in storage or backpack, uncombined).
 * It returns to the giver's storage, and the giver may give again.
 */
export function takeBack(run: DuoRun, from: string): { ok: boolean; reason?: string } {
  const gifts = run.duo.gifts ?? [];
  const g = gifts.find((x) => x.from === from);
  if (!g) return { ok: false };
  const receiver: DuoSlot = run.championId === g.to ? run : run.duo.other;
  const giver: DuoSlot = run.championId === g.from ? run : run.duo.other;
  const inBench = receiver.bench.find((i) => i.uid === g.uid);
  const inBag = receiver.board.items.find((i) => i.uid === g.uid);
  if (!inBench && !inBag) return { ok: false, reason: 'It was sold or combined already' };
  if (giver.bench.length >= BENCH_SIZE) return { ok: false, reason: `${shortName(g.from)}'s storage is full` };
  receiver.bench = receiver.bench.filter((i) => i.uid !== g.uid);
  receiver.board.items = receiver.board.items.filter((i) => i.uid !== g.uid);
  giver.bench.push({ uid: g.uid, defId: g.defId, rot: 0 });
  run.duo.gifts = gifts.filter((x) => x !== g);
  return { ok: true };
}

// ---- Fighting ----

/** Split rounds: whose turn it is to shop and fight (the first champion, then the second). */
export const turnChampion = (run: DuoRun) => run.duo.order[run.duo.turn ?? 0];

/**
 * This round's next fight. Split rounds (Roger, Dec 22): the champion whose turn it is, against its own
 * opponent (never the ghost the first champion met). Together and boss rounds: `fighter`.
 * Nothing is applied until recordDuoFight.
 */
export function duoFight(run: DuoRun, fighter?: string): BattleSetup {
  if (duoKind(run) !== 'split') {
    showChampion(run, fighter ?? run.championId);
    return fight(run);
  }
  const id = turnChampion(run);
  showChampion(run, id);
  return fight(run, true, { salt: duoSlotOf(run, id), avoid: run.duo.avoid ?? [], });
}

/**
 * Records one fight (lives, history, ghost, used-up items) for the champion that fought it. After a split
 * round's first fight the second champion's turn begins (back to the shop); otherwise the round settles.
 * Returns whether the round is done.
 */
export function recordDuoFight(run: DuoRun, setup: BattleSetup): { done: boolean } {
  showChampion(run, setup.champions[0]);
  // Win gold goes straight to the champion that won (each has its own purse).
  if (recordFight(run, setup)) run.gold += winGold(run);
  if (duoKind(run) === 'split' && (run.duo.turn ?? 0) === 0 && !isOver(run)) {
    run.duo.turn = 1;
    run.duo.avoid = setup.ghost ? [setup.ghost.runId] : [];
    showChampion(run, turnChampion(run));
    return { done: false };
  }
  finishDuoRound(run);
  return { done: true };
}

/**
 * Settles a Duo Gauntlet round once its fights have played: each champion's own income into its own purse
 * (plus half a together round's bonus each), upgrades, spoils and both shops.
 */
function finishDuoRound(run: DuoRun): void {
  const kind = duoKind(run);
  run.duo.gifts = undefined;
  run.duo.turn = undefined;
  run.duo.avoid = undefined;
  showChampion(run, run.duo.order[0]);
  if (isOver(run)) return;
  // A together round pays its bonus with this income and the next one.
  if (kind === 'together') run.duo.bonus = TOGETHER_BONUS_ROUNDS;
  const bonusPaid = (run.duo.bonus ?? 0) > 0;
  if (bonusPaid) run.duo.bonus! -= 1;
  run.round++;
  const pay = incomeFor(run.round) + (bonusPaid ? bonusShare(run.round) : 0);
  const both: DuoSlot[] = [run, run.duo.other];
  for (const c of both) {
    grantUpgrades(c.championId, run.round, c.board);
    c.rerolls = 0;
    c.gold += pay + c.board.items.reduce((t, i) => t + (ITEM_BY_ID[i.defId]?.goldPerRound ?? 0), 0);
  }
  // Spoils go to the champion on screen (the first one), and come out of its income.
  const spoils = run.test ? undefined : spoilsFor(run);
  if (spoils) {
    run.gold -= PRICE[spoils.tier];
    run.spoils = spoils;
  }
  rollShop(run);
  withOther(run, () => rollShop(run));
}

/**
 * Together rounds: the one opponent you'll face, shown before you pick who fights (Roger, Dec 15: "see who
 * they're sending"). The matchup doesn't depend on which champion fights, so this is exactly fight()'s pick.
 */
export function togetherFoe(run: DuoRun): PoolSlot {
  const m = matchupFor(run);
  const key = [run.runId, run.round, run.history.length, m.slot, ...m.ghosts.map((g) => g.runId)].join('|');
  if (foeCache?.key === key) return foeCache.foe;
  const o = slotOpponent(run, m, m.slot);
  const damage = damageProfile(o.championId, o.board, run.round);
  const foe: PoolSlot = o.g
    ? { kind: 'ghost', championId: o.championId, name: o.name, wins: o.g.wins, lives: o.g.lives, damage, board: o.board }
    : { kind: 'bot', championId: o.championId, damage, board: o.board, botName: o.name };
  foeCache = { key, foe };
  return foe;
}
let foeCache: { key: string; foe: PoolSlot } | null = null;

/** A together round's bonus: one normal income per round, split between the two purses (rounded up). */
const bonusShare = (round: number) => Math.ceil(incomeFor(round) / 2);

/** What the next round pays EACH champion, for the shop's income line: its income, plus its share of a together bonus. */
export function duoIncome(run: DuoRun): { income: number; bonus: number } {
  const bonusNext = duoKind(run) === 'together' || (run.duo.bonus ?? 0) > 0;
  return { income: incomeFor(run.round + 1), bonus: bonusNext ? bonusShare(run.round + 1) : 0 };
}

const shortName = (id: string) => CHAMPIONS[id]?.name.split(' ')[0] ?? id;
