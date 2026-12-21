/**
 * The server wallet's wire format (Roger, Dec 21): what the game sends to the `wallet` Supabase function and what
 * comes back. The function (src/server/) is the only writer of a signed-in player's Stardust, owned cosmetics and
 * season pass; the game sends what happened and what the player wants to buy, and shows the state it gets back.
 */
import type { BagRefusal, BagResult } from '../data/lootbags';
import type { BuyResult, CosmeticState } from './cosmetics';
import type { ClaimRefusal, Got, SeasonEnded, SeasonSave } from './seasonPass';

export interface RunFacts { runId: string; championId: string; wins: number; daily: boolean }

/** `id` makes an action safe to send twice: the server applies each id once. */
export type Action = { id: string } & (
  /** A device's own progress joining the account, once per device (anonymous play, or the save from before the server wallet). */
  | { t: 'import'; device: string; cosmetics: CosmeticState; season: SeasonSave }
  /** Stardust earned in play (a run, a daily, a mastery level). Not checked yet: that needs server-replayed runs. */
  | { t: 'earn'; key: string; n: number; reason?: string }
  /** A free cosmetic from play (mastery). */
  | { t: 'grant'; item: string; key: string }
  | { t: 'fought'; run: RunFacts; won: boolean }
  | { t: 'finished'; run: RunFacts }
  /** Spending: checked on the server against its own prices, balance and clock. */
  | { t: 'buy'; item: string }
  | { t: 'bag'; bag: string; champs: string[] }
  | { t: 'claim'; tier?: number; track?: 'free' | 'prem' }
);
export type ActionBody = Action extends infer A ? (A extends { id: string } ? Omit<A, 'id'> : never) : never;

export type Refused = 'refused';
export interface ActionResults {
  buy: BuyResult;
  bag: BagResult | BagRefusal;
  claim: Got[] | ClaimRefusal;
}

/** The wallet as the server holds it. */
export interface WalletView {
  earnedBy: Record<string, number>;
  spentBy: Record<string, number>;
  owned: string[];
  keys: string[];
  season: SeasonSave;
  ended: SeasonEnded | null;
}
export interface Reply extends WalletView {
  /** One per action sent, in order: its result, 'refused' for one the server would not take, null for one with nothing to say. */
  results: unknown[];
}

/** What the server stores for one account (player_wallets.data). */
export interface ServerDoc {
  v: 1;
  cosmetics: CosmeticState;
  /** The season store as game/seasonPass.ts keeps it. */
  season: unknown;
  /** Devices whose own counts have been imported (each joins once). */
  devices: string[];
  /** Recent action ids, so a repeat does nothing. */
  applied: string[];
}
