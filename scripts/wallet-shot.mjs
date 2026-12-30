// Screenshots of a screen with the server wallet on, against a stand-in server that runs the real rules in the page.
// SIGNED_OUT=1 shows the screens as a player without an account sees them.
// Usage (dev server on 5199): node scripts/wallet-shot.mjs out.jpg outfits|cosmetics|season [stardust] [clicks JSON [[x,y,waitMs],...]] [offline after N calls]
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const [out, scene = 'outfits', dust = '0', clicks = '[]', offlineAfter = ''] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 720, height: 1280 } });
page.on('console', (m) => { if (m.type() === 'error' || m.text().startsWith('[wallet')) console.log('[page]', m.text()); });
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto(`${process.env.URL ?? 'http://localhost:5199'}/?arena=3d`);
await page.waitForFunction(() => window.__game?.scene.getScenes(true).length > 0, null, { timeout: 60000 });
await page.waitForTimeout(1200);
await page.getByText('Skip', { exact: true }).click({ timeout: 3000 }).catch(() => {});
await page.evaluate(async ([scene, dust, offlineAfter, signedOut]) => {
  const { addStardust } = await import('/src/game/cosmetics.ts');
  const pass = await import('/src/game/seasonPass.ts');
  const cloud = await import('/src/game/cloudSave.ts');
  const wallet = await import('/src/game/serverWallet.ts');
  const { applyActions } = await import('/src/server/walletRules.ts');
  const { loadCosmetics } = await import('/src/game/cosmetics.ts');
  if (Number(dust) > 0) addStardust(Number(dust), 'screenshot');
  for (let i = 0; i < 5; i++) pass.seasonFinished({ runId: `shot${i}`, championId: 'brakka', wins: 10 });
  const server = (window.__server = { doc: null, save: null, calls: 0 });
  // What the player had when the server took over.
  const legacy = JSON.parse(JSON.stringify({ save: { cosmetics: loadCosmetics(), season: pass.loadSeasonSave() } }));
  const account = async () => (signedOut ? null : 'tester');
  cloud.setCloudBackendForTests({ account, load: async () => server.save, save: async (_a, doc) => { server.save = JSON.parse(JSON.stringify(doc)); } });
  wallet.setWalletBackendForTests({
    account,
    call: async (actions) => {
      if (offlineAfter !== '' && server.calls >= Number(offlineAfter)) throw new Error('offline');
      server.calls++;
      const res = applyActions(server.doc, JSON.parse(JSON.stringify(actions)), { legacy });
      server.doc = res.doc;
      return JSON.parse(JSON.stringify(res.reply));
    },
  });
  console.log('[wallet] first sync:', await cloud.syncNow(), 'tied:', wallet.walletTied('tester'));
  window.__game.scene.getScenes(true)[0].scene.start(scene, {});
}, [scene, dust, offlineAfter, process.env.SIGNED_OUT === '1']);
await page.mouse.move(360, 30);
await page.waitForTimeout(2500);
let i = 0;
for (const [x, y, ms] of JSON.parse(clicks)) {
  await page.mouse.click(x, y);
  await page.waitForTimeout(ms ?? 1200);
  await page.screenshot({ path: out.replace(/\.jpg$/, `-${++i}.jpg`), type: 'jpeg', quality: 85 });
}
await page.screenshot({ path: out, type: 'jpeg', quality: 85 });
console.log('[wallet] server:', await page.evaluate(() => { const c = window.__server.doc?.cosmetics; return JSON.stringify({ calls: window.__server.calls, stardust: c?.stardust, owned: c?.owned }); }));
await browser.close();
