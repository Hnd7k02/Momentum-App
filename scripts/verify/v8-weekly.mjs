import { resolve } from 'node:path';
import assert from 'node:assert/strict';
import { DB, launch, phone, onboard, dumpDatabase } from './lib.mjs';
import { servePages } from './pages-server.mjs';
assert.equal(DB, 'momentum-gym-v8-test');
const server = await servePages({ dir: resolve(process.env.DIST_APP ?? 'dist'), base: '/v8/', port: 4393 });
const browser = await launch({ args: ['--disable-webgl'] });
const page = await browser.newPage({
  ...phone,
  deviceScaleFactor: 1,
  locale: 'de-CH',
  timezoneId: 'Europe/Zurich',
  reducedMotion: 'reduce',
});
await page.clock.setSystemTime(new Date('2026-03-30T10:00:00Z'));
page.setDefaultTimeout(12000);
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
const l = (s) => page.locator(s);
const tap = (name) => page.getByRole('button', { name, exact: true }).click();
const read = async () => (await dumpDatabase(page, DB)).stores;
const shot = async (name) => {
  await page.waitForTimeout(350);
  await page.screenshot({ path: (process.env.SHOTS ?? 'docs/v8/screenshots') + '/393x852-' + name + '.png' });
};
try {
  await page.goto('http://127.0.0.1:4393/v8/');
  await onboard(page);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await tap('Food');
  await tap(/^Wochenverlauf/);
  await l('.week-switch input').waitFor();
  assert.ok(!(await l('.week-switch input').isChecked()));
  await l('.week-switch input').click();
  await l('.week-report').waitFor();
  await shot('wochen-leer');
  await tap('Zurück');
  await tap('Eintragen');
  // A second tap at the foot within a moment is the same tap (D276).
  await page.waitForTimeout(400);
  await tap('Eigenes Lebensmittel anlegen');
  const input = l('.food-layer:not([hidden]) input');
  await input.nth(0).fill('Lunch');
  await input.nth(1).fill('1640');
  await tap('Speichern und Menge wählen');
  await page.waitForTimeout(400);
  await tap(/ · 1’640 kcal$/);
  await tap('Fertig');
  await page.getByText('Tag vollständig erfasst').click();
  await page.waitForFunction(() => document.querySelector('.food-body input[type=checkbox]')?.checked);
  const note = (await read()).reviews.find((r) => r.kind === 'complete');
  assert.equal(note.day, '2026-03-30');
  await page.evaluate(async (name) => {
    const db = await new Promise((res, rej) => {
      const r = indexedDB.open(name);
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    const tx = db.transaction(['foodEntries', 'weightEntries', 'reviews'], 'readwrite');
    for (let i = 0; i < 28; i++) {
      const iso = new Date(Date.UTC(2026, 2, 2 + i, 11)).toISOString(),
        day = iso.slice(0, 10);
      const food = {
        id: 'a',
        source: 'own',
        name: 'Test',
        unit: 'portion',
        base: 1,
        version: '1',
        values: { kcal: 2400 },
      };
      tx.objectStore('foodEntries').put({ date: day, id: day, createdAt: iso, amount: 1, slot: 'lunch', food });
      tx.objectStore('reviews').put({
        id: day,
        day,
        kind: 'complete',
        items: [JSON.stringify([day, 'a', '1', 1, 'lunch', 2400])],
      });
      if (i % 7 < 3)
        tx.objectStore('weightEntries').put({
          id: day,
          date: day,
          kg: 80 + Math.floor(i / 7) * 0.2,
          createdAt: iso,
          updatedAt: iso,
        });
    }
    await new Promise((res, rej) => {
      tx.oncomplete = res;
      tx.onabort = () => rej(tx.error);
    });
    db.close();
  }, DB);
  await page.context().setOffline(true);
  await page.reload();
  await tap('Food');
  await tap(/^Wochenverlauf/);
  await l('.week-trend').waitFor();
  assert.match(await l('.week-report').innerText(), /\+0,2 kg/);
  await shot('wochen');
  assert.match(await l('.week-report').innerText(), /28 bestätigte Tage/);
  await l('.week-switch input').click();
  await l('.week-report').waitFor({ state: 'detached' });
  const rows = await read();
  assert.equal(rows.reviews.length, 29);
  assert.equal(rows.foodGoals.length, 0);
  assert.equal(rows.foodEntries.length, 29);
  assert.deepEqual(errors, []);
  console.log(
    'Manual to weekly and back, 4 weeks, 12 weigh-ins, daylight saving, offline, no change to targets OK',
  );
} finally {
  await browser.close();
  server.close();
}
