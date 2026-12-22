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
  await tap('Vorheriger Tag');
  await day();
  await tap('Meine Meals');
  await tap('Erstes Meal erstellen');
  // Nothing is stored before it has a name and an ingredient, and the button says which is missing.
  const says = (name) => layer.getByRole('button', { name, exact: true }).waitFor();
  await tap('Speichern');
  await says('Name fehlt');
  await input(0, 'Müesli');
  await says('Zutat fehlt');
  assert.equal((await dumpDatabase(page)).stores.foods.length, 0);
  await tap('Zutat hinzufügen');
  await tap('Eigenes Lebensmittel anlegen');
  await input(0, 'Flocken');
  await input(1, 300);
  await tap('Speichern und Menge wählen');
  await layer.locator('.amount input').fill('400');
  await tap('Zum Meal · 1’200 kcal');
  // More ingredients can follow: the search stays until «Fertig».
  await layer.locator('.food-bar').getByText('1 Zutat · 1’200 kcal').waitFor();
  await tap('Fertig');
  await input(2, 4);
  await layer.getByText('ergibt 4 Portionen à 300 kcal').waitFor();
  await shot('rezept');
  // Back by accident loses nothing.
  await tap('Zurück');
  await tap('Erstes Meal erstellen');
  await layer.getByText('ergibt 4 Portionen à 300 kcal').waitFor();
  await tap('Speichern');
  await layer.locator('.meal-card__main').click();
  await tap('Favoriten · Müesli');
  await tap('Zurück');
  await tap('Zurück');
  await tap('Frühstück +');
  await layer.locator('.result .stretch').filter({ hasText: 'Müesli' }).click();
  await layer.locator('.amount input').fill('1,5');
  await shot('anderthalb');
  await tap('Zum Frühstück · 450 kcal');
  await tap('Fertig');
  await day();
  const [old] = await rows();
  assert.equal(old.date, '2026-03-28');
  assert.equal(old.amount, 1.5);
  assert.equal(old.slot, 'breakfast');
  assert.equal(old.food.yield, 4);
  await tap('Nächster Tag');
  await day();
  await tap('Meine Meals');
  await tap('Müesli · Bearbeiten');
  await input(2, 2);
  await layer.getByText('ergibt 2 Portionen à 600 kcal').waitFor();
  await tap('Speichern');
  // The row says what its plus enters: as much as last time, by today's recipe.
  await layer.getByText('1½ Portionen · 900 kcal').waitFor();
  await tap('Zurück');
  await layer.locator('.meal-row__open').first().click();
  await tap(/^Wie gestern · 450 kcal/);
  // The meal of the day stays open: it now holds the copy.
  const eaten = layer.locator('.eaten-row').filter({ hasText: 'Müesli' });
  await eaten.waitFor();
  const copy = (await rows()).find((r) => r.date === '2026-03-29');
  assert.notEqual(copy.id, old.id);
  assert.deepEqual(copy.food, old.food);
  await eaten.click();
  await tap('Abendessen');
  await layer.locator('.amount input').fill('0,5');
  await tap('Speichern · 150 kcal');
  // Back on the breakfast, which no longer holds it.
  await layer.locator('.slot-empty').waitFor();
  assert.equal((await rows()).find((r) => r.id === copy.id).slot, 'dinner');
  await tap('Rückgängig');
  await eaten.waitFor();
  await tap('Zurück');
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
