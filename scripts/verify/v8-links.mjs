import { resolve } from 'node:path';
import assert from 'node:assert/strict';
import { DB, launch, phone, dumpDatabase, typeSet } from './lib.mjs';
import { servePages } from './pages-server.mjs';
assert.equal(DB, 'momentum-gym-v8-test');
const server = await servePages({ dir: resolve(process.env.DIST_APP ?? 'dist'), base: '/v8/', port: 4396 });
const browser = await launch({ args: ['--disable-webgl'] });
const page = await browser.newPage({
  ...phone,
  deviceScaleFactor: 1,
  locale: 'de-CH',
  timezoneId: 'Europe/Zurich',
  reducedMotion: 'reduce',
});
page.setDefaultTimeout(18000);
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
const l = (s) => page.locator(s);
const tap = (name) => page.getByRole('button', { name, exact: true }).click();
const read = async () => (await dumpDatabase(page, DB)).stores;
const url = 'http://127.0.0.1:4396/v8/?open=';
const home = () => page.getByRole('button', { name: 'Training starten', exact: true }).waitFor();
const shot = async (name) => {
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'docs/v8/screenshots/393x852-' + name + '.png' });
};
try {
  await page.goto(url + 'gym');
  await l('.onboarding__name').fill('Alex');
  const next = () => l('.onboarding__button').click();
  await next();
  await tap('1 pro Woche');
  await next();
  await tap('kg Kilogramm');
  await next();
  await next();
  await home();
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  assert.equal(new URL(page.url()).search, '');
  assert.equal((await read()).gymSessions.length, 0);
  await l('.dock__start').click();
  // The dock offers the starter plans; a free workout is the last choice.
  await l('.plan-choice--free').click();
  await l('.workout-add-exercise').click();
  await page.getByRole('textbox', { name: 'Suchen' }).fill('Bankdrücken');
  await l('.gym-picker__name')
    .filter({ hasText: /^Bankdrücken$/ })
    .click();
  await tap('1 hinzufügen');
  await l('.workout-stage__name')
    .filter({ hasText: /^Bankdrücken$/ })
    .waitFor();
  if (!(await l('.workout-set--open').count())) await l('.workout-add').click();
  await typeSet(page, ['60', '3']);
  await l('.workout-set--done').first().waitFor();
  const active = await read();
  assert.equal(active.gymSessions.length, 1);
  assert.equal(active.gymSets.length, 1);
  await page.context().setOffline(true);
  await page.goto(url + 'scan');
  await page.getByText(/Kamera nicht verfügbar/).waitFor();
  // A number is judged once it is left, not while it is typed.
  const number = l('.food-layer:not([hidden]) input:not([type=file])').first();
  await number.fill('123');
  assert.equal(await l('.food-layer:not([hidden]) [role=alert]').count(), 0);
  await number.blur();
  await page.getByText('Ein Barcode hat 8, 12 oder 13 Ziffern.').waitFor();
  await shot('scan-link');
  assert.equal(new URL(page.url()).search, '');
  await tap('Zurück');
  await l('.food .dock').waitFor();
  await tap('Gym');
  await tap('Food');
  assert.equal(await l('video').count(), 0);
  assert.equal((await read()).foodEntries.length, 0);
  await page.goto(url + 'gym');
  await l('.workout-set--done').first().waitFor();
  await shot('gym-link');
  assert.deepEqual((await read()).gymSets, active.gymSets);
  assert.equal((await read()).gymSessions.length, 1);
  await tap('Training beenden');
  await page.getByText(/Wochenziel erreicht, Alex/).waitFor();
  await l('.done-week__text').scrollIntoViewIfNeeded();
  await shot('wochenziel');
  await tap('Fertig');
  await page.goto(url + 'gym');
  await home();
  await page.waitForTimeout(450);
  assert.equal(await l('.workout').count(), 0);
  assert.equal((await read()).gymSessions.length, 1);
  await page.goto(url + 'unknown');
  await home();
  assert.equal(await l('video').count(), 0);
  assert.deepEqual(errors, []);
  console.log(
    'Both cold starts offline, scanner fallback, resume only when active, no duplicate session, named weekly goal OK',
  );
} finally {
  await browser.close();
  server.close();
}
