import { mkdirSync } from 'node:fs';
import { DB, URL_APP, check, clipped, dumpDatabase, launch, onboard, settle, smallTargets, summary, textContrast } from './lib.mjs';

/**
 * Erfolge, the milestones and what the check profile shows of block 5
 * (WP4, D240; K4, K5; contract §11, §12; mockups 06 and 06-leer).
 *
 * - **Empty**, on a device that has trained nothing: why it is empty and
 *   the one action that fills it — which opens a workout.
 * - **Filled**, on the check profile of a preview build: the streak, the
 *   twelve weeks with what each is called in words, the full weeks, the
 *   running week against its own target, «Als Nächstes», the count of the
 *   milestones, a tile for every row — reached or open, and saying which —
 *   and the latest records with what each was more.
 * - **A milestone is derived, never stored**: a set that reaches one is
 *   named on the closing screen and counted on Erfolge at once; the set
 *   taken away, the milestone is open again; and no store holds a word of
 *   it.
 * - **The check profile shows what block 4 and 5 built**: three plans in
 *   the choice of a workout, a bodyweight with a history, a neutral line
 *   and what changed since the last entry, a workout started from a plan
 *   on a past day through «Letzte 7 Tage».
 *
 * At 320, 360, 393 and 430: nothing wider than the screen, nothing cut
 * off, every control a 44px target, every run of text at 4.5:1 on its own
 * pixels — the stage's figures and the legend, a reached tile and a veiled
 * one, the closing screen with its milestones.
 *
 * On a fixed Thursday. The filled part runs on the preview build
 * (`URL_PREVIEW`), the only one that offers «Prüfdaten laden»; what the
 * profile shows is pinned on every weekday by `checkProfile.test.ts`.
 * `SHOTS=<dir>` keeps a picture of every state measured.
 */
const URL_PREVIEW = process.env.URL_PREVIEW ?? 'http://127.0.0.1:4174/Momentum-App/';
const DB_PREVIEW = process.env.DB_PREVIEW ?? 'momentum-gym-preview-nacht';
const WIDTHS = (process.env.WIDTHS ?? '320,360,393,430').split(',').map(Number);
const HEIGHT = { 320: 693, 360: 780, 393: 852, 430: 932 };
const CLOCK = process.env.CLOCK ?? '2026-11-19';
const BODY = 4.5;
const LARGE = 3;
const OUT = process.env.SHOTS ?? '';
if (OUT) mkdirSync(OUT, { recursive: true });

/** The eight stores of the app: what is stored, and nothing derived among it. */
const STORES = ['configSnapshots', 'exercises', 'gymPlans', 'gymSessions', 'gymSets', 'pausePeriods', 'settings', 'weightEntries'];
/** The rows of the milestones (K5), in the order Erfolge shows them. */
const ROWS = ['bench', 'squat', 'deadlift', 'overheadPress', 'pullUps', 'dips', 'muscleUp', 'benchRelative', 'squatRelative', 'deadliftRelative', 'streak', 'fullWeeks'];

const browser = await launch();

/** The Zurich noon of a day, as an instant. */
function noon(day) {
  for (const offset of ['+01:00', '+02:00']) {
    const instant = new Date(`${day}T12:00:00${offset}`);
    if (Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Zurich', hour: '2-digit', hourCycle: 'h23' }).format(instant)) === 12) return instant;
  }
  throw new Error(`no noon on ${day}`);
}

async function home(page) {
  await page.locator('.home').waitFor({ state: 'visible' });
  await page.waitForFunction(() => !document.querySelector('.home__scroll[aria-busy]'), null, { timeout: 15000 }).catch(() => undefined);
  await settle(page);
}

async function device(url, width) {
  const ctx = await browser.newContext({ viewport: { width, height: HEIGHT[width] ?? 852 }, deviceScaleFactor: 2, hasTouch: true, timezoneId: 'Europe/Zurich', locale: 'de-CH', serviceWorkers: 'block' });
  await ctx.clock.setSystemTime(noon(CLOCK));
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForTimeout(300);
  await onboard(page, { target: 3, unit: 'kg' });
  await home(page);
  return { ctx, page, errors };
}

const plain = (text) => (text ?? '').replace(/\s+/g, ' ').trim();
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const port = (page) => page.locator('[data-scroll-port]').last();
const place = (page) => page.locator('.achievements-place');
const workout = (page) => page.locator('.workout');
const shot = async (page, width, name) => {
  if (!OUT) return;
  await settle(page);
  await page.screenshot({ path: `${OUT}/${width}-${name}.png` });
};
const sheetGone = async (page) => {
  await page.waitForFunction(() => !document.querySelector('.sheet-scrim'), null, { timeout: 5000 }).catch(() => undefined);
  await settle(page);
};

async function openAchievements(page) {
  await page.locator('.dock').getByRole('button', { name: 'Erfolge' }).click();
  await place(page).waitFor({ state: 'visible' });
  await page.waitForFunction(() => document.querySelector('.achievements-place .ach-stage')?.getAttribute('data-streak') !== '', null, { timeout: 8000 }).catch(() => undefined);
  await settle(page);
}
async function back(page) {
  await page.locator('.place:not(.home) .stage-header .stage-button').first().click();
  await home(page);
}
async function workoutStands(page) {
  await workout(page).waitFor({ state: 'visible' });
  await page.waitForFunction(() => !document.querySelector('.workout__scroll[aria-busy="true"]'), null, { timeout: 8000 }).catch(() => undefined);
  await settle(page);
}

/** Every run of text in the scroll port, at its pixels, from its top to its end. */
async function contrastDown(page) {
  const rows = [];
  await port(page).evaluate((el) => el.scrollTo(0, 0));
  await page.waitForTimeout(150);
  for (let step = 0; step < 10; step += 1) {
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

/** One screen at one width: width, cuts, targets and the text at its pixels. */
async function measure(page, width, name, { down = true } = {}) {
  await settle(page, 2000);
  await shot(page, width, name.replace(/[^a-z0-9]+/gi, '-').toLowerCase());
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check(`${width} ${name}: no wider than the screen`, wide <= 0, `${wide}px`);
  const cut = await clipped(page);
  check(`${width} ${name}: nothing cut sideways`, cut.length === 0, cut.slice(0, 6).join(' | '));
  const small = await smallTargets(page, { height: 44, width: 44 });
  check(`${width} ${name}: every control a 44px target`, small.length === 0, small.slice(0, 6).join(' | '));
  const rows = down ? await contrastDown(page) : await textContrast(page);
  const below = rows.filter((row) => row.ratio < (row.large ? LARGE : BODY));
  const lowest = rows.reduce((min, row) => (min === null || row.ratio < min.ratio ? row : min), null);
  check(
    `${width} ${name}: every text reads at 4.5:1 on its pixels (${rows.length} runs, lowest ${lowest?.ratio ?? '–'})`,
    rows.length > 0 && below.length === 0,
    below.map((row) => `${row.className} "${row.text}" ${row.ratio} (${row.size}px/${row.weight})`).join(' | ').slice(0, 500),
  );
}

/** The twelve weeks as the screen states them: what is drawn, and what is said. */
const weeks = (page) =>
  place(page).locator('.ach-weeks > li').evaluateAll((list) =>
    list.map((tile) => ({ standing: tile.dataset.standing, running: tile.hasAttribute('data-running'), week: tile.dataset.week ?? null, said: tile.querySelector('.visually-hidden')?.textContent.replace(/\s+/g, ' ').trim() ?? '' })),
  );
/** The tiles of the milestones: the row, the mark it reached, and its words. */
const tiles = (page) =>
  place(page).locator('.ach-grid > li').evaluateAll((list) =>
    list.map((tile) => ({ row: tile.dataset.series, reached: tile.dataset.reached ?? null, open: tile.classList.contains('ach-tile--open'), text: tile.innerText.replace(/\s+/g, ' ').trim() })),
  );

/* ── Empty ──────────────────────────────────────────────────────────────── */

for (const width of WIDTHS) {
  const W = `${width} empty`;
  const { ctx, page, errors } = await device(URL_APP, width);
  await openAchievements(page);
  check(`${W}: Erfolge is a place with an address`, (await page.evaluate(() => location.hash)) === '#/achievements');
  const empty = place(page).locator('.place-empty');
  check(`${W}: it says why it is empty and what fills it`, plain(await empty.locator('.place-empty__title').innerText()) === 'Noch keine Erfolge' && plain(await empty.locator('.place-empty__body').innerText()).length > 20, plain(await empty.innerText().catch(() => '')));
  const all = await weeks(page);
  check(`${W}: twelve weeks stand, the last the running one, none before the app was set up`, all.length === 12 && all[11]?.running === true && all.slice(0, 11).every((tile) => tile.standing === 'none' && tile.said === ''), JSON.stringify(all.map((tile) => tile.standing)));
  // Nought is a result (question 50, D247): the streak and the full weeks say «0», as Home does; the dash is for what is not read yet.
  check(`${W}: no streak is claimed — nought weeks, said as a number — no full week, and no milestone is listed`, plain(await place(page).locator('.ach-streak').innerText()) === '0 Wochen in Folge' && (await place(page).locator('.ach-stage').getAttribute('data-streak')) === '0' && plain(await place(page).locator('[data-figure="fullWeeks"] .ach-pair__figure').innerText()) === '0' && (await place(page).locator('.ach-grid').count()) === 0 && (await place(page).locator('.ach-records').count()) === 0, plain(await place(page).locator('.ach-stage').innerText()).slice(0, 120));
  check(`${W}: the running week stands against its target of three`, plain(await place(page).locator('[data-figure="week"] .ach-pair__figure').innerText()).replace(/\s/g, '') === '0/3', plain(await place(page).locator('[data-figure="week"]').innerText()));
  await measure(page, width, 'Erfolge, empty');
  // The one action: a workout.
  await place(page).getByRole('button', { name: 'Training starten', exact: true }).click();
  await workoutStands(page);
  check(`${W}: its one action opens a workout, over Erfolge`, (await workout(page).count()) === 1 && (await place(page).count()) === 1 && (await dumpDatabase(page, DB)).stores.gymSessions.length === 0);
  await page.locator('.workout .stage-button').first().click();
  await workout(page).waitFor({ state: 'detached' });
  check(`${W}: no error on the page`, errors.length === 0, errors.join(' | '));
  await ctx.close();
}

/* ── After a break: nought weeks is a number on both screens (question 50) ─ */

{
  // Set up on a Monday with a target of one: the workout of that day makes
  // the week full. The week after holds nothing — a break — and the check
  // looks on the Tuesday of the third week, which is running and empty.
  const SETUP = '2026-11-02';
  const AFTER = '2026-11-17';
  const W = 'after a break';
  const ctx = await browser.newContext({ viewport: { width: 393, height: HEIGHT[393] }, deviceScaleFactor: 2, hasTouch: true, timezoneId: 'Europe/Zurich', locale: 'de-CH', serviceWorkers: 'block' });
  await ctx.clock.setSystemTime(noon(SETUP));
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  await page.goto(URL_APP, { waitUntil: 'networkidle' });
  await page.waitForTimeout(300);
  await onboard(page, { target: 1, unit: 'kg' });
  await home(page);
  const homeStreak = async () => plain(await page.locator('.home-figure[data-figure="streak"] .home-figure__value').innerText());
  const said = async () => ({
    streak: plain(await place(page).locator('.ach-streak').innerText()),
    attribute: await place(page).locator('.ach-stage').getAttribute('data-streak'),
    full: plain(await place(page).locator('[data-figure="fullWeeks"] .ach-pair__figure').innerText()),
  });

  await page.locator('.dock__start').click();
  await workoutStands(page);
  await page.locator('.workout-add-exercise').click();
  await page.getByRole('textbox', { name: 'Suchen' }).fill('Bankdrücken');
  await page.waitForTimeout(250);
  await page.locator('.gym-picker__row').filter({ has: page.locator('.gym-picker__name', { hasText: /^Bankdrücken$/ }) }).click();
  await page.getByRole('button', { name: '1 hinzufügen', exact: true }).click();
  await page.getByLabel('Gewicht in Kilogramm, Bankdrücken, Satz 1', { exact: true }).fill('60');
  await page.getByLabel('Wiederholungen, Bankdrücken, Satz 1', { exact: true }).fill('8');
  await page.locator('.workout-set__confirm').click();
  await page.locator('.workout-set--done').first().waitFor({ state: 'visible' });
  await page.getByRole('button', { name: 'Training beenden', exact: true }).click();
  await page.locator('.workout--done').waitFor({ state: 'visible' });
  await page.getByRole('button', { name: 'Fertig', exact: true }).click();
  await workout(page).waitFor({ state: 'detached' });
  await home(page);
  await openAchievements(page);
  let now = await said();
  check(`${W}: the week of the workout is held — one week in a row, one full week`, now.streak === '1 Woche in Folge' && now.attribute === '1' && now.full === '1' && (await homeStreakAfterBack()) === '1 Woche', JSON.stringify(now));

  await ctx.clock.setSystemTime(noon(AFTER));
  await page.reload({ waitUntil: 'networkidle' });
  await home(page);
  const onHome = await homeStreak();
  await openAchievements(page);
  now = await said();
  const lastWeeks = await weeks(page);
  check(`${W}: a week without a workout broke the streak — the tiles say so`, lastWeeks.length === 12 && lastWeeks[10]?.standing === 'open' && lastWeeks[11]?.running === true, JSON.stringify(lastWeeks.slice(-3)));
  check(`${W}: Erfolge says nought weeks as a number, and Home says the same`, now.streak === '0 Wochen in Folge' && now.attribute === '0' && onHome === '0 Wochen', `${now.streak} — Home: ${onHome}`);
  check(`${W}: the full week stays counted: a break does not take it back`, now.full === '1', now.full);
  await measure(page, 393, 'Erfolge after a break');
  check(`${W}: no error on the page`, errors.length === 0, errors.join(' | '));
  await ctx.close();

  /** Home's streak, read after leaving Erfolge — and Erfolge opened again. */
  async function homeStreakAfterBack() {
    await back(page);
    const value = await homeStreak();
    await openAchievements(page);
    return value;
  }
}

/* ── Filled: the check profile ──────────────────────────────────────────── */

async function loadCheckData(page) {
  await page.getByRole('button', { name: 'Einstellungen', exact: true }).click();
  await page.locator('.settings-place').waitFor({ state: 'visible' });
  await page.getByText('Prüfdaten laden').click();
  await page.getByRole('button', { name: 'Ersetzen' }).click();
  await page.getByText('Prüfdaten geladen.').waitFor({ timeout: 15000 });
  await page.locator('.settings-place .stage-header .stage-button').first().click();
  await home(page);
}
const stored = async (page) => {
  const dump = await dumpDatabase(page, DB_PREVIEW);
  return { dump, sessions: dump.stores.gymSessions, sets: dump.stores.gymSets, weights: dump.stores.weightEntries, plans: dump.stores.gymPlans };
};
/** Starts today's workout from a plan of the profile, through the choice. */
async function startPlan(page, planId) {
  await page.locator('.dock__start').click();
  await page.locator('.plan-chooser').waitFor({ state: 'visible' });
  await settle(page);
  await page.locator(`.plan-choice[data-plan="${planId}"]`).click();
  await workoutStands(page);
}

for (const width of WIDTHS) {
  const W = `${width} filled`;
  const { ctx, page, errors } = await device(URL_PREVIEW, width);
  await loadCheckData(page);
  const before = await stored(page);

  await openAchievements(page);
  /* The stage: the streak, twelve weeks, full weeks, this week. */
  check(`${W}: the streak of the profile is seven weeks, and the figure says it`, (await place(page).locator('.ach-stage').getAttribute('data-streak')) === '7' && plain(await place(page).locator('.ach-streak').innerText()) === '7 Wochen in Folge', plain(await place(page).locator('.ach-streak').innerText()));
  check(`${W}: four full weeks`, plain(await place(page).locator('[data-figure="fullWeeks"] .ach-pair__figure').innerText()) === '4', plain(await place(page).locator('[data-figure="fullWeeks"]').innerText()));
  const all = await weeks(page);
  const drawn = all.filter((tile) => tile.standing !== 'none');
  check(`${W}: twelve weeks, the last the running one`, all.length === 12 && all[11]?.running === true, JSON.stringify(all.map((tile) => `${tile.standing}${tile.running ? '*' : ''}`)));
  check(`${W}: the profile shows a full, a held and a paused week among them`, ['full', 'held', 'paused'].every((standing) => drawn.some((tile) => tile.standing === standing)), drawn.map((tile) => tile.standing).join(' '));
  const WORD = { full: 'voll', held: 'gehalten', paused: 'Pause', open: 'offen' };
  check(`${W}: every week says in words what its tile shows — colour is not the only carrier`, drawn.length > 0 && drawn.every((tile) => new RegExp(`^KW \\d+${tile.running ? ', läuft' : ''}: ${WORD[tile.standing]}, \\d von \\d Trainings$`).test(tile.said)), drawn.map((tile) => tile.said).join(' | '));
  const legend = await place(page).locator('.ach-legend__item').allInnerTexts();
  check(`${W}: and a legend names the tiles for those who see them`, same(legend.map(plain), ['voll', 'gehalten', 'Pause', 'offen', 'läuft']), legend.map(plain).join(' '));
  const thisWeek = drawn[drawn.length - 1];
  const weekFigure = plain(await place(page).locator('[data-figure="week"] .ach-pair__figure').innerText()).replace(/\s/g, '');
  const said = /: \S+, (\d) von (\d) Trainings$/.exec(thisWeek?.said ?? '');
  check(`${W}: «Diese Woche» is the running week's own count against its own target`, said !== null && weekFigure === `${said[1]}/${said[2]}`, `${weekFigure} — ${thisWeek?.said}`);

  /* «Als Nächstes». */
  const next = place(page).locator('.ach-next');
  check(`${W}: «Als Nächstes» is the open mark that is nearest: the squat at 100 kg`, (await next.getAttribute('data-next')) === 'squat:100' && plain(await next.innerText()) === 'Als Nächstes noch 15 kg Kniebeuge 100 kg dein Bestes: 85 kg', plain(await next.innerText()));

  /* The milestones. */
  const count = place(page).locator('.ach-section__count');
  check(`${W}: six of forty-six milestones are reached`, (await count.getAttribute('data-reached')) === '6' && plain(await count.innerText()) === '6 von 46', plain(await count.innerText()));
  let grid = await tiles(page);
  const reachedOf = (list) => Object.fromEntries(list.filter((tile) => tile.reached).map((tile) => [tile.row, tile.reached]));
  // What is collected stands first, what is open after it (mockup 06) — each part in the list's order.
  const ordered = [...ROWS.filter((row) => grid.some((tile) => tile.row === row && tile.reached)), ...ROWS.filter((row) => grid.some((tile) => tile.row === row && !tile.reached))];
  check(`${W}: one tile for every row — the collected first, the open after them, each in the order of the concept`, grid.length === ROWS.length && same(grid.map((tile) => tile.row), ordered) && grid.findIndex((tile) => tile.open) === grid.filter((tile) => tile.reached).length, grid.map((tile) => `${tile.row}${tile.open ? '°' : ''}`).join(' '));
  check(`${W}: a reached row shows its highest mark`, same(reachedOf(grid), { bench: 'bench:60', squat: 'squat:60', pullUps: 'pullUps:5', streak: 'streak:4' }), JSON.stringify(reachedOf(grid)));
  check(`${W}: an open row says «offen» in words, under its veil`, grid.filter((tile) => tile.open).length === 8 && grid.filter((tile) => tile.open).every((tile) => / offen$/.test(tile.text)), grid.filter((tile) => tile.open).map((tile) => tile.text).join(' | '));
  const bench = grid.find((tile) => tile.row === 'bench');
  check(`${W}: a reached tile says its mark, its row and its day`, /^60 kg Bankdrücken \d{1,2}\. \S+/.test(bench?.text ?? ''), bench?.text);

  /* The latest records. */
  const records = await place(page).locator('.ach-record').evaluateAll((list) => list.map((row) => ({ exercise: row.dataset.exercise, name: row.querySelector('.ach-record__name')?.textContent.trim(), meta: row.querySelector('.ach-record__meta')?.textContent.replace(/\s+/g, ' ').trim(), by: row.querySelector('.ach-record__by')?.textContent.replace(/\s+/g, ' ').trim() ?? null })));
  check(`${W}: the latest records stand, three at most, each with its day and its set`, records.length >= 1 && records.length <= 3 && records.every((record) => record.name && / · .+ × \d+$/.test(record.meta ?? '')), JSON.stringify(records));
  check(`${W}: and one of them says what it was more — the pushdown of this week's Monday, by one repetition`, records.some((record) => record.exercise === 'ex_triceps_pushdown' && record.by === '+1 Wdh.'), JSON.stringify(records));
  await measure(page, width, 'Erfolge, filled');
  check(`${W}: looking at Erfolge stored nothing`, same((await stored(page)).dump, before.dump));
  await back(page);

  /* ── A milestone, reached and taken away again ────────────────────── */
  await startPlan(page, 'check_plan_push');
  check(`${W}: the plan «Push» of the profile opens on the bench press`, plain(await page.locator('.workout-stage__name').innerText()) === 'Bankdrücken', plain(await page.locator('.workout-stage__name').innerText()));
  const fields = page.locator('.workout-set--open .workout-set__value');
  await fields.nth(0).fill('80');
  await fields.nth(1).fill('5');
  await page.locator('.workout-set__confirm').click();
  await page.locator('.workout-card .workout-set--done').first().waitFor({ state: 'visible' });
  await settle(page);
  check(`${W}: 80 kg × 5 is within what the bench press has seen: it is stored without a question`, (await page.locator('.sheet-scrim').count()) === 0 && (await stored(page)).sets.length === before.sets.length + 1);
  await page.getByRole('button', { name: 'Training beenden', exact: true }).click();
  await page.locator('.workout--done').waitFor({ state: 'visible' });
  await page.waitForFunction(() => document.querySelector('.workout--done .workout__scroll')?.getAttribute('aria-busy') !== 'true', null, { timeout: 8000 }).catch(() => undefined);
  await settle(page);
  const named = await page.locator('.done-milestone').evaluateAll((list) => list.map((row) => ({ id: row.dataset.milestone, text: row.querySelector('.done-milestone__text')?.innerText.replace(/\s+/g, ' ').trim() })));
  check(
    `${W}: the closing names the milestones the workout reached — one a row, the highest`,
    same(named.map((row) => row.id).sort(), ['bench:80', 'benchRelative:10']) && named.some((row) => row.text === 'Meilenstein Bankdrücken 80 kg') && named.some((row) => row.text === 'Meilenstein Bankdrücken 1× Körpergewicht'),
    JSON.stringify(named),
  );
  await measure(page, width, 'the closing, with milestones');
  await page.getByRole('button', { name: 'Fertig', exact: true }).click();
  await workout(page).waitFor({ state: 'detached' });
  await home(page);

  await openAchievements(page);
  grid = await tiles(page);
  check(`${W}: Erfolge counts them at once: eight of forty-six`, plain(await count.innerText()) === '8 von 46' && reachedOf(grid).bench === 'bench:80' && reachedOf(grid).benchRelative === 'benchRelative:10', `${plain(await count.innerText())} — ${JSON.stringify(reachedOf(grid))}`);
  check(`${W}: and the tile says «heute»`, /^80 kg Bankdrücken heute$/.test(grid.find((tile) => tile.row === 'bench')?.text ?? ''), grid.find((tile) => tile.row === 'bench')?.text);
  const after = await stored(page);
  check(`${W}: nothing of it is stored: eight stores, one set more, and no word of a milestone, a record or a streak`, same(Object.keys(after.dump.stores).sort(), STORES) && after.sets.length === before.sets.length + 1 && !/milestone|streak|"record/i.test(JSON.stringify(after.dump)), Object.keys(after.dump.stores).join(' '));
  await back(page);

  // The set taken away: the milestone is open again. A day has one workout:
  // «Training starten» opens it again and asks nothing.
  await page.locator('.dock__start').click();
  await workoutStands(page);
  await page.locator('.workout-card .workout-set--done .workout-set__check').first().click();
  await page.waitForFunction(() => document.querySelectorAll('.workout-card .workout-set--done').length === 0, null, { timeout: 5000 }).catch(() => undefined);
  await page.locator('.workout .stage-button').first().click();
  await workout(page).waitFor({ state: 'detached' });
  await home(page);
  check(`${W}: the set taken away, the sets are what they were`, (await stored(page)).sets.length === before.sets.length);
  await openAchievements(page);
  grid = await tiles(page);
  check(`${W}: and the milestones with them: six of forty-six, the bench press at 60 kg again`, plain(await count.innerText()) === '6 von 46' && reachedOf(grid).bench === 'bench:60' && reachedOf(grid).benchRelative === undefined, `${plain(await count.innerText())} — ${JSON.stringify(reachedOf(grid))}`);
  await back(page);

  /* ── What the profile shows of blocks 4 and 5 ─────────────────────── */
  await page.locator('.dock__start').click();
  await page.locator('.plan-chooser').waitFor({ state: 'visible' });
  await settle(page);
  const choices = await page.locator('.plan-choice').evaluateAll((list) => list.map((row) => ({ plan: row.dataset.plan ?? null, name: row.querySelector('.plan-choice__name')?.textContent.trim(), meta: row.querySelector('.plan-choice__meta')?.textContent.replace(/\s+/g, ' ').trim() ?? '' })));
  check(`${W}: the choice of a workout offers the three plans, the one started last first, and «Freies Training» beneath them`, choices.length === 4 && choices[0]?.plan === 'check_plan_pull' && same(choices.slice(0, 3).map((row) => row.name).sort(), ['Beine', 'Pull', 'Push']) && choices[3]?.plan === null && choices[3]?.name === 'Freies Training', JSON.stringify(choices));
  check(`${W}: and says when «Pull» was started last`, choices[0]?.meta === '4 Übungen · zuletzt vor 6 Tagen', choices[0]?.meta);
  await page.keyboard.press('Escape');
  await sheetGone(page);

  await page.getByRole('button', { name: 'Einstellungen', exact: true }).click();
  const settings = page.locator('.settings-place');
  await settings.waitFor({ state: 'visible' });
  await settle(page);
  check(`${W}: the settings state the bodyweight in force`, plain(await settings.locator('[data-bodyweight]').innerText()) === '78,8 kg', plain(await settings.locator('[data-bodyweight]').innerText().catch(() => '')));
  await settings.getByRole('button', { name: /^Körpergewicht/ }).click();
  await page.locator('.bodyweight[data-entries="10"]').waitFor({ state: 'visible', timeout: 5000 }).catch(() => undefined);
  await settle(page);
  const weight = page.locator('.bodyweight');
  check(`${W}: the bodyweight has a history of ten entries, and says what changed since the last`, (await weight.getAttribute('data-entries')) === '10' && plain(await weight.locator('.bodyweight__figure').innerText()).startsWith('78,8') && plain(await weight.locator('[data-change]').innerText()) === '−0,1 kg seit dem letzten Eintrag', plain(await weight.locator('.bodyweight__head').innerText()));
  const chart = weight.locator('.bodyweight__chart');
  const stroke = await chart.locator('svg path, svg polyline').first().evaluate((line) => getComputedStyle(line).stroke).catch(() => '');
  const neutral = await page.evaluate(() => {
    const probe = document.createElement('span');
    document.body.append(probe);
    const read = (name) => { probe.style.color = `var(${name})`; return getComputedStyle(probe).color; };
    const out = { up: read('--state-up'), down: read('--state-down'), upInk: read('--state-up-ink'), downInk: read('--state-down-ink'), accent: read('--accent') };
    probe.remove();
    return out;
  });
  check(`${W}: its line is neutral — no state's colour, and not the accent — and says in words what it shows`, stroke !== '' && !Object.values(neutral).includes(stroke) && plain(await chart.getAttribute('aria-label')) === 'Körpergewicht über 10 Einträge, von 80 bis 78,8 kg.', `${stroke} — ${JSON.stringify(neutral)} — ${await chart.getAttribute('aria-label')}`);
  check(`${W}: the last five entries stand under it, the newest first`, (await weight.locator('.bodyweight__list li').count()) === 5 && plain(await weight.locator('.bodyweight__list li').first().innerText()).endsWith('78,8 kg'), plain(await weight.locator('.bodyweight__list').innerText()));
  await measure(page, width, 'Körpergewicht, with a history', { down: false });
  await page.keyboard.press('Escape');
  await sheetGone(page);

  // A plan on a past day, through «Letzte 7 Tage».
  await settings.getByRole('button', { name: /^Letzte 7 Tage/ }).click();
  await page.locator('.last-days__grid').waitFor({ state: 'visible' });
  await settle(page);
  const free = await page.locator('.last-days__day:not([data-has])').evaluateAll((list) => list.map((chip) => chip.dataset.date));
  const day = free[free.length - 1];
  await page.locator(`.last-days__day[data-date="${day}"]`).click();
  await page.locator(`.last-days[data-day="${day}"]`).waitFor({ state: 'visible' });
  check(`${W}: a past day without a workout offers the three plans and «Freies Training»`, free.length > 0 && (await page.locator('.last-days [data-plan]').count()) === 3 && (await page.locator('.last-days [data-free]').count()) === 1, `${free.join(' ')}`);
  await shot(page, width, 'letzte-7-tage-plaene');
  await page.locator('.last-days [data-plan="check_plan_legs"]').click();
  await workoutStands(page);
  check(`${W}: «Beine» opens as the workout of that day`, (await page.locator('.workout-stage__day').getAttribute('data-day')) === day && (await stored(page)).sessions.length === before.sessions.length, await page.locator('.workout-stage__day').innerText().catch(() => ''));
  // One tap confirms the row that started from last time.
  await page.locator('.workout-set__confirm').click();
  await page.waitForFunction(() => document.querySelectorAll('.workout-card .workout-set--done').length === 1 || document.querySelector('.sheet-scrim'), null, { timeout: 5000 }).catch(() => undefined);
  await settle(page);
  const now = await stored(page);
  const made = now.sessions.find((session) => !before.sessions.some((old) => old.id === session.id));
  check(`${W}: its first set is stored under that day, in a session started from the plan`, made?.date === day && made?.planId === 'check_plan_legs' && now.sets.length === before.sets.length + 1 && now.sets.some((set) => set.sessionId === made?.id && set.date === day), JSON.stringify(made ?? null));
  await page.locator('.workout .stage-button').first().click();
  await workout(page).waitFor({ state: 'detached' });

  check(`${W}: no error on the page`, errors.length === 0, errors.join(' | '));
  await ctx.close();
}

await browser.close();
process.exit(summary() ? 0 : 1);
