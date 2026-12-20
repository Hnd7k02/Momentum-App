import { launch, phone, DB, dumpDatabase, onboard, typeSet, settle } from './lib.mjs';
import { servePages } from './pages-server.mjs';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { mkdirSync } from 'node:fs';
assert.equal(DB, 'momentum-gym-v5-test');
const server = await servePages({ dir: resolve(process.env.DIST_APP ?? 'dist'), port: 4372 });
const browser = await launch({ args: process.env.GL ? ['--enable-unsafe-swiftshader'] : ['--disable-webgl'] });
const page = await browser.newPage({ ...phone, deviceScaleFactor: 1, permissions: [] });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.setDefaultTimeout(25000);
const l = (s) => page.locator(s),
  btn = (name) => page.getByRole('button', { name, exact: true }),
  tap = async (name) => {
    await btn(name).click();
    await page.waitForTimeout(180);
  };
const fill = (name, v) => page.getByLabel(name, { exact: true }).fill(String(v));
const visible = '.food-layer:not([hidden]) ';
const input = (i, v) =>
  l(visible + 'input')
    .nth(i)
    .fill(String(v));
const snap = async (area, key) => {
  await page.waitForTimeout(320);
  const { width, height } = page.viewportSize();
  const path = 'docs/v5/screenshots/' + area + '/' + width + 'x' + height + '-de-CH-' + key + '.png';
  mkdirSync('docs/v5/screenshots/' + area, { recursive: true });
  await page.screenshot({ path });
  console.log(path);
  assert.deepEqual(
    await page.evaluate(() =>
      Array.from(document.querySelectorAll('.place__scroll,.food-body,.pr-scroll'))
        .filter((el) => el.scrollWidth > el.clientWidth + 1)
        .map((el) => el.className),
    ),
    [],
  );
};
const resize = (width) => page.setViewportSize({ width, height: width === 320 ? 568 : 852 });
const read = async () => (await dumpDatabase(page)).stores;
const workout = (page) => page.locator('.workout');
async function startFree(page) {
  await page.locator('.dock__start').click();
  // With a plan on the device the dock asks which workout.
  const free = page.getByRole('button', { name: /Freies Training/ });
  await Promise.race([workout(page).waitFor({ state: 'visible' }), free.waitFor({ state: 'visible' })]).catch(
    () => undefined,
  );
  if ((await workout(page).count()) === 0) await free.click();
  await workout(page).waitFor({ state: 'visible' });
  await page
    .waitForFunction(() => !document.querySelector('.workout__scroll[aria-busy="true"]'), null, { timeout: 8000 })
    .catch(() => undefined);
  await settle(page);
}
async function pick(page, name) {
  await page.locator('.workout-add-exercise').click();
  await page.getByRole('textbox', { name: 'Suchen' }).fill(name);
  await page.waitForTimeout(250);
  await page
    .locator('.gym-picker__row')
    .filter({ has: page.locator('.gym-picker__name', { hasText: new RegExp(`^${name}$`) }) })
    .click();
  await page.getByRole('button', { name: '1 hinzufügen', exact: true }).click();
  await page.locator('.workout-stage__name', { hasText: new RegExp(`^${name}$`) }).waitFor({ state: 'visible' });
  await settle(page);
}
/** Types a set into the open row — the row of that exercise and number — and confirms it (D251). */
async function logSet(page, exercise, number, kg, reps) {
  if ((await page.locator('.workout-set--open').count()) === 0) {
    await page.locator('.workout-add').click();
    await page.locator('.workout-set--open').waitFor({ state: 'visible' });
  }
  await page
    .getByLabel(`Gewicht in Kilogramm, ${exercise}, Satz ${number}`, { exact: true })
    .waitFor({ state: 'visible' });
  await typeSet(page, [String(kg).replace('.', ','), String(reps)]);
}
try {
  await page.goto('http://127.0.0.1:4372/Momentum-App/');
  await onboard(page);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  assert.equal((await dumpDatabase(page)).version, 7);
  if (process.env.GL) await snap('gym', 'start');
  await startFree(page);
  await pick(page, 'Bankdrücken');
  await logSet(page, 'Bankdrücken', 1, 110, 1);
  await page.waitForTimeout(550);
  await snap('gym', 'single');
  await page.goBack();
  await tap('Food');
  await l('.food-ring').waitFor();
  await snap('food', 'start');
  await tap('Weiter');
  await tap('Gym');
  await btn('Training fortsetzen').click();
  await l('.workout-set--done').first().waitFor();
  assert.equal((await read()).gymSessions.length, 1);
  await page.goBack();
  await tap('Food');
  await l('.food-date button:nth-child(2)').click();
  await tap('Ziele');
  for (const [i, v] of [2400, 180, 72].entries()) await input(i, v);
  await l('input[type=checkbox]').check();
  assert.match(
    await l(visible + '.card')
      .first()
      .innerText(),
    /258/,
  );
  await snap('food', 'ziele');
  await tap('Ziele speichern');
  await tap('Frühstück +');
  await l('.food-query').fill('Hafer');
  await snap('food', 'suche');
  await tap('Manuell');
  await input(0, 'Test Skyr');
  await input(2, '63');
  await input(3, '9');
  await input(6, '200');
  await tap('Speichern ›');
  await snap('food', 'portion');
  await tap('½ Portion');
  await btn('63 kcal · hinzufügen').waitFor();
  await tap('1 Portion');
  await btn('126 kcal · hinzufügen').dblclick();
  await l('.food-ring').waitFor();
  assert.equal((await read()).foodEntries.length, 1);
  await tap('Suche');
  await tap('Manuell');
  await input(0, 'Bowl');
  await input(2, '1514');
  await tap('Speichern ›');
  await tap('1’514 kcal · hinzufügen');
  await l('.food-ring').waitFor();
  assert.match(await l('.food-ring').innerText(), /760/);
  await page.waitForTimeout(5500);
  for (const w of [320, 360, 430, 393]) {
    await resize(w);
    await snap('food', 'ring');
  }
  await tap('Vitamine & Mineralien');
  await snap('food', 'mikros');
  await tap('Zurück');
  await l('.macro-cols button').last().click();
  await snap('food', 'makros');
  await tap('Zurück');
  await tap('Frühstück');
  await tap('Als Meal sichern');
  await input(0, 'Morgen');
  await snap('food', 'meal');
  await tap('Speichern');
  await tap('Zurück');
  await tap('Scannen');
  await page.waitForTimeout(800);
  await snap('food', 'kamera');
  await input(0, '123');
  await l(visible + '[role=status]').waitFor();
  await tap('Zurück');
  await page.context().setOffline(true);
  await page.reload();
  await tap('Food');
  await l('.food-ring').waitFor();
  assert.match(await l('.food-ring').innerText(), /760/);
  await tap('Suche');
  await l('.food-query').fill('Hafer');
  await l('.result').first().waitFor();
  await tap('Zurück');
  await tap('Gym');
  await snap('gym', 'fortsetzen');
  await tap('Training fortsetzen')
  await l('.workout-set--done').first().waitFor()
  await tap('Training beenden')
  await l('.workout--done .workout__scroll[aria-busy=false]').waitFor()
  assert.equal(await l('.done-milestone').count(),0)
  await snap('gym','abschluss')
  await tap('Fertig')
  await tap('PR')
  await l('.pr-slide').click()
  await l('.pr-history .pr-row').first().click()
  await l('.workout [data-source]').waitFor()
  assert.equal((await read()).prAttempts.length,0)
  assert.equal((await read()).gymSessions.length,1)
  assert.equal((await read()).gymSets.length,1)
  await snap('gym','quelle')
  assert.deepEqual(errors, []);
} catch (e) {
  console.log(errors, (await page.locator('body').innerText()).slice(0, 400));
  throw e;
} finally {
  await browser.close();
  server.close();
}
