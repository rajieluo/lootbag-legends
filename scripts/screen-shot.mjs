// Screenshot of one of the game's screens. Usage (dev server on 5199):
//   node scripts/screen-shot.mjs out.jpg outfits [stardust] [waitMs] [clicks as JSON [[x,y,waitMs],...]] [season clock, Unix seconds]
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const [out, scene = 'outfits', dust = '0', wait = '2500', clicks = '[]', clock = ''] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 720, height: 1280 } });
page.on('console', (m) => { if (m.type() === 'error') console.log('[page]', m.text()); });
page.on('pageerror', (e) => console.log('[pageerror]', e.message, e.stack?.split('\n').slice(0, 4).join(' | ')));
await page.goto(`${process.env.URL ?? 'http://localhost:5199'}/?arena=3d`);
await page.waitForFunction(() => window.__game?.scene.getScenes(true).length > 0, null, { timeout: 60000 });
await page.waitForTimeout(1200);
await page.getByText('Skip', { exact: true }).click({ timeout: 3000 }).catch(() => {});
await page.evaluate(async ([scene, dust, clock, setup]) => {
  const { addStardust } = await import('/src/game/cosmetics.ts');
  if (Number(dust) > 0) addStardust(Number(dust), 'screenshot');
  const pass = await import('/src/game/seasonPass.ts');
  if (clock) pass.setSeasonClock(Number(clock));
  // SETUP: a line of JavaScript run first, with the season pass module as `pass` (to play some runs, say)
  if (setup) new Function('pass', setup)(pass);
  window.__game.scene.getScenes(true)[0].scene.start(scene, {});
}, [scene, dust, clock, process.env.SETUP ?? '']);
await page.mouse.move(360, 30);
await page.waitForTimeout(Number(wait));
let i = 0;
for (const [x, y, ms] of JSON.parse(clicks)) {
  await page.mouse.click(x, y);
  await page.waitForTimeout(ms ?? 1200);
  await page.screenshot({ path: out.replace(/\.jpg$/, `-${++i}.jpg`), type: 'jpeg', quality: 85 });
}
await page.screenshot({ path: out, type: 'jpeg', quality: 85 });
await browser.close();
