import { mkdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { CHROMIUM, DB, URL_APP, check, summary, onboard, dumpDatabase, settle, typeSet, clipped, smallTargets, textContrast, setLanguage } from './lib.mjs';

/**
 * Two workouts on one day: the owner's walk (D250, his order from his
 * iPhone).
 *
 * On a fresh German device, set up on a Thursday: a plan «Pull» of two
 * exercises; «Training starten» → Pull → three sets → «Beenden» → its
 * closing → «Fertig». In the evening «Training starten» asks again — the
 * plan, «Freies Training», and under «Heute» the ended Pull — and
 * «Freies Training» begins a workout of its own: an exercise of the
 * morning, with the morning's set grey in its row (last time is the
 * latest earlier workout), and one more. Its closing names this
 * workout's sets and milestones only — the morning's mark is not said
 * twice.
 *
 * The day counts once: Home's «Diese Woche», the running week on Erfolge
 * and the streak. The database holds two sessions of one date, each with
 * its own sets. The chooser's «Heute» row opens Pull with its sets, and
 * looking writes nothing.
 *
 * The next day «Letzte 7 Tage» holds yesterday «mit 2 Trainings», both
 * workouts as rows in the order they began, and the plan and «Freies
 * Training» beneath them. The backup: the question before an import says
 * «2 Trainings · 5 Sätze» for that one day; imported on a second fresh
 * device, every store is byte for byte the first device's, and Home,
 * Erfolge and «Letzte 7 Tage» say the same again. The chooser and «Letzte
 * 7 Tage» are measured at their pixels — and once more in English, for
 * the words.
 *
 * On fixed days, against the production build as Pages serves it.
 * `SHOTS=<dir>` keeps a picture of every state measured.
 */
const ROOT = resolve(new URL('../..', import.meta.url).pathname);
const TMP = process.env.RELEASE_TMP ?? join(ROOT, '.artifacts', 'verify', 'two-workouts-tmp');
const OUT = process.env.SHOTS ?? '';
mkdirSync(TMP, { recursive: true });
if (OUT) mkdirSync(OUT, { recursive: true });

/** A Thursday, and the Friday after it: one week. */
const DAY = '2026-11-19';
const NEXT = '2026-11-20';
const WIDTH = 393;
const BODY = 4.5;
const LARGE = 3;
const HINT_LAST = 'Die grauen Zahlen sind dein Satz vom letzten Mal.';
const FREE_HINT = 'Ohne Plan beginnen, Übungen laufend wählen';

const plain = (text) => (text ?? '').replace(/\s+/g, ' ').trim();
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** A Zurich wall-clock time of a day, as an instant. */
function at(day, time = '12:00') {
  for (const offset of ['+01:00', '+02:00']) {
    const instant = new Date(`${day}T${time}:00${offset}`);
    const shown = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Zurich', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(instant);
    if (shown === time) return instant;
  }
  throw new Error(`no ${time} on ${day}`);
}

const browser = await chromium.launch({ executablePath: CHROMIUM });
const PHONE = { viewport: { width: WIDTH, height: 852 }, deviceScaleFactor: 2, hasTouch: true, timezoneId: 'Europe/Zurich', locale: 'de-CH', acceptDownloads: true };

/** The console's errors and the page's own. */
function watch(page) {
  const errors = [];
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  return errors;
}

async function home(page) {
  await page.locator('.home').waitFor({ state: 'visible' });
  await page.waitForFunction(() => !document.querySelector('.home__scroll[aria-busy]'), null, { timeout: 15000 }).catch(() => undefined);
  await settle(page);
}
const shot = async (page, name) => {
  if (!OUT) return;
  await page.screenshot({ path: `${OUT}/${WIDTH}-${name.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.png` });
};
const sheetGone = async (page) => {
  await page.waitForFunction(() => !document.querySelector('.sheet-scrim'), null, { timeout: 5000 }).catch(() => undefined);
  await settle(page);
};

/* ── What is stored ─────────────────────────────────────────────────────── */

/** The rows of the database, store by store, as one text. */
const bytes = async (page) => JSON.stringify((await dumpDatabase(page, DB)).stores);
/** The sessions in the order they began, each with its sets. */
async function sessions(page) {
  const stores = (await dumpDatabase(page, DB)).stores;
  return [...stores.gymSessions]
    .sort((a, b) => a.performedAt.localeCompare(b.performedAt) || a.id.localeCompare(b.id))
    .map((session) => ({
      id: session.id,
      date: session.date,
      planId: session.planId ?? null,
      finished: session.finishedAt !== null && session.finishedAt !== undefined,
      sets: stores.gymSets
        .filter((set) => set.sessionId === session.id)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.order - b.order)
        .map((set) => `${set.exerciseId} ${set.weightGrams / 1000}×${set.reps} ${set.date}`),
    }));
}

/* ── The screens of the walk ────────────────────────────────────────────── */

const workout = (page) => page.locator('.workout');
async function workoutStands(page) {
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
/** The rows of the card on the stage: what each holds, and what stands grey in it. */
const setRows = (page) =>
  page.locator('.workout-card .workout-set').evaluateAll((list) =>
    list.map((row) => ({
      done: row.classList.contains('workout-set--done'),
      values: [...row.querySelectorAll('.workout-set__value')].map((input) => input.value),
      units: [...row.querySelectorAll('.workout-set__unit')].map((unit) => unit.textContent.trim()),
      grey: [...row.querySelectorAll('.workout-set__value')].map((input) => input.getAttribute('placeholder') ?? ''),
    })),
  );
const greyReads = (row) => (row ? row.grey.map((value, at) => `${value} ${row.units[at] ?? ''}`.trim()).join(' × ') : 'no row');
/** The other exercises of the workout, list by list: «name: what it holds». */
const lists = (page) =>
  page.evaluate(() => [...document.querySelectorAll('.workout-list')].map((list) => ({
    label: list.getAttribute('aria-label'),
    rows: [...list.querySelectorAll('.workout-row')].map((item) => `${item.querySelector('.workout-row__name')?.textContent.trim()}: ${item.querySelector('.workout-row__plan')?.textContent.replace(/\s+/g, ' ').trim()}`),
  })));
const hint = (page) => page.locator('.workout-card__hint').first().innerText().then(plain, () => '');
const progress = (page) => page.locator('.workout-stage__progress').innerText().then(plain, () => '');
const stageName = (page) => page.locator('.workout-stage__name').first().innerText().then(plain, () => '');

/** «Training beenden», and what its closing says once it has read. */
async function end(page) {
  await page.getByRole('button', { name: 'Training beenden', exact: true }).click();
  await page.locator('.workout--done').waitFor({ state: 'visible' });
  await page.waitForFunction(() => document.querySelector('.workout--done .workout__scroll')?.getAttribute('aria-busy') !== 'true', null, { timeout: 8000 }).catch(() => undefined);
  await page.waitForFunction(() => document.querySelector('.workout--done .done-week__count') !== null, null, { timeout: 8000 }).catch(() => undefined);
  await settle(page);
  return page.evaluate(() => ({
    name: document.querySelector('.done-stage__name')?.textContent.trim() ?? '',
    sets: document.querySelector('.done-metric[data-metric="sets"] .done-metric__figure')?.textContent.trim() ?? '',
    records: document.querySelector('.done-metric[data-metric="records"] .done-metric__figure')?.textContent.trim() ?? '',
    recordRows: [...document.querySelectorAll('.done-record')].map((row) => row.dataset.exercise),
    milestones: [...document.querySelectorAll('.done-milestone')].map((row) => row.dataset.milestone),
    week: (document.querySelector('.done-week__count')?.textContent ?? '').replace(/\s+/g, ' ').trim(),
    weekText: (document.querySelector('.done-week__text')?.textContent ?? '').replace(/\s+/g, ' ').trim(),
  }));
}
async function finish(page) {
  await page.getByRole('button', { name: 'Fertig', exact: true }).click();
  await workout(page).waitFor({ state: 'detached' });
  await home(page);
}
/** The workout's own back button: it keeps nothing, and leaves the workout as it is. */
async function closeWorkout(page) {
  await page.locator('.workout .stage-button').first().click();
  await workout(page).waitFor({ state: 'detached' });
  await settle(page);
}

/**
 * A list of choices as it stands, in its order: a workout of the day as
 * «name | what it holds», a plan as «plan name», «Freies Training» as
 * «free name», a heading as «# heading».
 */
const choices = (page, root) =>
  page.locator(root).first().evaluate((el) =>
    [...el.querySelectorAll('.plan-choice, .plan-chooser__label')].map((item) => {
      const text = (selector) => (item.querySelector(selector)?.textContent ?? '').replace(/\s+/g, ' ').trim();
      if (item.classList.contains('plan-chooser__label')) return `# ${item.textContent.replace(/\s+/g, ' ').trim()}`;
      if (item.hasAttribute('data-session')) return `${text('.plan-choice__name')} | ${text('.plan-choice__meta')}`;
      if (item.hasAttribute('data-plan')) return `plan ${text('.plan-choice__name')}`;
      return `free ${text('.plan-choice__name')}`;
    }),
  );
const rowIds = (page, root) => page.locator(`${root} [data-session]`).evaluateAll((list) => list.map((row) => row.dataset.session));

async function openChooser(page) {
  await page.locator('.dock__start').click();
  await page.locator('.plan-chooser').waitFor({ state: 'visible' });
  await settle(page);
}

/* ── The places ─────────────────────────────────────────────────────────── */

const weekSays = (page) => page.locator('.home-figure[data-figure="week"] .home-figure__value').innerText().then(plain, () => '');
const streakSays = (page) => page.locator('.home-figure[data-figure="streak"] .home-figure__value').innerText().then(plain, () => '');
const placeBack = async (page) => {
  await page.locator('.place:not(.home) .stage-header .stage-button').first().click();
  await home(page);
};
async function openSettings(page, name = 'Einstellungen') {
  await page.getByRole('button', { name, exact: true }).click();
  await page.locator('.settings-place').waitFor({ state: 'visible' });
  await settle(page);
}
async function openLastDays(page, name = /^Letzte 7 Tage/) {
  await page.locator('.settings-place').getByRole('button', { name }).click();
  await page.locator('.last-days__grid').waitFor({ state: 'visible' });
  await page.locator('.last-days [data-session]').first().waitFor({ state: 'visible', timeout: 5000 }).catch(() => undefined);
  await settle(page);
}
const chip = (page, day) =>
  page.locator(`.last-days__day[data-date="${day}"]`).evaluate((el) => ({ has: el.hasAttribute('data-has'), pressed: el.getAttribute('aria-pressed') === 'true', name: el.getAttribute('aria-label') ?? '' }));

/**
 * What the device says of the day, place by place — Home, Erfolge,
 * «Letzte 7 Tage» on the Friday — read without writing a thing.
 */
async function sayings(page) {
  await home(page);
  const said = { week: await weekSays(page), streak: await streakSays(page) };
  await page.locator('.dock').getByRole('button', { name: 'Erfolge' }).click();
  await page.locator('.achievements-place .ach-weeks').waitFor({ state: 'visible' });
  await page.waitForFunction(() => document.querySelector('.achievements-place .ach-stage')?.getAttribute('data-streak') !== '', null, { timeout: 8000 }).catch(() => undefined);
  await settle(page);
  said.achievements = await page.evaluate(() => ({
    streak: document.querySelector('.achievements-place .ach-stage')?.getAttribute('data-streak') ?? '',
    fullWeeks: (document.querySelector('.achievements-place [data-figure="fullWeeks"] .ach-pair__figure')?.textContent ?? '').trim(),
    running: (document.querySelector('.achievements-place .ach-weeks > li[data-running] .visually-hidden')?.textContent ?? '').replace(/\s+/g, ' ').trim(),
    standing: document.querySelector('.achievements-place .ach-weeks > li[data-running]')?.getAttribute('data-standing') ?? '',
  }));
  await placeBack(page);
  await openSettings(page);
  await openLastDays(page);
  said.lastDays = { chip: await chip(page, DAY), list: await choices(page, '.last-days'), ids: await rowIds(page, '.last-days') };
  await page.keyboard.press('Escape');
  await sheetGone(page);
  await placeBack(page);
  return said;
}

/* ── Measured at its pixels ─────────────────────────────────────────────── */

/**
 * The seven days of «Letzte 7 Tage», as targets: 44px wide wherever seven
 * fit, otherwise their whole share of the row, and always 44px high (D163).
 */
async function daysAreTargets(page, name) {
  const boxes = await page.evaluate(() => {
    const grid = document.querySelector('.last-days__grid');
    if (!grid) return null;
    const row = grid.getBoundingClientRect();
    return { row: row.width, days: [...grid.querySelectorAll('.last-days__day')].map((day) => { const box = day.getBoundingClientRect(); return { width: box.width, height: box.height }; }) };
  });
  const needed = Math.min(44, boxes ? boxes.row / 7 : 0);
  check(`${WIDTH} ${name}: a day is a target of 44px, or of its whole share of the row`,
    boxes !== null && boxes.days.length === 7 && boxes.days.every((day) => day.width >= needed - 0.5 && day.height >= 44), JSON.stringify(boxes));
}
async function measure(page, name, { days = false } = {}) {
  await settle(page, 2000);
  await shot(page, name);
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check(`${WIDTH} ${name}: no wider than the screen`, wide <= 0, `${wide}px`);
  const cut = await clipped(page);
  check(`${WIDTH} ${name}: nothing cut sideways`, cut.length === 0, cut.slice(0, 6).join(' | '));
  const cutWords = await page.evaluate(() =>
    // What lies beneath the sheet is not measured with it: it is inert (D244).
    [...document.querySelectorAll('button')]
      .filter((el) => !el.closest('[inert]') && el.getClientRects().length > 0 && el.scrollWidth > el.clientWidth + 1)
      .map((el) => `${el.className.split(' ')[0]} "${el.textContent.trim().slice(0, 24)}" ${el.scrollWidth}>${el.clientWidth}`),
  );
  check(`${WIDTH} ${name}: no button's words are wider than the button`, cutWords.length === 0, cutWords.slice(0, 6).join(' | '));
  if (days) await daysAreTargets(page, name);
  const small = (await smallTargets(page, { height: 44, width: 44 })).filter((entry) => !(days && entry.startsWith('last-days__day ')));
  check(`${WIDTH} ${name}: every ${days ? 'other ' : ''}control a 44px target`, small.length === 0, small.slice(0, 6).join(' | '));
  const rowHeights = await page.locator('[role="dialog"]:not([inert]) .plan-choice').evaluateAll((list) => list.map((row) => Math.round(row.getBoundingClientRect().height)));
  check(`${WIDTH} ${name}: every row of a choice is at least 54px high`, rowHeights.length > 0 && rowHeights.every((height) => height >= 54), rowHeights.join(', '));
  const rows = await textContrast(page);
  const below = rows.filter((row) => row.ratio < (row.large ? LARGE : BODY));
  const lowest = rows.reduce((min, row) => (min === null || row.ratio < min.ratio ? row : min), null);
  check(`${WIDTH} ${name}: every text reads at 4.5:1 on its pixels (${rows.length} runs, lowest ${lowest?.ratio ?? '–'})`,
    rows.length > 0 && below.length === 0,
    below.map((row) => `${row.className} "${row.text}" ${row.ratio} (${row.size}px/${row.weight})`).join(' | ').slice(0, 500));
}

/** Saves what a click downloads and returns its text. */
async function downloaded(page, click, name) {
  const [file] = await Promise.all([page.waitForEvent('download', { timeout: 10000 }), click()]);
  const path = join(TMP, name);
  await file.saveAs(path);
  return { text: readFileSync(path, 'utf8'), path };
}

/* ── 1. One day, two workouts ──────────────────────────────────────────── */

let fileA = null;
let rowsA = null;
let saidA = null;
let ids = { pull: '', free: '', plan: '' };
{
  const ctx = await browser.newContext(PHONE);
  await ctx.clock.setSystemTime(at(DAY, '09:00'));
  const page = await ctx.newPage();
  const errors = watch(page);
  await page.goto(URL_APP, { waitUntil: 'networkidle' });
  await onboard(page, { target: 3, unit: 'kg' });
  await home(page);

  // The plan «Pull»: Kreuzheben and Langhantelrudern.
  await page.locator('.dock').getByRole('button', { name: 'Pläne' }).click();
  await page.getByRole('button', { name: 'Ersten Plan erstellen' }).click();
  await page.locator('.plan-place').waitFor({ state: 'visible' });
  await page.getByLabel('Name des Plans').fill('Pull');
  await page.getByRole('button', { name: 'Übung hinzufügen' }).click();
  await page.locator('.gym-picker__row').first().waitFor();
  for (const name of ['Kreuzheben', 'Langhantelrudern']) {
    const row = page.locator('.gym-picker__row').filter({ has: page.locator('.gym-picker__name', { hasText: new RegExp(`^${name}$`) }) });
    await row.scrollIntoViewIfNeeded();
    await row.click();
  }
  await page.getByRole('button', { name: '2 hinzufügen', exact: true }).click();
  await page.locator('.plan-line').nth(1).waitFor({ state: 'visible' });
  await page.waitForFunction(() => /^#\/plans\/(?!new$)./.test(window.location.hash), null, { timeout: 4000 }).catch(() => undefined);
  const plans = (await dumpDatabase(page, DB)).stores.gymPlans;
  ids.plan = plans[0]?.id ?? '';
  check('the plan «Pull» is stored with its two exercises, in the order they were ticked',
    plans.length === 1 && plans[0].name === 'Pull' && same([...plans[0].exercises].sort((a, b) => a.order - b.order).map((line) => line.exerciseId), ['ex_deadlift', 'ex_barbell_row']), JSON.stringify(plans).slice(0, 200));
  await page.goBack();
  await page.waitForTimeout(450);
  await page.goBack();
  await page.waitForFunction(() => !/^#\/plans/.test(window.location.hash), null, { timeout: 4000 }).catch(() => undefined);
  await home(page);

  /* The morning: Pull. */
  await ctx.clock.setSystemTime(at(DAY, '09:30'));
  await openChooser(page);
  check('with a plan, «Training starten» asks which workout: Pull, then «Freies Training» — nothing under «Heute» yet',
    same(await choices(page, '.plan-chooser'), ['plan Pull', 'free Freies Training']), (await choices(page, '.plan-chooser')).join(' ‖ '));
  await page.locator('.plan-chooser [data-plan]').click();
  await workoutStands(page);
  check('Pull opens on its first exercise', (await stageName(page)) === 'Kreuzheben' && (await progress(page)).startsWith('Pull'), `${await stageName(page)} — ${await progress(page)}`);
  await logSet(page, 'Kreuzheben', 1, 60, 5);
  await logSet(page, 'Kreuzheben', 2, 70, 5);
  await page.locator('.workout-row[data-exercise="ex_barbell_row"]').click();
  await page.locator('.workout-stage__name', { hasText: /^Langhantelrudern$/ }).waitFor({ state: 'visible' });
  await settle(page);
  await logSet(page, 'Langhantelrudern', 1, 50, 10);
  let stored = await sessions(page);
  ids.pull = stored[0]?.id ?? '';
  check('the morning\'s workout is one session of the plan with its three sets',
    stored.length === 1 && stored[0].planId === ids.plan && stored[0].date === DAY && same(stored[0].sets, [`ex_deadlift 60×5 ${DAY}`, `ex_deadlift 70×5 ${DAY}`, `ex_barbell_row 50×10 ${DAY}`]), JSON.stringify(stored));
  const morning = await end(page);
  check('its closing: three sets, no record on the exercises\' first day, the deadlift\'s 60 kg, one training day of three this week',
    morning.name === 'Pull' && morning.sets === '3' && morning.records === '0' && morning.recordRows.length === 0 && same(morning.milestones, ['deadlift:60']) && /^1\D+3$/.test(morning.week)
      && morning.weekText === 'Noch ein Trainingstag, und die Woche ist gehalten.', JSON.stringify(morning));
  await finish(page);
  check('the workout is ended, and the dock says «Training starten»', plain(await page.locator('.dock__start').innerText()) === 'Training starten' && (await sessions(page))[0]?.finished === true, plain(await page.locator('.dock__start').innerText()));

  /* The evening: «Training starten» asks again. */
  await ctx.clock.setSystemTime(at(DAY, '18:00'));
  const beforeChoice = await bytes(page);
  await openChooser(page);
  check('the evening: «Training starten» asks again — Pull, «Freies Training», and under «Heute» the ended Pull with its sets',
    same(await choices(page, '.plan-chooser'), ['plan Pull', 'free Freies Training', '# Heute', 'Pull | 3 Sätze']) && same(await rowIds(page, '.plan-chooser'), [ids.pull]),
    (await choices(page, '.plan-chooser')).join(' ‖ '));
  check('and the plan says it was started today', plain(await page.locator('.plan-chooser [data-plan] .plan-choice__meta').innerText()) === '2 Übungen · zuletzt heute', plain(await page.locator('.plan-chooser [data-plan] .plan-choice__meta').innerText()));
  await measure(page, 'the chooser, the morning under «Heute»');
  check('asking wrote nothing', (await bytes(page)) === beforeChoice);

  await page.locator('.plan-chooser .plan-choice--free').click();
  await workoutStands(page);
  check('«Freies Training» opens a workout of its own: empty, and nothing is stored for it yet',
    plain(await page.locator('.workout-stage__name--alone').innerText().catch(() => '')) === 'Freies Training' && (await page.locator('.workout-set--done').count()) === 0 && (await sessions(page)).length === 1);
  await pick(page, 'Langhantelrudern');
  const open = (await setRows(page)).find((row) => !row.done) ?? null;
  check('an exercise of the morning: its row starts empty, the morning\'s set grey in it — last time is the earlier workout of the day',
    open !== null && open.values.every((value) => value === '') && greyReads(open) === '50 kg × 10 Wdh.' && (await hint(page)) === HINT_LAST, `${JSON.stringify(open)} — ${await hint(page)}`);
  await logSet(page, 'Langhantelrudern', 1, 52.5, 10);
  await pick(page, 'Bankdrücken');
  await logSet(page, 'Bankdrücken', 1, 60, 8);
  stored = await sessions(page);
  ids.free = stored[1]?.id ?? '';
  check('the first set began a second session of the same day; the morning\'s keeps its sets and stays ended',
    stored.length === 2 && stored[1].planId === null && stored[1].date === DAY && !stored[1].finished && ids.free !== ids.pull
      && same(stored[1].sets, [`ex_barbell_row 52.5×10 ${DAY}`, `ex_bench_press 60×8 ${DAY}`]) && stored[0].finished && stored[0].sets.length === 3, JSON.stringify(stored));
  const evening = await end(page);
  check('its closing names this workout only: two sets, no record, the bench press\'s 60 kg — the morning\'s 60 kg of the deadlift is not said again',
    evening.name === 'Freies Training' && evening.sets === '2' && evening.records === '0' && evening.recordRows.length === 0 && same(evening.milestones, ['bench:60']), JSON.stringify(evening));
  check('and the week it closes on counts the day once: one training day of three — and still one training day to hold it, not one workout',
    /^1\D+3$/.test(evening.week) && evening.weekText === 'Noch ein Trainingstag, und die Woche ist gehalten.', `${evening.week} — ${evening.weekText}`);
  await finish(page);

  /* The day counts once. */
  check('Home: «Diese Woche» counts the day once — one of three', /^1\D+3$/.test(await weekSays(page)), await weekSays(page));
  check('Home: no week is held yet, the streak is nought', (await streakSays(page)) === '0 Wochen', await streakSays(page));
  await page.locator('.dock').getByRole('button', { name: 'Erfolge' }).click();
  await page.locator('.achievements-place .ach-weeks').waitFor({ state: 'visible' });
  await page.waitForFunction(() => document.querySelector('.achievements-place .ach-stage')?.getAttribute('data-streak') !== '', null, { timeout: 8000 }).catch(() => undefined);
  await settle(page);
  const running = await page.evaluate(() => ({
    standing: document.querySelector('.achievements-place .ach-weeks > li[data-running]')?.getAttribute('data-standing') ?? '',
    said: (document.querySelector('.achievements-place .ach-weeks > li[data-running] .visually-hidden')?.textContent ?? '').replace(/\s+/g, ' ').trim(),
    streak: document.querySelector('.achievements-place .ach-stage')?.getAttribute('data-streak') ?? '',
  }));
  check('Erfolge: the running week\'s tile counts the day once — one of three training days, not held', /, 1 von 3 Trainingstagen$/.test(running.said) && running.standing !== 'held' && running.standing !== 'full', JSON.stringify(running));
  check('Erfolge: the streak is nought', running.streak === '0', running.streak);
  await placeBack(page);

  /* The database: two sessions of one date. */
  stored = await sessions(page);
  check('the database holds two sessions of one date, the plan\'s and the free one, both ended, with three sets and two',
    stored.length === 2 && stored.every((session) => session.date === DAY && session.finished) && stored[0].planId === ids.plan && stored[1].planId === null
      && stored[0].sets.length === 3 && stored[1].sets.length === 2 && stored.flatMap((session) => session.sets).every((set) => set.endsWith(DAY)), JSON.stringify(stored));

  /* The chooser's «Heute» row opens Pull, with its sets. */
  const beforeOpen = await bytes(page);
  await openChooser(page);
  check('«Heute» now holds both, in the order they began — two names, so no time is needed',
    same(await choices(page, '.plan-chooser'), ['plan Pull', 'free Freies Training', '# Heute', 'Pull | 3 Sätze', 'Freies Training | 2 Sätze']) && same(await rowIds(page, '.plan-chooser'), [ids.pull, ids.free]),
    (await choices(page, '.plan-chooser')).join(' ‖ '));
  await measure(page, 'the chooser, two workouts under «Heute»');
  await page.locator(`.plan-chooser [data-session="${ids.pull}"]`).click();
  await workoutStands(page);
  // A workout opens where its last set went (`standingExercise`): the
  // row's on the stage, the deadlift's two under «Davor».
  const opened = (await setRows(page)).filter((row) => row.done).map((row) => row.values.join('×'));
  const around = await lists(page);
  check('the row opens Pull with its sets: the row\'s set on the stage, the deadlift\'s two under «Davor»',
    (await progress(page)).startsWith('Pull') && (await stageName(page)) === 'Langhantelrudern' && same(opened, ['50×10']) && same(around, [{ label: 'Davor', rows: ['Kreuzheben: 2 Sätze'] }]),
    `${await progress(page)} — ${await stageName(page)} — ${opened.join(' | ')} — ${JSON.stringify(around)}`);
  await closeWorkout(page);
  check('opening it wrote nothing: both stay ended, no set more', (await bytes(page)) === beforeOpen);

  /* The next day: «Letzte 7 Tage». */
  await ctx.clock.setSystemTime(at(NEXT, '12:00'));
  await page.reload({ waitUntil: 'networkidle' });
  await home(page);
  await openSettings(page);
  await openLastDays(page);
  const yesterday = await chip(page, DAY);
  check('«Letzte 7 Tage» the next day: yesterday is chosen, carries its dot, and says «mit 2 Trainings»',
    yesterday.pressed && yesterday.has && yesterday.name === 'Donnerstag, 19. November, mit 2 Trainings', JSON.stringify(yesterday));
  check('both workouts stand as rows in the order they began, the plan and «Freies Training» beneath them',
    same(await choices(page, '.last-days'), ['Pull | 3 Sätze', 'Freies Training | 2 Sätze', '# Noch ein Training', 'plan Pull', 'free Freies Training']) && same(await rowIds(page, '.last-days'), [ids.pull, ids.free]),
    (await choices(page, '.last-days')).join(' ‖ '));
  await measure(page, '«Letzte 7 Tage», yesterday with two workouts', { days: true });
  await page.keyboard.press('Escape');
  await sheetGone(page);
  await placeBack(page);

  saidA = await sayings(page);
  check('what the device says on the Friday: the week, the streak, Erfolge and «Letzte 7 Tage» as on the day',
    /^1\D+3$/.test(saidA.week) && saidA.streak === '0 Wochen' && saidA.achievements.streak === '0' && /, 1 von 3 Trainingstagen$/.test(saidA.achievements.running)
      && saidA.lastDays.chip.name === 'Donnerstag, 19. November, mit 2 Trainings' && same(saidA.lastDays.ids, [ids.pull, ids.free]), JSON.stringify(saidA));

  /* The backup. */
  await openSettings(page);
  const exportRow = page.locator('.settings-place').getByRole('button', { name: /Backup exportieren/ });
  await exportRow.scrollIntoViewIfNeeded();
  fileA = await downloaded(page, () => exportRow.click(), 'two-workouts.json');
  await page.waitForFunction(() => /Zuletzt gesichert/.test(document.querySelector('.settings-place')?.textContent ?? ''), null, { timeout: 5000 }).catch(() => undefined);
  await settle(page);
  rowsA = (await dumpDatabase(page, DB)).stores;
  const parsed = JSON.parse(fileA.text);
  check('the backup holds both sessions of the one day and their five sets',
    parsed.data.gymSessions.length === 2 && parsed.data.gymSessions.every((session) => session.date === DAY) && parsed.data.gymSets.length === 5, `${parsed.data.gymSessions.length} sessions, ${parsed.data.gymSets.length} sets`);
  check('nothing errors on the walk', errors.length === 0, errors.slice(0, 3).join(' | '));
  await ctx.close();
}

/* ── 2. The file on a second fresh device ──────────────────────────────── */
{
  const ctx = await browser.newContext(PHONE);
  await ctx.clock.setSystemTime(at(NEXT, '12:00'));
  const page = await ctx.newPage();
  const errors = watch(page);
  await page.goto(URL_APP, { waitUntil: 'networkidle' });
  // Set up with other choices: what the file brings replaces them.
  await onboard(page, { target: 5, unit: 'lb' });
  await home(page);
  await openSettings(page);
  const own = await bytes(page);
  await page.locator('.settings-place input[type="file"]').setInputFiles(fileA.path);
  const replace = page.getByRole('button', { name: 'Ersetzen', exact: true });
  await replace.waitFor({ state: 'visible', timeout: 8000 });
  const question = (await page.locator('.backup__confirmDetail p').allInnerTexts()).map(plain).join(' | ');
  check('the question before the import says what the file holds: two workouts and five sets, of one day', question === '2 Trainings · 5 Sätze | 19. November' && (await bytes(page)) === own, question);
  await shot(page, 'import-question');
  await replace.click();
  await page.locator('.sheet').waitFor({ state: 'detached', timeout: 8000 }).catch(() => undefined);
  await page.waitForTimeout(900);
  const rowsB = (await dumpDatabase(page, DB)).stores;
  const differing = Object.keys({ ...rowsA, ...rowsB }).filter((store) => !same(rowsA[store], rowsB[store]));
  check('imported, every store is byte for byte the first device\'s', differing.length === 0, differing.join(', '));
  check('and it holds the two sessions of one date', rowsB.gymSessions.length === 2 && rowsB.gymSessions.every((session) => session.date === DAY), JSON.stringify(rowsB.gymSessions.map((session) => session.date)));
  await page.mouse.move(2, 2);
  await page.locator('.toast').waitFor({ state: 'detached', timeout: 9000 }).catch(() => undefined);
  await page.reload({ waitUntil: 'networkidle' });
  const before = await bytes(page);
  const saidB = await sayings(page);
  check('after a reload Home, Erfolge and «Letzte 7 Tage» say the same again', same(saidB, saidA), `${JSON.stringify(saidB)} — ${JSON.stringify(saidA)}`);
  check('and reading them wrote nothing', (await bytes(page)) === before);

  /* In English, for the words. */
  await setLanguage(page, 'en');
  await ctx.clock.setSystemTime(at(DAY, '20:00'));
  await page.reload({ waitUntil: 'networkidle' });
  await home(page);
  await openChooser(page);
  check('in English the chooser says «Today» above the two workouts',
    same(await choices(page, '.plan-chooser'), ['plan Pull', 'free Free workout', '# Today', 'Pull | 3 sets', 'Free workout | 2 sets']), (await choices(page, '.plan-chooser')).join(' ‖ '));
  await measure(page, 'en: the chooser, two workouts under «Today»');
  await page.keyboard.press('Escape');
  await sheetGone(page);
  await ctx.clock.setSystemTime(at(NEXT, '12:00'));
  await page.reload({ waitUntil: 'networkidle' });
  await home(page);
  await openSettings(page, 'Settings');
  await openLastDays(page, /^Last 7 days/);
  const thursday = await chip(page, DAY);
  check('in English «Last 7 days» says «with 2 workouts», the rows and «Another workout» beneath',
    thursday.name === 'Thursday 19 November, with 2 workouts'
      && same(await choices(page, '.last-days'), ['Pull | 3 sets', 'Free workout | 2 sets', '# Another workout', 'plan Pull', 'free Free workout']), `${thursday.name} — ${(await choices(page, '.last-days')).join(' ‖ ')}`);
  await measure(page, 'en: «Last 7 days», yesterday with two workouts', { days: true });
  check('nothing errors on the second device', errors.length === 0, errors.slice(0, 3).join(' | '));
  await ctx.close();
}

await browser.close();
process.exit(summary() ? 0 : 1);
