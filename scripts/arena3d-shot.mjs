// Screenshots of the 3D arena test page (dev/arena3d.html) at chosen moments of a fight.
// Usage: npm run dev -- --port 5199 &  then  node scripts/arena3d-shot.mjs out.jpg "a=brakka&b=lyra&t=5" [width height]
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const [out, query = '', w = '720', h = '1280'] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: Number(w), height: Number(h) } });
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log('[page]', m.text()); });
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto(`${process.env.URL ?? 'http://localhost:5199'}/dev/arena3d.html?${query}`);
await page.waitForFunction(() => window.__ready, null, { timeout: 60000 });
const stats = await page.evaluate(() => window.__a3.a3.stats);
await page.screenshot({ path: out, type: 'jpeg', quality: 85 });
console.log(out, JSON.stringify(stats));
await browser.close();
