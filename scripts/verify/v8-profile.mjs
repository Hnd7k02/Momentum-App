// Build a synthetic optional profile through the backup service, then restore it
// via the real import flow in a new browser context, never in a personal profile.
import { resolve } from 'node:path';
import { mkdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import 'fake-indexeddb/auto';
import { createServer } from 'vite';
import { DB, launch, phone, onboard, dumpDatabase, openGroupSheet, openSheetExercise } from './lib.mjs';
import { servePages } from './pages-server.mjs';
assert.equal(DB, 'momentum-gym-v8-test');
const filePath = resolve('.artifacts/Momentum-V8-Testprofil.json');
mkdirSync('.artifacts', { recursive: true });
const vite = await createServer({
  server: { middlewareMode: true, watch: null },
  optimizeDeps: { noDiscovery: true },
});
let diaryDays = 28;
const load = (p) => vite.ssrLoadModule('/src/' + p + '.ts');
try {
  const { addDays, startOfWeek, weekKeyOf, toDateKey } = await load('core/dates/index');
  const { catalogueRecords, catalogueDistribution } = await load('core/gym/catalogue');
  const { confirmation } = await load('core/food/weekly');
  const today = toDateKey(new Date()),
    begin = addDays(startOfWeek(today), -28);
  const profile = (await load('core/backup/checkProfile')).checkProfileFile(today);
  const d = profile.data;
  const bench = 'ex_bench_press',
    push = 'ex_push_up';
  d.exercises = catalogueRecords(profile.exportedAt);
  d.settings.firstName = 'Alex';
  d.gymPlans = [];
  d.gymSessions = [];
  d.gymSets = [];
  d.pausePeriods = [];
  d.weightEntries = [];
  d.prAttempts = [
    {
      id: 'single',
      exerciseId: bench,
      date: begin,
      createdAt: begin + 'T12:00:00Z',
      weightGrams: 110000,
      success: true,
    },
  ];
  d.foodGoals = [{ id: begin, targets: { kcal: 2400, protein: 180, fat: 72, carbs: 258 } }];
  d.reviews = [{ id: 'weekly', kind: 'weekly' }];
  for (const [i, kg] of [100, 100, 100, 100, 90, 89].entries()) {
    const date = addDays(today, -17 + i * 3),
      id = 'gym' + i;
    const start = date + 'T12:00:00.000Z',
      end = date + 'T12:45:00.000Z';
    const config = d.configSnapshots.filter((c) => c.effectiveFrom <= date).at(-1);
    const exercises = i < 4 ? [bench] : [push, push, push, bench];
    d.gymSessions.push({
      date,
      id,
      finishedAt: end,
      createdAt: start,
      updatedAt: end,
      performedAt: start,
      planId: null,
      note: null,
      configSnapshotId: config.id,
      weekKey: weekKeyOf(date),
      exerciseOrder: [...new Set(exercises)],
    });
    for (const [order, exerciseId] of exercises.entries()) {
      d.gymSets.push({
        id: id + '-' + order,
        exerciseId,
        sessionId: id,
        date,
        order,
        createdAt: date + 'T12:1' + order + ':00.000Z',
        loadType: exerciseId === bench ? 'external' : 'bodyweight',
        weightGrams: exerciseId === bench ? kg * 1000 : 0,
        weightUnit: 'kg',
        reps: exerciseId === bench ? 6 : 10,
        shares: catalogueDistribution(exerciseId),
      });
    }
  }
  // Include the current week's elapsed days, never a future date. Leave
  // today free for the manual logging check on the test device.
  while (addDays(begin, diaryDays) < today) diaryDays++;
  for (let i = 0; i < diaryDays; i++) {
    const date = addDays(begin, i),
      time = date + 'T10:00:00.000Z';
    const food = {
      id: 'example',
      source: 'own',
      name: 'Testtag',
      base: 1,
      unit: 'portion',
      version: '1',
      values: { kcal: 2400, protein: 180, fat: 72, carbs: 258 },
    };
    const row = { id: 'entry-' + date, date, amount: 1, slot: 'lunch', food, createdAt: time };
    d.foodEntries.push(row);
    d.reviews.push(confirmation(date, [row]));
    if (i % 7 < 3)
      d.weightEntries.push({
        id: 'w-' + date,
        date,
        createdAt: time,
        updatedAt: time,
        kg: 80 + 0.2 * Math.floor(i / 7),
      });
  }
  const backup = await load('storage/services/backupService');
  const db = await load('storage/db');
  assert.equal(db.DB_NAME, DB);
  const result = await backup.importBackup(JSON.stringify(profile));
  assert.ok(result.ok, JSON.stringify(result));
  const exported = await backup.exportBackup();
  writeFileSync(filePath, JSON.stringify(exported));
  await db.closeDatabase();
  console.log('Example week starts', begin, 'exported', today);
} finally {
  await vite.close();
}
const server = await servePages({ dir: resolve(process.env.DIST_APP ?? 'dist'), base: '/v8/', port: 4397 });
const browser = await launch({ args: ['--disable-webgl'] });
const page = await browser.newPage({
  ...phone,
  deviceScaleFactor: 1,
  locale: 'de-CH',
  timezoneId: 'Europe/Zurich',
  reducedMotion: 'reduce',
});
page.setDefaultTimeout(19000);
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
const tap = (name) => page.getByRole('button', { name, exact: true }).click();
try {
  await page.goto('http://127.0.0.1:4397/v8/');
  await onboard(page);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await tap('Einstellungen');
  await page.locator('.settings-place input[type=file]').setInputFiles(filePath);
  await tap('Ersetzen');
  await page.getByText('Backup wiederhergestellt.', { exact: true }).waitFor();
  const stores = (await dumpDatabase(page)).stores;
  assert.deepEqual(
    [
      stores.gymSessions.length,
      stores.gymSets.length,
      stores.weightEntries.length,
      stores.foodEntries.length,
      stores.reviews.length,
      stores.prAttempts.length,
    ],
    [6, 12, 12 + Math.min(3, diaryDays - 28), diaryDays, diaryDays + 1, 1],
  );
  await page.context().setOffline(true);
  await page.reload();
  await tap('Food');
  await tap(/^Wochenverlauf/);
  await page.locator('.week-trend').waitFor();
  assert.match(await page.locator('.week-report').innerText(), /\+0,2 kg/);
  await page.reload();
  await page.locator('.muscle-row__button[data-muscle=chest]').waitFor();
  await openGroupSheet(page, 'chest');
  await openSheetExercise(page, 'Bankdrücken');
  const header = page.locator('.gym-detail__change');
  assert.match(await header.innerText(), /^0,0/);
  await tap('Wie wird verglichen?');
  await tap('Alle Einheiten');
  assert.match(await header.innerText(), /10,0/);
  await page.reload();
  await tap('Hall of Fame');
  await page.locator('.pr-slide').first().waitFor();
  assert.match(await page.locator('.pr-slide').first().innerText(), /110/);
  assert.deepEqual(errors, []);
  console.log('Real backup import, strength comparison, PR and weekly history offline OK');
} finally {
  await browser.close();
  server.close();
}
