import { chromium } from 'playwright-core';
import { CHROMIUM, DB, PLAN_CARD, URL_APP, beneath, check, clipped, deletePlans, inertLeft, leaveSearch, onboard, settle, smallTargets, summary, tabsOutside, textContrast, typeSet } from './lib.mjs';

/**
 * Pläne, one plan, the choice of a plan and the gestures of a row
 * (WP4 block 4, D239; contract §5, §9, §11, §13, §15; mockups 02 to 04).
 *
 * It takes the place of two suites of WP3 that are parked: `wp3-sheets.mjs`
 * (typing into every sheet, the focus on open) for the sheets of this
 * block, and `back-sheets.mjs` (Back closes every sheet, and nothing typed
 * is lost) for the same sheets and the plan in the making. The search's own
 * sheet is `exercise-search.mjs`'s.
 *
 * **A finger, as a phone sends it.** A row is sorted by its handle and
 * swiped away with touches dispatched to the browser — a drag with a mouse
 * would not show whether the page scrolls away under the finger, which is
 * what `touch-action` on the handle and on the row is there for. Every
 * gesture has a second way, and that is walked too: the handle's sheet,
 * the arrow keys, the Delete key on a card.
 *
 * At 320, 360, 393 and 430: nothing wider than the screen, nothing cut
 * off, every control a 44px target, every run of text at 4.5:1 on its own
 * pixels — on Pläne empty and filled, on a plan, on the choice of a plan
 * and on the row's sheet.
 *
 * On a fixed day, against the production build as Pages serves it.
 */
const WIDTHS = (process.env.WIDTHS ?? '320,360,393,430').split(',').map(Number);
const HEIGHT = { 320: 693, 360: 780, 393: 852, 430: 932 };
const CLOCK = process.env.CLOCK ?? '2026-11-17';
const BODY = 4.5;
const LARGE = 3;

const browser = await chromium.launch({ executablePath: CHROMIUM });

/** The Zurich noon of a day, as an instant. */
function noon(day) {
  for (const offset of ['+01:00', '+02:00']) {
    const instant = new Date(`${day}T12:00:00${offset}`);
    if (Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Zurich', hour: '2-digit', hourCycle: 'h23' }).format(instant)) === 12) return instant;
  }
  throw new Error(`no noon on ${day}`);
}

async function device(width) {
  const ctx = await browser.newContext({ viewport: { width, height: HEIGHT[width] ?? 852 }, deviceScaleFactor: 2, hasTouch: true, timezoneId: 'Europe/Zurich', locale: 'de-CH' });
  await ctx.clock.setSystemTime(noon(CLOCK));
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  await page.goto(URL_APP, { waitUntil: 'networkidle' });
  await page.waitForTimeout(300);
  await onboard(page, { target: 3, unit: 'kg' });
  const cdp = await ctx.newCDPSession(page);
  const touch = (type, points) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, id, radiusX: 8, radiusY: 8, force: 1 })) });
  /** A finger from one point to another, on a clock, and lifted. */
  const finger = async (x0, y0, x1, y1, { steps = 14, every = 14, hold = 60 } = {}) => {
    await touch('touchStart', [[x0, y0]]);
    await page.waitForTimeout(hold);
    for (let i = 1; i <= steps; i += 1) {
      await page.waitForTimeout(every);
      await touch('touchMove', [[x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps]]);
    }
    await page.waitForTimeout(hold);
    await touch('touchEnd', []);
    await page.waitForTimeout(450);
  };
  return { ctx, page, errors, finger };
}

const hash = (page) => page.evaluate(() => window.location.hash);
const dialogs = (page) => page.locator('[role="dialog"]:not([inert]) .sheet__title').count();
const port = (page) => page.locator('[data-scroll-port]').last();
const lineNames = async (page) => (await page.locator('.plan-line__name').allTextContents()).map((name) => name.trim());
const cardNames = async (page) => (await page.locator(`${PLAN_CARD} .plan-card__name`).allTextContents()).map((name) => name.trim());
/** The rows of the search, by the names in them. */
const pick = async (page, names) => {
  await page.locator('.gym-picker__row').first().waitFor();
  for (const name of names) {
    const row = page.locator('.gym-picker__row').filter({ has: page.locator('.gym-picker__name', { hasText: new RegExp(`^${name}$`) }) });
    await row.scrollIntoViewIfNeeded();
    await row.click();
  }
};
const toastText = async (page) => ((await page.locator('.toast .toast__message').first().textContent().catch(() => '')) ?? '').trim();
const undo = (page) => page.locator('.toast .toast__action');
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const centre = async (locator) => {
  const box = await locator.boundingBox();
  return { x: box.x + box.width / 2, y: box.y + box.height / 2, box };
};
const storedPlans = (page) =>
  page.evaluate(async (name) => {
    const db = await new Promise((res, rej) => { const r = indexedDB.open(name); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const plans = await new Promise((res, rej) => { const r = db.transaction(['gymPlans'], 'readonly').objectStore('gymPlans').getAll(); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    db.close();
    return plans.map((plan) => ({ id: plan.id, name: plan.name, lines: [...plan.exercises].sort((a, b) => a.order - b.order).map((line) => line.exerciseId) }));
  }, DB);
const storedSessions = (page) =>
  page.evaluate(async (name) => {
    const db = await new Promise((res, rej) => { const r = indexedDB.open(name); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const all = await new Promise((res, rej) => { const r = db.transaction(['gymSessions'], 'readonly').objectStore('gymSessions').getAll(); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    db.close();
    return all.map((session) => ({ planId: session.planId ?? null, finished: typeof session.finishedAt === 'string', lines: [...(session.exercises ?? [])].sort((a, b) => a.order - b.order).map((line) => line.exerciseId) }));
  }, DB);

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

/** One screen at one width: width, cuts, targets and the text at its pixels. */
async function measure(page, width, name, { down = true } = {}) {
  await settle(page, 2000);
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

const SIX = ['Bankdrücken', 'Schrägbank Kurzhantel', 'Schulterdrücken Kurzhantel', 'Seitheben', 'Dips', 'Pushdown Seil'];
/** The same six by their ids, as a plan stores them. */
const IDS = ['ex_bench_press', 'ex_incline_press', 'ex_dumbbell_shoulder_press', 'ex_lateral_raise', 'ex_dip', 'ex_triceps_pushdown'];
const ids = (names) => names.map((name) => IDS[SIX.indexOf(name)]);

for (const width of WIDTHS) {
  const W = `${width}`;
  const { ctx, page, errors, finger } = await device(width);

  /* ── Pläne on a new device: three to begin with, his to delete ─────── */
  await page.locator('.dock').getByRole('button', { name: 'Pläne' }).click();
  await page.locator('.plans-place').waitFor({ state: 'visible' });
  await page.locator(PLAN_CARD).nth(2).waitFor({ state: 'visible' });
  const begun = {
    names: (await page.locator('.plan-card__name').allTextContents()).map((name) => name.trim()),
    metas: (await page.locator('.plan-card__meta').allTextContents()).map((meta) => meta.trim()),
    subtitle: ((await page.locator('.stage-header__subtitle').first().textContent()) ?? '').trim(),
  };
  check(`${W} Pläne, a new device: three plans, never started, and the Sixpack workout after them`, same(begun.names, ['Push', 'Pull', 'Beine', 'Sixpack-Workout'])
    && same(begun.metas, ['7 Übungen · noch nie gestartet', '7 Übungen · noch nie gestartet', '5 Übungen · noch nie gestartet', 'Heute · Nicht gemacht']) && begun.subtitle === '3 Pläne', JSON.stringify(begun));
  await measure(page, width, 'Pläne, a new device');
  await deletePlans(page);
  check(`${W} Pläne, empty: says what a plan is, and offers a first one and the templates`, (await storedPlans(page)).length === 0
    && ((await page.locator('.stage-header__subtitle').first().textContent()) ?? '').trim() === 'Ein Plan ist ein Name und eine Liste von Übungen.'
    && (await page.getByRole('button', { name: 'Ersten Plan erstellen' }).count()) === 1 && (await page.getByRole('button', { name: 'Vorlagen', exact: true }).count()) === 1);
  await measure(page, width, 'Pläne, empty');

  /* ── A plan in the making: the exercises first, then the name ─────── */
  await page.getByRole('button', { name: 'Ersten Plan erstellen' }).click();
  await page.locator('.plan-place').waitFor({ state: 'visible' });
  await page.locator('.gym-picker__row').first().waitFor();
  check(`${W} new plan: it has an address, and the search stands by itself`, (await hash(page)) === '#/plans/new'
    && (await page.locator('.gym-search__input').evaluate((el) => el === document.activeElement)), await hash(page));
  await leaveSearch(page);
  check(`${W} new plan: closed without a choice, the search leaves the name with the focus`, (await hash(page)) === '#/plans/new'
    && (await page.getByLabel('Name des Plans').evaluate((el) => el === document.activeElement)), await hash(page));
  check(`${W} new plan: opens empty — no name, no exercise, nothing to start`, (await page.getByLabel('Name des Plans').inputValue()) === ''
    && (await page.locator('.plan-line').count()) === 0 && (await page.locator('.stage-text-button').count()) === 0);
  await measure(page, width, 'a plan in the making');

  // Typed key by key into whatever has the focus (the bug of WP3, B1: a
  // field that lost the focus after one letter).
  let kept = true;
  let typed = '';
  for (const letter of 'Push A') {
    await page.keyboard.type(letter);
    await page.waitForTimeout(90);
    typed += letter;
    kept = kept && (await page.getByLabel('Name des Plans').evaluate((el, text) => el === document.activeElement && el.value === text, typed));
  }
  check(`${W} new plan: the name is typed key by key and keeps the focus`, kept, typed);
  check(`${W} new plan: a name alone is not stored`, (await storedPlans(page)).length === 0);

  await page.getByRole('button', { name: 'Übung hinzufügen' }).click();
  await pick(page, SIX);
  await page.getByRole('button', { name: '6 hinzufügen', exact: true }).click();
  await page.locator('.plan-line').nth(5).waitFor({ state: 'visible' });
  await page.waitForFunction(() => /^#\/plans\/plan/.test(window.location.hash) || /^#\/plans\/(?!new)/.test(window.location.hash), null, { timeout: 4000 }).catch(() => undefined);
  const made = await storedPlans(page);
  check(`${W} new plan: six exercises marked and added at once, in the order they were marked`, same(await lineNames(page), SIX), (await lineNames(page)).join(' | '));
  check(`${W} new plan: stored at once with its name — there is no «Sichern»`, made.length === 1 && made[0].name === 'Push A' && same(made[0].lines, IDS), JSON.stringify(made).slice(0, 200));
  check(`${W} new plan: it takes its own address`, new RegExp(`^#/plans/${made[0]?.id}$`).test(await hash(page)), await hash(page));
  await measure(page, width, 'a plan');

  /* ── Sorting by the handle, with a finger ─────────────────────────── */
  {
    const first = await centre(page.locator('.plan-line').nth(0).locator('[data-handle]'));
    const third = await centre(page.locator('.plan-line').nth(2));
    const scrolledBefore = await port(page).evaluate((el) => el.scrollTop);
    await finger(first.x, first.y, first.x, third.y + 6);
    const order = await lineNames(page);
    const want = [SIX[1], SIX[2], SIX[0], SIX[3], SIX[4], SIX[5]];
    check(`${W} plan: a line dragged by its handle below the third stands there`, same(order, want), order.join(' | '));
    check(`${W} plan: the page did not scroll away under the finger on the handle`, (await port(page).evaluate((el) => el.scrollTop)) === scrolledBefore);
    await page.waitForTimeout(300);
    check(`${W} plan: and the order is stored`, same((await storedPlans(page))[0].lines, ids(want)), (await storedPlans(page))[0].lines.join(' | '));
    // Back up, by the keys of the handle (contract §13).
    const handle = page.getByRole('button', { name: `${SIX[0]} verschieben` });
    await handle.focus();
    await page.keyboard.press('ArrowUp');
    await page.waitForTimeout(250);
    await page.getByRole('button', { name: `${SIX[0]} verschieben` }).focus();
    await page.keyboard.press('ArrowUp');
    await page.waitForTimeout(400);
    check(`${W} plan: the arrow keys on the handle move the line back`, same(await lineNames(page), SIX) && same((await storedPlans(page))[0].lines, IDS), (await lineNames(page)).join(' | '));
    // Down twice and up twice without touching the handle again: the handle
    // keeps the focus while its row moves — the second key has to find it.
    await page.getByRole('button', { name: `${SIX[0]} verschieben` }).focus();
    await page.keyboard.press('ArrowDown');
    await page.waitForTimeout(250);
    await page.keyboard.press('ArrowDown');
    await page.waitForTimeout(400);
    const focusedDown = await page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.tagName ?? '');
    check(`${W} plan: ArrowDown twice moves the line two places, and its handle keeps the focus`, same(await lineNames(page), [SIX[1], SIX[2], SIX[0], SIX[3], SIX[4], SIX[5]]) && focusedDown === `${SIX[0]} verschieben`, `${(await lineNames(page)).join(' | ')} — focus: ${focusedDown}`);
    await page.keyboard.press('ArrowUp');
    await page.waitForTimeout(250);
    await page.keyboard.press('ArrowUp');
    await page.waitForTimeout(400);
    check(`${W} plan: and ArrowUp twice brings it back, stored`, same(await lineNames(page), SIX) && same((await storedPlans(page))[0].lines, IDS), (await lineNames(page)).join(' | '));
  }

  /* ── The handle's sheet: the second way ───────────────────────────── */
  {
    const before = await hash(page);
    await page.getByRole('button', { name: `${SIX[1]} verschieben` }).click();
    await page.getByRole('button', { name: 'Nach unten', exact: true }).waitFor({ state: 'visible' });
    check(`${W} row sheet: a tap on the handle offers the three steps as buttons, under the exercise's name`,
      (await page.getByRole('button', { name: 'Nach oben', exact: true }).count()) === 1 && (await page.getByRole('button', { name: 'Entfernen', exact: true }).count()) === 1
        && ((await page.locator('[role="dialog"] .sheet__title').last().textContent()) ?? '').trim() === SIX[1]);
    check(`${W} row sheet: the address is still the plan's`, (await hash(page)) === before, await hash(page));
    await measure(page, width, 'the row sheet', { down: false });
    await page.goBack();
    await page.waitForTimeout(450);
    check(`${W} row sheet: Back closes it, and the plan stands where it stood`, (await dialogs(page)) === 0 && (await hash(page)) === before && same(await lineNames(page), SIX), await hash(page));
    // A thumb that taps rolls a few points (D241): six of them on the
    // handle are still a tap — the steps open, and nothing was moved.
    const grip = await centre(page.getByRole('button', { name: `${SIX[1]} verschieben` }));
    await finger(grip.x, grip.y - 3, grip.x + 1, grip.y + 3, { steps: 3, every: 12, hold: 30 });
    const opened = await page.getByRole('button', { name: 'Nach unten', exact: true }).count();
    check(`${W} row sheet: a tap that rolls six points on the handle is a tap, not a drag`, opened === 1 && same(await lineNames(page), SIX), `steps offered ${opened} — ${(await lineNames(page)).join(' | ')}`);
    if (opened === 1) {
      await page.goBack();
      await page.waitForTimeout(450);
    }
  }

  /* ── Swiping a line away, and back ─────────────────────────────────── */
  {
    const row = await centre(page.locator('.plan-line').nth(3));
    // Up and down is the page's: a finger that moves along the list takes nothing away.
    await finger(row.x, row.y, row.x + 4, row.y - 60);
    check(`${W} plan: a finger that moves up over a line removes nothing`, (await page.locator('.plan-line').count()) === 6);
    await port(page).evaluate((el) => el.scrollTo(0, 0));
    await page.waitForTimeout(200);
    const again = await centre(page.locator('.plan-line').nth(3));
    await finger(again.box.x + again.box.width - 30, again.y, again.box.x + 20, again.y + 2);
    const after = await lineNames(page);
    check(`${W} plan: a swipe to the left takes the line away`, after.length === 5 && !after.includes(SIX[3]), after.join(' | '));
    check(`${W} plan: and says so with «Rückgängig»`, (await toastText(page)).includes(SIX[3]) && (await undo(page).count()) === 1, await toastText(page));
    check(`${W} plan: the removal is stored`, (await storedPlans(page))[0].lines.length === 5);
    await undo(page).click();
    await page.waitForTimeout(500);
    check(`${W} plan: «Rückgängig» puts it back in its place`, same(await lineNames(page), SIX) && same((await storedPlans(page))[0].lines, IDS), (await lineNames(page)).join(' | '));
    // A short swipe is no removal.
    const short = await centre(page.locator('.plan-line').nth(1));
    await finger(short.x + 40, short.y, short.x, short.y);
    check(`${W} plan: a short swipe lets the line fall back`, (await page.locator('.plan-line').count()) === 6
      && (await page.locator('.plan-line').nth(1).evaluate((el) => getComputedStyle(el).transform)) === 'none');
  }

  /* ── Back walks: the plan, Pläne, Home ─────────────────────────────── */
  await page.goBack();
  await page.locator(PLAN_CARD).first().waitFor({ state: 'visible' });
  check(`${W}: Back leads from the plan to Pläne`, (await hash(page)) === '#/plans' && same(await cardNames(page), ['Push A']), await hash(page));
  const card = page.locator(PLAN_CARD).first();
  const said = {
    meta: ((await card.locator('.plan-card__meta').textContent()) ?? '').trim(),
    groups: (await card.locator('.plan-card__group').allTextContents()).map((text) => text.trim()),
    buttons: await card.getByRole('button').count(),
    start: await card.getByRole('button', { name: 'Push A starten' }).count(),
  };
  check(`${W} Pläne: the card says its exercises and its groups, each by name, opens and starts, and has no third button`,
    said.meta === '6 Übungen · noch nie gestartet' && same(said.groups, ['Brust', 'Schultern', 'Trizeps']) && said.buttons === 2 && said.start === 1, JSON.stringify(said));
  await measure(page, width, 'Pläne');

  // Duplicated on the plan's own screen; then the copy is swiped away and comes back.
  await card.locator('.plan-card__main').click();
  await page.locator('.plan-place').waitFor({ state: 'visible' });
  await page.getByRole('button', { name: 'Plan duplizieren' }).scrollIntoViewIfNeeded();
  await page.getByRole('button', { name: 'Plan duplizieren' }).click();
  await page.locator('.toast').waitFor({ state: 'visible' });
  await page.goBack();
  await page.locator(PLAN_CARD).nth(1).waitFor({ state: 'visible' });
  check(`${W} Pläne: a plan is duplicated under a name that says so`, same(await cardNames(page), ['Push A', 'Push A (Kopie)']), (await cardNames(page)).join(' | '));
  await page.waitForTimeout(3200); // the toast of the copy has gone
  {
    const copy = await centre(page.locator(PLAN_CARD).nth(1).locator('.plan-card__main'));
    await finger(copy.box.x + copy.box.width - 10, copy.y, copy.box.x - 60 < 4 ? 4 : copy.box.x - 60, copy.y + 2);
    check(`${W} Pläne: a card swiped to the left is deleted`, same(await cardNames(page), ['Push A']) && (await storedPlans(page)).length === 1, (await cardNames(page)).join(' | '));
    check(`${W} Pläne: with «Rückgängig»`, /Push A \(Kopie\)/.test(await toastText(page)) && (await undo(page).count()) === 1, await toastText(page));
    await undo(page).click();
    await page.locator(PLAN_CARD).nth(1).waitFor({ state: 'visible' });
    const back = await storedPlans(page);
    check(`${W} Pläne: «Rückgängig» brings the same plan back, with its lines`, same(await cardNames(page), ['Push A', 'Push A (Kopie)']) && back.length === 2 && back.every((plan) => plan.lines.length === 6));
    // Without a gesture: the Delete key on the card.
    await page.locator(PLAN_CARD).nth(1).locator('.plan-card__main').focus();
    await page.keyboard.press('Delete');
    await page.waitForTimeout(500);
    check(`${W} Pläne: the Delete key on a card does the same`, same(await cardNames(page), ['Push A']) && (await undo(page).count()) === 1);
    await page.waitForTimeout(300);
  }
  await page.goBack();
  await page.locator('.dock__start').waitFor({ state: 'visible' });
  check(`${W}: Back leads from Pläne to Home`, ['#/', ''].includes(await hash(page)), await hash(page));

  /* ── The choice of a plan (mockup 02) ──────────────────────────────── */
  await page.waitForTimeout(2600);
  await page.locator('.dock__start').click();
  await page.locator('.plan-choice').first().waitFor({ state: 'visible' });
  const offered = await page.locator('.plan-choice').evaluateAll((list) => list.map((row) => row.querySelector('.plan-choice__name')?.textContent.trim() ?? ''));
  check(`${W} choice: the plan, the Sixpack workout and «Freies Training», nothing else — no template, no «Pläne verwalten»`, same(offered, ['Push A', 'Sixpack-Workout', 'Freies Training'])
    && (await page.locator('.sheet').getByText(/verwalten|Vorlage/i).count()) === 0, offered.join(' | '));
  check(`${W} choice: one plan alone is not «Als Nächstes dran»`, (await page.locator('.plan-choice__due').count()) === 0);
  check(`${W} choice: nothing was written by opening it`, (await storedSessions(page)).length === 0);
  await measure(page, width, 'the choice of a plan', { down: false });
  await page.goBack();
  await page.waitForTimeout(450);
  check(`${W} choice: Back closes it, and no workout opened behind it`, (await dialogs(page)) === 0 && (await page.locator('.workout').count()) === 0);
  await page.locator('.dock__start').click();
  await page.locator('.plan-choice').first().waitFor({ state: 'visible' });
  await page.locator('.plan-choice', { hasText: 'Push A' }).click();
  await page.locator('.workout').waitFor({ state: 'visible' });
  await page.locator('.workout-stage__name', { hasText: 'Bankdrücken' }).waitFor({ state: 'visible' });
  const nextNames = async () => (await page.locator('.workout-list[aria-label="Als Nächstes"] .workout-row__name').allTextContents()).map((name) => name.trim());
  check(`${W} choice: the plan opens as a workout on its first exercise, the rest under «Als Nächstes»`, same(await nextNames(), SIX.slice(1)), (await nextNames()).join(' | '));

  /* ── Sorting and swiping in the running workout (K9) ───────────────── */
  {
    const heading = ((await page.locator('.workout-list .place__label').first().textContent()) ?? '').trim();
    check(`${W} workout: «Als Nächstes» says that it is sorted by dragging`, heading === 'Als Nächstes · ziehen zum Umsortieren', heading);
    await page.locator('.workout-list').first().scrollIntoViewIfNeeded();
    await page.waitForTimeout(200);
    const rows = page.locator('.workout-list[aria-label="Als Nächstes"] .workout-item');
    await rows.nth(0).evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await page.waitForTimeout(250);
    const from = await centre(rows.nth(0).locator('[data-handle]'));
    const to = await centre(rows.nth(1));
    await finger(from.x, from.y, from.x, to.y + 8);
    const want = [SIX[2], SIX[1], SIX[3], SIX[4], SIX[5]];
    check(`${W} workout: a row dragged by its handle stands in its new place`, same(await nextNames(), want), (await nextNames()).join(' | '));
    check(`${W} workout: the exercise on the stage is the one it was`, ((await page.locator('.workout-stage__name').first().textContent()) ?? '').trim() === 'Bankdrücken');
    // Into the middle of the screen first: at 320 the last row lies under the bar at the foot.
    await rows.nth(4).evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await page.waitForTimeout(250);
    const row = await centre(rows.nth(4));
    await finger(row.box.x + row.box.width - 24, row.y, row.box.x + 16, row.y + 2);
    check(`${W} workout: a swipe to the left takes an exercise away, with «Rückgängig»`, (await nextNames()).length === 4 && (await toastText(page)).includes(SIX[5]) && (await undo(page).count()) === 1,
      `${(await nextNames()).join(' | ')} — ${await toastText(page)}`);
    await undo(page).click();
    await page.waitForTimeout(500);
    check(`${W} workout: «Rückgängig» puts it back in its place`, same(await nextNames(), want), (await nextNames()).join(' | '));
    await measure(page, width, 'the workout with its lists');

    // The first set makes the session: it carries the order of the day, and the plan keeps its own.
    await page.locator('[data-scroll-port]').last().evaluate((el) => el.scrollTo(0, 0));
    await page.getByRole('button', { name: 'Satz 1 von Bankdrücken bestätigen' }).waitFor({ state: 'visible' });
    await typeSet(page, ['60', '8']);
    await page.locator('.workout-set--done').first().waitFor({ state: 'visible' });
    await page.waitForTimeout(400);
    const sessions = await storedSessions(page);
    const plan = (await storedPlans(page))[0];
    check(`${W} workout: the session stores the order of the day in its own lines`, sessions.length === 1 && sessions[0].planId === plan.id
      && same(sessions[0].lines, ids([SIX[0], ...want])) && same(plan.lines, IDS), JSON.stringify(sessions));
    // Sorted again once it is a session: stored at once.
    const linesBefore = (await storedSessions(page))[0].lines;
    await page.locator('.workout').getByRole('button', { name: `${SIX[1]} verschieben` }).click();
    const up = page.getByRole('button', { name: 'Nach oben', exact: true });
    await up.waitFor({ state: 'visible', timeout: 4000 }).catch(() => undefined);
    if ((await up.count()) === 0) {
      console.log(`  the row's sheet reads: ${await page.locator('[role="dialog"]').evaluateAll((list) => list.map((item) => item.innerText.slice(0, 140).replace(/\n/g, ' / ')).join(' ‖ '))}`);
      console.log(`  «Als Nächstes» reads: ${(await nextNames()).join(' | ')}`);
    } else await up.click();
    await page.waitForTimeout(600);
    const linesAfter = (await storedSessions(page))[0].lines;
    check(`${W} workout: «Nach oben» in the row's sheet moves the exercise, and the session follows`, same(await nextNames(), [SIX[1], SIX[2], SIX[3], SIX[4], SIX[5]])
      && !same(linesBefore, linesAfter) && linesAfter[1] === linesBefore[2], `${linesBefore.join(',')} → ${linesAfter.join(',')}`);
    check(`${W} workout: the plan itself was never touched`, same((await storedPlans(page))[0].lines, IDS));
  }
  await page.locator('.workout .stage-button').first().click();
  await page.locator('.workout').waitFor({ state: 'detached' });

  /* ── A start of a plan continues the workout that runs (D250) ─────── */
  await page.locator('.dock').getByRole('button', { name: 'Pläne' }).click();
  await page.locator(PLAN_CARD).first().waitFor({ state: 'visible' });
  const meta = ((await page.locator('.plan-card__meta').first().textContent()) ?? '').trim();
  check(`${W} Pläne: the card says when the plan was last started, read from the workouts`, meta === '6 Übungen · zuletzt heute', meta);
  await page.getByRole('button', { name: 'Push A starten' }).click();
  await page.locator('.workout').waitFor({ state: 'visible' });
  await page.waitForFunction(() => !document.querySelector('.workout__scroll[aria-busy="true"]'), null, { timeout: 8000 }).catch(() => undefined);
  await page.locator('.workout-set--done').first().waitFor({ state: 'visible', timeout: 5000 }).catch(() => undefined);
  await page.locator('.toast').waitFor({ state: 'visible', timeout: 5000 }).catch(() => undefined);
  await page.waitForTimeout(300);
  check(`${W} Pläne: started again while one runs, the plan's card continues the workout that runs — its set in it, saying so, and no second session stored`, (await page.locator('.workout-set--done').count()) === 1
    && (await toastText(page)) === 'Heute läuft schon ein Training. Es geht dort weiter.' && (await storedSessions(page)).length === 1, `${await page.locator('.workout-set--done').count()} done — «${await toastText(page)}» — ${(await storedSessions(page)).length} sessions`);
  await page.locator('.workout .stage-button').first().click();
  await page.locator('.workout').waitFor({ state: 'detached' });
  await page.locator('.toast').waitFor({ state: 'detached', timeout: 8000 }).catch(() => undefined);
  // The one that runs is still Home's to continue: the dock's word and its tap read one function.
  // Home stands anew after Back and reads what is stored first: its word is read once it has.
  await page.goBack();
  await page.locator('.dock__start').waitFor({ state: 'visible' });
  await page.waitForFunction(() => document.querySelector('.dock__start')?.textContent.trim() === 'Training fortsetzen', null, { timeout: 8000 }).catch(() => undefined);
  const word = ((await page.locator('.dock__start').textContent()) ?? '').trim();
  check(`${W} Home: the dock still continues the workout that runs`, word === 'Training fortsetzen', word);
  await page.locator('.dock__start').click();
  await page.locator('.workout').waitFor({ state: 'visible' });
  await page.waitForFunction(() => !document.querySelector('.workout__scroll[aria-busy="true"]'), null, { timeout: 8000 }).catch(() => undefined);
  await page.locator('.workout-set--done').first().waitFor({ state: 'visible', timeout: 5000 }).catch(() => undefined);
  await page.waitForTimeout(500);
  check(`${W} Home: «Training fortsetzen» opens it, with its set, and asks nothing`, (await page.locator('.workout-set--done').count()) === 1 && (await dialogs(page)) === 0,
    `${await page.locator('.workout-set--done').count()} done, ${await dialogs(page)} dialogs — ${((await page.locator('.workout-stage__progress').textContent().catch(() => '')) ?? '').trim()}`);
  await page.locator('.workout-end').click();
  await page.locator('.workout--done').waitFor({ state: 'visible' });
  await page.getByRole('button', { name: 'Fertig', exact: true }).click();
  await page.locator('.workout').waitFor({ state: 'detached' });
  await page.locator('.toast').waitFor({ state: 'detached', timeout: 8000 }).catch(() => undefined);
  // Ended: the plan's card begins another, and its first set makes a session of its own.
  await page.locator('.dock').getByRole('button', { name: 'Pläne' }).click();
  await page.locator(PLAN_CARD).first().waitFor({ state: 'visible' });
  await page.getByRole('button', { name: 'Push A starten' }).click();
  await page.locator('.workout').waitFor({ state: 'visible' });
  await page.waitForTimeout(500);
  check(`${W} Pläne: started after the workout was ended, it begins another — the ended one stays as it is, and nothing says «geht weiter»`, (await page.locator('.workout-set--done').count()) === 0
    && (await toastText(page)) === '' && (await storedSessions(page)).length === 1 && (await storedSessions(page))[0].finished === true, `${await toastText(page)} — finished ${(await storedSessions(page)).map((session) => session.finished).join(',')}`);
  await typeSet(page, ['62,5', '8']);
  {
    const sessions = await storedSessions(page);
    const plan = (await storedPlans(page))[0];
    check(`${W} Pläne: its first set makes a second workout of the plan on the same day, beside the ended one`, sessions.length === 2 && sessions.every((session) => session.planId === plan.id)
      && sessions.filter((session) => session.finished).length === 1, JSON.stringify(sessions));
  }
  await page.locator('.workout .stage-button').first().click();
  await page.locator('.workout').waitFor({ state: 'detached' });

  /* ── A plan is deleted from its own screen, and comes back ─────────── */
  await page.locator('.plan-card__main').first().click();
  await page.locator('.plan-place').waitFor({ state: 'visible' });

  // Beneath a workout started from the plan, the plan's name takes no
  // keyboard (D244): the arrows of a phone's keyboard walked from the
  // workout's first field into it, and what was typed there was stored.
  await page.locator('.toast').waitFor({ state: 'detached', timeout: 8000 }).catch(() => undefined);
  check(`${W} plan: its name takes the keyboard while nothing lies on it`, (await page.getByLabel('Name des Plans').evaluate((el) => { el.focus(); const took = document.activeElement === el; el.blur(); return took; })) && (await inertLeft(page)).length === 0);
  await page.locator('.plan-place').getByRole('button', { name: 'Starten', exact: true }).click();
  await page.locator('.workout').waitFor({ state: 'visible' });
  await page.waitForTimeout(400);
  {
    const under = await beneath(page, '.workout');
    check(`${W} plan: beneath the workout started from it, its name and its rows take no keyboard`, under.layer && under.fields > 0 && under.reachable.length === 0 && !under.took, JSON.stringify(under));
    const strayed = await tabsOutside(page, '.workout', 30);
    check(`${W} plan: the Tab key stays in the workout`, strayed.length === 0, strayed.join(' | '));
    const name = (await storedPlans(page))[0].name;
    check(`${W} plan: and its name is what it was`, name === 'Push A', name);
  }
  await page.locator('.workout .stage-button').first().click();
  await page.locator('.workout').waitFor({ state: 'detached' });
  check(`${W} plan: the workout gone, nothing is inert and the name takes the keyboard again`, (await inertLeft(page)).length === 0
    && (await page.getByLabel('Name des Plans').evaluate((el) => { el.focus(); const took = document.activeElement === el; el.blur(); return took; })), (await inertLeft(page)).join(' | '));
  await page.locator('.toast').waitFor({ state: 'detached', timeout: 8000 }).catch(() => undefined);
  await page.getByRole('button', { name: 'Plan löschen' }).scrollIntoViewIfNeeded();
  await page.getByRole('button', { name: 'Plan löschen' }).click();
  await page.getByRole('button', { name: 'Ersten Plan erstellen' }).waitFor({ state: 'visible', timeout: 4000 }).catch(() => undefined);
  check(`${W} plan: «Plan löschen» deletes at once, leads back to Pläne and offers «Rückgängig»`, (await hash(page)) === '#/plans' && (await storedPlans(page)).length === 0
    && /Push A/.test(await toastText(page)) && (await undo(page).count()) === 1, `${await hash(page)} — ${await toastText(page)}`);
  // On a short display Undo can appear within 44px of Delete. A second
  // deliberate press follows the 350ms accidental double-tap guard (D276).
  await page.waitForTimeout(400);
  await undo(page).click();
  await page.locator(PLAN_CARD).first().waitFor({ state: 'visible', timeout: 4000 }).catch(() => undefined);
  const restored = await storedPlans(page);
  check(`${W} plan: «Rückgängig» brings it back as itself — the session still names it`, restored.length === 1 && restored[0].id === (await storedSessions(page))[0].planId && same(restored[0].lines, IDS), JSON.stringify(restored).slice(0, 160));

  check(`${W}: no page errors`, errors.length === 0, errors.join(' | '));
  await ctx.close();
}

/* ── A plan in the making keeps what was typed when Back leaves it ──── */
{
  const { ctx, page, errors } = await device(393);
  await page.locator('.dock').getByRole('button', { name: 'Pläne' }).click();
  await page.getByRole('button', { name: 'Neuer Plan', exact: true }).click();
  await leaveSearch(page);
  await page.getByLabel('Name des Plans').fill('Beine');
  await page.goBack();
  await page.locator(PLAN_CARD).nth(2).waitFor({ state: 'visible' });
  check('a plan in the making: left by Back, nothing is stored', (await storedPlans(page)).length === 3 && (await hash(page)) === '#/plans');
  await page.getByRole('button', { name: 'Neuer Plan', exact: true }).click();
  await leaveSearch(page);
  // The draft is put there by the screen's first effect, a frame after it stands.
  await page.waitForFunction(() => document.querySelector('.plan-name__field')?.value !== '', null, { timeout: 2000 }).catch(() => undefined);
  check('a plan in the making: opened again, the name typed before stands there', (await page.getByLabel('Name des Plans').inputValue()) === 'Beine', await page.getByLabel('Name des Plans').inputValue());
  // An address that names no plan leads to Pläne.
  await page.evaluate(() => { window.location.hash = '#/plans/plan_gibt_es_nicht'; });
  await page.waitForTimeout(900);
  check('an address that names no plan leads to Pläne', (await hash(page)) === '#/plans' && (await page.locator('.plans-place').count()) === 1, await hash(page));
  check('no page errors', errors.length === 0, errors.join(' | '));
  await ctx.close();
}

/* ── A plan of one's own without typing: its exercises name it ───────── */
{
  const { ctx, page, errors } = await device(393);
  await page.locator('.dock').getByRole('button', { name: 'Pläne' }).click();
  // The owner's measure of STOP 4, a plan of six exercises: eight taps from
  // Pläne — the button, six rows, «6 hinzufügen» — and no letter.
  await page.getByRole('button', { name: 'Neuer Plan', exact: true }).click();
  await pick(page, SIX);
  await page.getByRole('button', { name: '6 hinzufügen', exact: true }).click();
  await page.waitForFunction(() => /^#\/plans\/(?!new)/.test(window.location.hash), null, { timeout: 4000 }).catch(() => undefined);
  const address = await hash(page);
  const made = async () => (await storedPlans(page)).find((plan) => `#/plans/${plan.id}` === address);
  const first = await made();
  check('a plan without a name takes one from what it trains, and is stored with it', first?.name === 'Oberkörper' && same(first.lines, IDS)
    && (await page.getByLabel('Name des Plans').inputValue()) === 'Oberkörper', `${first?.name} — ${address}`);
  await page.getByLabel('Name des Plans').fill('Mein Dienstag');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(400);
  check('and the name is his to change', (await made())?.name === 'Mein Dienstag');
  check('no page errors', errors.length === 0, errors.join(' | '));
  await ctx.close();
}

/* ── The round: after Push comes Pull («Als Nächstes dran») ──────────── */
for (const width of WIDTHS.filter((w) => w === 320 || w === 393)) {
  const { ctx, page, errors } = await device(width);
  const choices = () => page.locator('.plan-choice').evaluateAll((list) => list.map((row) =>
    ['.plan-choice__due', '.plan-choice__name', '.plan-choice__meta'].map((part) => row.querySelector(part)?.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean).join(' | ')));
  const open = async () => {
    await page.locator('.dock__start').click();
    await page.locator('.plan-choice').nth(4).waitFor({ state: 'visible' });
  };
  await open();
  // A plan never started says what it trains, by name: a beginner chooses by that.
  check(`${width} the round: a new device offers its three plans in their order, each with what it trains, and none is due yet`,
    same((await choices()).slice(0, 3), ['Push | 7 Übungen · Brust, Schultern, Trizeps', 'Pull | 7 Übungen · Rücken, Schultern, Bizeps', 'Beine | 5 Übungen · Quadrizeps, Beinbeuger und Gesäss, Waden'])
      && (await page.locator('.plan-choice__dots .muscle-dot').count()) === 0, (await choices()).join(' ‖ '));
  await page.locator('.plan-choice[data-plan]').first().click();
  await page.locator('.workout-set--open').waitFor({ state: 'visible' });
  await typeSet(page, ['40', '10']);
  await page.locator('.workout-set--done').first().waitFor({ state: 'visible' });
  await page.getByRole('button', { name: 'Training beenden', exact: true }).click();
  await page.locator('.workout--done').waitFor({ state: 'visible' });
  await page.getByRole('button', { name: 'Fertig', exact: true }).click();
  await page.locator('.workout').waitFor({ state: 'detached' });
  // The dock's button lies where «Fertig» lay: within a moment the two are one tap (D276).
  await page.waitForTimeout(400);
  await open();
  check(`${width} the round: Push done, Pull stands first and says «Als Nächstes dran» — it alone`,
    same((await choices()).slice(0, 3), ['Als Nächstes dran | Pull | 7 Übungen · Rücken, Schultern, Bizeps', 'Push | 7 Übungen · zuletzt heute', 'Beine | 5 Übungen · Quadrizeps, Beinbeuger und Gesäss, Waden'])
      && (await page.locator('.plan-choice__due').count()) === 1, (await choices()).join(' ‖ '));
  await measure(page, width, 'the choice with a plan that is due', { down: false });
  check(`${width} the round: no page errors`, errors.length === 0, errors.join(' | '));
  await ctx.close();
}

await browser.close();
process.exit(summary() ? 0 : 1);
