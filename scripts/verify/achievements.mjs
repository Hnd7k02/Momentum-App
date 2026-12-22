import { mkdirSync } from 'node:fs';
import { DB, URL_APP, check, clipped, dumpDatabase, launch, onboard, settle, smallTargets, summary, textContrast, typeSet } from './lib.mjs';

/**
 * The PR room empty and populated, exact quarter steps, store inventory and
 * the rest of the WP4 profile including year boundaries. pr-v5.mjs checks
 * attempts, their undo, the order of the room and its gallery. mobile-v5.mjs
 * checks edits, deletion, undo, reload and the pound conversion.
 */
const URL_PREVIEW = process.env.URL_PREVIEW ?? 'http://127.0.0.1:4174/Momentum-App/';
const DB_PREVIEW = process.env.DB_PREVIEW ?? 'momentum-gym-preview-rc2';
const WIDTHS = (process.env.WIDTHS ?? '320,360,393,430').split(',').map(Number);
const HEIGHT = { 320: 693, 360: 780, 393: 852, 430: 932 };
const CLOCK = process.env.CLOCK ?? '2026-11-19';
const BODY = 4.5;
const LARGE = 3;
const OUT = process.env.SHOTS ?? '';
if (OUT) mkdirSync(OUT, { recursive: true });

/** The fourteen stores of the app: what is stored, and nothing derived among it. */
const STORES = ['configSnapshots', 'exercises','foodEntries','foodGoals','foods', 'gymPlans', 'gymSessions', 'gymSets', 'pausePeriods','prAttempts','prPin', 'reviews', 'settings', 'weightEntries'];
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

async function device(url, width, day = CLOCK) {
  const ctx = await browser.newContext({ viewport: { width, height: HEIGHT[width] ?? 852 }, deviceScaleFactor: 2, hasTouch: true, timezoneId: 'Europe/Zurich', locale: 'de-CH', serviceWorkers: 'block' });
  await ctx.clock.setSystemTime(noon(day));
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
  await page.locator('.dock').getByRole('button', { name: 'Hall of Fame' }).click();
  await place(page).waitFor({ state: 'visible' });
  await page.locator('.pr-primary').waitFor()
  await settle(page);
}
async function back(page) {
  await page.locator('.place:not(.home) .stage-header .stage-button, .pr-head button:first-child').first().click();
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

for (const width of WIDTHS) {
  const W = `${width} empty`;
  const { ctx, page, errors } = await device(URL_APP, width);
  await openAchievements(page);
  check(W+' no PR for an empty profile',await place(page).locator('.pr-slide').count()===0)
  await measure(page,width,'Empty PR')
  await page.locator('.pr-primary').click()
  const options=page.locator('.pr-picker [data-exercise]')
  check(W+' external catalogue',await options.count()>20)
  await page.locator('.pr-query input').fill('Bankdrücken')
  await page.locator('[data-exercise=ex_bench_press]').click()
  const weight=page.locator('.pr-figure input')
  await weight.fill('112,75')
  await measure(page,width,'Attempt')
  await page.getByRole('button',{name:'Geschafft',exact:true}).click()
  await page.locator('.pr-won').waitFor()
  check(W+' exact quarter',await page.locator('.pr-won').innerText().then(s=>s.includes('112,75')))
  await settle(page)
  await page.getByRole('button',{name:'Fertig',exact:true}).click()
  await page.locator('.pr-slide').click()
  await page.locator('.pr-history').waitFor()
  check(W+' one attempt, and no line drawn from a single record',await page.locator('.pr-history .pr-row').count()===1&&await page.locator('.pr-stair').count()===0)
  const db=await dumpDatabase(page,DB)
  check(W+' no workout or derived records',db.stores.gymSessions.length===0&&db.stores.prAttempts.length===1&&same(Object.keys(db.stores).sort(),STORES))
  check(W+' no page error',!errors.length)
  await ctx.close()
}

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
  // A single of a workout is a record like one entered in the room (D255, D264).
  const singles=before.sets.filter(s=>s.reps===1&&!s.warmUp&&s.weightGrams>0&&(s.loadType??'external')==='external')
  const lifted=before.dump.stores.prAttempts.filter(a=>a.success)
  // The head stands before the records are read: a count too early is a nought.
  await place(page).locator('.pr-slide').first().waitFor({ state: 'visible' })
  const slides=await place(page).locator('.pr-slide').count()
  const due=new Set([...singles,...lifted].map(s=>s.exerciseId)).size
  check(W+' as many pieces as exercises with a single, from the workouts and from the room',slides===due&&due>0,`${slides} pieces, ${due} exercises`)
  await measure(page,width,'PR')
  await back(page);

  /* ── What the profile shows of blocks 4 and 5 ─────────────────────── */
  await page.locator('.dock__start').click();
  await page.locator('.plan-chooser').waitFor({ state: 'visible' });
  await settle(page);
  const choices = await page.locator('.plan-choice').evaluateAll((list) => list.map((row) => ({ plan: row.dataset.plan ?? null, name: row.querySelector('.plan-choice__name')?.textContent.trim(), meta: row.querySelector('.plan-choice__meta')?.textContent.replace(/\s+/g, ' ').trim() ?? '' })));
  check(`${W}: the choice of a workout offers the three plans, the one started last first and the others in the order they were made, and the Sixpack and «Freies Training» beneath them`, same(choices.slice(0, 3).map((row) => row.name), ['Pull', 'Push', 'Beine']) && same(choices.slice(3).map((row) => [row.plan, row.name]), [[null, 'Sixpack-Workout'], [null, 'Freies Training']]), JSON.stringify(choices));
  // A plan never started says what it trains instead: its name alone tells a beginner nothing.
  check(`${W}: and says when «Pull» was started last, and of the others, never started, what they train`, choices[0]?.meta === '4 Übungen · zuletzt vor 6 Tagen' && same(choices.slice(1, 3).map((row) => row.meta), ['4 Übungen · Brust, Schultern, Trizeps', '4 Übungen · Quadrizeps, Beinbeuger und Gesäss, Waden']), choices.map((row) => row.meta).join(' | '));
  // Two plans of ten weeks ago that were never begun are no rotation: none is due.
  check(`${W}: one plan in use alone is not «Als Nächstes dran»`, (await page.locator('.plan-choice__due').count()) === 0);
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
  // The row starts empty, with last time grey in it (D251): a tap on its
  // check stores nothing and names the pill that fills it; what is typed is stored.
  await page.locator('.workout-set__confirm').click();
  await settle(page);
  const untouched = await stored(page);
  const says = plain(await page.locator('.workout-card__missing').innerText().catch(() => ''));
  check(`${W}: an untyped check stores nothing and says how the row is filled`, untouched.sets.length === before.sets.length && says === 'Noch leer: «Wie zuletzt» tippen oder Werte eintragen.', says);
  await typeSet(page, ['85', '6']);
  await settle(page);
  const now = await stored(page);
  const made = now.sessions.find((session) => !before.sessions.some((old) => old.id === session.id));
  check(`${W}: its first set is stored under that day, in a session started from the plan`, made?.date === day && made?.planId === 'check_plan_legs' && now.sets.length === before.sets.length + 1 && now.sets.some((set) => set.sessionId === made?.id && set.date === day), JSON.stringify(made ?? null));
  await page.locator('.workout .stage-button').first().click();
  await workout(page).waitFor({ state: 'detached' });

  check(`${W}: no error on the page`, errors.length === 0, errors.join(' | '));
  await ctx.close();
}

/* ── A day of another year carries its year (question 51, D247) ─────────── */

// The first Tuesday of a year: the check profile's weeks lie in the year
// before, and the Monday of last week does too. The narrowest phone is
// where a tile's day gets long, so it is measured there and at 393.
for (const width of [320, 393].filter((candidate) => WIDTHS.includes(candidate))) {
  const JANUARY = '2027-01-05';
  const W = `${width} in January`;
  const { ctx, page, errors } = await device(URL_PREVIEW, width, JANUARY);
  await loadCheckData(page);
  // The notice of the load waits while a pointer rests on it, and this browser's pointer does: away with it.
  await page.mouse.move(2, 2);
  await page.locator('.toast').waitFor({ state: 'detached', timeout: 8000 }).catch(() => undefined);
  await openAchievements(page);
  await measure(page,width,'PR in January')

  // A pause that began in the year before: Home and the settings name the year.
  await back(page);
  await page.getByRole('button', { name: 'Einstellungen', exact: true }).click();
  const pause = page.locator('.settings-place .pause-setting');
  await pause.waitFor({ state: 'visible' });
  if ((await pause.getAttribute('data-pause')) !== 'on') await page.locator('.settings-place').getByRole('switch', { name: 'Pause', exact: true }).click();
  await page.locator('.settings-place .pause-setting[data-pause="on"]').waitFor({ state: 'visible' });
  await pause.getByRole('group', { name: 'Beginn' }).getByRole('button', { name: 'Letzte Woche', exact: true }).click();
  await page.waitForFunction(() => document.querySelector('.pause-setting [role="status"]')?.textContent.includes('2026'), null, { timeout: 5000 }).catch(() => undefined);
  const line = plain(await pause.locator('[role="status"]').innerText());
  check(`${W}: the pause's line names the year it began in`, line === 'Läuft seit Montag, 28. Dezember 2026. Nichts wird überfällig, die Streak bleibt.', line);
  await measure(page, width, 'Einstellungen, a pause from the year before', { down: false });
  await page.locator('.settings-place .stage-header .stage-button').first().click();
  await home(page);
  const card = page.locator('.home-pause');
  await card.waitFor({ state: 'visible' });
  const title = plain(await card.locator('.home-pause__title').innerText());
  // The picture is for a reader: wait until the body has drawn what it says.
  await page.waitForFunction(() => /chest:up/.test(document.querySelector('[data-drawn]')?.getAttribute('data-drawn') ?? ''), null, { timeout: 15000 }).catch(() => undefined);
  check(`${W}: Home says «Pause seit» with the year`, title === 'Pause seit 28. Dezember 2026', title);
  await measure(page, width, 'Home, a pause from the year before', { down: false });
  check(`${W}: no error on the page`, errors.length === 0, errors.join(' | '));
  await ctx.close();
}

await browser.close();
process.exit(summary() ? 0 : 1);
