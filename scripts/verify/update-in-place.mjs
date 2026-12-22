import { spawn } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { CHROMIUM, DB, LEGACY_DB, check, summary, dumpDatabase, databaseNames, onboard } from './lib.mjs';
import { onboardLive } from './live-app.mjs';

/**
 * The update from the app that is live to the Gym app, in one browser
 * (WP4 block 1b; `docs/wp4/datenweg.md`, D214).
 *
 * One address and one service worker; two databases. The live state — the
 * default branch's head, the app with Mind, Laufen and the rank — is served
 * first and filled with a full device (`live-profile.json`, through its own
 * «Backup importieren»). Then this build takes the address, as on the
 * owner's phone on the day of the go-live.
 *
 *   A  the live build         holds the profile in `momentum`, its worker
 *                             controls the page, and its own «Backup
 *                             exportieren» writes the file this run keeps.
 *   B  the update             the new worker waits, «Neue Version
 *                             verfügbar», and only «Neu laden» goes on. Then
 *                             this build runs: it opens the introduction,
 *                             in a database of its own, and **`momentum` is
 *                             byte for byte what it was** — every row of
 *                             every store, and its version.
 *   C  the fresh app          the introduction walked: Home without a
 *                             workout, nothing taken over. Einstellungen
 *                             offers «Daten der früheren Version sichern»,
 *                             and the file it writes is **the file the live
 *                             build wrote**, byte for byte, at the same
 *                             clock. `momentum` is still what it was.
 *   D  an old backup          the profile's file and the live build's own
 *                             export, through «Backup importieren»: refused
 *                             with the one sentence, and neither database
 *                             changes.
 *   E  the way back           the live build served again finds its
 *                             database as it left it and runs; it refuses
 *                             this build's backup as a newer one; and the
 *                             Gym app's database lies beside it, untouched.
 *
 * Needs both builds: this one in `dist` (`NEW_DIST` names another
 * directory) and the live state in `LIVE_DIR` (`run-all.mjs` builds it from
 * `git archive`). It serves them itself on `UPDATE_PORT` (4295), one after
 * the other, as GitHub Pages serves a site (`pages-server.mjs`).
 */
const ROOT = resolve(new URL('../..', import.meta.url).pathname);
const LIVE_DIR = process.env.LIVE_DIR ?? join(tmpdir(), 'momentum-live-f42823f');
const PORT = Number(process.env.UPDATE_PORT ?? 4295);
const ADDRESS = `http://127.0.0.1:${PORT}/Momentum-App/`;
const PROFILE = join(ROOT, '.github/fixtures/wp3-update/live-profile.json');
/** The day of the rehearsal: after the profile's last day, and held still, so two exports carry the same instant. */
const NOW = new Date('2026-12-09T12:00:00+01:00');
const TMP = process.env.RELEASE_TMP ?? tmpdir();
const REFUSAL = 'Dieses Backup stammt aus der früheren Version von Momentum. Die neue App kann es nicht übernehmen.';

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const assetsOf = (dist) => readdirSync(join(dist, 'assets')).filter((name) => /\.(js|css)$/.test(name));
const NEW_DIST = resolve(process.env.NEW_DIST ?? join(ROOT, 'dist'));
const LIVE_ASSETS = assetsOf(join(LIVE_DIR, 'dist'));
const NEW_ASSETS = assetsOf(NEW_DIST);

/* ── One address, two builds ───────────────────────────────────────────── */

let server = null;
async function serve(which) {
  await stop();
  const dir = which === 'live' ? join(LIVE_DIR, 'dist') : NEW_DIST;
  server = spawn('node', [join(ROOT, 'scripts/verify/pages-server.mjs'), '--dir', dir, '--port', String(PORT), '--host', '127.0.0.1'], { cwd: ROOT, detached: true, stdio: 'ignore' });
  for (let i = 0; i < 200; i += 1) {
    try { if ((await fetch(ADDRESS)).ok) return; } catch { /* not yet */ }
    await sleep(150);
  }
  throw new Error(`the ${which} build did not come up on ${PORT}`);
}
async function stop() {
  if (!server) return;
  const child = server;
  server = null;
  try { process.kill(-child.pid, 'SIGTERM'); } catch { /* gone */ }
  for (let i = 0; i < 60; i += 1) {
    try { await fetch(ADDRESS); } catch { return; }
    await sleep(100);
  }
}
process.on('exit', () => { if (server) try { process.kill(-server.pid, 'SIGKILL'); } catch { /* gone */ } });

/* ── Reading a device ──────────────────────────────────────────────────── */

const cached = (page) =>
  page.evaluate(async () => {
    const out = [];
    for (const key of await caches.keys()) {
      for (const request of await (await caches.open(key)).keys()) out.push(new URL(request.url).pathname);
    }
    return out;
  });

const bytes = async (page, name) => JSON.stringify(await dumpDatabase(page, name));

/** Saves what a click downloads and returns its text. */
async function downloaded(page, click, name) {
  const download = page.waitForEvent('download');
  await click();
  const file = await download;
  const path = join(TMP, name);
  await file.saveAs(path);
  return { text: readFileSync(path, 'utf8'), suggested: file.suggestedFilename(), path };
}

const browser = await chromium.launch({ executablePath: CHROMIUM });
const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, hasTouch: true, locale: 'de-CH', timezoneId: 'Europe/Zurich', acceptDownloads: true });
await ctx.clock.setFixedTime(NOW);
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (error) => errors.push(String(error)));

/* ── A: the live build, with a full device ─────────────────────────────── */

await serve('live');
await page.goto(ADDRESS, { waitUntil: 'networkidle' });
// The live build's own introduction has to be walked before its Bereiche opens.
await onboardLive(page, { questions: [/Wie gut hast du gesch/], gym: 3, running: 0 });
await page.getByRole('button', { name: 'Bereiche' }).click();
await page.locator('input[type="file"]').setInputFiles(PROFILE);
await page.getByRole('button', { name: 'Ersetzen' }).click();
await page.locator('.backup__status--ok').waitFor();
await page.reload({ waitUntil: 'networkidle' });
await page.evaluate(() => navigator.serviceWorker.ready);
// Twice: what the live build writes on its first load after an import — its eras — is written now.
await page.reload({ waitUntil: 'networkidle' });
await sleep(1500);
check('A: the live build holds the profile, and its worker controls the page', await page.evaluate(() => navigator.serviceWorker.controller !== null));
check('A: the live build keeps everything in `momentum`, at schema 5', JSON.stringify(await databaseNames(page)) === JSON.stringify([LEGACY_DB]) && (await dumpDatabase(page, LEGACY_DB)).version === 5, (await databaseNames(page)).join(', '));
const liveCache = await cached(page);
check('A: the live build cached its own files', LIVE_ASSETS.every((name) => liveCache.some((path) => path.endsWith(name))), `${liveCache.length} cached`);

await page.getByRole('button', { name: 'Bereiche' }).click();
await sleep(600);
const liveExport = await downloaded(page, () => page.getByText('Backup exportieren').click(), 'live-export.json');
const liveFile = JSON.parse(liveExport.text);
check('A: its own export is format 3, schema 5, with the profile\'s workouts in it',
  liveFile.formatVersion === 3 && liveFile.schemaVersion === 5 && liveFile.data.gymSets.length === 286 && liveFile.data.answers.length >= 104,
  JSON.stringify({ format: liveFile.formatVersion, schema: liveFile.schemaVersion, sets: liveFile.data.gymSets.length, answers: liveFile.data.answers.length }));
await page.reload({ waitUntil: 'networkidle' });
await sleep(1000);
const before = await bytes(page, LEGACY_DB);
const rowsBefore = Object.fromEntries(Object.entries((await dumpDatabase(page, LEGACY_DB)).stores).map(([store, rows]) => [store, rows.length]));
console.log(`  the old device: ${Object.entries(rowsBefore).filter(([, n]) => n > 0).map(([store, n]) => `${store} ${n}`).join(', ')}`);

/* ── B: this build takes the address ───────────────────────────────────── */

await serve('new');
let navigations = 0;
page.on('framenavigated', (frame) => { if (frame === page.mainFrame()) navigations += 1; });
await page.reload({ waitUntil: 'networkidle' });
navigations = 0;
const notice = page.getByText('Neue Version verfügbar');
await notice.waitFor({ timeout: 30000 }).catch(() => undefined);
const waiting = await page.evaluate(async () => Boolean((await navigator.serviceWorker.getRegistration())?.waiting));
const stillLive = (await page.locator('.tab-bar').count()) === 1 && (await page.locator('.onboarding').count()) === 0;
check('B: the new worker waits, the page still runs the live build, and the notice says so', (await notice.isVisible()) && waiting && stillLive, JSON.stringify({ notice: await notice.isVisible(), waiting, stillLive }));
check('B: while it waits, nothing is written and no new database exists', (await bytes(page, LEGACY_DB)) === before && JSON.stringify(await databaseNames(page)) === JSON.stringify([LEGACY_DB]));

await page.getByRole('button', { name: 'Neu laden' }).click();
await page.waitForLoadState('networkidle');
await page.locator('.onboarding').waitFor({ state: 'visible', timeout: 20000 }).catch(() => undefined);
await sleep(2500);
check('B: «Neu laden» reloads exactly once', navigations === 1, String(navigations));
check('B: this build runs, and it opens the introduction: the app starts fresh', (await page.locator('.onboarding[data-step="welcome"]').count()) === 1 && (await page.locator('.tab-bar').count()) === 0);
const afterCache = await cached(page);
check('B: nothing of the live build is left in the cache', !LIVE_ASSETS.filter((name) => !NEW_ASSETS.includes(name)).some((name) => afterCache.some((path) => path.endsWith(name))) && NEW_ASSETS.every((name) => afterCache.some((path) => path.endsWith(name))), `${afterCache.length} cached`);
check('B: the Gym app has a database of its own, at schema 8', (await databaseNames(page)).includes(DB) && (await dumpDatabase(page, DB)).version === 8, (await databaseNames(page)).join(', '));
check('B: `momentum` is byte for byte what it was — every row of every store, and its version', (await bytes(page, LEGACY_DB)) === before);
check('B: and there are exactly these two databases', JSON.stringify(await databaseNames(page)) === JSON.stringify([LEGACY_DB, DB].sort()), (await databaseNames(page)).join(', '));

/* ── C: the fresh app, and the old data as a file ──────────────────────── */

await onboard(page, { target: 4, unit: 'kg' });
const fresh = await dumpDatabase(page, DB);
check('C: nothing was taken over: no workout, no set, only the three plans every device starts with, one snapshot of today',
  fresh.stores.gymSessions.length === 0 && fresh.stores.gymSets.length === 0 && fresh.stores.gymPlans.length === 3 && fresh.stores.configSnapshots.length === 1 && fresh.stores.weightEntries.length === 0,
  JSON.stringify(Object.fromEntries(Object.entries(fresh.stores).map(([store, rows]) => [store, rows.length]))));
check('C: Home says the body is not trained yet', (await page.locator('.home-muscles__empty').count()) === 1);

await page.getByRole('button', { name: 'Einstellungen' }).click();
await page.locator('.settings-place').waitFor({ state: 'visible' });
const row = page.getByText('Daten der früheren Version sichern');
await row.waitFor({ state: 'visible', timeout: 5000 }).catch(() => undefined);
check('C: Einstellungen offers «Daten der früheren Version sichern» on this device', (await row.count()) === 1);
const legacy = await downloaded(page, () => row.click(), 'legacy-export.json');
check('C: the file it writes is the file the live build wrote, byte for byte, at the same clock', legacy.text === liveExport.text,
  legacy.text === liveExport.text ? '' : `${legacy.text.length} against ${liveExport.text.length} characters; first difference at ${[...legacy.text].findIndex((char, index) => char !== liveExport.text[index])}`);
check('C: it is named for what it is', /^momentum-backup-fruehere-version-2026-12-09\.json$/.test(legacy.suggested), legacy.suggested);
check('C: the app says that this file belongs to the earlier version', (await page.locator('.backup__status--ok').textContent())?.includes('früheren Version') === true);
check('C: `momentum` is still byte for byte what it was', (await bytes(page, LEGACY_DB)) === before);
const gymBefore = await bytes(page, DB);

// A picture for a STOP report, where a run is asked for one (`SHOTS`).
const shot = async (name) => { if (process.env.SHOTS) await page.screenshot({ path: join(process.env.SHOTS, `393-${name}.png`), fullPage: true }); };
await shot('einstellungen-fruehere-daten');

/* ── D: an old backup is refused, and nothing changes ──────────────────── */

for (const [name, file] of [['the profile\'s file (format 3)', PROFILE], ['the live build\'s own export', liveExport.path], ['a file of the first release (format 1)', join(ROOT, '.github/fixtures/rc2-synthetic.json')]]) {
  await page.locator('input[type="file"]').setInputFiles(file);
  const status = page.locator('.backup__status--error');
  await status.waitFor({ state: 'visible', timeout: 5000 }).catch(() => undefined);
  check(`D: ${name} is refused with the one sentence, and no confirmation opens`, (await status.textContent().catch(() => '')) === REFUSAL && (await page.getByRole('button', { name: 'Ersetzen' }).count()) === 0, await status.textContent().catch(() => ''));
  check(`D: ${name} changes neither database`, (await bytes(page, DB)) === gymBefore && (await bytes(page, LEGACY_DB)) === before);
  if (file === PROFILE) await shot('backup-abgelehnt');
  // The next file is a new choice: the status of this one is replaced by it.
  await page.reload({ waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Einstellungen' }).click();
  await page.locator('.settings-place').waitFor({ state: 'visible' });
}
const gymExport = await downloaded(page, () => page.getByText('Backup exportieren').click(), 'gym-export.json');
check('D: this build\'s own backup is format 6, schema 8, and holds none of the old rows', JSON.parse(gymExport.text).formatVersion === 6 && JSON.parse(gymExport.text).schemaVersion === 8 && !('answers' in JSON.parse(gymExport.text).data) && JSON.parse(gymExport.text).data.gymSets.length === 0);
check('no error on the page of this build', errors.length === 0, errors.join(' | '));

/* ── E: the way back ───────────────────────────────────────────────────── */

const gymLeft = await bytes(page, DB);
// More than ten minutes later, in effect: the browser's HTTP cache is
// emptied. The live build's worker precaches through that cache, and within
// the server's ten minutes of freshness it would take this build's shell
// for its own (the defect D217 mends in this build's worker; the live
// build's cannot be mended from here).
await (await ctx.newCDPSession(page)).send('Network.clearBrowserCache');
await serve('live');
await page.goto(ADDRESS, { waitUntil: 'networkidle' });
// This build's worker still holds the address: the live build arrives as an update of its own.
const back = page.getByText('Neue Version verfügbar');
await back.waitFor({ timeout: 30000 }).catch(() => undefined);
if (await back.isVisible()) {
  await page.getByRole('button', { name: 'Neu laden' }).click();
  await page.waitForLoadState('networkidle');
}
await page.locator('.tab-bar').waitFor({ state: 'visible', timeout: 20000 }).catch(() => undefined);
await sleep(2000);
check('E: the live build, served again, finds its database and runs', (await page.locator('.tab-bar').count()) === 1 && (await page.locator('.onboarding').count()) === 0);
const afterBack = await dumpDatabase(page, LEGACY_DB);
check('E: its database is at schema 5 with every row it had', afterBack.version === 5 && Object.entries(rowsBefore).every(([store, n]) => afterBack.stores[store].length >= n),
  JSON.stringify(Object.fromEntries(Object.entries(afterBack.stores).map(([store, rows]) => [store, rows.length]))));
check('E: the Gym app\'s database lies beside it, untouched', (await bytes(page, DB)) === gymLeft);
await page.getByRole('button', { name: 'Bereiche' }).click();
await page.locator('input[type="file"]').setInputFiles(gymExport.path);
const refusedByLive = page.locator('.backup__status--error');
await refusedByLive.waitFor({ state: 'visible', timeout: 5000 }).catch(() => undefined);
check('E: the live build refuses this build\'s backup as a newer one', /neueren Version/.test((await refusedByLive.textContent().catch(() => '')) ?? ''), await refusedByLive.textContent().catch(() => ''));

await ctx.close();
await browser.close();
await stop();
process.exit(summary() ? 0 : 1);
