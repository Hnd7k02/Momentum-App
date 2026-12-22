import { resolve } from 'node:path';
import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { DB, launch, phone, onboard, dumpDatabase, seedGym, openSheetExercise, openGroupSheet } from './lib.mjs';
import { servePages } from './pages-server.mjs';

assert.equal(DB, 'momentum-gym-v8-test');
const server = await servePages({ dir: resolve(process.env.DIST_APP ?? 'dist'), base: '/v8/', port: 4391 });
const browser = await launch({ args: ['--disable-webgl'] });
const page = await browser.newPage({
  ...phone,
  deviceScaleFactor: 1,
  locale: 'de-CH',
  reducedMotion: 'reduce',
});
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.setDefaultTimeout(15000);
const l = (s) => page.locator(s);
const tap = (name) => page.getByRole('button', { name, exact: true }).click();
const shot = async (name) => {
  await page.waitForTimeout(260);
  const { width, height } = page.viewportSize();
  const root = 'docs/v8/screenshots';
  mkdirSync(root, { recursive: true });
  await page.screenshot({ path: root + '/' + width + 'x' + height + '-' + name + '.png' });
  assert.deepEqual(
    await page.evaluate(() =>
      [...document.querySelectorAll('.place__scroll,.food-body,.sheet__body')]
        .filter((el) => el.scrollWidth > el.clientWidth + 1)
        .map((el) => el.className),
    ),
    [],
  );
};
const read = async () => (await dumpDatabase(page, DB)).stores;
async function exercise() {
  await page.locator('.muscle-row__button[data-muscle=chest]').waitFor();
  await openGroupSheet(page, 'chest');
  await openSheetExercise(page, 'Bankdrücken');
  // The days and their order are folded away until somebody asks.
  assert.equal(await l('.order-track').count(), 0);
  await tap('Wie wird verglichen?');
  await l('.order-track').waitFor();
}
try {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setTimezoneOverride', { timezoneId: 'Europe/Zurich' });
  await page.goto('http://127.0.0.1:4391/v8/');
  await onboard(page);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  assert.equal((await dumpDatabase(page, DB)).version, 8);
  await seedGym(page);
  const rows = await read();
  const history = rows.gymSets
    .filter((s) => s.exerciseId === 'ex_bench_press')
    .sort((a, b) => a.date.localeCompare(b.date));
  const trial = (weights) =>
    history.slice(-weights.length).flatMap((s, i) => {
      const target = {
        ...s,
        weightGrams: weights[i] * 1000,
        reps: 6,
        order: i < 4 ? 0 : 3,
      };
      if (i < 4) return [target];
      return [
        ...[0, 1, 2].map((order) => ({
          ...s,
          id: s.id + '-' + order,
          exerciseId: 'ex_push_up',
          order,
          weightGrams: 0,
          reps: 10,
          loadType: 'bodyweight',
          shares: [
            { muscle: 'chest', share: 60 },
            { muscle: 'triceps', share: 25 },
            { muscle: 'core', share: 15 },
          ],
        })),
        target,
      ];
    });
  const replaceTrial = (sets) =>
    page.evaluate(
      async ({ sets, name }) => {
        const db = await new Promise((res, rej) => {
          const r = indexedDB.open(name);
          r.onsuccess = () => res(r.result);
          r.onerror = () => rej(r.error);
        });
        const tx = db.transaction('gymSets', 'readwrite'),
          store = tx.objectStore('gymSets');
        store.clear();
        for (const set of sets) store.put(set);
        await new Promise((res, rej) => {
          tx.oncomplete = res;
          tx.onabort = () => rej(tx.error);
        });
        db.close();
      },
      { sets, name: DB },
    );
  const sets = trial([100, 100, 100, 100, 90, 89]);
  await replaceTrial(sets);
  await page.reload();
  await exercise();
  const header = l('.gym-detail__change');
  console.log('Strength', await l('.gym-detail .card').first().innerText());
  assert.match(await header.innerText(), /^0,0/);
  assert.equal(await l('.order-track [data-separate=true]').count(), 2);
  await shot('krafttrend');
  await tap('Alle Einheiten');
  assert.match(await header.innerText(), /10,0/);
  await shot('alle');
  await tap('Krafttrend');
  await l('.order-track button').nth(3).click();
  assert.match(await l('.order-chosen').innerText(), /0,0/);
  await page.setViewportSize({ width: 320, height: 568 });
  await shot('vergleich');
  await page.setViewportSize({ width: 393, height: 852 });
  await l('.order-track button').last().click();
  await l('.order-chosen select').selectOption('no');
  await page.waitForFunction(() => document.querySelectorAll('.order-track [data-separate=true]').length === 1);
  await shot('korrektur');
  assert.equal((await read()).reviews.length, 1);
  await page.context().setOffline(true);
  await page.reload();
  await exercise();
  assert.equal(await l('.order-track [data-separate=true]').count(), 1);
  // The latest day is the one chosen when the panel opens.
  await l('.order-chosen select').selectOption('auto');
  await page.waitForFunction(() => document.querySelectorAll('.order-track [data-separate=true]').length === 2);
  assert.equal((await read()).reviews.length, 0);
  assert.deepEqual(
    (await read()).gymSets.sort((a, b) => a.id.localeCompare(b.id)),
    sets.sort((a, b) => a.id.localeCompare(b.id)),
  );
  console.log('Order correction, offline reload, removal and source records OK');
  // Four days in the new order: from the fourth on they speak for
  // themselves, compared with each other and never with the four before.
  await replaceTrial(trial([100, 100, 100, 100, 90, 90, 81, 81]));
  await page.reload();
  await exercise();
  assert.match(await header.innerText(), /^−10,0/);
  assert.equal(await l('.order-track [data-separate=true]').count(), 4);
  const assertWholeButtons = async () => {
    await page.waitForTimeout(180);
    const partial = await l('.order-track').evaluate((track) => {
      const { left, right } = track.getBoundingClientRect();
      return [...track.querySelectorAll('button')].filter((button) => {
        const box = button.getBoundingClientRect();
        const visible = Math.min(box.right, right) - Math.max(box.left, left);
        const selected = button.getAttribute('aria-pressed') === 'true';
        return box.width < 43.9 || ((selected || visible > 1) && visible < box.width - 1);
      }).length;
    });
    assert.equal(partial, 0);
  };
  await assertWholeButtons();
  await shot('planwechsel');
  await page.setViewportSize({ width: 320, height: 568 });
  await assertWholeButtons();
  await shot('planwechsel');
  await page.setViewportSize({ width: 430, height: 932 });
  await assertWholeButtons();
  // Same stored facts after travel. Move the clock ahead to keep all
  // source days in the past even across the date line. Stay offline.
  const old = (await read()).gymSets;
  const through = old.map(r => r.date).sort().pop();
  await page.clock.setSystemTime(new Date(Date.parse(through + 'T12:00:00Z') + 86400000));
  for (const timezoneId of ['Pacific/Honolulu', 'Pacific/Kiritimati', 'Europe/Zurich']) {
    await cdp.send('Emulation.setTimezoneOverride', { timezoneId: '' });
    await cdp.send('Emulation.setTimezoneOverride', { timezoneId });
    await page.reload();
    await exercise();
    assert.match(await header.innerText(), /^−10,0/);
    assert.equal(await l('.order-track [data-separate=true]').count(), 4);
    assert.deepEqual((await read()).gymSets, old);
    console.log(timezoneId, 'same comparison and stored sets');
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  server.close();
}
