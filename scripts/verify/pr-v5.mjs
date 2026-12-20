import { launch, phone, DB, dumpDatabase, onboard } from './lib.mjs';
import { servePages } from './pages-server.mjs';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { mkdirSync } from 'node:fs';
assert.equal(DB, 'momentum-gym-v5-test');
const server = await servePages({ dir: resolve(process.env.DIST_APP ?? 'dist'), port: 4373 });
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
try {
  await page.goto('http://127.0.0.1:4373/Momentum-App/');
  await onboard(page);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  assert.equal((await dumpDatabase(page)).version, 7);
  await tap('PR');
  await l('.pr-primary').waitFor();
  await snap('pr', 'leer');
  await tap('Ersten PR eintragen');
  const choose = async (key) => l('.pr-picker [data-exercise=' + key + ']').click();
  const load = (v) => l('.pr-figure input').fill(String(v));
  const days = async (n) =>
    l('.pr-row input').fill(new Date(Date.now() - n * 86400000).toISOString().slice(0, 10));
  const add = async (key, kg, n = 0) => {
    if (key) {
      await tap('Übung suchen');
      await choose(key);
    } else await l('.pr-primary').click();
    await load(kg);
    if (n) await days(n);
    await tap('Geschafft');
    await tap('Fertig');
  };
  await l('.pr-query input').fill('Bank');
  assert.equal(await l('.pr-picker .pr-row').first().getAttribute('data-exercise'), 'ex_bench_press');
  await snap('pr', 'suche');
  await choose('ex_bench_press');
  await load(100);
  await days(30);
  await tap('Geschafft');
  await tap('Fertig');
  await snap('pr', 'eins');
  await add(null, 105, 14);
  await add(null, 110, 7);
  await l('.pr-primary').click();
  const field = l('.pr-figure input');
  assert.equal(await field.inputValue(), '');
  assert.ok(await field.evaluate((el) => document.activeElement === el && el.inputMode === 'decimal'));
  assert.equal(await l('.pr-controls').count(), 0);
  assert.equal(await btn('Geschafft').isDisabled(), true);
  assert.equal(await btn('Nicht geschafft').isDisabled(), true);
  await snap('pr', 'eingabe');
  for (const bad of ['0', '1,25,5', '-20', '11001']) {
    await load(bad);
    assert.ok(await btn('Geschafft').isDisabled());
  }
  await load('112,5');
  await days(-2);
  assert.ok(await btn('Geschafft').isDisabled());
  await days(0);
  await field.press('Enter');
  assert.equal(await field.evaluate((el) => document.activeElement === el), false);
  assert.equal((await read()).prAttempts.length, 3);
  assert.equal(await l('.pr-feedback').innerText(), '+2,5 kg');
  await snap('pr', 'versuch');
  await l('.pr-choice').click();
  await l('.pr-query input').fill('Kabel');
  assert.ok((await l('.pr-picker .pr-row').count()) > 0);
  await l('.pr-head button').first().click();
  assert.equal(await l('.pr-figure input').inputValue(), '112,5');
  await load('118,75');
  assert.equal(await l('.pr-feedback').innerText(), '+8,75 kg');
  await load('111.25');
  assert.equal(await l('.pr-feedback').innerText(), '+1,25 kg');
  await load('112,5');
  await tap('Geschafft');
  await page.waitForTimeout(920);
  await snap('pr', 'erfolg');
  await tap('Fertig');
  await l('.pr-slide').click();
  await snap('pr', 'verlauf');
  await l('.pr-primary').click();
  await load('115');
  await tap('Nicht geschafft');
  await snap('pr', 'fehlversuch');
  assert.equal(await l('.pr-curve circle').count(), 4);
  await l('.pr-head button').first().click();
  await page.waitForTimeout(350);
  await tap('Optionen');
  await tap('Als Favorit festlegen');
  const keys = await page.evaluate(async (db) => {
    const store = await new Promise((r) => {
      const req = indexedDB.open(db);
      req.onsuccess = () => r(req.result);
    });
    const a = await new Promise((r) => {
      const req = store.transaction('exercises').objectStore('exercises').getAll();
      req.onsuccess = () => r(req.result);
    });
    store.close();
    return a
      .filter((e) => e.id !== 'ex_bench_press' && (e.loadType ?? 'external') === 'external')
      .map((e) => e.id);
  }, DB);
  const ids = [...new Set(['ex_deadlift', 'ex_squat', 'ex_overhead_press', ...keys])].filter((k) =>
    keys.includes(k),
  );
  for (let i = 0; i < 3; i++) await add(ids[i], [180, 150, 65][i], i + 1);
  await l('.pr-head button').first().click();
  await page.waitForTimeout(350);
  await tap('PR');
  await l('.pr-slide').waitFor();
  assert.match(await l('.pr-slide').innerText(), /Bankdrücken/);
  const list = await l('.pr-list').innerText();
  await snap('pr', 'favorit');
  async function swipe(direction) {
    const rect = await l('.pr-slide').boundingBox();
    const x = rect.x + rect.width / 2,
      y = rect.y + rect.height / 2;
    await page.mouse.move(x - direction * 90, y);
    await page.mouse.down();
    await page.mouse.move(x + direction * 90, y, { steps: 5 });
    await page.mouse.up();
    await page.waitForTimeout(120);
  }
  for (const d of [1, -1, 1, -1]) {
    await swipe(d);
    assert.equal(await l('.pr-indicator span').textContent(), (d > 0 ? '4' : '1') + ' von 4');
    assert.equal(await l('.pr-list').innerText(), list);
  }
  for (const width of [320, 360, 430, 393]) {
    await resize(width);
    await snap('pr', 'liste');
    for (const selector of ['.pr-collection b', '.pr-find']) {
      const lines = await l(selector).evaluate((el) => {
        const range = document.createRange();
        range.selectNodeContents(el.matches("b") ? el : el.lastChild);
        return new Set(Array.from(range.getClientRects(), rect => Math.round(rect.top))).size;
      });
      assert.equal(lines, 1, selector + ' at ' + width);
    }
  }
  for (let i = 3; i < 11; i++) await add(ids[i], 60 + i, i + 1);
  await l('.pr-head button').first().click();
  await page.waitForTimeout(350);
  await tap('PR');
  await swipe(1);
  assert.equal(await l('.pr-indicator span').textContent(), '12 von 12');
  await snap('pr', 'zwoelf');
  await swipe(-1);
  assert.equal(await l('.pr-indicator span').textContent(), '1 von 12');
  assert.equal((await read()).gymSessions.length, 0);
  assert.equal((await read()).prAttempts.length, 16);
  assert.deepEqual(errors, []);
} catch (e) {
  console.log(errors, (await page.locator('body').innerText()).slice(0, 400));
  throw e;
} finally {
  await browser.close();
  server.close();
}
