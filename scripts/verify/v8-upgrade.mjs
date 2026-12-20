import { resolve } from 'node:path';
import assert from 'node:assert/strict';
import { DB, launch, phone, onboard, dumpDatabase, seedGym } from './lib.mjs';
import { servePages } from './pages-server.mjs';
assert.equal(DB, 'momentum-gym-v8-test');
const port = 4394;
const url = 'http://127.0.0.1:' + port;
let server = await servePages({ dir: resolve(process.env.V5_DIR ?? '../momentum/.artifacts/for-v8'), port });
const browser = await launch({ args: ['--disable-webgl'] });
const page = await browser.newPage({
  ...phone,
  deviceScaleFactor: 1,
  locale: 'de-CH',
  timezoneId: 'Europe/Zurich',
  reducedMotion: 'reduce',
});
page.setDefaultTimeout(17000);
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
const ready = async () => page.evaluate(() => navigator.serviceWorker.ready.then(() => caches.keys()));
try {
  await page.goto(url + '/Momentum-App/');
  await onboard(page);
  const cache = await ready();
  assert.ok(cache.some((key) => key.startsWith('momentum-')));
  await seedGym(page);
  const tap = (name) => page.getByRole('button', { name, exact: true }).click();
  await tap('Food');
  await tap('Suche');
  await tap('Manuell');
  const input = page.locator('.food-layer:not([hidden]) input');
  await input.nth(0).fill('Lunch');
  await input.nth(2).fill('1640');
  await tap('Speichern ›');
  await tap('1’640 kcal · hinzufügen');
  await page.getByText('1’640 kcal', { exact: true }).first().waitFor();
  const before = await dumpDatabase(page);
  assert.equal(before.version, 7);
  assert.equal(before.stores.foodEntries.length, 1);
  assert.ok(before.stores.gymSets.length);
  await page.goto('about:blank');
  server.closeAllConnections();
  await new Promise((r) => server.close(r));
  server = await servePages({ dir: resolve(process.env.DIST_APP ?? 'dist'), port, base: '/v8/' });
  await page.goto(url + '/v8/');
  await page.locator('.home').waitFor();
  const updated = await ready();
  assert.ok(updated.some((key) => key.startsWith('v8-preview-')));
  assert.ok(cache.every((key) => updated.includes(key)));
  const after = await dumpDatabase(page);
  assert.equal(after.version, 8);
  assert.deepEqual(after.stores, { ...before.stores, reviews: [] });
  await page.context().setOffline(true);
  await page.reload();
  await page.locator('.home').waitFor();
  await tap('Food');
  await page.getByText('1’640 kcal', { exact: true }).first().waitFor();
  assert.deepEqual(await dumpDatabase(page), after);
  assert.deepEqual(errors, []);
  console.log(
    'Schema 7 to 8 and offline restart OK',
    Object.keys(before.stores).length,
    'previous stores unchanged',
    before.stores.gymSets.length,
    'sets, 1 manual entry, separate caches',
  );
} finally {
  await browser.close();
  server.close();
}
