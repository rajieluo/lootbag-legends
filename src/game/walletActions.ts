/**
 * The server wallet's wire format (Roger, Dec 21): what the game sends to the `wallet` Supabase function and what
 * comes back. The function (src/server/) is the only writer of a signed-in player's Stardust, owned cosmetics and
 * season pass; the game sends what happened and what the player wants to buy, and shows the state it gets back.
 */
import type { BagRefusal, BagResult } from '../data/lootbags';
import type { Board } from './grid';
import type { RunTicket } from './run';
import type { LogEntry } from './runLog';
import type { BuyResult, CosmeticState } from './cosmetics';
import type { ClaimRefusal, Got, SeasonEnded, SeasonSave } from './seasonPass';

/** A run as the player sends it in: what they did, never what it paid. The server plays it again (src/server/referee.ts). */
export interface RunProof {
  runId: string;
  championId: string;
  /** The server's ticket with the run's seed. Dailies have none: everyone plays the day's seed, once. */
  ticket?: string;
  daily?: string;
  /** The profile challenged, for a "Beat my profile" run. */
  challenge?: string;
  /** The rules version the log starts on. */
  engine: string;
  log: LogEntry[];
}
/** What the server found when it played a run again. */
export interface RunFacts {
  runId: string; championId: string; wins: number; lives: number; daily?: string; challenge?: true;
  /** False for a run the player dropped: its fights count toward missions, nothing else. */
  over: boolean;
  fights: { round: number; wins: number; lives: number; board: Board; won: boolean; ghost?: string }[];
}

/** `id` makes an action safe to send twice: the server applies each id once. */
export type Action = { id: string } & (
  /** A run to check and pay: Stardust, mastery, season points and missions, and the daily's reward. */
  | { t: 'run'; run: RunProof }
  /** A guest's progress joining the account they signed in to (tickets.ts). */
  | { t: 'join'; voucher: string }
  /** Collect the Stardust of the player's ghost wins, as the server counted them. */
  | { t: 'ghosts' }
  /** What the player wears, for their ghosts (ghostLooks.ts). The server keeps only what they own. */
  | { t: 'wear'; worn: Record<string, string | undefined> }
  /** Seeds for the next runs. */
  | { t: 'tickets'; n: number }
  /** Spending: checked on the server against its own prices, balance and clock. */
  | { t: 'buy'; item: string }
  | { t: 'bag'; bag: string; champs: string[] }
  | { t: 'claim'; tier?: number; track?: 'free' | 'prem' }
);
export type ActionBody = Action extends infer A ? (A extends { id: string } ? Omit<A, 'id'> : never) : never;

/** `later`: keep the action and send it again another time. `busy`: send it again now. */
export type Refused = { refused: string } | 'refused' | 'later' | 'busy';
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
  /** Mastery XP by champion. */
  xp: Record<string, number>;
  season: SeasonSave;
  ended: SeasonEnded | null;
}
export interface Reply extends WalletView {
  v: 2;
  /** One per action sent, in order: its result, a Refused for one the server would not take, null for one with nothing to say. */
  results: unknown[];
  /** Guests: proof of who they are, for when they sign in to an account they already have. */
  voucher?: string;
}
export type { RunTicket };

/** What the server stores for one account (player_wallets.data). */
export interface ServerDoc {
  v: 1;
  cosmetics: CosmeticState;
  /** The season store as game/seasonPass.ts keeps it. */
  season: unknown;
  /** Mastery XP by champion, from runs the server checked. Missing until the account's first visit since Dec 26. */
  xp?: Record<string, number>;
  /** Paid runs on `day` (UTC), and how many were challenges, for the daily limits. */
  today?: { day: string; runs: number; challenges?: number };
  /** Guests that joined this account. */
  from?: string[];
  /** A guest whose progress went to account `to`: what it was, until that account has it. */
  moved?: { to: string; doc: ServerDoc };
  /** Devices imported before Dec 26. */
  devices: string[];
  /** Recent action ids, so a repeat does nothing. */
  applied: string[];
}
