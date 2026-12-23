/** WebKit smoke test. Requires Playwright WebKit and a separate preview database. */
import { webkit } from 'playwright-core';
import { onboard, DB, dumpDatabase, smallTargets, clipped, wordsPastButton } from './lib.mjs';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';

assert.match(DB, /^momentum-gym-.+/);
const { URL_PREVIEW, SHOTS } = process.env;
assert.ok(URL_PREVIEW);
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const browser = await webkit.launch({ executablePath: process.env.WEBKIT_PATH });
let failures = 0;
try {
  for (const width of (process.env.WIDTHS || '320,393,768').split(',').map(Number)) {
    const height = width === 320 ? 568 : width === 768 ? 1024 : 852;
    const page = await browser.newPage({
      viewport: { width, height }, hasTouch: true, isMobile: true, deviceScaleFactor: 1,
      timezoneId: 'Europe/Zurich', locale: 'de-CH', reducedMotion: 'reduce',
    });
    page.setDefaultTimeout(15000);
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    const wait = () => page.waitForTimeout(600);
    const select = selector => page.locator(selector).first();
    const tap = async selector => { await select(selector).tap(); await wait(); };
    const btn = name => page.getByRole('button', { name, exact: true });
    const shot = async name => SHOTS && await page.screenshot({path: SHOTS + '/' + width + '-' + name + '.png'});
    const look = async name => {
      await wait();
      await shot(name);
      const cut = await clipped(page);
      const small = await smallTargets(page, { width: 44, height: 44 });
      const words = await wordsPastButton(page);
      const wide = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      if (cut.length || words.length || small.length || wide) {
        failures++;
        console.log('FAIL',width,name,JSON.stringify({wide,cut,small,words}).slice(0,500));
      } else console.log('PASS',width,name);
    };
    try {
      await page.clock.setSystemTime(new Date('2026-12-22T12:00:00+01:00'));
      await page.goto(URL_PREVIEW, {waitUntil:'networkidle'});
      await onboard(page);
      await btn('Einstellungen').tap();
      await page.getByText('Prüfdaten laden').tap();
      await btn('Ersetzen').tap();
      await page.getByText('Prüfdaten geladen.').waitFor();
      await tap('.settings-place .stage-header .stage-button');
      await select('.home .areas').waitFor();
      await look('home');
      const before = await dumpDatabase(page);
      await btn('PR').tap();
      await select('.pr-track').waitFor();
      await look('portal');
      await tap('.pr-slide[aria-current] .pr-piece');
      await look('history');
      await tap('.pr-layer .pr-head button');
      await tap('.pr-primary');
      await tap('.pr-dial > button:last-child');
      await look('attempt');
      await tap('.pr-attempt .pr-primary');
      await select('.pr-won').waitFor();
      await look('success');
      await tap('.pr-won .pr-second');
      await select('.pr-won').waitFor({state:'detached'});
      await page.goto(URL_PREVIEW + '?restart=1', {waitUntil:'networkidle'});
      await tap('.home .areas button:last-child');
      await select('.food-ring').waitFor();
      await look('food');
      await tap('.food-ring');
      await select('.goal-own').waitFor();
      await look('goals');
      await tap('.goal-own .goal-tinted');
      await select('.goal-date').fill('2026-12-25');
      await select('.goal-override').scrollIntoViewIfNeeded();
      await look('too-soon');
      await tap('.goal-override');
      assert.equal(await select('.goal-date').inputValue(), '2026-12-25');
      await look('overridden');
      await tap('.goal-foot button');
      await select('.goal-sum__figure').waitFor();
      assert.equal((await select('.goal-sum__figure').textContent()).replace(/\D/g,''),'1860');
      assert.match(await select('.goal-why').textContent(), /2027/);
      await look('bounded-estimate');
      await tap('.goal-bar button');
      await select('.goal-date').fill('2027-03-02');
      await look('date');
      await tap('.goal-foot button');
      await select('.goal-sum__figure').waitFor();
      assert.equal((await select('.goal-sum__figure').textContent()).replace(/\D/g,''),'2440');
      await look('estimate');
      const after = await dumpDatabase(page);
      assert.deepEqual(after.stores.foodEntries, before.stores.foodEntries);
      assert.deepEqual(after.stores.gymSets, before.stores.gymSets);
      assert.deepEqual(errors, []);
    } catch (err) {
      failures++;
      console.log('FAIL',width,err.message.slice(0,360),errors.slice(0,3));
      await shot('stop').catch(() => {});
    } finally {
      await page.close();
    }
  }
} finally {
  await browser.close();
}
process.exitCode = failures ? 1 : 0;
