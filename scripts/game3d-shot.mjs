// Screenshots of a real fight in the game (2D HUD over the 3D arena) at chosen moments.
// Usage: npm run dev -- --port 5199 &  then  node scripts/game3d-shot.mjs outPrefix champion "2,5,9" [arena=3d|2d] [width height]
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const [out, champ = 'brakka', times = '3', arena = '3d', w = '720', h = '1280', round = '1'] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: Number(w), height: Number(h) } });
page.on('console', (m) => { if (m.type() === 'error') console.log('[page]', m.text()); });
page.on('pageerror', (e) => console.log('[pageerror]', e.message, e.stack?.split('\n').slice(0, 4).join(' | ')));
await page.goto(`${process.env.URL ?? 'http://localhost:5199'}/?arena=${arena}`);
await page.waitForFunction(() => window.__game?.scene.getScenes(true).length > 0, null, { timeout: 60000 });
await page.waitForTimeout(1500);
await page.getByText('Skip', { exact: true }).click({ timeout: 3000 }).catch(() => {});
await page.waitForTimeout(300);
await page.evaluate(async ([champ, round]) => {
  const { session } = await import('/src/game/session.ts');
  const { newRun, fight } = await import('/src/game/run.ts');
  const run = newRun(7, champ);
  run.round = Number(round);
  session.run = run;
  session.battle = fight(run, false);
  const g = window.__game;
  const active = g.scene.getScenes(true)[0];
  active.scene.start('battle', {});
}, [champ, round]);
await page.mouse.move(360, 1100); // wakes the frame loop if the menu let it sleep
let last = 0;
for (const t of times.split(',').map(Number)) {
  await page.waitForTimeout((t - last) * 1000);
  last = t;
  await page.screenshot({ path: `${out}-${t}.jpg`, type: 'jpeg', quality: 85 });
  console.log(`${out}-${t}.jpg`);
}
await browser.close();
