/**
 * Run tickets (Roger, Dec 26): the server gives out each run's seed, signed, so a player can't pick a lucky one, pay the
 * same run twice or make runs up. Nothing is stored: the signature says it came from here, and the wallet remembers the
 * runs it paid for longer than a ticket lasts. Vouchers are the same kind of note, naming a guest whose progress its
 * holder may bring into an account.
 */
import type { RunTicket } from '../game/run';

/** A run must reach the server this long after its ticket was given out. */
export const TICKET_MS = 14 * 86_400_000;

const enc = new TextEncoder();
const keys = new Map<string, Promise<CryptoKey>>();
const keyOf = (secret: string) => {
  let k = keys.get(secret);
  if (!k) keys.set(secret, k = crypto.subtle.importKey('raw', enc.encode(`run-tickets:${secret}`), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']));
  return k;
};
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const unhex = (s: string) => new Uint8Array((s.match(/../g) ?? []).map((x) => parseInt(x, 16)));

async function sign(secret: string, body: string): Promise<string> {
  return `${body}.${hex(await crypto.subtle.sign('HMAC', await keyOf(secret), enc.encode(body)))}`;
}
async function open(secret: string, token: unknown): Promise<string[] | null> {
  if (typeof token !== 'string' || token.length > 300) return null;
  const m = /^([\w.-]+)\.([0-9a-f]{64})$/.exec(token);
  if (!m || !(await crypto.subtle.verify('HMAC', await keyOf(secret), unhex(m[2]), enc.encode(m[1])))) return null;
  return m[1].split('.');
}

export async function newTicket(secret: string, uid: string, now: number): Promise<RunTicket> {
  const [seed, salt] = crypto.getRandomValues(new Uint32Array(2));
  // The same form as newRunId() in game/ghosts.ts: replay links read the seed out of it.
  const runId = `${now.toString(36)}-${seed.toString(36)}-${salt.toString(36)}`;
  return { runId, seed, token: await sign(secret, `run.${runId}.${uid}`) };
}
export interface Ticket { runId: string; seed: number; uid: string; at: number }
export async function readTicket(secret: string, token: unknown): Promise<Ticket | null> {
  const p = await open(secret, token);
  if (!p || p[0] !== 'run' || p.length !== 3) return null;
  const [at, seed] = p[1].split('-').map((x) => parseInt(x, 36));
  return { runId: p[1], seed, uid: p[2], at };
}

export const newVoucher = (secret: string, uid: string) => sign(secret, `guest.${uid}`);
export async function readVoucher(secret: string, token: unknown): Promise<string | null> {
  const p = await open(secret, token);
  return p && p[0] === 'guest' && p.length === 2 ? p[1] : null;
}
