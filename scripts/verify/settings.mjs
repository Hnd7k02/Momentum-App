import { mkdirSync, readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { CHROMIUM, DB, LEGACY_DB, URL_APP, beneath, check, chooseFree, clipped, databaseNames, dumpDatabase, inertLeft, leaveSearch, onboard, openSearch, settle, smallTargets, startFree, summary, tabsOutside, textContrast, typeSet } from './lib.mjs';

/**
 * Einstellungen in their form of block 5 (WP4, D240; contract §12, §15;
 * mockups 09 and 12): the pause as a switch, «Letzte 7 Tage», a workout
 * over midnight, the bodyweight, and deleting this app's data.
 *
 * It takes the place of three suites of WP3 that are parked:
 *
 * - `phase8.mjs` (the pause as a planner with two dates) — for the pause
 *   as it is now: one switch, on from today or from the Monday of last
 *   week, off with yesterday, and what each of them stores;
 * - `phase8-a11y.mjs` — the same rows for someone who does not see them:
 *   a named switch that says its state, a line that is a status and no
 *   alert, nothing modal, and a workout that is logged during a pause like
 *   on any other day;
 * - `wp3-midnight.mjs` — a workout left open over midnight stays on its
 *   day, in the same session, and says which day it is; ended there, a
 *   start on the new day begins the new day's workout (D250).
 *
 * And what is new with K11: seven days back. The sheet shows the seven
 * days before today, a day with a workout carries a dot **and says so**,
 * a workout logged for a past day is stored under that day, a day with
 * one offers another, which is a workout of its own (D250) — and while a
 * workout of that day runs, the words over the choices say that a choice
 * continues it — and a day before the app was set up takes nothing.
 *
 * And «Zuletzt gesichert am …» (question 37, D246): the row says that
 * there is no backup yet, then the day one was made — the moment the file
 * states for itself, recorded in the settings the file holds too.
 *
 * At 320, 360, 393 and 430: nothing wider than the screen, nothing cut
 * off, every control a 44px target, every run of text at 4.5:1 on its own
 * pixels — on the settings from top to end, with the pause on, on each of
 * their sheets, on Home with the pause's card and in a workout of another
 * day.
 *
 * On fixed days, against the production build as Pages serves it: the
 * device is set up on a Tuesday and looked at on the Thursday of the
 * third week, so last week's Monday and all seven days lie after the
 * setup. `SHOTS=<dir>` keeps a picture of every state measured.
 */
const WIDTHS = (process.env.WIDTHS ?? '320,360,393,430').split(',').map(Number);
const HEIGHT = { 320: 693, 360: 780, 393: 852, 430: 932 };
const SETUP = '2026-11-03';
const TODAY = '2026-11-19';
const YESTERDAY = '2026-11-18';
const TOMORROW = '2026-11-20';
const MONDAY = '2026-11-16';
const LAST_MONDAY = '2026-11-09';
const LATER = '2026-11-22';
const SEVEN = ['2026-11-12', '2026-11-13', '2026-11-14', '2026-11-15', '2026-11-16', '2026-11-17', '2026-11-18'];
const BODY = 4.5;
const LARGE = 3;
/** The words over a day's choices while a workout of that day runs: a choice continues it (D250). */
const RUNS_LABEL = 'An diesem Tag läuft noch ein Training. Was du hier wählst, setzt es fort – ein weiteres beginnt nach «Beenden».';
const OUT = process.env.SHOTS ?? '';
if (OUT) mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ executablePath: CHROMIUM });

/** A Zurich wall-clock time of a day, as an instant. */
function at(day, time = '12:00') {
  for (const offset of ['+01:00', '+02:00']) {
    const instant = new Date(`${day}T${time}:00${offset}`);
    const shown = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Zurich', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(instant);
    if (shown === time) return instant;
  }
  throw new Error(`no ${time} on ${day}`);
}

async function home(page) {
  await page.locator('.home').waitFor({ state: 'visible' });
  await page.waitForFunction(() => !document.querySelector('.home__scroll[aria-busy]'), null, { timeout: 15000 }).catch(() => undefined);
  await settle(page);
}

/** A device set up on one day and looked at on another. */
async function device(width, { setup = SETUP, day = TODAY, time = '12:00' } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height: HEIGHT[width] ?? 852 }, deviceScaleFactor: 2, hasTouch: true, acceptDownloads: true, timezoneId: 'Europe/Zurich', locale: 'de-CH' });
  await ctx.clock.setSystemTime(at(setup));
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  await page.goto(URL_APP, { waitUntil: 'networkidle' });
  await page.waitForTimeout(300);
  await onboard(page, { target: 3, unit: 'kg' });
  if (day !== setup || time !== '12:00') {
    await ctx.clock.setSystemTime(at(day, time));
    await page.reload({ waitUntil: 'networkidle' });
  }
  await home(page);
  return { ctx, page, errors };
}

const plain = (text) => (text ?? '').replace(/\s+/g, ' ').trim();
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const port = (page) => page.locator('[data-scroll-port]').last();
const settings = (page) => page.locator('.settings-place');
const dialogs = (page) => page.locator('[role="dialog"]:not([inert]) .sheet__title').count();
const toastText = async (page) => plain(await page.locator('.toast .toast__message').first().textContent().catch(() => ''));
const sheetGone = async (page) => {
  await page.waitForFunction(() => !document.querySelector('.sheet-scrim'), null, { timeout: 5000 }).catch(() => undefined);
  await settle(page);
};
const shot = async (page, width, name) => {
  if (!OUT) return;
  await settle(page);
  await page.screenshot({ path: `${OUT}/${width}-${name}.png` });
};

async function openSettings(page) {
  await page.getByRole('button', { name: 'Einstellungen', exact: true }).click();
  await settings(page).waitFor({ state: 'visible' });
  await page.locator('.pause-setting').waitFor({ state: 'visible' });
  await settle(page);
}
async function backHome(page) {
  await settings(page).locator('.stage-header .stage-button').first().click();
  await home(page);
}

/** What is stored, by store. */
async function stored(page) {
  const dump = await dumpDatabase(page, DB);
  const of = (name) => dump?.stores[name] ?? [];
  return {
    pauses: of('pausePeriods').map((pause) => ({ id: pause.id, from: pause.from, to: pause.to })),
    sessions: of('gymSessions').map((session) => ({ id: session.id, date: session.date, planId: session.planId ?? null, finishedAt: session.finishedAt ?? null, performedAt: session.performedAt })),
    sets: [...of('gymSets')].sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.order - b.order).map((set) => ({ sessionId: set.sessionId, date: set.date, grams: set.weightGrams, reps: set.reps })),
    weights: of('weightEntries').map((entry) => ({ date: entry.date, kg: entry.kg })),
    counts: Object.fromEntries(Object.entries(dump?.stores ?? {}).map(([name, rows]) => [name, rows.length])),
  };
}

/** Every run of text in the scroll port, at its pixels, from its top to its end. */
async function contrastDown(page) {
  const rows = [];
  await port(page).evaluate((el) => el.scrollTo(0, 0));
  await page.waitForTimeout(150);
  for (let step = 0; step < 8; step += 1) {
    await settle(page, 1500);
    rows.push(...(await textContrast(page)));
    const moved = await port(page).evaluate((el) => {
      const before = el.scrollTop;
      el.scrollTo(0, before + el.clientHeight * 0.7);
      return el.scrollTop !== before;
    });
    if (!moved) break;
    await page.waitForTimeout(150);
  }
  await port(page).evaluate((el) => el.scrollTo(0, 0));
  return rows;
}

/**
 * The seven days of the sheet, as targets. Seven in a row that never wraps
 * are what the seven marks of the weekly target are (D163): a day's box is
 * 44px wide wherever seven of them fit, and otherwise its whole share of
 * the row — the boxes touch — and always at least 44px high.
 */
async function daysAreTargets(page, width, name) {
  const boxes = await page.evaluate(() => {
    const grid = document.querySelector('.last-days__grid');
    if (!grid) return null;
    const row = grid.getBoundingClientRect();
    return { row: row.width, days: [...grid.querySelectorAll('.last-days__day')].map((day) => { const box = day.getBoundingClientRect(); return { width: box.width, height: box.height }; }) };
  });
  const share = boxes ? boxes.row / 7 : 0;
  const needed = Math.min(44, share);
  check(
    `${width} ${name}: a day is a target of 44px, or of its whole share of the row where seven do not fit (${share.toFixed(1)}px a share)`,
    boxes !== null && boxes.days.length === 7 && boxes.days.every((day) => day.width >= needed - 0.5 && day.height >= 44) && Math.abs(boxes.days.reduce((sum, day) => sum + day.width, 0) - boxes.row) <= 1,
    JSON.stringify(boxes),
  );
}

/** One screen at one width: width, cuts, targets and the text at its pixels. */
async function measure(page, width, name, { down = true, days = false } = {}) {
  await settle(page, 2000);
  await shot(page, width, name.replace(/[^a-z0-9]+/gi, '-').toLowerCase());
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check(`${width} ${name}: no wider than the screen`, wide <= 0, `${wide}px`);
  const cut = await clipped(page);
  check(`${width} ${name}: nothing cut sideways`, cut.length === 0, cut.slice(0, 6).join(' | '));
  // A word wider than its button is cut by the button's own shape, which no ancestor's clip shows.
  const cutWords = await page.evaluate(() =>
    [...document.querySelectorAll('button')]
      .filter((el) => el.getClientRects().length > 0 && el.scrollWidth > el.clientWidth + 1)
      .map((el) => `${el.className.split(' ')[0]} "${el.textContent.trim().slice(0, 24)}" ${el.scrollWidth}>${el.clientWidth}`),
  );
  check(`${width} ${name}: no button's words are wider than the button`, cutWords.length === 0, cutWords.slice(0, 6).join(' | '));
  // The seven days are held by their own rule, above; every other control by 44px.
  if (days) await daysAreTargets(page, width, name);
  const small = (await smallTargets(page, { height: 44, width: 44 })).filter((entry) => !(days && entry.startsWith('last-days__day ')));
  check(`${width} ${name}: every ${days ? 'other ' : ''}control a 44px target`, small.length === 0, small.slice(0, 6).join(' | '));
  const rows = down ? await contrastDown(page) : await textContrast(page);
  const below = rows.filter((row) => row.ratio < (row.large ? LARGE : BODY));
  const lowest = rows.reduce((min, row) => (min === null || row.ratio < min.ratio ? row : min), null);
  check(
    `${width} ${name}: every text reads at 4.5:1 on its pixels (${rows.length} runs, lowest ${lowest?.ratio ?? '–'})`,
    rows.length > 0 && below.length === 0,
    below.map((row) => `${row.className} "${row.text}" ${row.ratio} (${row.size}px/${row.weight})`).join(' | ').slice(0, 500),
  );
}

/* ── The workout, as far as this suite walks it ─────────────────────────── */

const workout = (page) => page.locator('.workout');
async function workoutStands(page) {
  await workout(page).waitFor({ state: 'visible' });
  await page.waitForFunction(() => !document.querySelector('.workout__scroll[aria-busy="true"]'), null, { timeout: 8000 }).catch(() => undefined);
  await settle(page);
}
async function pick(page, name) {
  await openSearch(page);
  await page.getByRole('textbox', { name: 'Suchen' }).fill(name);
  await page.waitForTimeout(250);
  await page.locator('.gym-picker__row').filter({ has: page.locator('.gym-picker__name', { hasText: new RegExp(`^${name}$`) }) }).click();
  await page.getByRole('button', { name: '1 hinzufügen', exact: true }).click();
  await page.locator('.workout-stage__name', { hasText: new RegExp(`^${name}$`) }).waitFor({ state: 'visible' });
  await settle(page);
}
/** Types a first set of an exercise and confirms it: only what is typed is stored (D251). */
async function firstSet(page, name, kg, reps) {
  await page.getByLabel(`Gewicht in Kilogramm, ${name}, Satz 1`, { exact: true }).waitFor({ state: 'visible' });
  await typeSet(page, [String(kg).replace('.', ','), String(reps)]);
}
async function endWorkout(page) {
  await page.locator('.workout-end').click();
  await page.locator('.workout--done').waitFor({ state: 'visible' });
  await page.waitForFunction(() => document.querySelector('.workout--done .workout__scroll')?.getAttribute('aria-busy') !== 'true', null, { timeout: 8000 }).catch(() => undefined);
  await page.getByRole('button', { name: 'Fertig', exact: true }).click();
  await workout(page).waitFor({ state: 'detached' });
  await settle(page);
}
async function closeWorkout(page) {
  await page.locator('.workout .stage-button').first().click();
  await workout(page).waitFor({ state: 'detached' });
  await settle(page);
}

/* ── The sheets ─────────────────────────────────────────────────────────── */

async function openLastDays(page) {
  await settings(page).getByRole('button', { name: /^Letzte 7 Tage/ }).click();
  await page.locator('.last-days__grid').waitFor({ state: 'visible' });
  await settle(page);
}
const chips = (page) =>
  page.locator('.last-days__day').evaluateAll((list) =>
    list.map((chip) => ({ date: chip.dataset.date, has: chip.hasAttribute('data-has'), pressed: chip.getAttribute('aria-pressed') === 'true', name: chip.getAttribute('aria-label') ?? '' })),
  );
async function openBodyweight(page) {
  await settings(page).getByRole('button', { name: /^Körpergewicht/ }).click();
  await page.locator('.bodyweight').waitFor({ state: 'visible' });
  await page.waitForFunction(() => document.querySelector('.bodyweight')?.dataset.entries !== '', null, { timeout: 5000 }).catch(() => undefined);
  await settle(page);
}
const weightField = (page) => page.getByRole('textbox', { name: 'Körpergewicht in Kilogramm', exact: true });

for (const width of WIDTHS) {
  const W = `${width}`;
  const { ctx, page, errors } = await device(width);

  /* ── The pause, a switch ─────────────────────────────────────────── */
  await openSettings(page);
  const pause = settings(page).locator('.pause-setting');
  const toggle = settings(page).getByRole('switch', { name: 'Pause', exact: true });
  const status = pause.locator('[role="status"]');
  check(`${W} the pause is one switch with a name, and it is off`, (await toggle.count()) === 1 && (await toggle.getAttribute('aria-checked')) === 'false' && (await pause.getAttribute('data-pause')) === 'off');
  check(`${W} off, its line says what a pause is for — as a status, not an alert`, plain(await status.innerText()) === 'Ferien oder krank: Nichts wird überfällig, die Streak bleibt' && (await pause.locator('[role="alert"]').count()) === 0, plain(await status.innerText()));
  check(`${W} off, there is no beginning to choose and nothing stored`, (await pause.getByRole('group', { name: 'Beginn' }).count()) === 0 && (await stored(page)).pauses.length === 0);
  await measure(page, width, 'Einstellungen');

  await toggle.click();
  await settings(page).locator('.pause-setting[data-pause="on"]').waitFor({ state: 'visible' });
  let now = await stored(page);
  const first = now.pauses[0];
  check(`${W} one tap switches it on: a pause from today, without an end`, now.pauses.length === 1 && first?.from === TODAY && first?.to === null && (await toggle.getAttribute('aria-checked')) === 'true', JSON.stringify(now.pauses));
  check(`${W} on, the line says since when it runs`, plain(await status.innerText()) === 'Läuft seit Donnerstag, 19. November. Nichts wird überfällig, die Streak bleibt.', plain(await status.innerText()));
  check(`${W} nothing modal opened for it, and the focus stays on the switch`, (await dialogs(page)) === 0 && (await page.evaluate(() => document.activeElement?.getAttribute('role'))) === 'switch');
  const begin = pause.getByRole('group', { name: 'Beginn' });
  check(`${W} on the day it is switched on the beginning can be chosen: «Heute» stands`, (await begin.getByRole('button', { name: 'Heute', exact: true }).getAttribute('aria-pressed')) === 'true' && (await begin.getByRole('button', { name: 'Letzte Woche', exact: true }).getAttribute('aria-pressed')) === 'false');

  await begin.getByRole('button', { name: 'Letzte Woche', exact: true }).click();
  await page.waitForFunction((text) => document.querySelector('.pause-setting [role="status"]')?.textContent.includes(text), 'Montag, 9. November', { timeout: 5000 }).catch(() => undefined);
  now = await stored(page);
  check(`${W} «Letzte Woche» moves the same pause to the Monday of last week`, now.pauses.length === 1 && now.pauses[0].id === first?.id && now.pauses[0].from === LAST_MONDAY && now.pauses[0].to === null, JSON.stringify(now.pauses));
  check(`${W} and the line follows`, plain(await status.innerText()) === 'Läuft seit Montag, 9. November. Nichts wird überfällig, die Streak bleibt.', plain(await status.innerText()));
  await measure(page, width, 'Einstellungen, the pause on');

  await begin.getByRole('button', { name: 'Heute', exact: true }).click();
  await page.waitForFunction((text) => document.querySelector('.pause-setting [role="status"]')?.textContent.includes(text), 'Donnerstag, 19. November', { timeout: 5000 }).catch(() => undefined);
  now = await stored(page);
  check(`${W} «Heute» moves it back: still the same row`, now.pauses.length === 1 && now.pauses[0].id === first?.id && now.pauses[0].from === TODAY, JSON.stringify(now.pauses));

  // Home says that a pause runs, and since when.
  await backHome(page);
  const card = page.locator('.home-pause');
  await card.waitFor({ state: 'visible' });
  check(`${W} Home says the pause runs, and since when`, plain(await card.locator('.home-pause__title').innerText()) === 'Pause seit 19. November' && plain(await card.locator('.home-pause__hint').innerText()) === 'Solange wird kein Muskel überfällig.', plain(await card.innerText()));
  await measure(page, width, 'Home, a pause running', { down: false });

  // A workout is logged during a pause like on any other day, and ends nothing.
  await startFree(page);
  await workoutStands(page);
  await pick(page, 'Bankdrücken');
  await firstSet(page, 'Bankdrücken', 60, 8);
  now = await stored(page);
  check(`${W} a workout is logged during a pause like on any other day`, now.sets.length === 1 && now.sets[0].date === TODAY && now.sets[0].grams === 60000 && now.sets[0].reps === 8, JSON.stringify(now.sets));
  check(`${W} and the pause runs on: logging ends nothing`, now.pauses.length === 1 && now.pauses[0].to === null, JSON.stringify(now.pauses));
  await endWorkout(page);
  await home(page);

  // «Beenden» on Home, and its undo.
  await card.getByRole('button', { name: 'Beenden', exact: true }).click();
  await card.waitFor({ state: 'detached' });
  now = await stored(page);
  check(`${W} «Beenden» on Home switches it off: a pause that began today leaves nothing`, now.pauses.length === 0 && (await toastText(page)) === 'Pause beendet', `${JSON.stringify(now.pauses)} — ${await toastText(page)}`);
  await page.locator('.toast .toast__action').click();
  await card.waitFor({ state: 'visible' });
  now = await stored(page);
  check(`${W} «Rückgängig» puts it back: from today, without an end`, now.pauses.length === 1 && now.pauses[0].from === TODAY && now.pauses[0].to === null, JSON.stringify(now.pauses));

  // Three days later: the beginning is lived, and off ends it with yesterday.
  await ctx.clock.setSystemTime(at(LATER));
  await page.reload({ waitUntil: 'networkidle' });
  await home(page);
  await openSettings(page);
  check(`${W} on a later day the pause still runs, and says since when`, (await toggle.getAttribute('aria-checked')) === 'true' && plain(await status.innerText()).startsWith('Läuft seit Donnerstag, 19. November.'), plain(await status.innerText()));
  check(`${W} and its beginning is no longer offered: the days since are lived`, (await pause.getByRole('group', { name: 'Beginn' }).count()) === 0);
  const running = (await stored(page)).pauses[0];
  await toggle.click();
  await settings(page).locator('.pause-setting[data-pause="off"]').waitFor({ state: 'visible' });
  now = await stored(page);
  check(`${W} off ends it with yesterday: today counts again`, now.pauses.length === 1 && now.pauses[0].id === running?.id && now.pauses[0].from === TODAY && now.pauses[0].to === '2026-11-21', JSON.stringify(now.pauses));
  await toggle.click();
  await settings(page).locator('.pause-setting[data-pause="on"]').waitFor({ state: 'visible' });
  now = await stored(page);
  check(`${W} on again the same day takes the same pause up, rather than a second beside it`, now.pauses.length === 1 && now.pauses[0].id === running?.id && now.pauses[0].from === TODAY && now.pauses[0].to === null, JSON.stringify(now.pauses));
  await toggle.click();
  await settings(page).locator('.pause-setting[data-pause="off"]').waitFor({ state: 'visible' });

  // Back on the Thursday, the pause away, for what follows.
  await page.evaluate(async (name) => {
    const db = await new Promise((res, rej) => { const r = indexedDB.open(name); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    await new Promise((res, rej) => { const tx = db.transaction(['pausePeriods'], 'readwrite'); tx.objectStore('pausePeriods').clear(); tx.oncomplete = res; tx.onerror = () => rej(tx.error); });
    db.close();
  }, DB);
  await ctx.clock.setSystemTime(at(TODAY));
  await page.reload({ waitUntil: 'networkidle' });
  await home(page);
  check(`${W} without a pause Home has no such card`, (await page.locator('.home-pause').count()) === 0);

  /* ── «Letzte 7 Tage» ─────────────────────────────────────────────── */
  await openSettings(page);
  await openLastDays(page);
  let days = await chips(page);
  check(`${W} «Letzte 7 Tage» shows the seven days before today, the oldest first`, same(days.map((day) => day.date), SEVEN), days.map((day) => day.date).join(' '));
  check(`${W} yesterday is chosen, and no day carries a dot yet`, same(days.filter((day) => day.pressed).map((day) => day.date), [YESTERDAY]) && days.every((day) => !day.has), JSON.stringify(days));
  check(`${W} a day says its weekday and date to someone who does not see it`, days[4]?.name === 'Montag, 16. November', days[4]?.name);
  await page.locator(`.last-days__day[data-date="${MONDAY}"]`).click();
  await page.locator(`.last-days[data-day="${MONDAY}"]`).waitFor({ state: 'visible' });
  check(`${W} a tap chooses a day: its name stands, and what can be started on it`, plain(await page.locator('.last-days__label').innerText()) === 'Montag, 16. November' && (await page.locator('.last-days [data-free]').count()) === 1 && (await page.locator('.last-days [data-session]').count()) === 0);
  await measure(page, width, 'Letzte 7 Tage, a day without a workout', { down: false, days: true });

  await chooseFree(page);
  await workoutStands(page);
  const dayLine = page.locator('.workout-stage__day');
  check(`${W} «Freies Training» opens the workout of that day, and it says which`, (await dayLine.getAttribute('data-day')) === MONDAY && plain(await dayLine.innerText()) === 'Montag, 16. November', plain(await dayLine.innerText().catch(() => '')));
  check(`${W} the sheet has gone: the workout lies on the settings, with its search`, (await page.locator('.last-days').count()) === 0 && (await dialogs(page)) === 1 && (await settings(page).count()) === 1);
  now = await stored(page);
  check(`${W} opening it wrote nothing (D128)`, now.sessions.length === 1 && now.sets.length === 1, `${now.sessions.length} sessions, ${now.sets.length} sets`);
  await pick(page, 'Bankdrücken');
  await firstSet(page, 'Bankdrücken', 57.5, 8);
  now = await stored(page);
  const past = now.sessions.find((session) => session.date === MONDAY);
  check(`${W} its first set is stored under that day, in a session of that day`, now.sessions.length === 2 && past !== undefined && now.sets.length === 2 && now.sets.some((set) => set.date === MONDAY && set.sessionId === past?.id && set.grams === 57500), JSON.stringify({ sessions: now.sessions.map((session) => session.date), sets: now.sets.map((set) => set.date) }));
  await measure(page, width, 'the workout of a past day');
  await endWorkout(page);
  check(`${W} closed, the settings stand as they were left`, (await settings(page).count()) === 1 && (await page.evaluate(() => location.hash)) === '#/settings', await page.evaluate(() => location.hash));

  await openLastDays(page);
  days = await chips(page);
  const monday = days.find((day) => day.date === MONDAY);
  check(`${W} the day carries a dot now — and says «mit Training», colour is not its only carrier`, monday?.has === true && monday?.name === 'Montag, 16. November, mit Training' && days.filter((day) => day.has).length === 1, JSON.stringify(monday));
  await page.locator(`.last-days__day[data-date="${MONDAY}"]`).click();
  const row = page.locator('.last-days [data-session]');
  await row.waitFor({ state: 'visible' });
  check(`${W} its workout stands as a row: what it was and how many sets`, plain(await row.locator('.plan-choice__name').innerText()) === 'Freies Training' && plain(await row.locator('.plan-choice__meta').innerText()) === '1 Satz', plain(await row.innerText()));
  check(`${W} and beneath it, under «Noch ein Training», the day offers another (D250)`, plain(await page.locator('.last-days .plan-chooser__label').innerText().catch(() => '')) === 'Noch ein Training' && (await page.locator('.last-days [data-free]').count()) === 1);
  await measure(page, width, 'Letzte 7 Tage, a day with a workout', { down: false, days: true });
  await row.click();
  await workoutStands(page);
  const shown = await page.locator('.workout-card .workout-set--done').count();
  check(`${W} a tap opens that workout: its day in the header, its set in the row`, (await dayLine.getAttribute('data-day')) === MONDAY && shown === 1, `${shown} done rows`);
  await closeWorkout(page);
  now = await stored(page);
  check(`${W} looking at it wrote nothing`, now.sessions.length === 2 && now.sets.length === 2);

  // Another workout for the same day: «Freies Training» beneath its row begins one of its own (D250).
  await openLastDays(page);
  await page.locator(`.last-days__day[data-date="${MONDAY}"]`).click();
  await page.locator('.last-days [data-session]').waitFor({ state: 'visible' });
  await chooseFree(page);
  await workoutStands(page);
  check(`${W} «Freies Training» beneath it opens a workout of its own for that day — nothing of the first in it`, (await dayLine.getAttribute('data-day')) === MONDAY && (await page.locator('.workout-card .workout-set--done').count()) === 0 && (await stored(page)).sessions.length === 2);
  await pick(page, 'Kniebeuge');
  await firstSet(page, 'Kniebeuge', 80, 5);
  now = await stored(page);
  const onMonday = now.sessions.filter((session) => session.date === MONDAY);
  check(`${W} its first set makes a second session of that day, and the first keeps its one set`, onMonday.length === 2 && now.sets.filter((set) => set.date === MONDAY).length === 2
    && onMonday.every((session) => now.sets.filter((set) => set.sessionId === session.id).length === 1), JSON.stringify(onMonday));
  await closeWorkout(page);
  await openLastDays(page);
  days = await chips(page);
  check(`${W} the day says now that it holds two workouts`, days.find((day) => day.date === MONDAY)?.name === 'Montag, 16. November, mit 2 Trainings', JSON.stringify(days.find((day) => day.date === MONDAY)));
  await page.locator(`.last-days__day[data-date="${MONDAY}"]`).click();
  await page.locator('.last-days [data-session]').first().waitFor({ state: 'visible' });
  const both = await page.locator('.last-days [data-session]').evaluateAll((list) => list.map((item) => ({ id: item.dataset.session, text: `${item.querySelector('.plan-choice__name')?.textContent.trim()} | ${item.querySelector('.plan-choice__meta')?.textContent.replace(/\s+/g, ' ').trim()}` })));
  const begun = [...onMonday].sort((a, b) => a.performedAt.localeCompare(b.performedAt)).map((session) => session.id);
  // Both were typed in on the Thursday for the Monday: the time they began is
  // the Thursday's, and no row says a clock time of another day — where the
  // names repeat, a row says its place in the day's order instead.
  check(`${W} and lists both, in the order they began: the name, the sets, and where the names repeat their place in the day — no time of the Thursday`, same(both.map((item) => item.id), begun)
    && same(both.map((item) => item.text), ['Freies Training | 1 Satz · Training 1 von 2', 'Freies Training | 1 Satz · Training 2 von 2']), both.map((item) => item.text).join(' ‖ '));
  // The second was left by its own back button and runs: a choice beneath continues it,
  // and the words over the choices say so before the tap — no «Noch ein Training» (D250).
  {
    const label = plain(await page.locator('.last-days .plan-chooser__label').innerText().catch(() => ''));
    check(`${W} while one of them runs, the words over the choices say that a choice continues it, and promise no other`, label === RUNS_LABEL, label);
  }
  await measure(page, width, 'Letzte 7 Tage, a day with two workouts, one running', { down: false, days: true });
  await page.goBack();
  await sheetGone(page);

  // Back closes the sheet like any layer, and the address stays the settings'.
  await openLastDays(page);
  await page.goBack();
  await sheetGone(page);
  check(`${W} Back closes «Letzte 7 Tage», and the settings stay`, (await dialogs(page)) === 0 && (await page.evaluate(() => location.hash)) === '#/settings');

  /* ── Körpergewicht ───────────────────────────────────────────────── */
  check(`${W} without an entry the bodyweight's row states no value`, (await settings(page).locator('[data-bodyweight]').count()) === 0);
  await openBodyweight(page);
  const save = page.locator('.sheet .main-button').first();
  const said = async () => plain(await page.locator('.bodyweight__done').innerText().catch(() => ''));
  check(`${W} the bodyweight opens without a number: nothing is entered for the user`, (await weightField(page).inputValue()) === '' && (await weightField(page).getAttribute('placeholder')) === '–' && plain(await page.locator('.bodyweight [data-change]').innerText()) === 'Noch kein Eintrag.', plain(await page.locator('.bodyweight [data-change]').innerText()));
  await save.click({ force: true });
  check(`${W} its button waits for a weight: a tap on it says how, and stores nothing`, (await save.getAttribute('aria-disabled')) === 'true' && plain(await save.innerText()) === 'Gewicht wählen'
    && plain(await page.locator('#bodyweight-say').innerText().catch(() => '')) === 'Bewege das Lineal, oder tippe auf die Zahl.' && (await stored(page)).weights.length === 0);
  {
    // Beneath a sheet nothing takes the keyboard (D244): not a row of the settings, not their back button.
    const under = await beneath(page, '.sheet-scrim');
    check(`${W} beneath the bodyweight's sheet nothing of the settings takes the keyboard`, under.layer && under.outside > 0 && under.reachable.length === 0 && !under.took, JSON.stringify(under));
    const strayed = await tabsOutside(page, '.sheet-scrim', 12);
    check(`${W} and the Tab key stays in the sheet`, strayed.length === 0, strayed.join(' | '));
    await weightField(page).focus();
  }
  await measure(page, width, 'Körpergewicht, no entry', { down: false });
  await weightField(page).fill('80,5');
  await page.goBack();
  await sheetGone(page);
  check(`${W} the sheet gone, nothing in the document is inert`, (await inertLeft(page)).length === 0, (await inertLeft(page)).join(' | '));
  check(`${W} Back closes it and stores nothing`, (await dialogs(page)) === 0 && (await stored(page)).weights.length === 0);
  await openBodyweight(page);
  check(`${W} and what was typed stands again, and the button says what it stores`, (await weightField(page).inputValue()) === '80,5' && plain(await save.innerText()) === '80,5 kg sichern', `${await weightField(page).inputValue()} — ${plain(await save.innerText())}`);
  await save.click();
  await page.waitForFunction(() => document.querySelector('.bodyweight')?.dataset.entries === '1', null, { timeout: 5000 }).catch(() => undefined);
  now = await stored(page);
  check(`${W} it is stored for today, in kilograms, and the sheet says so itself — it covers a toast`, same(now.weights, [{ date: TODAY, kg: 80.5 }]) && (await said()) === 'Gewicht gesichert', `${JSON.stringify(now.weights)} — ${await said()}`);
  check(`${W} the sheet says it: the figure, «Erster Eintrag», and its row`, plain(await page.locator('.bodyweight__figure').innerText()).startsWith('80,5') && plain(await page.locator('.bodyweight [data-change]').innerText()) === 'Erster Eintrag' && plain(await page.locator(`.bodyweight__list [data-day="${TODAY}"]`).innerText()) === 'heute 80,5 kg', plain(await page.locator('.bodyweight').innerText()).slice(0, 160));
  await weightField(page).fill('80,1');
  await save.click();
  await page.waitForFunction(() => /80,1/.test(document.querySelector('.bodyweight__figure')?.textContent ?? ''), null, { timeout: 5000 }).catch(() => undefined);
  now = await stored(page);
  check(`${W} a second weight on the same day corrects the entry, and adds none`, same(now.weights, [{ date: TODAY, kg: 80.1 }]), JSON.stringify(now.weights));
  await measure(page, width, 'Körpergewicht, one entry', { down: false });
  // A weight far off the one before it is asked about once; the entry of today is corrected, taken away and put back in its row.
  await weightField(page).fill('70,1');
  await save.click();
  await page.waitForFunction(() => /70,1/.test(document.querySelector('.bodyweight__figure')?.textContent ?? ''), null, { timeout: 5000 }).catch(() => undefined);
  check(`${W} the only entry there is, set again, has none before it to be held against`, same((await stored(page)).weights, [{ date: TODAY, kg: 70.1 }]) && (await dialogs(page)) === 1);
  await weightField(page).fill('80,1');
  await save.click();
  await page.waitForFunction(() => /80,1/.test(document.querySelector('.bodyweight__figure')?.textContent ?? ''), null, { timeout: 5000 }).catch(() => undefined);
  await page.locator(`.bodyweight__list [data-day="${TODAY}"] button`).click();
  await settle(page);
  // The row lies below the field: on a small phone the sheet comes up to it.
  const opened = await page.locator('.bodyweight__day').evaluate((line) => {
    const at = line.getBoundingClientRect();
    const seen = line.closest('.sheet__body').getBoundingClientRect();
    return { text: line.textContent, seen: at.top >= seen.top - 1 && at.bottom <= seen.bottom + 1 };
  }, undefined, { timeout: 5000 }).catch(() => null);
  check(`${W} an entry of today opens in the field, in sight, and says which day it is for`, opened?.seen === true && opened.text === 'Der Eintrag gilt für heute.', JSON.stringify(opened));
  await page.getByRole('button', { name: 'Eintrag löschen', exact: true }).click();
  await page.waitForFunction(() => document.querySelector('.bodyweight')?.dataset.entries === '0', null, { timeout: 5000 }).catch(() => undefined);
  check(`${W} an entry opens from its row and is taken away`, (await stored(page)).weights.length === 0 && (await said()).startsWith('Eintrag gelöscht'), await said());
  await page.locator('.bodyweight__done').getByRole('button', { name: 'Rückgängig', exact: true }).click();
  await page.waitForFunction(() => document.querySelector('.bodyweight')?.dataset.entries === '1', null, { timeout: 5000 }).catch(() => undefined);
  now = await stored(page);
  check(`${W} and «Rückgängig» puts it back`, same(now.weights, [{ date: TODAY, kg: 80.1 }]), JSON.stringify(now.weights));
  await page.keyboard.press('Escape');
  await sheetGone(page);
  check(`${W} the row states the weight in force`, plain(await settings(page).locator('[data-bodyweight]').innerText()) === '80,1 kg', plain(await settings(page).locator('[data-bodyweight]').innerText().catch(() => '')));

  /* ── «Zuletzt gesichert am …» (question 37, D246) ────────────────── */
  {
    const exportRow = settings(page).getByRole('button', { name: /Backup exportieren/ });
    await exportRow.scrollIntoViewIfNeeded();
    const said = async () => plain(await exportRow.locator('.row__subtitle').innerText().catch(() => ''));
    const settingsRow = async () => (await dumpDatabase(page, DB)).stores.settings[0] ?? {};
    check(`${W} before the first backup the row says that there is none, and nothing is recorded`, (await said()) === 'Noch nicht gesichert' && !('lastBackupAt' in (await settingsRow())), await said());
    const [saved] = await Promise.all([page.waitForEvent('download', { timeout: 8000 }).catch(() => null), exportRow.click()]);
    const file = saved ? JSON.parse(readFileSync(await saved.path(), 'utf8')) : null;
    await page.waitForFunction(() => /Zuletzt gesichert/.test(document.querySelector('.settings-place')?.textContent ?? ''), null, { timeout: 5000 }).catch(() => undefined);
    const row = await settingsRow();
    check(`${W} a backup made: the row says the day, and the settings record the moment the file states`, (await said()) === 'Zuletzt gesichert am 19. November' && typeof file?.exportedAt === 'string' && row.lastBackupAt === file.exportedAt,
      `${await said()} — stored ${row.lastBackupAt}, file ${file?.exportedAt}`);
    check(`${W} the device holds the settings the file holds`, file !== null && same(row, file.data.settings), `${JSON.stringify(row)} — ${JSON.stringify(file?.data.settings)}`);
    // The notice of the weight saved before still stands over the rows: it goes by itself.
    await page.locator('.toast').waitFor({ state: 'detached', timeout: 8000 }).catch(() => undefined);
    await measure(page, width, 'the settings after a backup');
    await page.reload({ waitUntil: 'networkidle' });
    await home(page);
    await openSettings(page);
    await exportRow.scrollIntoViewIfNeeded();
    check(`${W} and it stands after a reload`, (await said()) === 'Zuletzt gesichert am 19. November', await said());
  }

  /* ── Daten dieser App löschen ────────────────────────────────────── */
  // Something typed and not stored (D241): a plan in the making, left by
  // Back, is a draft in memory — and must not outlive the data.
  await page.evaluate(() => { window.location.hash = '#/plans/new'; });
  await leaveSearch(page);
  await page.getByLabel('Name des Plans').fill('Nur getippt');
  await page.goBack();
  await settings(page).waitFor({ state: 'visible', timeout: 5000 });
  // A database of the app before WP4, as far as this build may know of one:
  // its name. Whatever it holds must be the same afterwards.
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
  const legacyBefore = JSON.stringify(await dumpDatabase(page, LEGACY_DB));
  const before = await stored(page);
  await port(page).evaluate((el) => el.scrollTo(0, el.scrollHeight));
  const remove = settings(page).getByRole('button', { name: 'Daten dieser App löschen', exact: true });
  await remove.click();
  const all = page.getByRole('button', { name: 'Alles löschen', exact: true });
  await all.waitFor({ state: 'visible' });
  await settle(page);
  check(`${W} the first tap deletes nothing: it asks, and offers the backup first`, same((await stored(page)).counts, before.counts) && (await page.getByRole('button', { name: 'Zuerst ein Backup exportieren', exact: true }).count()) === 1 && (await page.getByRole('button', { name: 'Abbrechen', exact: true }).count()) === 1);
  await measure(page, width, 'the question before deleting', { down: false });
  await page.getByRole('button', { name: 'Abbrechen', exact: true }).click();
  await sheetGone(page);
  check(`${W} «Abbrechen» leaves everything`, same((await stored(page)).counts, before.counts) && (await settings(page).count()) === 1);
  await remove.click();
  await all.waitFor({ state: 'visible' });
  const [file] = await Promise.all([page.waitForEvent('download', { timeout: 8000 }).catch(() => null), page.getByRole('button', { name: 'Zuerst ein Backup exportieren', exact: true }).click()]);
  await page.locator('.sheet [role="status"]').waitFor({ state: 'visible', timeout: 5000 }).catch(() => undefined);
  check(`${W} «Zuerst ein Backup exportieren» hands out a file, says so, and deletes nothing`, file !== null && /\.json$/.test(file?.suggestedFilename() ?? '') && same((await stored(page)).counts, before.counts) && (await all.count()) === 1, `${file?.suggestedFilename() ?? 'no file'} — ${plain(await page.locator('.sheet [role="status"]').innerText().catch(() => ''))}`);
  await all.click();
  await page.locator('.onboarding[data-step="welcome"]').waitFor({ state: 'visible', timeout: 8000 }).catch(() => undefined);
  const after = await stored(page);
  // What is left is what a device holds before its introduction: the one
  // record with the language, nothing chosen and nothing set up.
  const left = (await dumpDatabase(page, DB)).stores.settings[0] ?? {};
  check(`${W} «Alles löschen» empties every store of this app, and the introduction stands`, (await page.locator('.onboarding[data-step="welcome"]').count()) === 1 && same(Object.keys(after.counts), Object.keys(before.counts)) && Object.entries(after.counts).every(([name, count]) => count === (name === 'settings' ? 1 : 0)), JSON.stringify(after.counts));
  check(`${W} what is left is a device before its introduction, in the language it had`, left.language === 'de' && left.weeklyTarget === null && left.onboardingCompletedAt === null && left.weightUnit === undefined, JSON.stringify(left));
  check(`${W} the database of the earlier version is what it was, and none was added or removed`, JSON.stringify(await dumpDatabase(page, LEGACY_DB)) === legacyBefore && same(await databaseNames(page), [LEGACY_DB, DB].sort()), (await databaseNames(page)).join(', '));
  // The device can be set up again, on the same day.
  await onboard(page, { target: 4, unit: 'kg' });
  await home(page);
  const fresh = await stored(page);
  check(`${W} and the device is set up anew: one configuration, nothing of before`, fresh.counts.configSnapshots === 1 && fresh.counts.gymSets === 0 && fresh.counts.weightEntries === 0, JSON.stringify(fresh.counts));
  await page.evaluate(() => { window.location.hash = '#/plans/new'; });
  await leaveSearch(page);
  check(`${W} and what was typed before is forgotten: a new plan opens empty`, (await page.getByLabel('Name des Plans').inputValue()) === '', await page.getByLabel('Name des Plans').inputValue());
  await page.goBack();

  check(`${W} no error on the page`, errors.length === 0, errors.join(' | '));
  await ctx.close();
}

/* ── A day before the app was set up takes nothing ──────────────────────── */
{
  const { ctx, page, errors } = await device(393, { setup: TODAY, day: TODAY });
  await openSettings(page);
  await openLastDays(page);
  const days = await chips(page);
  check('a device set up today still shows the seven days before', same(days.map((day) => day.date), SEVEN));
  const closed = page.locator('.last-days__closed');
  check('but each says that the app was not set up then, and offers nothing to start', plain(await closed.innerText()) === 'An diesem Tag war Momentum noch nicht eingerichtet. Für ihn lässt sich nichts eintragen.' && (await page.locator('.last-days [data-free], .last-days [data-plan]').count()) === 0, plain(await closed.innerText().catch(() => '')));
  await page.locator(`.last-days__day[data-date="${SEVEN[0]}"]`).click();
  check('the oldest of them too', (await closed.count()) === 1 && (await page.locator('.last-days [data-free]').count()) === 0);
  await measure(page, 393, 'Letzte 7 Tage, before the setup', { down: false, days: true });
  check('no error on the page', errors.length === 0, errors.join(' | '));
  await ctx.close();
}

/* ── A workout over midnight ────────────────────────────────────────────── */
{
  const { ctx, page, errors } = await device(393, { time: '23:56' });
  await startFree(page);
  await workoutStands(page);
  await pick(page, 'Bankdrücken');
  check('before midnight the workout of today names no day: it is today\'s', (await page.locator('.workout-stage__day').count()) === 0);
  await firstSet(page, 'Bankdrücken', 60, 8);
  let now = await stored(page);
  const session = now.sessions[0];
  check('a set before midnight is stored under today', now.sessions.length === 1 && session?.date === TODAY && now.sets.length === 1 && now.sets[0].date === TODAY, JSON.stringify(now.sets));

  // Midnight passes with the workout open. No timer of the page is relied
  // on: a phone suspends them, and the next touch is what moves the day —
  // anywhere, for the second row stands open by itself.
  await ctx.clock.setSystemTime(at(TOMORROW, '00:04'));
  await page.locator('.workout-stage__name').click();
  await page.locator('.workout-set--open').waitFor({ state: 'visible' });
  await settle(page);
  const dayLine = page.locator('.workout-stage__day');
  check('after midnight the workout is not replaced: the same exercise, the set of before', (await workout(page).count()) === 1 && plain(await page.locator('.workout-stage__name').innerText()) === 'Bankdrücken' && (await page.locator('.workout-card .workout-set--done').count()) === 1);
  check('and it says its day now, for it is no longer today', (await dayLine.getAttribute('data-day').catch(() => null)) === TODAY && plain(await dayLine.innerText().catch(() => '')) === 'Donnerstag, 19. November', plain(await dayLine.innerText().catch(() => '')));
  await measure(page, 393, 'a workout left open over midnight');
  await typeSet(page, ['60', '8']);
  now = await stored(page);
  check('the next set goes to the same session, on the workout\'s day — never a second one on the new day', now.sessions.length === 1 && now.sessions[0].id === session?.id && now.sets.length === 2 && now.sets.every((set) => set.date === TODAY && set.sessionId === session?.id), JSON.stringify({ sessions: now.sessions, sets: now.sets }));
  // Left by the screen's own back button, it runs on: the checks of the new
  // day are made while yesterday's workout still runs, so a running workout
  // of another day taken for today's would fail them.
  await closeWorkout(page);
  await home(page);
  now = await stored(page);
  check('left by its back button over midnight, yesterday\'s workout still runs: one session, on its own day, not ended', now.sessions.length === 1 && now.sessions[0].id === session?.id && now.sessions[0].date === TODAY && now.sessions[0].finishedAt === null, JSON.stringify(now.sessions));
  check('Home is the new day\'s: while yesterday\'s workout runs, its dock offers «Training starten» — a workout of another day is not today\'s', plain(await page.locator('.dock__start').innerText()) === 'Training starten', plain(await page.locator('.dock__start').innerText()));
  // A start on the new day begins the new day's workout: it asks which, as
  // ever — and what opens names no day and says nothing of a workout that runs.
  await startFree(page);
  await workoutStands(page);
  check('a start on the new day begins the new day\'s workout: no day named, nothing of yesterday in it, nothing said of yesterday\'s', (await page.locator('.workout-stage__day').count()) === 0
    && (await page.locator('.workout-card .workout-set--done').count()) === 0 && (await page.locator('.toast').count()) === 0 && (await stored(page)).sessions.length === 1);
  await pick(page, 'Bankdrücken');
  await firstSet(page, 'Bankdrücken', 62.5, 5);
  now = await stored(page);
  const fresh = now.sessions.find((entry) => entry.id !== session?.id);
  check('its first set makes a session of the new day; yesterday\'s keeps its two sets and still runs on its own day', now.sessions.length === 2 && fresh?.date === TOMORROW && fresh?.finishedAt === null
    && now.sets.filter((set) => set.sessionId === session?.id).length === 2 && now.sets.filter((set) => set.sessionId === fresh?.id && set.date === TOMORROW).length === 1
    && now.sessions.find((entry) => entry.id === session?.id)?.finishedAt === null, JSON.stringify({ sessions: now.sessions, sets: now.sets }));
  await closeWorkout(page);
  await home(page);
  // Home stays beneath the workout and reads again once it has gone.
  await page.waitForFunction(() => document.querySelector('.dock__start')?.textContent.trim() === 'Training fortsetzen', null, { timeout: 8000 }).catch(() => undefined);
  check('the dock continues the new day\'s workout now, the one of its own day', plain(await page.locator('.dock__start').innerText()) === 'Training fortsetzen', plain(await page.locator('.dock__start').innerText()));

  // Yesterday's workout is reached through «Letzte 7 Tage», and «Beenden»
  // after midnight ends it on its own day (D250).
  await openSettings(page);
  await openLastDays(page);
  const days = await chips(page);
  const yesterday = days[days.length - 1];
  check('«Letzte 7 Tage» holds it under yesterday, with both sets — the one workout of that day', yesterday?.date === TODAY && yesterday?.has === true && yesterday?.pressed === true && yesterday?.name === 'Donnerstag, 19. November, mit Training'
    && (await page.locator('.last-days [data-session]').count()) === 1 && plain(await page.locator('.last-days [data-session] .plan-choice__meta').innerText()) === '2 Sätze', JSON.stringify(yesterday));
  {
    const label = plain(await page.locator('.last-days .plan-chooser__label').innerText().catch(() => ''));
    check('it still runs, so the words over yesterday\'s choices say that a choice continues it — no «Noch ein Training»', label === RUNS_LABEL, label);
  }
  await page.locator(`.last-days [data-session="${session?.id}"]`).click();
  await workoutStands(page);
  check('its row opens yesterday\'s workout: its day named, its two sets in it', (await dayLine.getAttribute('data-day').catch(() => null)) === TODAY && (await page.locator('.workout-card .workout-set--done').count()) === 2,
    `${await dayLine.getAttribute('data-day').catch(() => null)} — ${await page.locator('.workout-card .workout-set--done').count()} done`);
  await endWorkout(page);
  now = await stored(page);
  const ended = now.sessions.find((entry) => entry.id === session?.id);
  const running = now.sessions.find((entry) => entry.id === fresh?.id);
  check('«Beenden» after midnight ends it on its own day: yesterday\'s session finished, on yesterday, with its two sets — the new day\'s untouched and running', now.sessions.length === 2 && ended?.date === TODAY && ended?.finishedAt !== null
    && now.sets.filter((set) => set.sessionId === session?.id && set.date === TODAY).length === 2 && running?.date === TOMORROW && running?.finishedAt === null && now.sets.filter((set) => set.sessionId === fresh?.id).length === 1, JSON.stringify(now.sessions));
  check('no error on the page', errors.length === 0, errors.join(' | '));
  await ctx.close();
}

await browser.close();
process.exit(summary() ? 0 : 1);
