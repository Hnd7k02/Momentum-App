// Rebuild ea41848 from git, create the fixture with its own services, then
// upgrade the actual open schema on the same origin in an isolated browser.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import 'fake-indexeddb/auto';
import { createServer } from 'vite';
import { servePages } from './pages-server.mjs';
import { launch, onboard, dumpDatabase } from './lib.mjs';
const root = resolve('.artifacts/wp4');
const db = 'momentum-gym-v5-test';
process.env.VITE_MOMENTUM_DB = db;
mkdirSync(root, { recursive: true });
execFileSync('tar', ['xf', '-', '-C', root], {
  input: execFileSync(
    'git',
    [
      'archive',
      'ea41848',
      'src',
      'public',
      'index.html',
      'vite.config.ts',
      'tsconfig.json',
      'tsconfig.app.json',
      'tsconfig.node.json',
      'package.json',
    ],
    { maxBuffer: 50e6 },
  ),
});
if (!process.env.BUILT) execFileSync(resolve('node_modules/.bin/vite'), ['build'], { cwd: root });
const vite = await createServer({
  root,
  server: { middlewareMode: true, watch: null, hmr: false },
  optimizeDeps: { noDiscovery: true },
});
const load = (p) => vite.ssrLoadModule('/src/' + p + '.ts');
const day = '2026-12-20',
  now = day + 'T12:00:00.000Z';
const f = (await load('core/backup/checkProfile')).checkProfileFile(day);
const b = await load('storage/services/backupService');
const d = f.data;
const session = d.gymSessions.find((s) => s.exercises);
const custom = {
  ...d.exercises[0],
  id: 'own',
  name: 'V5 Press',
  builtIn: false,
  muscles: ['chest'],
  primaryMuscles: ['chest'],
  loadType: 'external',
};
d.exercises.push(custom);
d.gymSessions.push({
  ...session,
  id: 'second',
  planId: null,
  exercises: undefined,
  exerciseOrder: ['own'],
  finishedAt: null,
  performedAt: session.date + 'T21:00:00.000Z',
});
for (const order of [1, 2])
  d.gymSets.push({
    id: 'own' + order,
    sessionId: 'second',
    exerciseId: 'own',
    date: session.date,
    order,
    weightGrams: 50000,
    reps: 1,
    shares: [{ muscle: 'chest', share: 100 }],
    weightUnit: order === 1 ? 'lb' : 'kg',
    warmUp: order === 1 ? true : undefined,
    createdAt: session.date + 'T21:00:00.000Z',
  });
(await load('core/clock')).setClock({ now: () => new Date(now) });
assert.equal((await load('storage/db')).DB_NAME, db);
assert.deepEqual((await b.importBackup(JSON.stringify(f))).ok, true);
const backup = await b.exportBackup();
writeFileSync(root + '/backup.json', JSON.stringify(backup));
await vite.close();
const browser = await launch({ args: ['--enable-unsafe-swiftshader'] });
const page = await browser.newPage({
  viewport: { width: 393, height: 852 },
  serviceWorkers: 'block',
  reducedMotion: 'reduce',
});
page.setDefaultTimeout(120000);
await page.clock.setFixedTime(new Date(now));
const port = 4359,
  url = 'http://127.0.0.1:' + port + '/Momentum-App/';
let server = await servePages({ dir: root + '/dist', port });
// Compare the same navigation and cache policy in both builds. Measure in
// the browser as well as outside it. SwiftShader can delay Playwright's
// observation long after the dock has been added to the document.
await page.addInitScript(() => {
  const began = performance.now(); // Playwright clock persists across navigations.
  const observer = new MutationObserver(() => {
    const button = document.querySelector('.dock__start');
    if (!button || button.disabled || !button.getClientRects().length) return;
    window.dockVisibleMs = Math.round(performance.now() - began);
    observer.disconnect();
  });
  observer.observe(document, { subtree: true, childList: true, attributes: true });
});
await page.setExtraHTTPHeaders({ 'Cache-Control': 'no-cache' });
const home = async (name) => {
  const start = Date.now();
  await page.goto(url + '?' + name);
  await page.locator('.dock').waitFor();
  const driverMs = Date.now() - start;
  await page.waitForFunction(() => typeof window.dockVisibleMs === 'number');
  console.log(name, { driverMs, dockVisibleMs: await page.evaluate(() => window.dockVisibleMs) });
  await page.locator('[data-drawn*="chest:up"][data-state="shown"]').waitFor({ timeout: 120000 });
  await page.waitForTimeout(2500);
  if (name !== 'reload') {
    await page.screenshot({ path: (process.env.SHOTS ?? 'docs/v5/screenshots/gym') + '/393x852-de-CH-' + name + '.png' });
  }
  return await page.locator('.home-figures,.home-muscles').allInnerTexts();
};
try {
  await page.goto(url);
  await onboard(page);
  await page.locator('.home-stage__top .stage-button').click();
  await page.locator('.settings-place input[type=file]').setInputFiles(root + '/backup.json');
  await page.getByRole('button', { name: 'Ersetzen', exact: true }).click();
  await page.getByText('Backup wiederhergestellt.', { exact: true }).waitFor();
  await page.locator('.settings-place .stage-header .stage-button').first().click();
  await page.locator('.dock').waitFor();
  const old = await home('vorher');
  const before = await dumpDatabase(page, db);
  assert.equal(before.version, 6);
  assert.equal(before.stores.gymSets.length, d.gymSets.length);
  if (!process.env.BASELINE) {
    server.closeAllConnections();
    await new Promise((r) => server.close(r));
    server = await servePages({ dir: resolve(process.env.DIST_APP ?? 'dist'), port });
    const after = await home('nachher');
    const upgraded = await dumpDatabase(page, db);
    assert.equal(upgraded.version, 8);
    for (const [key, rows] of Object.entries(before.stores)) assert.deepEqual(upgraded.stores[key], rows);
    // The trend is read by another rule since V9 (D259, D274), and Home says other
    // words: the figures are held against the next start, no longer against the old build.
    // Separate the first in-place upgrade from a subsequent V5 startup.
    assert.deepEqual(await home('reload'), after);
    assert.deepEqual((await dumpDatabase(page, db)).stores, upgraded.stores);
  }
  console.log('OK', old);
} finally {
  await browser.close();
  server.close();
}
