import { mkdirSync } from 'node:fs';
import { DB, LEGACY_DB, URL_APP, check, summary, launch, onboard, seedGym, clipped, smallTargets, textContrast, settle, openGroup, bodyAtRest, databaseNames } from './lib.mjs';

/**
 * The WP4 shell (block 1a; contract §8, §15, §16; plan.md, block 1a, step 8).
 *
 * The app opens on Home: the stage with the body, the dock with «Pläne»,
 * «Training starten» and «Erfolge», settings at the top right — and the
 * places Pläne, Erfolge, Einstellungen and Muskelgruppen one tap away.
 * The four tabs of WP3 are gone from the interface. Held here:
 *
 * - **at 320, 360, 393 and 430**, on Home before and after there is
 *   history, and on every place: no screen wider than its window, nothing
 *   cut sideways, every control a 44px target (the row of seven target
 *   bubbles aside, D163), and every run of visible text at 4.5:1 on its
 *   rendered pixels (3:1 for large text) — measured down the whole page,
 *   not only its first screen;
 * - **nothing operable and no text lies under the dock** when Home stands
 *   at its end;
 * - **the two-tap table** of contract §15, walked tap by tap from Home, for
 *   every function block 1a has; the ones a later block builds are named
 *   and not counted;
 * - **the addresses**: the app opens on Home after a reload, an unknown or
 *   old address leads to Home, and Back walks the places step by step;
 * - **the body without WebGL**: the flat figure stands on the stage and
 *   «Training starten» still opens a workout;
 * - **«Training starten» before the model has loaded**: the viewer's code
 *   and the model held back, the body's still stands in the stage and the
 *   start opens a workout.
 *
 * Run against the production build (`npm run verify`, or a
 * `pages-server.mjs` on 4173). `SHOTS=<dir>` writes the pictures of each
 * width; `WIDTHS=393` narrows the run.
 */

const OUT = process.env.SHOTS ?? '';
if (OUT) mkdirSync(OUT, { recursive: true });
const WIDTHS = (process.env.WIDTHS ?? '320,360,393,430').split(',').map(Number).filter((width) => width > 0);
const HEIGHT = { 320: 693, 360: 780, 393: 852, 430: 932 };
const BODY = 4.5;
const LARGE = 3;

const browser = await launch();

/** A fresh device at this width, walked through the introduction. */
async function device(width, { init, history = true, before } = {}) {
  const ctx = await browser.newContext({
    viewport: { width, height: HEIGHT[width] ?? 852 },
    deviceScaleFactor: 2,
    hasTouch: true,
    locale: 'de-CH',
    // An installed worker would answer from its cache: every load here is
    // the build as served.
    serviceWorkers: 'block',
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  if (init) await page.addInitScript(init);
  await page.goto(URL_APP, { waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
  await onboard(page, { target: 3, unit: 'kg' });
  if (history) await seedGym(page);
  if (before) await before(page);
  // A check that holds a request back never sees the network idle.
  await page.reload({ waitUntil: before ? 'domcontentloaded' : 'networkidle' });
  await home(page);
  return { ctx, page, errors };
}

/** Waits until Home stands with its history read. */
async function home(page) {
  await page.locator('.home').waitFor({ state: 'visible' });
  await page.waitForFunction(() => !document.querySelector('.home__scroll[aria-busy]'), null, { timeout: 15000 }).catch(() => undefined);
  await settle(page);
}

/** The scroll port of the place on show. */
// The scroll port on top: a workout lies over the screen it was started
// from, which stays mounted beneath it (block 3a).
const port = (page) => page.locator('[data-scroll-port]').last();

/**
 * Every run of text on the place, measured at the pixels screen by screen
 * from the top of its scroll port to its end.
 */
async function contrastDown(page) {
  const rows = [];
  await port(page).evaluate((el) => el.scrollTo(0, 0));
  await page.waitForTimeout(150);
  for (let step = 0; step < 12; step += 1) {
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

/** One place at one width: width, cuts, targets and the text at its pixels. */
async function measure(page, width, name) {
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check(`${width} ${name}: no wider than the screen`, wide <= 0, `${wide}px`);
  const cut = await clipped(page);
  check(`${width} ${name}: nothing cut sideways`, cut.length === 0, cut.slice(0, 6).join(' | '));
  const small = (await smallTargets(page, { height: 44, width: 44 }))
    // The row of seven target bubbles: under 375px a bubble is 44px high
    // and its share of the row wide (D163).
    .filter((entry) => !(width < 375 && /^bubble /.test(entry)));
  check(`${width} ${name}: every control a 44px target`, small.length === 0, small.slice(0, 6).join(' | '));
  const rows = await contrastDown(page);
  const below = rows.filter((row) => row.ratio < (row.large ? LARGE : BODY));
  const lowest = rows.reduce((min, row) => (min === null || row.ratio < min.ratio ? row : min), null);
  check(
    `${width} ${name}: every text reads at 4.5:1 on its pixels (${rows.length} runs, lowest ${lowest?.ratio ?? '–'})`,
    rows.length > 0 && below.length === 0,
    below.map((row) => `${row.className} "${row.text}" ${row.ratio} (${row.size}px/${row.weight})`).join(' | ').slice(0, 500),
  );
}

/**
 * A group's detail as it stands over its stage (block 2b): width, cuts and
 * targets with the sheet open, and every run of text at its pixels — on
 * the lower height as it opens, then raised and down its content to the
 * end. The body in close-up is behind the upper part of the picture, so
 * what is measured is the sheet on the stage, not the sheet alone.
 */
async function measureDetail(page, width, name) {
  await page.locator('.sheet--detents .muscle-sheet').waitFor({ state: 'visible' });
  await bodyAtRest(page);
  await settle(page);
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check(`${width} ${name}: no wider than the screen`, wide <= 0, `${wide}px`);
  const cut = await clipped(page);
  check(`${width} ${name}: nothing cut sideways`, cut.length === 0, cut.slice(0, 6).join(' | '));
  // With the sheet open: its controls, and whatever of the screen is still there.
  const small = (await smallTargets(page, { height: 44, width: 44 })).filter((entry) => !(width < 375 && /^bubble /.test(entry)));
  check(`${width} ${name}: every control a 44px target`, small.length === 0, small.slice(0, 6).join(' | '));
  await shot(page, width, `${name.replace(/[^a-z]+/gi, '-').toLowerCase()}`);

  const rows = [...(await textContrast(page))];
  // Raised, its content scrolls: down to the end.
  await page.locator('.sheet--detents .sheet__grabber').click();
  await page.waitForFunction(() => document.querySelector('.sheet--detents')?.getAttribute('data-detent') === 'upper', null, { timeout: 4000 }).catch(() => undefined);
  await settle(page);
  const body = page.locator('.sheet--detents .sheet__body');
  for (let step = 0; step < 10; step += 1) {
    await settle(page, 1500);
    rows.push(...(await textContrast(page)));
    const moved = await body.evaluate((el) => {
      const before = el.scrollTop;
      el.scrollTo(0, before + el.clientHeight * 0.7);
      return el.scrollTop !== before;
    });
    if (!moved) break;
    await page.waitForTimeout(150);
  }
  await shot(page, width, `${name.replace(/[^a-z]+/gi, '-').toLowerCase()}-end`);
  const below = rows.filter((row) => row.ratio < (row.large ? LARGE : BODY));
  const lowest = rows.reduce((min, row) => (min === null || row.ratio < min.ratio ? row : min), null);
  check(
    `${width} ${name}: every text reads at 4.5:1 on its pixels (${rows.length} runs, lowest ${lowest?.ratio ?? '–'})`,
    rows.length > 0 && below.length === 0,
    [...new Set(below.map((row) => `${row.className} "${row.text}" ${row.ratio} (${row.size}px/${row.weight})`))].join(' | ').slice(0, 500),
  );
  const raisedCut = await clipped(page);
  check(`${width} ${name}, raised: nothing cut sideways`, raisedCut.length === 0, raisedCut.slice(0, 6).join(' | '));
}

/** Closes a group's detail as Escape does and waits until its stage has gone back. */
async function closeDetail(page) {
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.querySelector('.sheet-scrim--clear'), null, { timeout: 4000 }).catch(() => undefined);
  await settle(page);
}

async function shot(page, width, name) {
  if (!OUT) return;
  await settle(page);
  await page.screenshot({ path: `${OUT}/${width}-${name}.png` });
}

/** Leaves a place by its stage's back button and waits for Home. */
async function back(page) {
  await page.locator('.stage-header .stage-button').first().click();
  await home(page);
}

/**
 * When Home stands at its end: every text and every control in its scroll
 * port that the dock covers, by its box. The dock's own contents and the
 * stage's hidden parts are not content.
 */
async function underDock(page) {
  await port(page).evaluate((el) => el.scrollTo(0, el.scrollHeight));
  await page.waitForTimeout(300);
  return page.evaluate(() => {
    const dock = document.querySelector('.dock')?.getBoundingClientRect();
    if (!dock) return ['no dock'];
    const hits = [];
    const covers = (r) => r.width > 0 && r.height > 0 && r.bottom > dock.top + 0.5 && r.top < dock.bottom && r.right > dock.left && r.left < dock.right;
    const scroll = document.querySelector('.home__scroll');
    for (const el of scroll.querySelectorAll('button, a[href], input, [role="button"], [tabindex="0"]')) {
      if (covers(el.getBoundingClientRect())) hits.push(`control ${el.className || el.tagName}`);
    }
    const walker = document.createTreeWalker(scroll, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      if (!node.textContent.trim()) continue;
      const el = node.parentElement;
      if (!el || el.closest('.visually-hidden, [aria-hidden="true"]')) continue;
      const style = getComputedStyle(el);
      if (style.visibility === 'hidden' || style.display === 'none') continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const r of range.getClientRects()) {
        if (covers(r)) { hits.push(`text "${node.textContent.trim().slice(0, 24)}"`); break; }
      }
    }
    return [...new Set(hits)];
  });
}

/* ── Every width: Home before and after history, every place ───────────── */

for (const width of WIDTHS) {
  {
    const { ctx, page, errors } = await device(width, { history: false });
    check(`${width}: the app opens on Home after the onboarding`, (await page.locator('.home').count()) === 1 && ['', '#/'].includes(await page.evaluate(() => location.hash)));
    check(`${width}: the four tabs of WP3 are gone`, (await page.locator('.tab-bar').count()) === 0
      && (await page.getByRole('button', { name: /^(Heute|Verlauf|Rang|Bereiche)$/ }).count()) === 0);
    check(`${width}: before any history the card says why it is empty`, (await page.locator('.home-muscles__empty').count()) === 1);
    await measure(page, width, 'Home, no history');
    await shot(page, width, 'home-empty');
    check(`${width}: no error on the page`, errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  {
    const { ctx, page, errors } = await device(width);
    check(`${width}: Home shows four rows of rated groups`, (await page.locator('.home-muscles .muscle-row').count()) === 4);
    await measure(page, width, 'Home');
    await shot(page, width, 'home');
    const hidden = await underDock(page);
    check(`${width}: at Home's end nothing lies under the dock`, hidden.length === 0, hidden.join(' | '));
    if (OUT) await page.screenshot({ path: `${OUT}/${width}-home-end.png` });
    await port(page).evaluate((el) => el.scrollTo(0, 0));

    // A group's detail over Home's stage: the body in close-up, the sheet.
    await page.locator('.home-muscles .muscle-row__button').first().click();
    await measureDetail(page, width, 'the detail from Home');
    await closeDetail(page);

    for (const [name, open] of [
      ['Pläne', () => page.locator('.dock').getByRole('button', { name: 'Pläne' }).click()],
      ['Erfolge', () => page.locator('.dock').getByRole('button', { name: 'Erfolge' }).click()],
      ['Einstellungen', () => page.getByRole('button', { name: 'Einstellungen' }).click()],
      ['Muskelgruppen', () => page.getByRole('button', { name: 'Alle Muskelgruppen' }).click()],
    ]) {
      await open();
      await page.locator('.place:not(.home)').waitFor({ state: 'visible' });
      await page.waitForTimeout(name === 'Muskelgruppen' ? 2500 : 400);
      await settle(page);
      await measure(page, width, name);
      await shot(page, width, name.toLowerCase().replace('ä', 'ae'));
      if (name === 'Muskelgruppen') {
        // The list has no body: a row's detail brings its stage with it.
        // The first row states a figure; the last says what is missing.
        check(`${width} Muskelgruppen: ten rows`, (await page.locator('.muscles-place .muscle-row').count()) === 10);
        for (const [which, row] of [['a rated group', page.locator('.muscles-place .muscle-row__button').first()], ['a group without a figure', page.locator('.muscles-place .muscle-row__button').last()]]) {
          await row.click();
          check(`${width} the detail from the list, ${which}: it brings a stage of its own`, (await page.locator('.muscle-stage--over').count()) === 1);
          await measureDetail(page, width, `the detail from the list, ${which}`);
          await closeDetail(page);
          check(`${width} the detail from the list, ${which}: closed, its stage has gone with it`, (await page.locator('.muscle-stage--over').count()) === 0);
        }
      }
      await back(page);
    }

    // The workout and its lilac header.
    await page.locator('.dock__start').click();
    await page.locator('.workout').waitFor({ state: 'visible' });
    await settle(page);
    const workoutCut = await clipped(page);
    check(`${width} the workout: nothing cut sideways`, workoutCut.length === 0, workoutCut.slice(0, 6).join(' | '));
    const workoutText = (await textContrast(page)).filter((row) => row.ratio < (row.large ? LARGE : BODY));
    check(`${width} the workout: every text at 4.5:1`, workoutText.length === 0, workoutText.map((row) => `${row.className} "${row.text}" ${row.ratio}`).join(' | ').slice(0, 400));
    await shot(page, width, 'workout');
    check(`${width}: no error on the page`, errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
}

/* ── The two-tap table (contract §15) ──────────────────────────────────── */

{
  const { ctx, page, errors } = await device(393, {
    before: async (page) => {
      // One saved plan, so «Training starten» offers the chooser.
      await page.evaluate(async (name) => {
        const db = await new Promise((res, rej) => { const r = indexedDB.open(name); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
        const now = new Date().toISOString();
        await new Promise((res, rej) => {
          const tx = db.transaction(['gymPlans'], 'readwrite');
          tx.objectStore('gymPlans').put({ id: 'plan-shell', kind: 'userTrainingPlan', version: 1, name: 'Oberkörper',
            exercises: [{ exerciseId: 'ex_bench_press', name: 'Bankdrücken', order: 0 }], createdAt: now, updatedAt: now });
          tx.oncomplete = () => res();
          tx.onerror = () => rej(tx.error);
        });
      }, DB);
    },
  });
  /** Each tap of a walk, counted. */
  let taps = 0;
  const tap = async (locator) => { taps += 1; await locator.click(); };
  const walk = async (name, allowed, run) => {
    taps = 0;
    let reached = false;
    try { reached = await run(); } catch (error) { reached = false; console.log(`  ${name}: ${error.message.split('\n')[0]}`); }
    check(`two taps: ${name} — ${taps} of at most ${allowed}`, reached === true && taps <= allowed);
  };
  const closeWorkout = async () => {
    await page.locator('.workout .stage-button').first().click();
    await page.locator('.workout').waitFor({ state: 'detached' });
    await home(page);
  };
  const closeSheet = async () => {
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('.sheet-scrim'), null, { timeout: 4000 }).catch(() => undefined);
    await settle(page);
  };

  await walk('turn the body or change the view (on Home)', 1, async () => {
    // The waits before the tap are for the viewer to be there, not a measure
    // of it: a runner that draws in software takes its time over the first
    // picture, and the walk counts taps, not seconds.
    await page.locator('.home-stage canvas').waitFor({ state: 'visible', timeout: 20000 });
    // Until its first picture the still stands in and a finger moves nothing.
    await page.waitForFunction(() => !document.querySelector('.home-stage .body-stage__still'), null, { timeout: 20000 }).catch(() => undefined);
    await settle(page);
    const view = page.locator('.home-stage').getByRole('group', { name: 'Ansicht' }).getByRole('button', { name: 'Hinten' });
    await tap(view);
    // The view is chosen once the body has arrived there. Not before: the
    // tap names the view at once, but while the body turns the viewer says
    // the view its angle is still in — «Vorne», «Seite», then «Hinten»
    // (`onAzimuthChange`). Reading the button as soon as `data-view` said
    // `back` raced the first frame of the turn, and was red now and then.
    await page.waitForFunction(() => {
      const viewer = document.querySelector('.home-stage .body-viewer');
      const azimuth = Math.abs(Number(viewer?.getAttribute('data-azimuth')));
      return viewer?.getAttribute('data-view') === 'back' && Math.abs(azimuth - 180) <= 2;
    }, null, { timeout: 10000 }).catch(() => undefined);
    const pressed = await view.getAttribute('aria-pressed');
    if (pressed !== 'true') console.log(`  the view button reads aria-pressed=${pressed}, the viewer ${await page.locator('.home-stage .body-viewer').evaluate((el) => JSON.stringify({ ...el.dataset, drawn: undefined }))}, still ${await page.locator('.home-stage .body-stage__still').count()}`);
    return pressed === 'true';
  });
  await walk('start a workout with a plan', 2, async () => {
    await tap(page.locator('.dock__start'));
    await page.getByText('Oberkörper', { exact: true }).waitFor({ state: 'visible' });
    await tap(page.getByText('Oberkörper', { exact: true }));
    await page.locator('.workout').waitFor({ state: 'visible' });
    const planned = await page.locator('.workout .workout-stage__name', { hasText: 'Bankdrücken' }).first()
      .waitFor({ state: 'visible', timeout: 5000 }).then(() => true, () => false);
    await closeWorkout();
    return planned;
  });
  await walk('start a free workout', 2, async () => {
    await tap(page.locator('.dock__start'));
    await tap(page.getByRole('button', { name: /Freies Training/ }));
    await page.locator('.workout').waitFor({ state: 'visible' });
    await closeWorkout();
    return true;
  });
  await walk('open a muscle group (a row on Home)', 1, async () => {
    const name = (await page.locator('.home-muscles .muscle-row__name').first().textContent())?.trim();
    await tap(page.locator('.home-muscles .muscle-row__button').first());
    await page.locator('.sheet--detents').waitFor({ state: 'visible' });
    await bodyAtRest(page);
    const open = (await openGroup(page)) === name;
    return open;
  });
  await walk('an exercise\'s detail (a group, then the exercise)', 2, async () => {
    taps = 1; // the row of the walk before, whose sheet stands
    const row = page.locator('.sheet--detents .muscle-sheet__exercise').first();
    await row.scrollIntoViewIfNeeded().catch(() => undefined);
    await tap(row);
    await page.locator('.gym-detail').waitFor({ state: 'visible' });
    await page.goBack();
    await page.locator('.gym-detail').waitFor({ state: 'detached' });
    await closeSheet();
    return true;
  });
  await walk('all muscle groups («Alle 10»)', 1, async () => {
    await tap(page.getByRole('button', { name: 'Alle Muskelgruppen' }));
    await page.locator('.muscles-place, .place:not(.home)').first().waitFor({ state: 'visible' });
    await page.waitForTimeout(1500);
    const ok = (await page.evaluate(() => location.hash)) === '#/muscles' && (await page.locator('.muscle-row').count()) === 10;
    await back(page);
    return ok;
  });
  await walk('Pläne', 1, async () => {
    await tap(page.locator('.dock').getByRole('button', { name: 'Pläne' }));
    await page.locator('.place:not(.home)').waitFor({ state: 'visible' });
    // The place stands before its plans are read from storage: wait for the
    // row, then count. Counting at once raced the read, and was red on a
    // slow runner three times on the state of STOP 1a.
    await page.getByText('Oberkörper', { exact: true }).first().waitFor({ state: 'visible', timeout: 5000 }).catch(() => undefined);
    return (await page.evaluate(() => location.hash)) === '#/plans' && (await page.getByText('Oberkörper', { exact: true }).count()) === 1;
  });
  await walk('edit, duplicate or delete a plan (Pläne, then the plan)', 2, async () => {
    taps = 1; // Pläne, from the walk before
    await tap(page.locator('.plan-card__main', { hasText: 'Oberkörper' }));
    await page.locator('.plan-place').waitFor({ state: 'visible' });
    // A plan is a place of its own under «Pläne» (block 4, contract §15):
    // it has an address, and Back leads to the list. The place stands
    // before its plan is read from storage: wait for a line, then count.
    await page.locator('.plan-place [data-handle]').first().waitFor({ state: 'visible', timeout: 5000 }).catch(() => undefined);
    const ok = /^#\/plans\/[A-Za-z0-9_-]+$/.test(await page.evaluate(() => location.hash))
      && (await page.locator('.plan-place').getByRole('button', { name: 'Plan duplizieren' }).count()) === 1
      && (await page.locator('.plan-place').getByRole('button', { name: 'Plan löschen' }).count()) === 1
      && (await page.locator('.plan-place [data-handle]').count()) > 0;
    await page.locator('.plan-place .stage-header .stage-button').first().click();
    await page.locator('.plan-card').first().waitFor({ state: 'visible' });
    return ok && (await page.evaluate(() => location.hash)) === '#/plans';
  });
  await walk('a new plan (Pläne, then «Neuer Plan»)', 2, async () => {
    taps = 1;
    await tap(page.getByRole('button', { name: 'Neuer Plan' }));
    await page.locator('.plan-place').waitFor({ state: 'visible' });
    const ok = (await page.evaluate(() => location.hash)) === '#/plans/new';
    await page.locator('.plan-place .stage-header .stage-button').first().click();
    await page.locator('.plan-card').first().waitFor({ state: 'visible' });
    await back(page);
    return ok;
  });
  await walk('Erfolge', 1, async () => {
    await tap(page.locator('.dock').getByRole('button', { name: 'Erfolge' }));
    await page.locator('.place:not(.home)').waitFor({ state: 'visible' });
    // Erfolge has its stage since block 5: the twelve weeks stand whatever was trained (`achievements.mjs` holds the rest).
    await page.locator('.achievements-place .ach-weeks').waitFor({ state: 'visible' });
    const ok = (await page.evaluate(() => location.hash)) === '#/achievements' && (await page.locator('.achievements-place .ach-weeks > li').count()) === 12;
    await back(page);
    return ok;
  });
  await walk('Einstellungen', 1, async () => {
    await tap(page.getByRole('button', { name: 'Einstellungen' }));
    await page.locator('.place:not(.home)').waitFor({ state: 'visible' });
    return (await page.evaluate(() => location.hash)) === '#/settings';
  });
  const settings = page.locator('.settings-place');
  await walk('weekly target (Einstellungen, then in its row)', 2, async () => {
    taps = 1;
    const group = settings.getByRole('group', { name: 'Wochenziel' });
    await tap(group.getByRole('button', { name: '4 pro Woche', exact: true }));
    await page.waitForTimeout(400);
    return (await group.getByRole('button', { name: '4 pro Woche', exact: true }).getAttribute('aria-pressed')) === 'true';
  });
  await walk('pause (Einstellungen, then its switch)', 2, async () => {
    taps = 1;
    // A switch since block 5 (K10, D240): on with one tap, and nothing to fill in.
    const toggle = settings.getByRole('switch', { name: 'Pause', exact: true });
    await tap(toggle);
    await settings.locator('.pause-setting[data-pause="on"]').waitFor({ state: 'visible' });
    const ok = (await toggle.getAttribute('aria-checked')) === 'true';
    await toggle.click();
    await settings.locator('.pause-setting[data-pause="off"]').waitFor({ state: 'visible' });
    return ok;
  });
  await walk('weight unit (Einstellungen, then in its row)', 2, async () => {
    taps = 1;
    const unit = settings.getByRole('group', { name: 'Gewichtseinheit' });
    await tap(unit.getByRole('button', { name: 'lb' }));
    const ok = (await unit.getByRole('button', { name: 'lb' }).getAttribute('aria-pressed')) === 'true';
    await unit.getByRole('button', { name: 'kg' }).click();
    return ok;
  });
  await walk('the last seven days (Einstellungen, then its row)', 2, async () => {
    taps = 1;
    await tap(settings.getByRole('button', { name: /^Letzte 7 Tage/ }));
    await page.locator('.last-days__grid').waitFor({ state: 'visible' });
    const ok = (await page.locator('.last-days__day').count()) === 7;
    await closeSheet();
    return ok;
  });
  await walk('bodyweight (Einstellungen, then its row)', 2, async () => {
    taps = 1;
    await tap(settings.getByRole('button', { name: /^Körpergewicht/ }));
    await page.locator('.bodyweight').waitFor({ state: 'visible' });
    const ok = (await page.getByRole('button', { name: 'Gewicht sichern', exact: true }).count()) === 1;
    await closeSheet();
    return ok;
  });
  await walk('language (Einstellungen, then in its row)', 2, async () => {
    taps = 1;
    const language = settings.getByRole('group', { name: 'Sprache' });
    return (await language.getByRole('button', { name: /English/ }).count()) === 1
      && (await language.getByRole('button', { name: /Deutsch/ }).getAttribute('aria-pressed')) === 'true';
  });
  await walk('measuring display (Einstellungen, then in its row)', 2, async () => {
    taps = 1;
    const toggle = settings.getByRole('switch', { name: 'Messanzeige beim Körper' });
    await tap(toggle);
    const ok = (await toggle.getAttribute('aria-checked')) === 'true';
    await toggle.click();
    return ok;
  });
  await walk('backup (Einstellungen, then its row)', 2, async () => {
    taps = 1;
    return (await settings.getByRole('button', { name: /Backup exportieren/ }).count()) === 1
      && (await settings.getByRole('button', { name: /Backup importieren/ }).count()) === 1;
  });
  await walk('credits (Einstellungen, then its row)', 2, async () => {
    taps = 1;
    await tap(settings.getByRole('button', { name: /^Credits/ }));
    await page.locator('.sheet').waitFor({ state: 'visible' });
    await closeSheet();
    return true;
  });
  await walk('deleting this app\'s data (Einstellungen, then its button)', 2, async () => {
    taps = 1;
    await tap(settings.getByRole('button', { name: 'Daten dieser App löschen', exact: true }));
    await page.getByRole('button', { name: 'Alles löschen', exact: true }).waitFor({ state: 'visible' });
    // The first tap deletes nothing: the question stands, and «Abbrechen» leaves it.
    await page.getByRole('button', { name: 'Abbrechen', exact: true }).click();
    await page.waitForFunction(() => !document.querySelector('.sheet-scrim'), null, { timeout: 4000 }).catch(() => undefined);
    await settle(page);
    return (await page.locator('.settings-place').count()) === 1;
  });
  console.log('  keeping the earlier version\'s data is a row only a device with such data has (`update-in-place.mjs`)');

  // «Training fortsetzen»: a session of today that has a set.
  await page.evaluate(async (name) => {
    const db = await new Promise((res, rej) => { const r = indexedDB.open(name); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const all = (store) => new Promise((res, rej) => { const r = db.transaction([store], 'readonly').objectStore(store).getAll(); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const sessions = await all('gymSessions');
    const sets = await all('gymSets');
    const pad = (n) => String(n).padStart(2, '0');
    const d = new Date();
    const date = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const last = sessions.sort((a, b) => a.date.localeCompare(b.date)).at(-1);
    const set = sets.find((s) => s.sessionId === last.id);
    const now = d.toISOString();
    await new Promise((res, rej) => {
      const tx = db.transaction(['gymSessions', 'gymSets'], 'readwrite');
      tx.objectStore('gymSessions').put({ ...last, id: 'shell-today', date, performedAt: now, finishedAt: null, createdAt: now, updatedAt: now });
      tx.objectStore('gymSets').put({ ...set, id: 'shell-today-set', sessionId: 'shell-today', date, createdAt: now });
      tx.oncomplete = () => res();
      tx.onerror = () => rej(tx.error);
    });
  }, DB);
  await page.goBack();
  await page.reload({ waitUntil: 'networkidle' });
  await home(page);
  await walk('continue the workout («Training fortsetzen»)', 1, async () => {
    const start = page.locator('.dock__start');
    const label = (await start.textContent()) ?? '';
    if (!/Training fortsetzen/.test(label)) { console.log(`  the start reads «${label.trim()}»`); return false; }
    await tap(start);
    await page.locator('.workout').waitFor({ state: 'visible' });
    // The day's session with its one set (the check writes no exercise
    // record, so the line is counted, not named).
    const ok = await page.locator('.workout .workout-stage__main').first()
      .waitFor({ state: 'visible', timeout: 5000 }).then(() => true, () => false)
      && (await page.locator('.workout .workout-set--done').count()) === 1
      && (await page.locator('.workout .workout-row').count()) === 0;
    if (!ok) console.log(`  the workout reads «${(await page.locator('.workout').innerText()).slice(0, 160).replace(/\n/g, ' / ')}»`);
    await closeWorkout();
    return ok;
  });

  /* ── Addresses ─────────────────────────────────────────────────────── */

  await page.getByRole('button', { name: 'Einstellungen' }).click();
  await page.locator('.settings-place').waitFor({ state: 'visible' });
  await page.goBack();
  await home(page);
  check('Back from a place leads to Home, on Home\'s address', (await page.evaluate(() => location.hash)) === '' || (await page.evaluate(() => location.hash)) === '#/');
  await page.getByRole('button', { name: 'Einstellungen' }).click();
  await page.locator('.settings-place').waitFor({ state: 'visible' });
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(600);
  check('a reload on a place opens the app on Home', (await page.locator('.home').count()) === 1 && (await page.locator('.settings-place').count()) === 0);
  for (const address of ['#/areas/gym/muscles', '#/history', '#/rank', '#/nowhere']) {
    await page.goto(`${URL_APP}${address}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);
    check(`the old or unknown address ${address} leads to Home`, (await page.locator('.home').count()) === 1);
  }
  check('no error on the page during the walks', errors.length === 0, errors.join(' | '));
  await ctx.close();
}

/* ── Less transparency (contract §13) ──────────────────────────────────── */

for (const width of WIDTHS.filter((w) => w === 320 || w === 430)) {
  const { ctx, page, errors } = await device(width);
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }] });
  await page.waitForTimeout(300);
  check(`${width} less transparency: the page reports it`, await page.evaluate(() => matchMedia('(prefers-reduced-transparency: reduce)').matches));
  const solid = await page.evaluate(() => {
    const read = (selector) => {
      const el = document.querySelector(selector);
      return el ? getComputedStyle(el).backgroundImage : null;
    };
    return { views: read('.home-stage .body-viewer__views'), settings: read('.home-stage .stage-button') };
  });
  check(`${width} less transparency: the stage's buttons are solid, without the glass's gradient`,
    Object.values(solid).every((image) => image === 'none' || image === null), JSON.stringify(solid));
  const rows = await textContrast(page);
  const below = rows.filter((row) => row.ratio < (row.large ? LARGE : BODY));
  check(`${width} less transparency: every text on Home at 4.5:1 (${rows.length} runs)`, rows.length > 0 && below.length === 0,
    below.map((row) => `${row.className} "${row.text}" ${row.ratio}`).join(' | ').slice(0, 400));
  const dock = await page.locator('.dock').evaluate((el) => getComputedStyle(el).backgroundColor);
  check(`${width} less transparency: the dock is solid`, /^rgb\(/.test(dock) || /, 1\)$/.test(dock), dock);
  if (OUT) await page.screenshot({ path: `${OUT}/${width}-home-solid.png` });
  check(`${width} less transparency: no error on the page`, errors.length === 0, errors.join(' | '));
  await ctx.close();
}

/* ── The body without WebGL ────────────────────────────────────────────── */

{
  const { ctx, page, errors } = await device(393, {
    init: () => {
      const real = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
        return /webgl/.test(String(type)) ? null : real.call(this, type, ...rest);
      };
    },
  });
  await page.waitForTimeout(2500);
  check('without WebGL the flat figure stands on Home\'s stage', (await page.locator('.home-stage .body-stage__figure svg').count()) > 0 && (await page.locator('.home-stage canvas').count()) === 0);
  check('and the rows are still there', (await page.locator('.home-muscles .muscle-row').count()) === 4);
  if (OUT) await page.screenshot({ path: `${OUT}/393-home-flat.png` });
  await page.locator('.dock__start').click();
  const opened = await page.locator('.workout').waitFor({ state: 'visible', timeout: 4000 }).then(() => true, () => false);
  check('and «Training starten» opens a workout', opened);
  check('no error on the page without WebGL', errors.length === 0, errors.join(' | '));
  await ctx.close();
}

/* ── «Training starten» before the model has loaded ────────────────────── */

{
  const held = { viewer: 0, model: 0 };
  const { ctx, page, errors } = await device(393, {
    before: async (page) => {
      // From the reload on, the viewer's code and the model are held back
      // until the context closes: the body cannot arrive during the check.
      await page.route(/BodyViewer-.*\.js$/, () => { held.viewer += 1; });
      await page.route(/\.glb$/, () => { held.model += 1; });
    },
  });
  {
    const still = await page.locator('.home-stage img').evaluate((img) => img.complete && img.naturalWidth > 0).catch(() => false);
    check('while the body loads, its still stands on Home\'s stage', still && (await page.locator('.home-stage canvas').count()) === 0);
    check('the viewer\'s code was asked for and is held back', held.viewer > 0, JSON.stringify(held));
    await page.locator('.dock__start').click();
    const opened = await page.locator('.workout').waitFor({ state: 'visible', timeout: 4000 }).then(() => true, () => false);
    check('«Training starten» opens a workout before the model has loaded', opened && (await page.locator('canvas').count()) === 0);
    check('no error on the page while the model is held', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
}

/* ── The settings of a fresh device, and the databases it leaves ───────── */

{
  const { ctx, page, errors } = await device(393);
  await page.getByRole('button', { name: 'Einstellungen' }).click();
  await page.locator('.settings-place').waitFor({ state: 'visible' });
  await settle(page);
  // The chosen mark says the target since block 5 (mockup 09): the line «3× pro Woche» beside it is gone.
  const pressed = await page.locator('.settings-place').getByRole('group', { name: 'Wochenziel' }).locator('[aria-pressed="true"]').evaluateAll((list) => list.map((el) => el.getAttribute('aria-label') ?? el.textContent.trim()));
  check('Einstellungen states the weekly target the introduction chose', pressed.length === 1 && pressed[0] === '3 pro Woche', pressed.join(' | '));
  // The row that saves the earlier version's data stands only on a device
  // that holds such data (D214); this one never did.
  check('a device without data of the earlier version has no row to save it', (await page.getByText('Daten der früheren Version sichern').count()) === 0);
  check('and no such database was created by looking: the app\'s own is the only one', JSON.stringify(await databaseNames(page)) === JSON.stringify([DB]) && !(await databaseNames(page)).includes(LEGACY_DB), (await databaseNames(page)).join(', '));
  check('no error on the settings', errors.length === 0, errors.join(' | '));
  await ctx.close();
}

/* ── What a pull beyond a place's start shows (D218) ───────────────────── */

{
  // iOS lets a scroll port be pulled past its start; Chromium does not, so
  // the pull itself is the owner's check. What can be held here: above the
  // start of Home's and a place's port lies the stage's colour, a display
  // tall, and it adds nothing to what can be scrolled.
  const { ctx, page } = await device(393);
  const above = () => page.evaluate(() => {
    const port = document.querySelector('.place__scroll');
    const style = getComputedStyle(port, '::before');
    const stage = getComputedStyle(document.documentElement).getPropertyValue('--stage-surface').trim();
    const probe = document.createElement('i');
    probe.style.color = stage;
    document.body.append(probe);
    const want = getComputedStyle(probe).color;
    probe.remove();
    return { colour: style.backgroundColor === want, top: parseFloat(style.top), height: parseFloat(style.height), view: innerHeight, start: port.scrollTop, canScrollUp: (() => { port.scrollTop = -500; return port.scrollTop; })() };
  });
  const onHome = await above();
  check('Home: above the start of the page lies the stage\'s colour, a display tall', onHome.colour && onHome.top === -onHome.view && onHome.height === onHome.view, JSON.stringify(onHome));
  check('Home: and nothing can be scrolled to it', onHome.start === 0 && onHome.canScrollUp === 0, JSON.stringify(onHome));
  await page.getByRole('button', { name: 'Einstellungen' }).click();
  await page.locator('.settings-place').waitFor({ state: 'visible' });
  await settle(page);
  const onPlace = await above();
  check('a place: above its start lies the stage\'s colour, a display tall', onPlace.colour && onPlace.top === -onPlace.view && onPlace.height === onPlace.view, JSON.stringify(onPlace));
  await ctx.close();
}

await browser.close();
process.exit(summary() ? 0 : 1);
