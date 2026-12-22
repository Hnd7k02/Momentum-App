// Isolated synthetic build only. No profile is imported into normal V8.
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
import { launch, phone, dumpDatabase, databaseNames } from './lib.mjs';
import { servePages } from './pages-server.mjs';
const name = 'momentum-gym-v8-lab';
const server = await servePages({ dir: resolve(process.env.DIST_APP ?? 'dist'), base: '/v8-lab/', port: 4441 });
const browser = await launch({ args: ['--disable-webgl'] });
try {
  const page = await browser.newPage({
    ...phone,
    locale: 'de-CH',
    timezoneId: 'Europe/Zurich',
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
  });
  await page.clock.setSystemTime(new Date('2026-12-20T11:00:00Z'));
  page.setDefaultTimeout(6500);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const button = (name) => page.getByRole('button', { name, exact: true });
  const tap = (name) => button(name).tap();
  const read = async () => (await dumpDatabase(page, name)).stores;
  const shot = async (key) => {
    await page.waitForTimeout(300);
    await page.screenshot({ path: (process.env.SHOTS ?? '.artifacts/adaptive') + '/' + key + '.png' });
    assert.ok(
      await page.evaluate(() =>
        [...document.querySelectorAll('.place__scroll')].every((s) => s.scrollWidth <= s.clientWidth),
      ),
    );
  };
  try {
    await page.goto('http://127.0.0.1:4441/v8-lab/');
    await page.evaluate(() => caches.open('v8-preview-control').then(() => true));
    await button('Testprofil öffnen').waitFor();
    await shot('intro');
    await tap('Testprofil öffnen');
    await tap(/^Ziele/);
    await tap('Adaptiv');
    await button('Wochen auswerten').waitFor();
    const data = await read();
    assert.deepEqual(await databaseNames(page), [name]);
    assert.equal(data.weightEntries.length, 12);
    assert.equal(data.foodEntries.length, 28);
    assert.ok(await button('Wochen auswerten').isDisabled());
    await shot('setup');
    const checkbox = page.getByRole('checkbox');
    await checkbox.check();
    const age = page.getByRole('textbox').first();
    await age.fill('17');
    assert.ok(await button('Wochen auswerten').isDisabled());
    await age.fill('30');
    await tap('Wochen auswerten');
    await button('Übernehmen').waitFor();
    assert.ok(await button('Übernehmen').isDisabled());
    await shot('change');
    await page.setViewportSize({ width: 320, height: 568 });
    await shot('compact');
    await page.setViewportSize(phone.viewport);
    // One step back is the page of the goals, the next one the day.
    await tap('Zurück');
    await tap('Zurück');
    await page.locator('.adaptive-hint').waitFor();
    await shot('hint');
    await page.setViewportSize({ width: 852, height: 393 });
    await shot('landscape');
    await page.setViewportSize(phone.viewport);
    await page.locator('.adaptive-hint').tap();
    await checkbox.check();
    await tap('Übernehmen');
    await button('Rückgängig').waitFor();
    const after = await read();
    assert.deepEqual(after.foodGoals[0], data.foodGoals[0]);
    assert.equal(after.foodGoals.length, 2);
    assert.deepEqual(after.foodGoals[1], {
      id: '2026-12-20',
      targets: { kcal: 2300, protein: 180, fat: 72, carbs: 233 },
    });
    await tap('Rückgängig');
    await page.locator('.adaptive-hint').tap();
    assert.deepEqual((await read()).foodGoals, data.foodGoals);
    await tap('Beibehalten');
    await page.getByText(/Ziel beibehalten/).waitFor();
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    const caches = await page.evaluate(() => window.caches.keys());
    assert.ok(caches.some((key) => key.startsWith('adaptive-lab-')));
    assert.ok(caches.includes('v8-preview-control'));
    await page.context().setOffline(true);
    await page.reload();
    await tap('Testprofil öffnen');
    await tap(/^Ziele/);
    await tap('Adaptiv');
    await page.getByText(/Ziel beibehalten/).waitFor();
    await tap('Manuell fortfahren');
    await button(/^Ziele/).waitFor();
    const last = await read();
    assert.equal(
      last.reviews.some((r) => r.kind === 'adaptive'),
      false,
    );
    for (const store of ['foodGoals', 'foodEntries', 'weightEntries', 'reviews'])
      assert.deepEqual(last[store], data[store]);
    assert.deepEqual(errors, []);
    console.log(
      'Isolated example, opt-in, macro confirmation, history, undo, keep, offline restart and opt-out OK',
    );
  } catch (e) {
    console.log(errors, (await page.locator('body').innerText()).slice(0, 550));
    throw e;
  }
} finally {
  await browser.close();
  server.close();
}
