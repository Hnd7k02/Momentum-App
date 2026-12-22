import { launch, phone, DB, dumpDatabase, onboard, openSearch, typeSet, settle } from './lib.mjs';
import { servePages } from './pages-server.mjs';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { mkdirSync } from 'node:fs';
assert.equal(DB, 'momentum-gym-v5-test');
const server = await servePages({ dir: resolve(process.env.DIST_APP ?? 'dist'), port: 4372 });
const browser = await launch({ args: process.env.GL ? ['--enable-unsafe-swiftshader'] : ['--disable-webgl'] });
const page = await browser.newPage({
  ...phone,
  deviceScaleFactor: 1,
  permissions: [],
  reducedMotion: process.env.GL ? 'reduce' : 'no-preference',
});
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.setDefaultTimeout(process.env.GL ? 120000 : 25000);
const external = [];
page.on('request', (r) => {
  const url = new URL(r.url());
  if (['http:', 'https:'].includes(url.protocol) && url.hostname !== '127.0.0.1') external.push(url.hostname);
});
if (process.env.GL)
  await page.addInitScript(() => {
    // Watch draw submissions, including those on a detached canvas.
    window.bodyDraws = 0;
    const draw = WebGL2RenderingContext.prototype.drawElements;
    WebGL2RenderingContext.prototype.drawElements = function (...args) {
      window.bodyDraws++;
      return draw.apply(this, args);
    };
  });
const loaded = async () => {
  await l('.home-stage .body-viewer[data-state=shown]').waitFor();
  assert.equal(await l('.home-stage canvas').count(), 1);
  assert.ok(await page.evaluate(() => window.bodyDraws > 0));
};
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
  const path =
    (process.env.SCREEN_ROOT ?? 'docs/v5/screenshots') +
    '/' +
    area +
    '/' +
    width +
    'x' +
    height +
    '-de-CH-' +
    key +
    '.png';
  mkdirSync((process.env.SCREEN_ROOT ?? 'docs/v5/screenshots') + '/' + area, { recursive: true });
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
  const free = page.locator('.plan-chooser .plan-choice--free');
  await Promise.race([workout(page).waitFor({ state: 'visible' }), free.waitFor({ state: 'visible' })]).catch(
    () => undefined,
  );
  if ((await workout(page).count()) === 0) {
    // Within a moment a second tap at the foot is the same tap (D276).
    await page.waitForTimeout(400);
    await free.click();
  }
  await workout(page).waitFor({ state: 'visible' });
  await page
    .waitForFunction(() => !document.querySelector('.workout__scroll[aria-busy="true"]'), null, { timeout: 8000 })
    .catch(() => undefined);
  await settle(page);
}
async function pick(page, name) {
  await openSearch(page);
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
// Device report: a heavier multi-rep set must not replace a manual single.
async function verifyReps() {
  const user = await browser.newPage({ ...phone, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  user.on('pageerror', (e) => errors.push(e.message));
  const click = (name) => user.getByRole('button', { name, exact: true }).click();
  try {
    await user.goto('http://127.0.0.1:4372/Momentum-App/');
    await onboard(user);
    await click('Hall of Fame');
    await user.locator('.pr-shortcuts').getByRole('button', { name: 'Bankdrücken' }).click();
    await user.locator('.pr-figure input').fill('51');
    await user.locator('.pr-attempt .pr-head button').click();
    assert.equal((await dumpDatabase(user)).stores.prAttempts.length, 0);
    await click('Neuer Versuch');
    await user.locator('.pr-query input').fill('Bankdrücken');
    await user.locator('.pr-query input').press('Enter');
    await user.locator('.pr-figure input').fill('52,5');
    await click('Geschafft');
    await user.waitForTimeout(400);
    await click('Fertig');
    await user.locator('.pr-head button').first().click();
    await startFree(user);
    await pick(user, 'Bankdrücken');
    await logSet(user, 'Bankdrücken', 1, 60, 3);
    await user.locator('.workout-set--done').first().waitFor();
    assert.equal(await user.locator('.single-notice').count(), 0);
    await user.locator('.workout-end').click();
    await user.locator('.workout--done .workout__scroll[aria-busy=false]').waitFor();
    await click('Fertig');
    await click('Hall of Fame');
    assert.match(await user.locator('.pr-slide').innerText(), /52,5/);
    assert.match(await user.locator('.pr-rule').innerText(), /60\skg × 3/);
    mkdirSync((process.env.SCREEN_ROOT ?? 'docs/v5/screenshots') + '/pr', { recursive: true });
    await user.screenshot({
      path: (process.env.SCREEN_ROOT ?? 'docs/v5/screenshots') + '/pr/393x852-de-CH-mehrfach.png',
    });
    await user.locator('.pr-head button').first().click();
    await startFree(user);
    await pick(user, 'Bankdrücken');
    await logSet(user, 'Bankdrücken', 1, 60, 1);
    assert.match(await user.locator('.single-notice').innerText(), /\+7,5/);
    await user.goBack();
    await click('Hall of Fame');
    assert.match(await user.locator('.pr-slide').innerText(), /60/);
    await user.locator('.pr-slide').click();
    // Both records are of today: two rows, and no line for a single day.
    assert.equal(await user.locator('.pr-history .pr-row').count(), 2);
    assert.equal(await user.locator('.pr-stair').count(), 0);
    assert.match(await user.locator('.pr-history .pr-row').first().innerText(), /Geschafft im Training/);
    assert.equal((await dumpDatabase(user)).stores.prAttempts.length, 1);
    console.log('52.5 kg manual → 60 × 3 unchanged → 60 × 1 +7.5 kg');
  } finally {
    await user.close();
  }
}
try {
  await page.goto('http://127.0.0.1:4372/Momentum-App/');
  await onboard(page);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  assert.equal((await dumpDatabase(page)).version, 8);
  if (process.env.GL) {
    await loaded();
    await snap('gym', 'start');
  }
  await startFree(page);
  await pick(page, 'Bankdrücken');
  await logSet(page, 'Bankdrücken', 1, 110, 1);
  await page.waitForTimeout(550);
  await snap('gym', 'single');
  await page.goBack();
  await tap('Food');
  await l('.food-ring').waitFor();
  await snap('food', 'start');
  assert.equal(await l('canvas,video').count(), 0);
  if (process.env.GL) {
    await page.waitForTimeout(1200);
    const draws = await page.evaluate(() => window.bodyDraws);
    await page.waitForTimeout(1000);
    assert.equal(await page.evaluate(() => window.bodyDraws), draws);
    console.log('Food idle, no WebGL draws');
  }
  await tap('Nächster Tag');
  await tap('Gym');
  if (process.env.GL) await loaded();
  await btn('Training fortsetzen').click();
  await l('.workout-set--done').first().waitFor();
  assert.equal((await read()).gymSessions.length, 1);
  await page.goBack();
  await tap('Food');
  await l('.food-date__day').click();
  await tap(/^Ziele/);
  await tap('Von Hand eingeben');
  for (const [name, v] of [['Kalorien pro Tag', 2400], ['Protein (g)', 180], ['Fett (g)', 72]]) await fill(name, v);
  await tap('Kohlenhydrate anpassen');
  assert.equal(await page.getByLabel('Kohlenhydrate (g)', { exact: true }).inputValue(), '258');
  await snap('food', 'ziele');
  await tap('Ziele speichern');
  await tap('Frühstück +');
  await l(visible + '.food-query').fill('Hafer');
  await snap('food', 'suche');
  await l(visible + '.food-way').filter({ hasText: '«Hafer» selbst eintragen' }).click();
  await input(0, 'Test Skyr');
  await input(1, '63');
  await input(2, '9');
  await input(6, '200');
  await tap('Speichern und Menge wählen');
  await snap('food', 'portion');
  await tap('½ Portion');
  await btn('Zum Frühstück · 63 kcal').waitFor();
  await tap('1 Portion');
  await btn('Zum Frühstück · 126 kcal').dblclick();
  await l('.food-bar').waitFor();
  await page.waitForTimeout(500);
  assert.equal((await read()).foodEntries.length, 1);
  await tap('Eigenes Lebensmittel anlegen');
  await input(0, 'Bowl');
  await input(1, '1514');
  await tap('Speichern und Menge wählen');
  await page.waitForTimeout(400);
  await tap('Zum Frühstück · 1’514 kcal');
  await tap('Fertig');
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
  await l('.meal-row__open').first().click();
  await tap('Als Meal sichern');
  await input(0, 'Morgen');
  await snap('food', 'meal');
  await tap('Speichern');
  await tap('Zurück');
  await tap('Scannen');
  await page.waitForTimeout(800);
  await snap('food', 'kamera');
  await input(0, '123');
  await l(visible + 'input').first().blur();
  await l(visible + '[role=alert]').waitFor();
  await tap('Zurück');
  await page.context().setOffline(true);
  await page.reload();
  await tap('Food');
  await l('.food-ring').waitFor();
  assert.match(await l('.food-ring').innerText(), /760/);
  await tap('Eintragen');
  await l(visible + '.food-query').fill('Hafer');
  await l(visible + '.result').first().waitFor();
  await tap('Zurück');
  await tap('Gym');
  if (process.env.GL) await loaded();
  await snap('gym', 'fortsetzen');
  await tap('Training fortsetzen');
  await l('.workout-set--done').first().waitFor();
  await l('.workout-end').click();
  await l('.workout--done .workout__scroll[aria-busy=false]').waitFor();
  assert.equal(await l('.done-milestone').count(), 0);
  await snap('gym', 'abschluss');
  await tap('Fertig');
  await tap('Hall of Fame');
  await l('.pr-slide').click();
  await l('.pr-history .pr-row').first().click();
  await l('.workout [data-source]').waitFor();
  assert.equal((await read()).prAttempts.length, 0);
  assert.equal((await read()).gymSessions.length, 1);
  assert.equal((await read()).gymSets.length, 1);
  await snap('gym', 'quelle');
  assert.deepEqual(external, []);
  await verifyReps();
  assert.deepEqual(errors, []);
} catch (e) {
  console.log(errors, (await page.locator('body').innerText()).slice(0, 400));
  throw e;
} finally {
  await browser.close();
  server.close();
}
