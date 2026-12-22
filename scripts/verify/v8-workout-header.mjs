// The native iOS status-bar blur isn't part of the DOM. Check the physical
// clearance of the actual Push A controls with and without a safe-area inset.
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
import { DB, launch, phone, onboard } from './lib.mjs';
import { servePages } from './pages-server.mjs';

assert.equal(DB, 'momentum-gym-v8-test');
const server = await servePages({ dir: resolve(process.env.DIST_APP ?? 'dist'), base: '/v8/', port: 4428 });
const browser = await launch({ args: ['--disable-webgl'] });
const page = await browser.newPage({ ...phone, locale: 'de-CH', reducedMotion: 'reduce' });
const cdp = await page.context().newCDPSession(page);
const insets = top => cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top, bottom: top ? 34 : 0 } });
const tap = name => page.getByRole('button', { name, exact: true }).tap();
const route = page.locator('.workout-stage__progress');
const errors = [];
page.on('pageerror', e => errors.push(String(e)));
page.setDefaultTimeout(14000);
try {
  await insets(59);
  await page.goto('http://127.0.0.1:4428/v8/');
  await onboard(page);
  await tap('Pläne');
  await tap('Vorlagen');
  await page.locator('.template-toggle').filter({ hasText: 'Push A' }).tap();
  await tap('Übernehmen');
  await page.locator('.plan-line__name').first().waitFor();
  await page.locator('.plan-place .stage-button').first().tap();
  await page.getByRole('button', { name: 'Push A starten', exact: true }).tap();
  await route.waitFor();
  assert.match(await route.innerText(), /Push A[\s\S]*0\s+von\s+6\s+erledigt/);
  for (const [width, height, top] of [[393, 852, 59], [375, 812, 44], [320, 568, 0], [852, 393, 0]]) {
    await page.setViewportSize({ width, height });
    await insets(top);
    await page.waitForTimeout(350);
    const bar = await page.locator('.workout-stage__bar').boundingBox();
    const label = await route.boundingBox();
    const scroll = page.locator('.workout__scroll');
    await page.screenshot({ path: (process.env.SHOTS ?? '.artifacts/workout-header') + '/' + width + '.png' });
    console.log(width, top, bar.y, label.y);
    assert.equal(bar.y, top + (top ? 20 : 8));
    assert.ok(label.y >= bar.y && label.y + label.height <= bar.y + bar.height);
    const title = page.locator('.workout-stage__name');
    assert.equal(await title.innerText(), 'Bankdrücken');
    assert.ok(await title.evaluate(el => el.offsetHeight <= Math.ceil(parseFloat(getComputedStyle(el).lineHeight))));
    assert.ok(await scroll.evaluate(el => el.scrollWidth <= el.clientWidth));
    assert.equal(await page.locator('.workout-stage__marks i').count(), 6);
    assert.ok(await page.locator('.workout-end').evaluate(el => {
      const box = el.getBoundingClientRect();
      return box.height >= 44 && el.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
    }));
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  server.close();
}
