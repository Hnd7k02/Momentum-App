import { launch, phone, DB, dumpDatabase, onboard } from './lib.mjs';
import { servePages } from './pages-server.mjs';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { mkdirSync } from 'node:fs';

/**
 * The PR room (docs/v5/03-pr.md): empty, the first single, an attempt by
 * steps and by typing, with the phone's keyboard up, the portal, one
 * exhibit's page, the order of the room, the gallery by finger, by key and
 * through the collection, and twelve exhibits. Every write can be taken
 * back, and no dialog ever opens.
 */
assert.equal(DB, 'momentum-gym-v5-test');
const server = await servePages({ dir: resolve(process.env.DIST_APP ?? 'dist'), port: 4373 });
const browser = await launch({ args: process.env.GL ? ['--enable-unsafe-swiftshader'] : ['--disable-webgl'] });
const page = await browser.newPage({ ...phone, deviceScaleFactor: 1, permissions: [] });
const cdp = await page.context().newCDPSession(page);
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('dialog', (dialog) => {
  errors.push('dialog: ' + dialog.message());
  void dialog.dismiss();
});
page.setDefaultTimeout(25000);

const l = (selector) => page.locator(selector);
const btn = (name) => page.getByRole('button', { name, exact: true });
const tap = async (name) => {
  await btn(name).click();
  // The next button often lies in the same place, and two quick taps there are one (D276).
  await page.waitForTimeout(400);
};
const text = async (selector) => (await l(selector).innerText()).replace(/\s+/g, ' ').trim();
const read = async () => (await dumpDatabase(page)).stores;
const stored = async () => (await read()).prAttempts.length;
const back = async () => {
  await l('.pr-head button').last().waitFor();
  await page.goBack();
  await page.waitForTimeout(350);
};
const snap = async (area, key) => {
  await page.waitForTimeout(400);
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

const field = l('.pr-figure input');
const load = (value) => field.fill(String(value));
const said = () => text('.pr-feedback');
const toast = () => text('.toast__message');
const undo = async () => {
  await tap('Rückgängig');
  await page.waitForTimeout(250);
};
const days = (n) =>
  l('.pr-date input').fill(new Date(Date.now() - n * 86400000).toISOString().slice(0, 10));
const choose = (key) => l('.pr-picker [data-exercise=' + key + ']').first().click();
/** A made single for the exhibit in view, or for another exercise. */
const add = async (key, kg, n = 0) => {
  await l('.pr-primary').click();
  if (key) {
    await l('.pr-choice').click();
    await choose(key);
  }
  await load(kg);
  if (n) await days(n);
  await tap('Geschafft');
  await tap('Fertig');
};
/** «Bankdrücken 1/4»: the exhibit in the light, and its place. */
const front = async () => {
  const name = await text('.pr-slide[aria-current] .pr-label__name');
  const slides = await l('.pr-slide').evaluateAll(list => list.map(s => s.hasAttribute('aria-current')));
  return name + ' ' + (slides.indexOf(true) + 1) + '/' + slides.length;
};

/** One finger across the exhibits, as a phone sends it: -1 to the next, 1 to the one before. */
async function swipe(direction, { down = 0 } = {}) {
  const box = await l('.pr-track').boundingBox();
  const x = box.x + box.width / 2 - direction * 110;
  const y = box.y + 120;
  const at = (step) => [{ x: x + direction * 22 * step, y: y - down * step, id: 0, radiusX: 8, radiusY: 8, force: 1 }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(0) });
  for (let step = 1; step <= 10; step += 1) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(step) });
    await page.waitForTimeout(16);
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(900);
}

/** A phone's keyboard: it takes the lower part of the display and tells only the visual viewport. */
const keyboard = (covers) =>
  page.evaluate((covers) => {
    if (covers) Object.defineProperty(visualViewport, 'height', { configurable: true, value: innerHeight - covers });
    else delete visualViewport.height;
    visualViewport.dispatchEvent(new Event('resize'));
  }, covers);

try {
  await page.goto('http://127.0.0.1:4373/Momentum-App/');
  await onboard(page);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  assert.equal((await dumpDatabase(page)).version, 8);

  /* ── Before the first PR ──────────────────────────────────────────── */
  await tap('PR');
  await l('.pr-primary').waitFor();
  assert.equal(await l('.pr-slide').count(), 0);
  assert.equal(await l('.pr-shortcuts .pr-row').count(), 3);
  await snap('pr', 'leer');
  await tap('Neuer Versuch');
  await l('.pr-query input').fill('Bank');
  assert.equal(await l('.pr-picker .pr-row').first().getAttribute('data-exercise'), 'ex_bench_press');
  await snap('pr', 'suche');
  await choose('ex_bench_press');
  assert.equal(await field.getAttribute('placeholder'), '20');
  assert.equal(await text('.pr-plates'), 'Nur die Stange, 20 kg');
  await load(100);
  assert.equal(await text('.pr-plates'), 'Stange 20 kg · pro Seite 25 + 15');
  assert.equal(await l('.pr-attempt [data-plate]').count(), 0);
  await days(30);
  assert.equal(await stored(), 0);
  await tap('Geschafft');
  assert.equal(await text('.pr-won h1'), 'Dein erster PR');
  await tap('Fertig');
  await snap('pr', 'eins');
  await add(null, 105, 14);
  await add(null, 110, 7);

  /* ── A new attempt: last time's record in grey, and nothing is stored before a tap ── */
  await l('.pr-primary').click();
  assert.equal(await field.inputValue(), '');
  assert.equal(await field.getAttribute('placeholder'), '110');
  assert.match(await said(), /^Dein Rekord vom /);
  assert.equal(await field.evaluate((el) => el.inputMode), 'decimal');
  await snap('pr', 'eingabe');
  await l('.pr-dial button').last().click();
  assert.equal(await field.inputValue(), '112,5');
  assert.equal(await said(), '2,5 kg mehr als dein Rekord');
  assert.equal(await text('.pr-plates'), 'Stange 20 kg · pro Seite 25 + 20 + 1,25');
  await tap('−10');
  assert.equal(await said(), '7,5 kg weniger als dein Rekord');
  for (const bad of ['0', '1,25,5', '-20', '11001']) {
    await load(bad);
    await tap('Geschafft');
    assert.equal(await said(), 'Prüfe das Gewicht');
  }
  // Nothing was lifted tomorrow.
  await days(-2);
  assert.equal(await text('.pr-date'), 'Heute');
  for (const [typed, more] of [['118,75', '8,75'], ['111.25', '1,25'], ['112,5', '2,5']]) {
    await load(typed);
    assert.equal(await said(), `${more} kg mehr als dein Rekord`);
  }
  await field.press('Enter');
  assert.equal(await field.evaluate((el) => document.activeElement === el), false);
  assert.equal(await stored(), 3);
  await snap('pr', 'versuch');
  // Another exercise and back: what was typed stays.
  await l('.pr-choice').click();
  assert.equal(await l('.pr-picker .pr-row').first().getAttribute('data-exercise'), 'ex_bench_press');
  await l('.pr-query input').fill('Kabel');
  assert.ok((await l('.pr-picker .pr-row').count()) > 0);
  await l('.pr-query input').fill('Klimmzug xy');
  assert.match(await text('.pr-picker [role=status]'), /Körpergewicht stehen hier nicht/);
  await page.goBack();
  await l('.pr-picker').waitFor({ state: 'detached' });
  assert.equal(await field.inputValue(), '112,5');
  // With the keyboard up the number and both buttons stand above it.
  for (const [width, covers] of [[393, 335], [320, 260]]) {
    await resize(width);
    await field.click();
    await keyboard(covers);
    const { height } = page.viewportSize();
    const button = await btn('Geschafft').boundingBox();
    const words = await l('.pr-feedback').boundingBox();
    assert.ok(button.y + button.height <= height - covers, 'the button above the keyboard at ' + width);
    assert.ok(words.y + words.height <= button.y, 'the number above the button at ' + width);
    await keyboard(0);
  }
  await resize(393);

  /* ── A new PR ─────────────────────────────────────────────────────── */
  await tap('Geschafft');
  await page.waitForTimeout(1700);
  assert.equal(await text('.pr-won h1'), 'Neuer PR');
  assert.equal(await text('.pr-won strong'), '+2,5 kg');
  await snap('pr', 'erfolg');
  await tap('Rückgängig');
  await page.waitForTimeout(300);
  assert.equal(await stored(), 3);
  await add(null, '112,5');

  /* ── One exhibit: its records, its attempts, and every write taken back ── */
  await l('.pr-slide').click();
  await l('.pr-history').waitFor();
  assert.equal(await l('.pr-stair > i').count(), 4);
  await snap('pr', 'verlauf');
  const rows = l('.pr-history .pr-row');
  await l('.pr-history .pr-primary').click();
  await load('112,5');
  await tap('Geschafft');
  assert.equal(await toast(), '112,5 kg gespeichert. Das stand an diesem Tag schon da.');
  assert.equal(await rows.count(), 5);
  await undo();
  assert.equal(await rows.count(), 4);
  await l('.pr-history .pr-primary').click();
  await load('115');
  await tap('Nicht geschafft');
  assert.equal(await toast(), '115 kg als nicht geschafft gespeichert');
  assert.equal(await rows.count(), 5);
  assert.equal(await l('.pr-stair > i').count(), 4);
  await l('.pr-history .pr-scroll').evaluate((el) => el.scrollTo(0, el.scrollHeight));
  await snap('pr', 'fehlversuch');
  await rows.first().click();
  assert.equal(await field.getAttribute('placeholder'), '115');
  await tap('Entfernen');
  assert.equal(await toast(), 'Versuch entfernt');
  assert.equal(await rows.count(), 4);
  await undo();
  assert.equal(await rows.count(), 5);
  await rows.nth(1).click();
  await load('113');
  await tap('Geschafft');
  assert.equal(await toast(), 'Versuch korrigiert');
  assert.equal(await text('.pr-history .pr-weight'), '113 kg');
  await undo();
  assert.equal(await text('.pr-history .pr-weight'), '112,5 kg');
  await l('.pr-history .pr-scroll').evaluate((el) => el.scrollTo(0, 0));
  await tap('Ganz nach vorne');
  assert.equal(await toast(), 'Bankdrücken steht jetzt ganz vorne');
  assert.equal(await l('.pr-front').getAttribute('aria-pressed'), 'true');
  await back();
  await l('.pr-history').waitFor({ state: 'detached' });

  /* ── Four exhibits, the chosen one first ──────────────────────────── */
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
  // What was just lifted is in the light; on the next visit the chosen one is.
  assert.match(await front(), /4\/4$/);
  const again = async () => {
    await page.goBack();
    await page.waitForTimeout(350);
    await tap('PR');
    await l('.pr-slide').first().waitFor();
    await page.waitForTimeout(300);
  };
  await again();
  assert.equal(await front(), 'Bankdrücken 1/4');
  await snap('pr', 'favorit');
  const collection = await l('.pr-collection').innerText();
  for (const [direction, place] of [[-1, 2], [-1, 3], [1, 2], [1, 1], [1, 1]]) {
    await swipe(direction);
    assert.match(await front(), new RegExp(` ${place}/4$`));
    assert.equal(await l('.pr-collection').innerText(), collection);
  }
  assert.equal(await l('.pr-history').count(), 0);
  // A finger that goes up scrolls the page, and the exhibit stays.
  await swipe(0, { down: 22 });
  assert.ok((await l('.achievements-place > .pr-scroll').evaluate((el) => el.scrollTop)) > 60);
  assert.match(await front(), / 1\/4$/);
  // A tile brings its exhibit into the light.
  await l('.pr-tile').nth(2).click();
  await page.waitForTimeout(900);
  assert.equal(await l('.achievements-place > .pr-scroll').evaluate((el) => el.scrollTop), 0);
  assert.match(await front(), / 3\/4$/);
  await l('.pr-slide[aria-current] button').focus();
  for (const [key, place] of [['ArrowRight', 4], ['ArrowRight', 4], ['Home', 1], ['ArrowRight', 2], ['ArrowLeft', 1]]) {
    await page.keyboard.press(key);
    await page.waitForTimeout(700);
    assert.match(await front(), new RegExp(` ${place}/4$`));
    assert.ok(await l('.pr-slide[aria-current] button').evaluate((el) => document.activeElement === el));
  }
  await page.keyboard.press('Enter');
  await l('.pr-history').waitFor();
  await page.keyboard.press('Escape');
  await l('.pr-history').waitFor({ state: 'detached' });
  await page.waitForTimeout(300);
  assert.ok(await l('.pr-slide[aria-current] button').evaluate((el) => document.activeElement === el));
  const rest = () => page.evaluate(() => document.activeElement.blur());
  await rest();
  for (const width of [320, 360, 430, 393]) {
    await resize(width);
    await snap('pr', 'liste');
    for (const selector of ['.pr-slide[aria-current] .pr-label__name', '.pr-slide[aria-current] .pr-weight', '.pr-primary']) {
      const lines = await l(selector).evaluate((el) => {
        const range = document.createRange();
        range.selectNodeContents(el);
        const tops = Array.from(range.getClientRects(), (rect) => rect.top + rect.height / 2);
        return Math.max(...tops) - Math.min(...tops);
      });
      assert.ok(lines < 40, selector + ' at ' + width);
    }
  }

  /* ── Twelve ───────────────────────────────────────────────────────── */
  for (let i = 3; i < 11; i++) await add(ids[i], 60 + i, i + 1);
  await again();
  assert.equal(await front(), 'Bankdrücken 1/12');
  assert.equal(await l('.pr-tile').count(), 12);
  await l('.pr-slide[aria-current] button').focus();
  await page.keyboard.press('End');
  await page.waitForTimeout(500);
  assert.match(await front(), / 12\/12$/);
  await rest();
  await snap('pr', 'zwoelf');
  assert.equal((await read()).gymSessions.length, 0);
  assert.equal(await stored(), 16);
  assert.deepEqual(errors, []);
} catch (e) {
  console.log(errors, (await page.locator('body').innerText()).slice(0, 400));
  throw e;
} finally {
  await browser.close();
  server.close();
}
