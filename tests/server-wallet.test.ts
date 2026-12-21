import { build } from 'esbuild';
import { beforeEach, describe, expect, it } from 'vitest';
import { COSMETICS, runStardust } from '../src/data/cosmetics';
import { GEAR } from '../src/data/gear';
import { BAGS } from '../src/data/lootbags';
import { SEASONS } from '../src/data/seasons';
import { addStardust, loadCosmetics, owns, payRun, stardust, storeCosmetics, equipped } from '../src/game/cosmetics';
import { setCloudBackendForTests, syncNow, type CloudBackend, type CloudDoc } from '../src/game/cloudSave';
import { seasonFinished, seasonView, setPremiumForTest, setSeasonClock } from '../src/game/seasonPass';
import { WalletUnavailable, buyItem, claimPass, needsSignIn, openLootbag, setWalletBackendForTests, walletTied, type WalletBackend } from '../src/game/serverWallet';
import type { Action, Reply, ServerDoc } from '../src/game/walletActions';
import { handle } from '../src/server/walletFunction';
import { applyActions } from '../src/server/walletRules';
import deployedFile from '../supabase/functions/wallet/index.ts?raw';

// Each "device" is its own localStorage.
const devices: Record<string, Map<string, string>> = {};
let cur = new Map<string, string>();
const on = (name: string) => { cur = devices[name] ??= new Map(); };
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => cur.get(k) ?? null,
  setItem: (k: string, v: string) => void cur.set(k, v),
  removeItem: (k: string) => void cur.delete(k),
};

// The server: the old account saves, the wallets, and whether the function is deployed and reachable.
const saves = new Map<string, CloudDoc>();
const wallets = new Map<string, ServerDoc>();
const signedIn: Record<string, string | null> = {};
let deployed = true, online = true, dice = 0;
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));
function use(device: string) {
  on(device);
  const account = async () => signedIn[device] ?? null;
  const cloud: CloudBackend = {
    account,
    load: async (a) => (saves.has(a) ? clone(saves.get(a)!) : null),
    save: async (a, doc) => void saves.set(a, clone(doc)),
  };
  const wallet: WalletBackend = {
    account,
    call: async (actions: Action[]): Promise<Reply> => {
      if (!online) throw new Error('offline');
      if (!deployed) throw new WalletUnavailable();
      const a = signedIn[device]!;
      const { doc, reply } = applyActions(wallets.get(a) ?? null, clone(actions), () => dice);
      wallets.set(a, clone(doc));
      return clone(reply);
    },
  };
  setCloudBackendForTests(cloud);
  setWalletBackendForTests(wallet);
}
const sync = async (device: string) => { use(device); return syncNow(); };
const balance = (account: string) => {
  const c = wallets.get(account)!.cosmetics;
  return c.stardust;
};

const S1 = SEASONS[0];
const cheapest = COSMETICS.filter((c) => c.price !== undefined).sort((a, b) => a.price! - b.price!)[0];
const gear = GEAR.filter((g) => g.price !== undefined && g.champion === 'brakka').sort((a, b) => a.price! - b.price!)[0];
const run = (id: string, wins: number) => ({ runId: id, championId: 'brakka', wins });

describe('server wallet', () => {
  beforeEach(() => {
    for (const k of Object.keys(devices)) delete devices[k];
    for (const k of Object.keys(signedIn)) delete signedIn[k];
    saves.clear();
    wallets.clear();
    deployed = online = true;
    dice = 0;
    setSeasonClock(S1.starts + 3600);
  });

  it('leaves the wallet on the device while the function is not deployed', async () => {
    deployed = false;
    signedIn.A = 'roger';
    use('A');
    addStardust(cheapest.price!, 'test', 'gift');
    expect(await sync('A')).toBe('synced');
    expect(walletTied()).toBe(false);
    expect(await buyItem(cheapest.id)).toBe('ok');
    expect(owns(cheapest.id)).toBe(true);
    expect(wallets.size).toBe(0);
  });

  it('does nothing for a player without an account', async () => {
    use('A');
    addStardust(40, 'test', 'x');
    expect(await sync('A')).toBe('signed-out');
    expect(walletTied()).toBe(false);
    expect(wallets.size).toBe(0);
  });

  it('cosmetics need an account: no buying, lootbags or pass claims until the player signs in', async () => {
    use('A');
    addStardust(cheapest.price! + 5, 'test', 'gift');
    for (let i = 0; i < 6; i++) seasonFinished(run(`a${i}`, 10));
    expect(await needsSignIn()).toBe(true);
    expect(await buyItem(cheapest.id)).toBe('sign-in');
    expect(await buyItem(gear.id)).toBe('sign-in');
    expect(await openLootbag(BAGS[0].id)).toBe('sign-in');
    expect(await claimPass()).toBe('sign-in');
    expect(owns(cheapest.id)).toBe(false);
    expect(stardust()).toBe(cheapest.price! + 5);

    // Signing in is enough: the first spend syncs, and what the device earned comes along.
    signedIn.A = 'roger';
    expect(await needsSignIn()).toBe(false);
    expect(await buyItem(cheapest.id)).toBe('ok');
    expect(walletTied('roger')).toBe(true);
    expect(balance('roger')).toBe(5);
    expect(Array.isArray(await claimPass())).toBe(true);
  });

  it("takes in a device's progress once, then keeps the wallet on the server", async () => {
    signedIn.A = 'roger';
    use('A');
    payRun('r1', 10);
    addStardust(cheapest.price!, 'test', 'gift');
    expect(await buyItem(cheapest.id)).toBe('ok'); // still a device wallet
    seasonFinished(run('r1', 10));
    const pts = seasonView().pts;
    await sync('A');
    expect(walletTied('roger')).toBe(true);
    expect(balance('roger')).toBe(runStardust(10));
    expect(stardust()).toBe(runStardust(10));
    expect(wallets.get('roger')!.cosmetics.owned).toContain(cheapest.id);
    expect(equipped(cheapest.type)?.id).toBe(cheapest.id);
    expect(seasonView().pts).toBe(pts);
    // A second sync, or the same device sent again, adds nothing.
    await sync('A');
    await sync('A');
    expect(balance('roger')).toBe(runStardust(10));
    expect(seasonView().pts).toBe(pts);
  });

  it('buys on the server, and another device sees it', async () => {
    signedIn.A = signedIn.B = 'roger';
    use('A');
    addStardust(cheapest.price! + gear.price! + 7, 'test', 'gift');
    await sync('A');
    expect(await buyItem(cheapest.id)).toBe('ok');
    expect(await buyItem(gear.id)).toBe('ok');
    expect(await buyItem(gear.id)).toBe('owned');
    expect(stardust()).toBe(7);
    expect(balance('roger')).toBe(7);
    expect(equipped(cheapest.type)?.id).toBe(cheapest.id);
    expect(loadCosmetics().equipped[`${gear.type}:brakka`]).toBe(gear.id);

    await sync('A'); // what is worn travels in the account save
    await sync('B');
    expect(stardust()).toBe(7);
    expect(owns(gear.id)).toBe(true);
    expect(loadCosmetics().equipped[`${gear.type}:brakka`]).toBe(gear.id);
  });

  it('does not take the device\'s word for its balance', async () => {
    signedIn.A = 'roger';
    use('A');
    await sync('A');
    storeCosmetics({ ...loadCosmetics(), earnedBy: { hacked: 99999 } });
    expect(stardust()).toBe(99999);
    expect(await buyItem(cheapest.id)).toBe('too-poor');
    expect(stardust()).toBe(0);
    expect(owns(cheapest.id)).toBe(false);
    // Nor a second import from the same device, nor a premium pass it gave itself.
    storeCosmetics({ ...loadCosmetics(), earnedBy: { another: 5 } });
    setPremiumForTest(S1.n, true);
    await sync('A');
    expect(balance('roger')).toBe(0);
    expect(seasonView().premium).toBe(false);
  });

  it('needs a connection and the account to spend, and queues what was earned meanwhile', async () => {
    signedIn.A = 'roger';
    use('A');
    await sync('A');
    online = false;
    payRun('r1', 10);
    seasonFinished(run('r1', 10));
    const pts = seasonView().pts;
    expect(stardust()).toBe(runStardust(10)); // shown at once
    expect(await buyItem(cheapest.id)).toBe('offline');
    expect(await sync('A')).toBe('offline');
    expect(stardust()).toBe(runStardust(10));

    online = true;
    signedIn.A = null;
    expect(await buyItem(cheapest.id)).toBe('sign-in');
    signedIn.A = 'roger';
    await sync('A');
    expect(balance('roger')).toBe(runStardust(10));
    expect(stardust()).toBe(runStardust(10));
    expect(seasonView().pts).toBe(pts);
    await sync('A');
    expect(balance('roger')).toBe(runStardust(10));
  });

  it('rolls lootbags on the server', async () => {
    signedIn.A = 'roger';
    use('A');
    const bag = BAGS[0];
    addStardust(bag.price * 2, 'test', 'gift');
    await sync('A');
    dice = 0.3;
    const first = await openLootbag(bag.id);
    if (typeof first === 'string') throw new Error(first);
    expect(first.dup).toBe(false);
    expect(owns(first.id)).toBe(true);
    expect(wallets.get('roger')!.cosmetics.owned).toContain(first.id);
    const again = await openLootbag(bag.id); // the same roll: a duplicate pays Stardust back
    if (typeof again === 'string') throw new Error(again);
    expect(again.dup).toBe(true);
    expect(balance('roger')).toBe(again.dust);
    expect(await openLootbag(bag.id)).toBe('too-poor');
  });

  it('keeps the season pass on the server and pays a tier once across devices', async () => {
    signedIn.A = signedIn.B = 'roger';
    await sync('A');
    await sync('B');
    for (const d of ['A', 'B']) {
      use(d);
      for (let i = 0; i < 4; i++) seasonFinished(run(`${d}${i}`, 10));
    }
    await sync('A');
    await sync('B');
    const v = seasonView();
    expect(v.runs).toBe(8);
    expect(v.waiting).toBeGreaterThan(0);
    const got = await claimPass();
    expect(Array.isArray(got)).toBe(true);
    const after = balance('roger');
    expect(stardust()).toBe(after);
    await sync('A');
    expect(seasonView().waiting).toBe(0);
    expect(await claimPass()).toBe('nothing');
    expect(balance('roger')).toBe(after);
  });

  it('applies an action sent twice only once, and refuses what only the server may pay', () => {
    const actions: Action[] = [
      { id: 'a1', t: 'earn', key: 'run:r1', n: 100000 },
      { id: 'a2', t: 'earn', key: 'mastery:brakka:5', n: 100000 },
      { id: 'a3', t: 'earn', key: 'season:1:free:3', n: 50 },
      { id: 'a4', t: 'finished', run: { runId: 'r1', championId: 'nobody', wins: 99, daily: false } },
      { id: 'a5', t: 'finished', run: { runId: 'r1', championId: 'brakka', wins: 99, daily: false } },
    ];
    const one = applyActions(null, actions);
    expect(one.reply.results).toEqual([null, null, 'refused', 'refused', null]);
    expect(one.doc.cosmetics.stardust).toBe(runStardust(10) + 500);
    const two = applyActions(one.doc, [...actions, { id: 'a6', t: 'earn', key: 'run:r1', n: 5 }]);
    expect(two.doc.cosmetics.stardust).toBe(one.doc.cosmetics.stardust);
    expect(two.reply.season.season?.runs).toBe(1);
  });
});

describe('wallet function', () => {
  const env = { url: 'https://db.test', secret: 'sb_secret_x' };
  const USER = '11111111-2222-3333-4444-555555555555';
  /** A stand-in for Supabase: auth, profiles and the player_wallets table. */
  function supabase(opts: { profile?: boolean; clash?: number } = {}) {
    let row: { data: unknown; version: number } | null = null;
    let clash = opts.clash ?? 0;
    const calls: string[] = [];
    const f = (async (input: RequestInfo | URL, init: RequestInit = {}) => {
      const url = String(input), method = init.method ?? 'GET', headers = init.headers as Record<string, string>;
      calls.push(`${method} ${url.replace(env.url, '')}`);
      const ok = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });
      if (url.endsWith('/auth/v1/user')) return headers.Authorization === 'Bearer good' ? ok({ id: USER }) : new Response('{}', { status: 401 });
      expect(headers.apikey).toBe(env.secret);
      if (url.includes('/profiles?')) return ok(opts.profile === false ? [] : [{ id: USER }]);
      if (method === 'GET') return ok(row ? [row] : []);
      const body = JSON.parse(String(init.body));
      if (method === 'POST') { row = { data: body.data, version: 1 }; return ok([row]); }
      if (clash-- > 0) { row = { data: row!.data, version: row!.version + 1 }; return ok([]); } // another device wrote first
      if (!url.includes(`version=eq.${row!.version}`)) return ok([]);
      row = { data: body.data, version: body.version };
      return ok([row]);
    }) as typeof fetch;
    return { f, calls, row: () => row };
  }
  const post = (actions: unknown, token = 'good') => new Request('https://fn.test/wallet', {
    method: 'POST', headers: { Authorization: `Bearer ${token}`, apikey: 'public' }, body: JSON.stringify({ actions }),
  });

  it('turns away anyone who is not a signed-in account', async () => {
    expect((await handle(post([], 'bad'), env, supabase().f)).status).toBe(401);
    expect((await handle(post([]), env, supabase({ profile: false }).f)).status).toBe(401);
    expect((await handle(post('nope'), env, supabase().f)).status).toBe(400);
  });

  it('creates, then updates, the wallet row', async () => {
    const s = supabase();
    const one = await handle(post([{ id: 'a', t: 'earn', key: 'run:1', n: 30 }]), env, s.f);
    expect(one.status).toBe(200);
    expect((await one.json()).earnedBy).toEqual({ server: 30 });
    const two = await handle(post([{ id: 'b', t: 'buy', item: cheapest.id }]), env, s.f);
    expect((await two.json()).results).toEqual([cheapest.price! <= 30 ? 'ok' : 'too-poor']);
    expect(s.row()!.version).toBe(2);
  });

  it('redoes the work when another device wrote in between', async () => {
    const s = supabase({ clash: 2 });
    await handle(post([{ id: 'a', t: 'earn', key: 'run:1', n: 30 }]), env, s.f);
    const res = await handle(post([{ id: 'b', t: 'earn', key: 'run:2', n: 10 }]), env, s.f);
    expect(res.status).toBe(200);
    expect((await res.json()).earnedBy).toEqual({ server: 40 });
    expect(s.row()!.version).toBe(4);
  });

  it('answers the browser\'s preflight', async () => {
    const res = await handle(new Request('https://fn.test/wallet', { method: 'OPTIONS' }), env, supabase().f);
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('*');
  });

  it('the deployed file is built from the current rules (npm run build:wallet)', async () => {
    const out = await build({
      entryPoints: ['src/server/walletFunction.ts'], bundle: true, format: 'esm', platform: 'neutral', target: 'es2022', write: false,
      define: { 'import.meta.env': '{}' }, legalComments: 'none',
      banner: { js: '// @ts-nocheck\n// Built by `npm run build:wallet` from src/server/walletFunction.ts. Do not edit by hand.' },
    });
    expect(out.outputFiles[0].text === deployedFile).toBe(true);
  });
});
