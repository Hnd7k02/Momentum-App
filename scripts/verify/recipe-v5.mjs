import { launch, phone, DB, dumpDatabase, onboard, smallTargets } from './lib.mjs';
import { servePages } from './pages-server.mjs';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
// F3. Build the recipe through the same editor and ingredient picker as on a phone.
assert.equal(DB, 'momentum-gym-v5-test');
const server = await servePages({ dir: resolve(process.env.DIST_APP ?? 'dist'), port: 4378 });
const browser = await launch({ args: ['--disable-webgl'] });
const page = await browser.newPage({
  ...phone,
  deviceScaleFactor: 1,
  reducedMotion: 'reduce',
  locale: 'de-CH',
  timezoneId: 'Europe/Zurich',
});
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.setDefaultTimeout(15000);
const tap = (name) => page.getByRole('button', { name, exact: true }).click();
const layer = page.locator('.food-layer:not([hidden])');
const input = (i, v) => layer.locator('input').nth(i).fill(String(v));
const rows = async () => (await dumpDatabase(page)).stores.foodEntries;
const day = async () => {
  await page.locator('.food-ring').waitFor();
};
const shot = async (key) => {
  await page.screenshot({ path: 'docs/v5/screenshots/food/393x852-de-CH-' + key + '.png' });
  assert.deepEqual(await smallTargets(page, { width: 44, height: 44 }), []);
};
try {
  await page.clock.setSystemTime(new Date('2026-03-29T11:00:00Z'));
  await page.goto('http://127.0.0.1:4378/Momentum-App/');
  await onboard(page);
  await tap('Food');
  await day();
  await tap('Zurück');
  await day();
  await tap('Meine Meals');
  await tap('+ Neu');
  await input(0, 'Müesli');
  await tap('+ Zutat hinzufügen');
  await tap('Eigenes Lebensmittel anlegen');
  await input(0, 'Flocken');
  await input(2, 300);
  await tap('Speichern ›');
  await layer.locator('.quantity input').fill('400');
  await tap('1’200 kcal · hinzufügen');
  await input(2, 4);
  await layer.getByText('300 kcal', { exact: true }).waitFor();
  await shot('rezept');
  await tap('Speichern');
  await layer.locator('.result .stretch').filter({ hasText: 'Müesli' }).click();
  await tap('Favoriten · Müesli');
  await tap('Zurück');
  await tap('Zurück');
  await tap('Frühstück +');
  await layer.locator('.result .stretch').filter({ hasText: 'Müesli' }).click();
  await layer.locator('.quantity input').fill('1,5');
  await shot('anderthalb');
  await tap('450 kcal · hinzufügen');
  await tap('Fertig');
  await day();
  const [old] = await rows();
  assert.equal(old.date, '2026-03-28');
  assert.equal(old.amount, 1.5);
  assert.equal(old.slot, 'breakfast');
  assert.equal(old.food.yield, 4);
  await tap('Weiter');
  await day();
  await tap('Meine Meals');
  await tap('Bearbeiten');
  await input(2, 2);
  await tap('Speichern');
  await layer.getByText(/600 kcal/).waitFor();
  await tap('Zurück');
  await tap('Frühstück');
  await tap('Von gestern kopieren · 450 kcal');
  await tap('Zurück');
  await day();
  const copy = (await rows()).find((r) => r.date === '2026-03-29');
  assert.notEqual(copy.id, old.id);
  assert.deepEqual(copy.food, old.food);
  await tap('Frühstück');
  await layer.locator('.food-row').filter({ hasText: 'Müesli' }).click();
  await layer.locator('select').selectOption('dinner');
  await layer.locator('.quantity input').fill('0,5');
  await tap('150 kcal · Speichern');
  await tap('Zurück');
  await day();
  assert.equal((await rows()).find((r) => r.id === copy.id).slot, 'dinner');
  await tap('Rückgängig');
  await page.locator('.food-ring').filter({ hasText: '450' }).waitFor();
  await page.reload();
  await tap('Food');
  await day();
  assert.deepEqual(
    (await rows()).sort((a, b) => a.date.localeCompare(b.date)),
    [old, copy],
  );
  const recipe = (await dumpDatabase(page)).stores.foods.find((f) => f.id === old.food.id);
  assert.equal(recipe.favorite, true);
  assert.equal(recipe.food.yield, 2);
  assert.deepEqual(errors, []);
  console.log('F3 · 450 kcal, recipe versions, copy over DST, slot and quantity, undo, reload, favorite OK');
} finally {
  await browser.close();
  server.close();
}
