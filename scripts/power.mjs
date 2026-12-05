// Measures how hard each screen works the browser while left alone (battery proxy).
// Usage: npm run dev -- --port 5199 &  then  node scripts/power.mjs [url]
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const URL = process.argv[2] ?? 'http://localhost:5199/';
const SECS = Number(process.env.SECS ?? 8);

const browser = await chromium.launch({ args: ['--enable-gpu-rasterization', '--ignore-gpu-blocklist'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
await ctx.addInitScript(() => {
  localStorage.setItem('backpack-battler:tutorial-seen', '1');
  localStorage.setItem('backpack-battler:player-name-asked', '1');
  const w = window;
  w.__m = { raf: 0, draws: 0, timeouts: 0, intervals: 0 };
  const raf = w.requestAnimationFrame.bind(w);
  w.requestAnimationFrame = (cb) => raf((t) => { w.__m.raf++; cb(t); });
  const st = w.setTimeout.bind(w);
  w.setTimeout = (cb, ms, ...a) => { w.__m.timeouts++; return st(cb, ms, ...a); };
  for (const P of [WebGLRenderingContext.prototype, WebGL2RenderingContext.prototype]) {
    for (const fn of ['drawArrays', 'drawElements']) {
      const orig = P[fn];
      P[fn] = function (...a) { w.__m.draws++; return orig.apply(this, a); };
    }
  }
});
const page = await ctx.newPage();
const cdp = await ctx.newCDPSession(page);
await cdp.send('Performance.enable');
await page.goto(URL);
await page.waitForFunction(() => window.__game?.scene.getScene('menu')?.sys.isActive());

import { readFileSync, readdirSync } from 'node:fs';
/** CPU seconds used by every Chromium process (renderer, GPU, audio) so far. Linux only. */
function procCpu() {
  let ticks = 0;
  for (const pid of readdirSync('/proc').filter((d) => /^\d+$/.test(d))) {
    try {
      if (!readFileSync(`/proc/${pid}/cmdline`, 'utf8').includes('chrom')) continue;
      const f = readFileSync(`/proc/${pid}/stat`, 'utf8').split(') ')[1].split(' ');
      ticks += +f[11] + +f[12];
    } catch { /* process gone */ }
  }
  return ticks / 100;
}
async function metric() {
  const { metrics } = await cdp.send('Performance.getMetrics');
  const m = Object.fromEntries(metrics.map((x) => [x.name, x.value]));
  const js = await page.evaluate(() => ({ ...window.__m, steps: window.__game.loop.frame, running: window.__game.loop.running }));
  return { proc: procCpu(), task: m.TaskDuration, script: m.ScriptDuration, ...js };
}
async function measure(label, secs = SECS) {
  const a = await metric();
  await page.waitForTimeout(secs * 1000);
  const b = await metric();
  const per = (k) => +((b[k] - a[k]) / secs).toFixed(1);
  const row = { screen: label, mainThreadPct: +(((b.task - a.task) / secs) * 100).toFixed(1), allProcPct: +(((b.proc - a.proc) / secs) * 100).toFixed(1), rafPerS: per('raf'), framesPerS: per('steps'), drawsPerS: per('draws'), timeoutsPerS: per('timeouts'), loopRunning: b.running };
  console.log(JSON.stringify(row));
  return row;
}
const go = async (fn) => { await page.evaluate(async () => (await import('/src/ui/frameRate.ts')).wakeRendering()); await page.evaluate(fn); };
const tap = async (x = 5, y = 5) => { await page.touchscreen.tap(x, y); };

await page.waitForTimeout(1000);
await measure('menu, first 8 s');
await measure('menu, 8-16 s');
await tap(195, 40); // first touch: unlocks audio, like a real player
await page.waitForTimeout(1500);
await measure('menu after a tap (audio unlocked)');
await go(async () => {
  const { session } = await import('/src/game/session.ts');
  const { newRun } = await import('/src/game/run.ts');
  session.run = newRun(1234, 'brakka');
  window.__game.scene.getScene('menu').scene.start('shop');
});
await page.waitForTimeout(2500);
await measure('shop (idle)');
await go(() => window.__game.scene.getScene('shop').startFight());
await page.waitForTimeout(1000);
await measure('fight (playing)', 6);
await page.waitForFunction(() => window.__game.scene.getScene('battle').done, null, { timeout: 60000 });
await page.waitForTimeout(2500);
await measure('fight results panel');
await go(() => { window.__game.scene.getScene('battle').scene.start('index'); });
await page.waitForTimeout(2500);
await measure('item index (idle)');
await go(() => { window.__game.scene.getScene('index').scene.start('end', { browse: true }); });
await page.waitForTimeout(2500);
await measure('past runs (idle)');
// Background tab
await go(() => window.__game.scene.getScene('end').scene.start('menu'));
await page.waitForTimeout(500);
await browser.close();
