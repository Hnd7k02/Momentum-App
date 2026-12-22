import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { CHROMIUM, DB, LEGACY_DB, URL_APP, check, summary, onboard, dumpDatabase, databaseNames, settle, typeSet } from './lib.mjs';

/**
 * The release candidate: what its files hold, and what someone who opens
 * it receives (WP4 block 6). In place of `release` and `release-proof` of
 * WP3.
 *
 * Every other suite proves a screen. This one proves the build:
 *
 * - **Its files** (D248). The live build holds nothing of the check data:
 *   no file of it says «Prüfdaten» or "check data" or carries a mark of
 *   the check profile, no source map lists the row's file or the
 *   profile's — while the preview build has all of them, so the marks are
 *   real. The worker's list is the build: every file it names is there,
 *   every file of the build is named, the body's model and its viewer
 *   among them. The live build opens `momentum-gym` and names no preview.
 * - **A cold start**: the build is served, the introduction stands, every
 *   file loads from the project's path and nothing errors — and five
 *   first visits in a row are each taken over by their worker without
 *   being offered an update (D204).
 * - **A whole journey**: the introduction, a free workout of two
 *   exercises with a record of what was stored, its closing, «Als Plan
 *   speichern», the bodyweight; a reload keeps all of it and leads to
 *   Home, not to the introduction.
 * - **Offline after the first load**: the shell, Home with its body
 *   drawing, the ten groups, a group's detail, Pläne, PR, Food and the
 *   settings — and a set logged offline is stored. No request leaves the
 *   device and none fails.
 * - **The backup, byte for byte**: the file a device writes holds its
 *   rows (and the moment of the backup, D246); imported on a device that
 *   was set up with other choices, every store is byte for byte the first
 *   device's; and the file that second device writes at the same clock is
 *   the first file, byte for byte. A file that is no backup, and one of
 *   another app, are refused and change nothing.
 * - **«Daten dieser App löschen»** at the end: the device stands before
 *   its introduction, a database of the app before WP4 beside it is what
 *   it was, and the same file restores the same rows once more.
 *
 * What is held elsewhere and belongs to the candidate all the same: the
 * update from the app that is live (`update-in-place.mjs`), «Training
 * starten» before the body's model has loaded and the flat figure without
 * WebGL (`wp4-shell.mjs`), every screen at three widths in both languages
 * (`screens.mjs`).
 *
 * `DIST_APP` and `DIST_PREVIEW` name the two builds' directories (`dist`
 * and `dist-preview`); `URL_APP` is where the first is served.
 */
const ROOT = resolve(new URL('../..', import.meta.url).pathname);
const DIST_APP = resolve(process.env.DIST_APP ?? join(ROOT, 'dist'));
const DIST_PREVIEW = resolve(process.env.DIST_PREVIEW ?? join(ROOT, 'dist-preview'));
const TMP = process.env.RELEASE_TMP ?? join(ROOT, '.artifacts', 'verify', 'release-tmp');
const OUT = process.env.SHOTS ?? '';
mkdirSync(TMP, { recursive: true });
if (OUT) mkdirSync(OUT, { recursive: true });

const DAY = '2026-11-19';
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const plain = (text) => text.replace(/\s+/g, ' ').trim();

/** The Zurich noon of a day, as an instant. */
function noon(day) {
  for (const offset of ['+01:00', '+02:00']) {
    const instant = new Date(`${day}T12:00:00${offset}`);
    if (Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Zurich', hour: '2-digit', hourCycle: 'h23' }).format(instant)) === 12) return instant;
  }
  throw new Error(`no noon on ${day}`);
}

/* ── 1. The files of the two builds ────────────────────────────────────── */

const TEXT = /\.(js|css|html|json|webmanifest|svg|txt|map)$/;
function filesOf(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? filesOf(path) : [path];
  });
}
/** The words of the row and a mark of the profile's own rows. */
const WORDS = [/Prüfdaten/, /check data/i];
const PROFILE_MARK = /check_plan_/;
/** The two files that are the check data. */
const CHECK_SOURCES = /(?:^|\/)(?:CheckData\.tsx|checkProfile\.ts)$/;

/** Where a build says anything of the check data: its files' text, and what its source maps were made from. */
function checkDataIn(dir) {
  const found = { words: [], marks: [], sources: [] };
  for (const path of filesOf(dir)) {
    if (!TEXT.test(path)) continue;
    const name = relative(dir, path);
    const text = readFileSync(path, 'utf8');
    if (path.endsWith('.map')) {
      // A source map carries the sources a file was made from, comments
      // and all: a comment may name the check data — that it is absent —
      // so a map is read for the files it lists and for the profile's rows.
      const map = JSON.parse(text);
      for (const source of map.sources ?? []) if (CHECK_SOURCES.test(source)) found.sources.push(`${name}: ${source.split('/').pop()}`);
      if (PROFILE_MARK.test(text)) found.marks.push(name);
      continue;
    }
    if (WORDS.some((word) => word.test(text))) found.words.push(name);
    if (PROFILE_MARK.test(text)) found.marks.push(name);
  }
  return found;
}

const builds = existsSync(join(DIST_APP, 'index.html')) && existsSync(join(DIST_PREVIEW, 'index.html'));
check('both builds are there to be read', builds, `${DIST_APP} — ${DIST_PREVIEW}`);
if (builds) {
  const live = checkDataIn(DIST_APP);
  const preview = checkDataIn(DIST_PREVIEW);
  check('the live build: no file says a word of the check data', live.words.length === 0, live.words.join(', '));
  check('the live build: no file carries a row of the check profile, its source maps included', live.marks.length === 0, live.marks.join(', '));
  check('the live build: no source map was made from the row\'s file or the profile\'s', live.sources.length === 0, live.sources.join(', '));
  check('the live build has no file of the row', filesOf(DIST_APP).every((path) => !/CheckData/.test(path)), filesOf(DIST_APP).filter((path) => /CheckData/.test(path)).join(', '));
  check('the preview build has all of it: the words, the profile\'s rows, the row\'s own file — the marks are real',
    preview.words.length > 0 && preview.marks.length > 0 && preview.sources.length >= 2 && filesOf(DIST_PREVIEW).some((path) => /CheckData-[\w-]+\.js$/.test(path)),
    JSON.stringify({ words: preview.words, marks: preview.marks, sources: preview.sources }));

  // The worker's list is the build.
  const worker = readFileSync(join(DIST_APP, 'sw.js'), 'utf8');
  const listed = [...worker.matchAll(/"(\/Momentum-App\/[^"]*)"/g)].map((match) => match[1]);
  const base = '/Momentum-App/';
  const shipped = filesOf(DIST_APP).map((path) => relative(DIST_APP, path)).filter((name) => !name.endsWith('.map') && name !== 'sw.js');
  const missing = listed.filter((path) => path !== base && !existsSync(join(DIST_APP, path.slice(base.length))));
  check('every file the worker keeps for offline use is in the build', listed.length > 20 && missing.length === 0, missing.join(', '));
  const assets = shipped.filter((name) => name.startsWith('assets/'));
  const unlisted = assets.filter((name) => !listed.includes(`${base}${name}`));
  check('and every file of the build\'s code, styles and pictures is on the worker\'s list', assets.length > 10 && unlisted.length === 0, unlisted.join(', '));
  check('the body is on it: the model, the viewer\'s code and styles, the two stills',
    listed.includes(`${base}models/momentum-body.glb`) && listed.some((path) => /BodyViewer-[\w-]+\.js$/.test(path)) && listed.some((path) => /BodyViewer-[\w-]+\.css$/.test(path)) && listed.filter((path) => /body-still-(front|back)-/.test(path)).length === 2,
    listed.filter((path) => /BodyViewer|body-still|\.glb/.test(path)).join(', '));
  check('the shell, the manifest and the icons are on it', [base, `${base}index.html`, `${base}manifest.webmanifest`, `${base}icon-192.png`, `${base}icon-512.png`, `${base}apple-touch-icon.png`].every((path) => listed.includes(path)));

  // The database a build opens is a text in its code.
  const code = (dir) => filesOf(join(dir, 'assets')).filter((path) => path.endsWith('.js')).map((path) => readFileSync(path, 'utf8')).join('\n');
  const liveCode = code(DIST_APP);
  check('the app build opens '+DB+' and names no database of a preview', liveCode.includes(JSON.stringify(DB)) && !/momentum-gym-(preview|look|rc)/.test(liveCode), (liveCode.match(/momentum-gym[\w-]*/g) ?? []).filter((name, at, all) => all.indexOf(name) === at).join(', '));
  check('the preview build names a database of its own', /"momentum-gym-[\w-]+"/.test(code(DIST_PREVIEW)), (code(DIST_PREVIEW).match(/"momentum-gym-[\w-]+"/g) ?? []).slice(0, 3).join(', '));
}

/* ── The browser ───────────────────────────────────────────────────────── */

const browser = await chromium.launch({ executablePath: CHROMIUM });
const PHONE = { viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, hasTouch: true, timezoneId: 'Europe/Zurich', locale: 'de-CH', acceptDownloads: true };

/** Everything that goes wrong on a page: the console's errors, the page's own, a request that failed. */
function watch(page) {
  const errors = [];
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('requestfailed', (request) => errors.push(`requestfailed: ${request.url()}`));
  return errors;
}

async function home(page) {
  await page.locator('.home').waitFor({ state: 'visible' });
  await page.waitForFunction(() => !document.querySelector('.home__scroll[aria-busy]'), null, { timeout: 15000 }).catch(() => undefined);
  await settle(page);
}
/** Home's «Diese Woche»: the workouts of the running week against its own target. */
const weekSays = (page) => page.locator('.home-figure[data-figure="week"] .home-figure__value').innerText().then(plain, () => '');
const shot = async (page, name) => { if (OUT) await page.screenshot({ path: `${OUT}/${name}.png` }); };
const toastGone = async (page) => {
  // A notice waits for its reader while a pointer rests on it.
  await page.mouse.move(2, 2);
  await page.locator('.toast').waitFor({ state: 'detached', timeout: 9000 }).catch(() => undefined);
};
async function openSettings(page) {
  await page.getByRole('button', { name: 'Einstellungen', exact: true }).click();
  await page.locator('.settings-place').waitFor({ state: 'visible' });
  await page.waitForTimeout(300);
}
const back = async (page) => { await page.goBack(); await page.waitForTimeout(450); };

/** What the worker tells the page of itself on a first visit. */
const WORKER_PROBE = () => {
  const container = navigator.serviceWorker;
  if (!container) return;
  const seen = { found: 0, states: [] };
  window.__worker = seen;
  const register = container.register.bind(container);
  container.register = (...args) => {
    const pending = register(...args);
    void pending.then((registration) => {
      registration.addEventListener('updatefound', () => {
        seen.found += 1;
        const installing = registration.installing;
        installing?.addEventListener('statechange', () => seen.states.push({ state: installing.state, controlled: container.controller !== null }));
      });
    }, () => undefined);
    return pending;
  };
};

/* ── 2. A cold start, and first visits one after another ───────────────── */
{
  const ctx = await browser.newContext(PHONE);
  const page = await ctx.newPage();
  const errors = watch(page);
  const response = await page.goto(URL_APP, { waitUntil: 'networkidle' });
  check('a cold start: the build is served', response?.status() === 200, String(response?.status()));
  await page.locator('.onboarding[data-step="welcome"]').waitFor({ state: 'visible', timeout: 10000 }).catch(() => undefined);
  check('a cold start: a new device stands before the introduction', (await page.locator('.onboarding[data-step="welcome"]').count()) === 1);
  check('a cold start: every file loads from the project\'s path', errors.filter((line) => line.startsWith('requestfailed')).length === 0, errors.filter((line) => line.startsWith('requestfailed')).slice(0, 3).join(' | '));
  check('a cold start: nothing errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  check('a cold start: the device holds this app\'s database and no other', same(await databaseNames(page), [DB]), (await databaseNames(page)).join(', '));
  await ctx.close();

  const VISITS = 5;
  const unclaimed = [];
  const offered = [];
  for (let visit = 0; visit < VISITS; visit += 1) {
    const fresh = await browser.newContext(PHONE);
    await fresh.addInitScript(WORKER_PROBE);
    const first = await fresh.newPage();
    await first.goto(URL_APP, { waitUntil: 'networkidle' });
    await first.evaluate(() => navigator.serviceWorker.ready);
    await first.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 10000 }).catch(() => undefined);
    await first.waitForTimeout(600);
    const seen = await first.evaluate(() => window.__worker ?? null);
    const line = `visit ${visit + 1}: ${seen ? `${seen.found} found; ${seen.states.map((entry) => `${entry.state}${entry.controlled ? ' (controlled)' : ''}`).join(' → ')}` : 'no worker'}`;
    if (!(await first.evaluate(() => navigator.serviceWorker.controller !== null))) unclaimed.push(line);
    if ((await first.getByText('Neue Version verfügbar').count()) > 0) offered.push(line);
    await fresh.close();
  }
  check(`${VISITS} first visits: each page is taken over by its worker`, unclaimed.length === 0, unclaimed.join(' || '));
  check(`${VISITS} first visits: none is offered an update`, offered.length === 0, offered.join(' || '));
}

/* ── 3. A whole journey, a reload, and the same offline ────────────────── */

/** Saves what a click downloads and returns its text. */
async function downloaded(page, click, name) {
  const [file] = await Promise.all([page.waitForEvent('download', { timeout: 10000 }), click()]);
  const path = join(TMP, name);
  await file.saveAs(path);
  return { text: readFileSync(path, 'utf8'), suggested: file.suggestedFilename(), path };
}

const workout = (page) => page.locator('.workout');
async function startFree(page) {
  await page.locator('.dock__start').click();
  // With a plan on the device the dock asks which workout.
  const free = page.getByRole('button', { name: /Freies Training/ });
  await Promise.race([workout(page).waitFor({ state: 'visible' }), free.waitFor({ state: 'visible' })]).catch(() => undefined);
  if ((await workout(page).count()) === 0) await free.click();
  await workout(page).waitFor({ state: 'visible' });
  await page.waitForFunction(() => !document.querySelector('.workout__scroll[aria-busy="true"]'), null, { timeout: 8000 }).catch(() => undefined);
  await settle(page);
}
async function pick(page, name) {
  await page.locator('.workout-add-exercise').click();
  await page.getByRole('textbox', { name: 'Suchen' }).fill(name);
  await page.waitForTimeout(250);
  await page.locator('.gym-picker__row').filter({ has: page.locator('.gym-picker__name', { hasText: new RegExp(`^${name}$`) }) }).click();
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
  await page.getByLabel(`Gewicht in Kilogramm, ${exercise}, Satz ${number}`, { exact: true }).waitFor({ state: 'visible' });
  await typeSet(page, [String(kg).replace('.', ','), String(reps)]);
}
/** The rows of a database, store by store, as one text. */
const bytes = async (page) => JSON.stringify((await dumpDatabase(page, DB)).stores);
const counts = async (page) => Object.fromEntries(Object.entries((await dumpDatabase(page, DB)).stores).map(([name, rows]) => [name, rows.length]));

let fileA = null;
let rowsA = null;
{
  const ctx = await browser.newContext(PHONE);
  await ctx.clock.setSystemTime(noon(DAY));
  const page = await ctx.newPage();
  const errors = watch(page);
  await page.goto(URL_APP, { waitUntil: 'networkidle' });
  await onboard(page, { target: 3, unit: 'kg' });
  await home(page);

  // A free workout: two exercises, five sets, and its closing.
  await startFree(page);
  await pick(page, 'Bankdrücken');
  await logSet(page, 'Bankdrücken', 1, 60, 8);
  await logSet(page, 'Bankdrücken', 2, 62.5, 8);
  await logSet(page, 'Bankdrücken', 3, 62.5, 7);
  await pick(page, 'Langhantelrudern');
  await logSet(page, 'Langhantelrudern', 1, 50, 10);
  await logSet(page, 'Langhantelrudern', 2, 50, 9);
  await page.getByRole('button', { name: 'Training beenden', exact: true }).click();
  await page.locator('.workout--done').waitFor({ state: 'visible' });
  await page.waitForFunction(() => document.querySelector('.workout--done .workout__scroll')?.getAttribute('aria-busy') !== 'true', null, { timeout: 8000 }).catch(() => undefined);
  await settle(page);
  await shot(page, 'journey-closing');
  await page.getByRole('button', { name: 'Als Plan speichern', exact: true }).click();
  await page.locator('.sheet input').fill('Oberkörper');
  await page.getByRole('button', { name: 'Plan speichern', exact: true }).click();
  await page.locator('.done__saved').waitFor({ state: 'visible' });
  await page.getByRole('button', { name: 'Fertig', exact: true }).click();
  await workout(page).waitFor({ state: 'detached' });
  await home(page);

  // The bodyweight, in the one place it is entered.
  await openSettings(page);
  await page.getByRole('button', { name: /Körpergewicht/ }).click();
  await page.locator('.sheet').waitFor({ state: 'visible' });
  await page.getByRole('textbox', { name: 'Körpergewicht in Kilogramm', exact: true }).fill('78,4');
  await page.getByRole('button', { name: 'Gewicht sichern', exact: true }).click();
  await page.waitForFunction(() => /78,4/.test(document.querySelector('.bodyweight__figure')?.textContent ?? ''), null, { timeout: 5000 }).catch(() => undefined);
  await page.keyboard.press('Escape');
  await page.locator('.sheet').waitFor({ state: 'detached' });
  await back(page);
  await home(page);

  const stored = await counts(page);
  check('the journey stored what was done: one workout of five sets, a plan, a weight, one configuration',
    stored.gymSessions === 1 && stored.gymSets === 5 && stored.gymPlans === 1 && stored.weightEntries === 1 && stored.configSnapshots === 1, JSON.stringify(stored));
  check('Home says it: one workout of three this week', /^1\D+3$/.test(await weekSays(page)), await weekSays(page));

  // The worker is installed by now; a reload is answered by it.
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 10000 }).catch(() => undefined);
  const before = await bytes(page);
  await page.reload({ waitUntil: 'networkidle' });
  await home(page);
  check('a reload leads to Home, not to the introduction', (await page.locator('.home').count()) === 1 && (await page.locator('.onboarding').count()) === 0);
  check('and every row is what it was', (await bytes(page)) === before);
  check('nothing errors on the whole journey', errors.length === 0, errors.slice(0, 3).join(' | '));

  /* ── Offline ───────────────────────────────────────────────────────── */
  const offlineErrors = [];
  const asked = [];
  page.on('requestfailed', (request) => offlineErrors.push(`${request.url()} — ${request.failure()?.errorText ?? ''}`));
  page.on('response', (response) => { if (!response.fromServiceWorker()) asked.push(response.url()); });
  await ctx.setOffline(true);
  await page.reload({ waitUntil: 'load' });
  await home(page);
  check('offline: the shell and Home stand, from the worker', (await page.locator('.home').count()) === 1);
  await page.locator('.home-stage canvas').waitFor({ state: 'visible', timeout: 25000 }).catch(() => undefined);
  await page.waitForFunction(() => /chest:/.test(document.querySelector('.home-stage .body-viewer')?.getAttribute('data-drawn') ?? ''), null, { timeout: 25000 }).catch(() => undefined);
  const drawn = await page.locator('.home-stage .body-viewer').getAttribute('data-drawn').catch(() => null);
  check('offline: the 3D body draws — its code and its model came from the device', (await page.locator('.home-stage canvas').count()) === 1 && /chest:/.test(drawn ?? ''), String(drawn).slice(0, 120));
  await shot(page, 'offline-home');
  await page.getByRole('button', { name: /Alle 10|Alle Muskelgruppen/ }).first().click();
  await page.locator('.muscles-place').waitFor({ state: 'visible' });
  // The place stands with calm surfaces while it reads the sets
  // (`LoadingBlocks`); its rows come after. Counted the moment the place
  // stood, a slow read found none.
  await page.locator('.muscles-place .muscle-row').nth(9).waitFor({ state: 'visible', timeout: 15000 }).catch(() => undefined);
  check('offline: «Alle Muskelgruppen» lists the ten groups', (await page.locator('.muscles-place .muscle-row').count()) === 10);
  await page.locator('.muscles-place .muscle-row__button').first().click();
  await page.locator('[role="dialog"]').first().waitFor({ state: 'visible' });
  await settle(page);
  check('offline: a group\'s detail opens with its exercises', (await page.locator('[role="dialog"]').count()) >= 1 && /Bankdrücken|Langhantelrudern/.test(await page.locator('[role="dialog"]').first().innerText()));
  await shot(page, 'offline-detail');
  await back(page);
  await back(page);
  await home(page);
  await page.getByRole('button', { name: 'Pläne', exact: true }).click();
  await page.locator('.plans-place').waitFor({ state: 'visible' });
  // As «Alle Muskelgruppen»: the place stands before its plans are read.
  await page.locator('.plans-place').getByText('Oberkörper').first().waitFor({ state: 'visible', timeout: 15000 }).catch(() => undefined);
  check('offline: Pläne shows the plan', /Oberkörper/.test(await page.locator('.plans-place').innerText()));
  await back(page);
  await page.getByRole('button',{name:'Hall of Fame',exact:true}).click()
  await page.locator('.pr-primary').waitFor()
  check('offline: multiple reps make no single',await page.locator('.pr-slide').count()===0)
  await back(page)
  await page.getByRole('button',{name:'Food',exact:true}).click()
  await page.locator('.food-ring').waitFor()
  check('offline: local diary available',await page.locator('.macro-cols button').count()===3)
  await back(page);
  await home(page);
  // The day's workout is finished: «Training starten» asks again, and the
  // ended one stands under «Heute» — its row opens it, and a set more is
  // stored in it (D250, D137).
  await page.locator('.dock__start').click();
  await page.locator('.plan-chooser').waitFor({ state: 'visible' });
  await settle(page);
  const today = await page.locator('.plan-chooser [data-session]').evaluateAll((list) => list.map((row) => `${row.querySelector('.plan-choice__name')?.textContent.trim()} | ${row.querySelector('.plan-choice__meta')?.textContent.replace(/\s+/g, ' ').trim()}`));
  check('offline: «Training starten» asks again — the plan, «Freies Training», and under «Heute» the ended workout', plain(await page.locator('.plan-chooser .plan-chooser__label').innerText().catch(() => '')) === 'Heute'
    && same(today, ['Freies Training | 5 Sätze']) && (await page.locator('.plan-chooser [data-plan]').count()) === 1, today.join(' ‖ '));
  await page.locator('.plan-chooser [data-session]').click();
  await workout(page).waitFor({ state: 'visible' });
  await page.waitForFunction(() => !document.querySelector('.workout__scroll[aria-busy="true"]'), null, { timeout: 8000 }).catch(() => undefined);
  await settle(page);
  const onStage = plain(await page.locator('.workout-stage__name').innerText());
  await logSet(page, onStage, onStage === 'Bankdrücken' ? 4 : 3, onStage === 'Bankdrücken' ? 60 : 50, 8);
  check('offline: a set logged is stored', (await counts(page)).gymSets === 6, JSON.stringify(await counts(page)));
  await back(page);
  await workout(page).waitFor({ state: 'detached' });
  await openSettings(page);
  check('offline: the settings stand', (await page.locator('.settings-place').count()) === 1);
  check('offline: no request failed', offlineErrors.length === 0, offlineErrors.slice(0, 3).join(' | '));
  check('offline: nothing was asked of the network', asked.length === 0, asked.slice(0, 3).join(' | '));
  await ctx.setOffline(false);

  /* ── The backup this device writes ─────────────────────────────────── */
  await toastGone(page);
  await ctx.clock.setFixedTime(new Date(noon(DAY).getTime() + 60 * 60 * 1000));
  const exportRow = page.locator('.settings-place').getByRole('button', { name: /Backup exportieren/ });
  await exportRow.scrollIntoViewIfNeeded();
  fileA = await downloaded(page, () => exportRow.click(), 'device-a.json');
  await page.waitForFunction(() => /Zuletzt gesichert/.test(document.querySelector('.settings-place')?.textContent ?? ''), null, { timeout: 5000 }).catch(() => undefined);
  const parsed = JSON.parse(fileA.text);
  rowsA = (await dumpDatabase(page, DB)).stores;
  check('the backup is a file of this app with the device\'s rows in it', parsed.format === 'momentum-backup' && parsed.data.gymSets.length === 6 && parsed.data.gymSessions.length === 1 && parsed.data.gymPlans.length === 1 && /\.json$/.test(fileA.suggested), `${parsed.format} ${fileA.suggested}`);
  check('and the device records the moment the file states (D246)', rowsA.settings[0].lastBackupAt === parsed.exportedAt && same(rowsA.settings[0], parsed.data.settings), `${rowsA.settings[0].lastBackupAt} — ${parsed.exportedAt}`);
  check('nothing errors offline or at the backup', errors.filter((line) => !line.startsWith('requestfailed')).length === 0, errors.slice(0, 3).join(' | '));
  await ctx.close();
}

/* ── 4. The same file on a device that had none of it ──────────────────── */
{
  const ctx = await browser.newContext(PHONE);
  await ctx.clock.setSystemTime(noon(DAY));
  const page = await ctx.newPage();
  const errors = watch(page);
  await page.goto(URL_APP, { waitUntil: 'networkidle' });
  // Set up with other choices: what the file brings must replace them.
  await onboard(page, { target: 5, unit: 'lb' });
  await home(page);
  await openSettings(page);
  const own = await bytes(page);

  const input = page.locator('.settings-place input[type="file"]');
  const refuse = async (name, text, label) => {
    const path = join(TMP, name);
    writeFileSync(path, text);
    await input.setInputFiles(path);
    await page.waitForTimeout(900);
    const asks = await page.getByRole('button', { name: 'Ersetzen', exact: true }).count();
    check(`${label} is refused: nothing is asked and nothing changes`, asks === 0 && (await bytes(page)) === own, `asks ${asks}`);
    await toastGone(page);
  };
  await refuse('broken.json', '{ "format": "momentum-backup", ', 'a file that is cut off');
  await refuse('other.json', JSON.stringify({ app: 'something else', rows: [1, 2, 3] }), 'a file of another app');

  await input.setInputFiles(fileA.path);
  const replace = page.getByRole('button', { name: 'Ersetzen', exact: true });
  await replace.waitFor({ state: 'visible', timeout: 8000 });
  check('the file is read before anything is replaced: the question says what it holds — one workout, six sets, its one day', (await page.locator('.backup__confirmDetail p').allInnerTexts()).map(plain).join(' | ') === '1 Training · 6 Sätze | 19. November' && (await bytes(page)) === own, (await page.locator('.backup__confirmDetail p').allInnerTexts()).map(plain).join(' | '));
  await shot(page, 'import-question');
  await replace.click();
  await page.locator('.sheet').waitFor({ state: 'detached', timeout: 8000 }).catch(() => undefined);
  await page.waitForTimeout(900);
  const rowsB = (await dumpDatabase(page, DB)).stores;
  const differing = Object.keys({ ...rowsA, ...rowsB }).filter((store) => !same(rowsA[store], rowsB[store]));
  check('imported on the other device, every store is byte for byte the first device\'s', differing.length === 0, differing.join(', '));
  check('and it holds nothing of its own setup any more: the target and the unit are the file\'s', rowsB.settings[0].weeklyTarget === 3 && rowsB.settings[0].weightUnit === 'kg' && rowsB.configSnapshots.length === 1, JSON.stringify(rowsB.settings[0]));
  await toastGone(page);
  await page.reload({ waitUntil: 'networkidle' });
  await home(page);
  check('after a reload the second device shows the first one\'s week', /^1\D+3$/.test(await weekSays(page)), await weekSays(page));

  // The file this device writes at the same clock is the first file.
  await openSettings(page);
  await ctx.clock.setFixedTime(new Date(noon(DAY).getTime() + 60 * 60 * 1000));
  const exportRow = page.locator('.settings-place').getByRole('button', { name: /Backup exportieren/ });
  await exportRow.scrollIntoViewIfNeeded();
  const fileB = await downloaded(page, () => exportRow.click(), 'device-b.json');
  check('the file the second device writes at the same clock is the first file, byte for byte', fileB.text === fileA.text, `${fileB.text.length} and ${fileA.text.length} characters`);
  await toastGone(page);

  /* ── «Daten dieser App löschen», and the file once more ────────────── */
  await page.evaluate(async (name) => {
    const db = await new Promise((res, rej) => {
      const r = indexedDB.open(name, 5);
      r.onupgradeneeded = () => r.result.createObjectStore('settings', { keyPath: 'id' });
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    await new Promise((res, rej) => { const tx = db.transaction(['settings'], 'readwrite'); tx.objectStore('settings').put({ id: 'app', kept: 'as it was' }); tx.oncomplete = res; tx.onerror = () => rej(tx.error); });
    db.close();
  }, LEGACY_DB);
  const legacy = JSON.stringify(await dumpDatabase(page, LEGACY_DB));
  await page.locator('[data-scroll-port]').last().evaluate((el) => el.scrollTo(0, el.scrollHeight));
  await page.locator('.settings-place').getByRole('button', { name: 'Daten dieser App löschen', exact: true }).click();
  const all = page.getByRole('button', { name: 'Alles löschen', exact: true });
  await all.waitFor({ state: 'visible' });
  await all.click();
  await page.locator('.onboarding[data-step="welcome"]').waitFor({ state: 'visible', timeout: 8000 }).catch(() => undefined);
  const left = await counts(page);
  check('«Alles löschen»: every store is empty but the one record of a device before its introduction, which stands', (await page.locator('.onboarding[data-step="welcome"]').count()) === 1 && Object.entries(left).every(([name, count]) => count === (name === 'settings' ? 1 : 0)), JSON.stringify(left));
  check('a database of the app before WP4 beside it is what it was', JSON.stringify(await dumpDatabase(page, LEGACY_DB)) === legacy && same(await databaseNames(page), [LEGACY_DB, DB].sort()), (await databaseNames(page)).join(', '));
  await onboard(page, { target: 2, unit: 'lb' });
  await home(page);
  await openSettings(page);
  await page.locator('.settings-place input[type="file"]').setInputFiles(fileA.path);
  await page.getByRole('button', { name: 'Ersetzen', exact: true }).click();
  await page.locator('.sheet').waitFor({ state: 'detached', timeout: 8000 }).catch(() => undefined);
  await page.waitForTimeout(900);
  const again = (await dumpDatabase(page, DB)).stores;
  check('set up anew, the same file restores the same rows', Object.keys(rowsA).every((store) => same(rowsA[store], again[store])), Object.keys(rowsA).filter((store) => !same(rowsA[store], again[store])).join(', '));
  check('nothing errors on the second device', errors.length === 0, errors.slice(0, 3).join(' | '));
  await ctx.close();
}

await browser.close();
process.exit(summary() ? 0 : 1);
