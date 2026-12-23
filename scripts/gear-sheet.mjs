// A labelled sheet of gear pieces as a picture (dev/gear-sheet.html), for review before any of it goes in.
// Usage: npm run dev -- --port 5199 &  then  node scripts/gear-sheet.mjs out.png champion "id,id,none" ["Title"] ["id,id worn on every card"] [drop: share of the height to lower the picture by, for tall headgear]
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const [out, champ = 'tilly', ids = '', title = '', worn = '', drop = '', width = '1600'] = process.argv.slice(2);
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: Number(width), height: 400 }, deviceScaleFactor: 2 });
page.on('console', (m) => { if (m.type() === 'error') console.log('[page]', m.text()); });
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
const q = new URLSearchParams({ champ, ids, title, with: worn, drop });
await page.goto(`${process.env.URL ?? 'http://localhost:5199'}/dev/gear-sheet.html?${q}`);
await page.waitForFunction(() => window.__done, null, { timeout: 120000 });
await page.screenshot({ path: out, fullPage: true });
console.log(out);
await browser.close();
