// Privacy (no implicit lookup), out-of-order replies, tap targets and keyboard navigation.
import { launch, phone, DB, dumpDatabase, onboard, smallTargets } from './lib.mjs';
import { servePages } from './pages-server.mjs';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
assert.equal(DB, 'momentum-gym-v5-test');
const server = await servePages({ dir: resolve(process.env.DIST_APP ?? 'dist'), port: 4375 });
const browser = await launch({ args: ['--disable-webgl'] });
const page = await browser.newPage({ ...phone, deviceScaleFactor: 1, locale: 'de-CH', reducedMotion: 'reduce' });
const l = (s) => page.locator(s),
  btn = (name) => page.getByRole('button', { name, exact: true }),
  tap = async (name) => {
    await btn(name).click();
    await page.waitForTimeout(260);
  };
const read = async () => (await dumpDatabase(page)).stores;
const active = '.food-layer:not([hidden]) ';
const fill = (i, v) =>
  l(active + 'input')
    .nth(i)
    .fill(String(v));
let lang = 'de-CH';
const snap = async (key) => {
  await page.waitForTimeout(300);
  const { width, height } = page.viewportSize();
  await page.screenshot({
    path: 'docs/v5/screenshots/food/' + width + 'x' + height + '-' + lang + '-' + key + '.png',
  });
  assert.equal(await l(active + '.place__scroll').evaluate((el) => el.scrollWidth - el.clientWidth), 0);
  assert.deepEqual(await smallTargets(page, { height: 44, width: 44 }), []);
  console.log(key);
};
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
let hits = 0,
  answer;
const delayed = new Promise((r) => (answer = r));
await page.route('https://search.openfoodfacts.org/**', async (route) => {
  hits++;
  const url = new URL(route.request().url());
  if (url.searchParams.get('q') === 'Alt') await delayed;
  const name = url.searchParams.get('q');
  await route.fulfill({
    json: {
      hits: [
        {
          code: '3017620422003',
          product_name: name + ' Fixture',
          nutriments: { 'energy-kcal_100g': 252, proteins_100g: 9 },
        },
      ],
    },
    headers: { 'Access-Control-Allow-Origin': '*' },
  });
});
try {
  await page.goto('http://127.0.0.1:4375/Momentum-App/');
  await onboard(page);
  await tap('Food');
  await tap(/^Ziele/);
  // The four questions once, straight through; what each of them asks, says
  // and refuses is v8-estimate.mjs.
  const choose = (name) => l(active + '.option').filter({ has: page.locator('b').getByText(name, { exact: true }) }).click();
  const number = (name, v) => page.getByRole('textbox', { name, exact: true }).fill(String(v));
  await choose('Abnehmen');
  await tap('Weiter');
  await choose('Männlich');
  await number('Geburtsjahr', new Date().getFullYear() - 35);
  await number('Grösse in Zentimeter', 180);
  await tap('Weiter');
  await choose('Gemischt');
  await choose('Regelmässig');
  await tap('Weiter');
  await tap('Eintragen');
  await number('Körpergewicht in Kilogramm', 76);
  await tap('76 kg sichern');
  await number('Zielgewicht in Kilogramm', 74);
  await choose('200 kcal');
  await snap('berechnen');
  await tap('Vorschlag ansehen');
  assert.match(await l(active + '.goal-stage').innerText(), /2’890[\s\S]*3’090/);
  await snap('vorschlag');
  assert.equal((await read()).foodGoals.length, 0);
  await tap('Von Hand anpassen');
  await number('Kalorien pro Tag', 2400);
  await tap('Ziele speichern');
  await tap('Eintragen');
  const online = () => l(active + '.food-way').filter({ hasText: 'online suchen' }).click();
  await l(active + '.food-query').fill('Alt');
  assert.equal(hits, 0);
  await online();
  await l(active + '.food-query').fill('Bowl');
  await online();
  await page.getByText('Bowl Fixture', { exact: false }).first().waitFor();
  answer();
  await snap('online');
  assert.doesNotMatch(await l(active + '.food-body').innerText(), /Alt Fixture/);
  assert.equal(hits, 2);
  await l(active + '.result .stretch').filter({ hasText: 'Bowl Fixture' }).click();
  await tap('Favoriten · Bowl Fixture');
  await tap('Zurück');
  await tap('Zurück');
  await tap('Favoriten');
  await snap('favoriten');
  await l(active + '.result .stretch')
    .first()
    .click();
  await l(active + '.amount input').fill('1000');
  await tap(/ · 2’520 kcal$/);
  await tap('Fertig');
  await l('.food-ring').waitFor();
  await page.waitForTimeout(5000);
  assert.match(await l('.food-ring').innerText(), /120/);
  await snap('ueber');
  await tap('Nächster Tag');
  await l('.food-date__day span').filter({ hasNotText: 'Heute' }).waitFor();
  await tap('Vorheriger Tag');
  await l('.food-date__day span').filter({ hasText: 'Heute' }).waitFor();
  await tap('Scannen');
  await fill(0, '96385074');
  await page.context().setOffline(true);
  await tap('Online suchen');
  await snap('offline');
  await tap('Zurück');
  await tap('Eintragen');
  await l(active + '.food-query').fill('Hafer');
  await snap('lokal');
  await tap('Zurück');
  await tap('Gym');
  await tap('Einstellungen');
  await page.getByText('English', { exact: true }).click();
  await page.goBack();
  await tap('Food');
  lang = 'en';
  await page.setViewportSize({ width: 320, height: 568 });
  await page.addStyleTag({ content: ':root {font-size:120% !important;--safe-top:28px;--safe-bottom:24px}' });
  await l('.food-ring').waitFor();
  await snap('zoom');
  assert.deepEqual(errors, []);
} catch (e) {
  console.log(errors, (await l('body').innerText()).slice(0, 500));
  throw e;
} finally {
  answer();
  await browser.close();
  server.close();
}
