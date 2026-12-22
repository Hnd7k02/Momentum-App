import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { CHROMIUM, DB, URL_APP, bodyAtRest, check, clipped, closeExercise, closeGroupSheet, dumpDatabase, onboard, openGroupSheet, openMuscles, openSheetExercise, seedGym, settle, smallTargets, summary, textContrast, typeSet, typeInto, confirmSet, beneath, inertLeft, tabsOutside, chooseFree, leaveSearch, openSearch, withoutPlans } from './lib.mjs';

/**
 * The workout (WP4 block 3a): one exercise on a stage, rows that start
 * empty with last time grey in them, and only what is typed is stored (D251).
 *
 * It replaces the suites of the workout of WP3 (`wp3/phase4.mjs`,
 * `wp3/wp3-stage1.mjs`, `wp3/wp3-stage2.mjs`, `wp3/wp3-stage5b.mjs`), whose
 * screen got its new form here. What it holds:
 *
 * - **A workout that is only opened writes nothing** (D128): not the free
 *   one, not the planned one, not a picked exercise and not a typed row —
 *   the session comes with the first confirmed set, a planned one with its
 *   plan's lines.
 * - **It lies over Home, and Home stays where it is**: the same element,
 *   the same graphics context, the body held and drawing nothing while the
 *   workout is used; the address does not change, and Back closes it like
 *   any layer — the picker first where one stands.
 * - **A row starts empty, and last time stands grey in it** (D251): the
 *   set of the last workout at this place, in the row's unit, as the
 *   fields' placeholders; without one, the set before it in this workout;
 *   without either, nothing grey. A grey number is never read: a check
 *   tapped on an empty or half-empty row stores nothing and says what is
 *   missing. The grey words are measured at their pixels like any text. A
 *   tap into a field marks nothing: the caret stands after the number.
 * - **A pill fills the row by one tap and stores nothing**: «Wie zuletzt» —
 *   «Wie Satz 1» where the set before stands grey —, «+1 Wdh.», «+2,5 kg».
 *   The check stores it, to the gram; a finger elsewhere does not, and the
 *   first tap on a button that leads away from such a row is held once and
 *   says that the set still waits for its check.
 * - **A set confirms itself when it was typed** (D237, D251): every field
 *   it needs typed, and the row left — «Fertig» on the keyboard, a finger
 *   elsewhere — it is stored once, as if its check had been tapped, and
 *   the next row stands; from the weight to the reps of the same row
 *   nothing is stored yet; a row with nothing typed, or typed and emptied
 *   again, waits and says nothing; one left half-typed says what is
 *   missing, writes nothing, and the tap that left it goes no further —
 *   «Beenden» closes nothing — once: the next tap, with nothing typed
 *   since, goes through, though the focus stayed in the field, and typing
 *   holds the next one again; a finger on the check after typing is one
 *   set, not two; «Beenden» after typing stores the set first; and a click
 *   that took no focus out of the field — sent by script here, by a screen
 *   reader's double tap elsewhere — leaves the row all the same (D241).
 * - **The head, the lists and the bar say one thing**: an exercise is
 *   untouched, begun or done. «Als Nächstes» holds the ones with sets to
 *   come, wherever they stand in the plan, «Erledigt» the finished ones,
 *   the head counts them, and the bar says what comes next — «Weiter:
 *   Latzug», then «Training beenden». An exercise without a last time is
 *   set up for three sets and is done with its first once it is left.
 * - **Another exercise in the place of one** — «Übung tauschen»: in this
 *   workout only, in the same place, with one undo; one that has sets
 *   keeps them and stays.
 * - **«Zuletzt» opens how the exercise has gone**, as a layer over the
 *   workout, and Back leads to the row. While the workout stands the
 *   display stays on.
 * - **Taking a set away is undone exactly** (D131): the same row, the same
 *   id, the same place.
 * - **kg and lb at the set** (K7): what was typed in pounds stands as it
 *   was typed and is stored with its unit; the exercise keeps the unit of
 *   its last set, over a reload; a set of the earlier unit keeps its own.
 * - **The three kinds** (K8): an added weight, an assistance and a time —
 *   three sets of each, as the owner enters them at STOP 3a.
 * - **Back keeps what was typed, the screen's own button does not**, and
 *   both leave the workout running: Home says «Training fortsetzen» until
 *   «Beenden», and «Training starten» after it.
 * - **A record, live** (block 3b, contract §10): the first day of an
 *   exercise sets the mark and reports none; from the second a set that
 *   beats the record carries «Rekord» with what it is more, its row pulses
 *   once and the muscle is lit in the window — a picture, no second 3D
 *   body; a set that only beats last time carries a quiet note. Nothing of
 *   it is stored.
 * - **A set far above the rest is asked about** (K6, O3): nothing is
 *   stored until the answer — «Korrigieren» keeps the row, «… stimmt»
 *   stores it.
 * - **The closing** (contract §10): «Beenden» with something stored says
 *   what was done — duration, sets, every exercise against its last time
 *   (D269), the week against its target —
 *   and a free workout can be saved as a plan; «Fertig» closes, and Back
 *   leads into the workout again.
 * - **A saved workout stands in chart and body at once** (the suite
 *   `wp3/today-in-charts.mjs` of block 9, for the app as it is now): Home's
 *   row, the body's tone, the group's sheet and the exercise detail all
 *   read today's sets without a reload, and no earlier day reads
 *   differently.
 * - **The open row stays in sight** on a short phone, set after set, with
 *   its pills and clear of the bar, and the check of a half-typed row puts
 *   the caret where something is missing.
 * - A free workout keeps the order of the day (question 16, D245): the
 *   session names its exercises with a set in the page's order, a reload
 *   opens in it, and the closing's plan follows it.
 * - At 320, 360, 393 and 430 nothing is cut off, every control is a target
 *   of 44px and every text reaches 4.5:1 at its pixels, down the page —
 *   the record row, the question and the closing among them.
 *
 * Two fixed days a week apart: the first is trained on, the second shows
 * it grey. Every set is typed, through `typeSet` of `lib.mjs` where no
 * field is named. `SHOTS=<dir>` keeps a picture of every state measured.
 */
const WIDTHS = (process.env.WIDTHS ?? '320,360,393,430').split(',').map(Number);
const HEIGHT = { 320: 693, 360: 780, 393: 852, 430: 932 };
const FIRST = '2026-11-10';
const TODAY = '2026-11-17';
const BODY = 4.5;
const LARGE = 3;
const OUT = process.env.SHOTS ?? '';
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
if (OUT) mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ executablePath: CHROMIUM });

/** The Zurich noon of a day, as an instant. */
function noon(day) {
  for (const offset of ['+01:00', '+02:00']) {
    const instant = new Date(`${day}T12:00:00${offset}`);
    if (Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Zurich', hour: '2-digit', hourCycle: 'h23' }).format(instant)) === 12) return instant;
  }
  throw new Error(`no noon on ${day}`);
}

/** What the page draws in 3D, counted before any script runs: contexts made and lost, and draw calls to a canvas in the document. */
const PROBE = () => {
  window.__probe = { contexts: 0, lost: 0, draws: 0 };
  const getContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
    const context = getContext.call(this, type, ...rest);
    if (context && /webgl/.test(String(type)) && !this.__counted && this.isConnected) {
      this.__counted = true;
      window.__probe.contexts += 1;
      this.addEventListener('webglcontextlost', () => { window.__probe.lost += 1; });
    }
    return context;
  };
  if (window.WebGL2RenderingContext) {
    const draw = WebGL2RenderingContext.prototype.drawElements;
    WebGL2RenderingContext.prototype.drawElements = function (...args) {
      if (this.canvas && this.canvas.isConnected) window.__probe.draws += 1;
      return draw.apply(this, args);
    };
  }
  // The display's lock: how often it was asked for, and how many are held.
  window.__locks = { asked: 0, held: 0 };
  if (window.WakeLock) {
    const request = WakeLock.prototype.request;
    WakeLock.prototype.request = async function (...args) {
      window.__locks.asked += 1;
      const lock = await request.apply(this, args);
      window.__locks.held += 1;
      lock.addEventListener('release', () => { window.__locks.held -= 1; });
      return lock;
    };
  }
};

async function device(width, { day = TODAY, unit = 'kg' } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height: HEIGHT[width] ?? 852 }, deviceScaleFactor: 2, hasTouch: true, timezoneId: 'Europe/Zurich', locale: 'de-CH' });
  await ctx.addInitScript(PROBE);
  await ctx.clock.setSystemTime(noon(day));
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  await page.goto(URL_APP, { waitUntil: 'networkidle' });
  await page.waitForTimeout(300);
  await onboard(page, { target: 3, unit });
  await withoutPlans(page);
  await home(page);
  return { ctx, page, errors };
}

/** Waits until Home stands with its history read. */
async function home(page) {
  await page.locator('.home').waitFor({ state: 'visible' });
  await page.waitForFunction(() => !document.querySelector('.home__scroll[aria-busy]'), null, { timeout: 15000 }).catch(() => undefined);
  await settle(page);
}

const shot = async (page, width, name) => {
  if (!OUT) return;
  await settle(page);
  await page.screenshot({ path: `${OUT}/${width}-${name}.png` });
};

/** What is stored of training: sessions, and sets in the order they were made. */
async function stored(page) {
  const dump = await dumpDatabase(page, DB);
  const sets = [...dump.stores.gymSets].sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.order - b.order);
  return { sessions: dump.stores.gymSessions, sets, weights: dump.stores.weightEntries };
}
const of = (sets, exerciseId, date) => sets.filter((set) => set.exerciseId === exerciseId && (date === undefined || set.date === date));

const DOCK_START = '.dock__start';
const dock = (page) => page.locator(DOCK_START);
/** What the dock offers. Home reads again what is stored once a layer has gone: its word follows a moment later. */
async function dockSays(page, word) {
  await page.waitForFunction(([selector, wanted]) => document.querySelector(selector)?.textContent?.trim() === wanted, [DOCK_START, word], { timeout: 3000 }).catch(() => undefined);
  return (await dock(page).innerText()).trim();
}
const workout = (page) => page.locator('.workout');
const gone = (page) => workout(page).waitFor({ state: 'detached' });

/** Into the day's workout: the running one at once, otherwise «Freies Training», whose search stands by itself and is closed here. */
async function start(page) {
  await dock(page).click();
  const free = page.locator('.plan-chooser .plan-choice--free');
  await Promise.race([workout(page).waitFor({ state: 'visible' }), free.waitFor({ state: 'visible' })]);
  if ((await free.count()) > 0) { await chooseFree(page); await leaveSearch(page); }
  await workout(page).waitFor({ state: 'visible' });
  await page.waitForFunction(() => !document.querySelector('.workout__scroll[aria-busy="true"]'), null, { timeout: 8000 }).catch(() => undefined);
  await settle(page);
}

/** Picks an exercise by its exact name; picked, it is the one on the stage. */
async function pick(page, name) {
  await openSearch(page);
  await page.getByRole('textbox', { name: 'Suchen' }).fill(name);
  await page.waitForTimeout(250);
  await page.locator('.gym-picker__row').filter({ has: page.locator('.gym-picker__name', { hasText: new RegExp(`^${name}$`) }) }).click();
  // The search marks, and its button adds what is marked (block 4, question 30).
  await page.getByRole('button', { name: '1 hinzufügen', exact: true }).click();
  await page.locator('.workout-stage__name', { hasText: new RegExp(`^${name}$`) }).waitFor({ state: 'visible' });
  await settle(page);
}

/** The rows of the exercise on the stage, as they read. */
const rows = (page) =>
  page.locator('.workout-card .workout-set').evaluateAll((list) =>
    list.map((row) => ({
      state: row.classList.contains('workout-set--done') ? 'done' : 'open',
      number: row.querySelector('.workout-set__numberText')?.textContent.trim() ?? '',
      values: [...row.querySelectorAll('.workout-set__value')].map((input) => input.value),
      units: [...row.querySelectorAll('.workout-set__unit')].map((unit) => unit.textContent.trim()),
      sign: row.querySelector('.workout-set__sign')?.textContent.trim() ?? '',
      labels: [...row.querySelectorAll('.workout-set__value')].map((input) => input.getAttribute('aria-label')),
      grey: [...row.querySelectorAll('.workout-set__value')].map((input) => input.getAttribute('placeholder') ?? ''),
    })),
  );
const reads = (row) => (row ? `${row.sign}${row.values.map((value, at) => `${value} ${row.units[at] ?? ''}`.trim()).join(' × ')}` : 'no row');
/** What an open row shows grey — its placeholders, read as a set (D251). */
const greyReads = (row) => (row ? `${row.sign}${row.grey.map((value, at) => `${value} ${row.units[at] ?? ''}`.trim()).join(' × ')}` : 'no row');
/** Nothing typed in the row: every field is empty. */
const untyped = (row) => row !== null && row.values.every((value) => value === '');
/** The pills under the open row, as they read: they make the grey numbers the row's own by a tap. */
const pills = (page) => page.locator('.workout-pill').allInnerTexts().then((all) => all.map(plain));
const PILLS = ['Wie zuletzt', '+1 Wdh.', '+2,5 kg'];
/** The same where the set before stands grey, and not last time's. */
const pillsOfSet = (number) => [`Wie Satz ${number}`, '+1 Wdh.', '+2,5 kg'];
/** What an untouched row says that a pill could fill. */
const EMPTY = (name) => `Noch leer: «${name}» tippen oder Werte eintragen.`;
const done = async (page) => (await rows(page)).filter((row) => row.state === 'done');
const open = async (page) => (await rows(page)).find((row) => row.state === 'open') ?? null;
/** A text as it reads: a no-break space is a space. */
const plain = (text) => text.replace(/\s+/g, ' ').trim();
const hint = (page) => page.locator('.workout-card__hint').first().innerText().then(plain, () => '');
const missing = (page) => page.locator('.workout-card__missing').innerText().then(plain, () => '');
const field = (page, label) => page.getByLabel(label, { exact: true });

/** One tap on the open row's check, and the row it makes: the check of `lib.mjs`. */
const confirm = confirmSet;
/** The grey words of the open row, measured at their pixels like any text (D251). */
async function greyContrast(page) {
  await page.locator('.workout-set--open').scrollIntoViewIfNeeded();
  await settle(page, 1200);
  return (await textContrast(page)).filter((run) => run.placeholder === true);
}
/** One more row: the one that stands open by itself, or the one «Satz» asks for. */
async function another(page) {
  if ((await page.locator('.workout-set--open').count()) === 0) await page.locator('.workout-add').click();
  await page.locator('.workout-set--open').waitFor({ state: 'visible' });
}
/** What the page says beside the card: the head's count, its marks, the two lists and the bar. */
const outline = (page) =>
  page.evaluate(() => {
    const plain = (text) => (text ?? '').replace(/\s+/g, ' ').trim();
    const button = (selector) => document.querySelector(`.workout__bar ${selector}`);
    return {
      progress: plain(document.querySelector('.workout-stage__progress')?.textContent),
      done: [...document.querySelectorAll('.workout-stage__marks i')].map((mark) => mark.hasAttribute('data-on')),
      now: [...document.querySelectorAll('.workout-stage__marks i')].findIndex((mark) => mark.hasAttribute('data-now')),
      lists: [...document.querySelectorAll('.workout-list')].map((list) => ({
        label: list.getAttribute('aria-label'),
        rows: [...list.querySelectorAll('.workout-row')].map((row) => `${plain(row.querySelector('.workout-row__name')?.textContent)}: ${plain(row.querySelector('.workout-row__plan')?.textContent)}`),
      })),
      bar: [...document.querySelectorAll('.workout__bar button')].map((item) => plain(item.textContent) || item.getAttribute('aria-label')),
      weight: button('.workout-step')?.dataset.weight ?? null,
    };
  });

/** A finger on something, scrolled into sight first: the head is out of it beneath a long card. */
async function touch(page, locator) {
  await locator.scrollIntoViewIfNeeded();
  const box = await locator.boundingBox();
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
}
/** «Beenden» at the top. The bar has a button of the same name once every exercise has a set. */
const endButton = (page) => page.locator('.workout-end');
/** «Beenden» with something stored: the closing stands, and «Fertig» closes it. */
const closing = (page) => page.locator('.workout--done');
async function end(page, { tap = (target) => target.click() } = {}) {
  await tap(endButton(page));
  await closing(page).waitFor({ state: 'visible' });
  await page.waitForFunction(() => document.querySelector('.workout--done .workout__scroll')?.getAttribute('aria-busy') !== 'true', null, { timeout: 8000 }).catch(() => undefined);
}
async function leaveClosing(page) {
  await page.getByRole('button', { name: 'Fertig', exact: true }).click();
  await gone(page);
}

/** Every run of text of the workout, measured at the pixels screen by screen down its scroll port. */
async function contrastDown(page) {
  const port = page.locator('.workout [data-scroll-port]');
  const found = [];
  await port.evaluate((el) => el.scrollTo(0, 0));
  await page.waitForTimeout(150);
  for (let step = 0; step < 12; step += 1) {
    await settle(page, 1500);
    found.push(...(await textContrast(page)));
    const moved = await port.evaluate((el) => {
      const before = el.scrollTop;
      el.scrollTo(0, before + el.clientHeight * 0.7);
      return el.scrollTop !== before;
    });
    if (!moved) break;
    await page.waitForTimeout(150);
  }
  await port.evaluate((el) => el.scrollTo(0, 0));
  return found;
}

/** One state of the workout at one width: nothing cut off, targets of 44px, every text at its pixels. */
async function measureScreen(page, width, name) {
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check(`${width} ${name}: no wider than the screen`, wide <= 0, `${wide}px`);
  const inside = await page.evaluate(() => [...document.querySelectorAll('.workout-set, .workout-set__fields, .workout-stage__bar, .workout-stage__main, .workout-legend, .workout-card__head, .workout-card, .workout-pills, .workout__under, .workout-row, .workout__bar, .done-exercise, .done-exercise__set, .done-week__head, .done-stage__name, .done-metrics, .done-metric, .done-stage__most, .workout-ask__figure, .sheet__footer')]
    .filter((el) => el.scrollWidth > el.clientWidth).map((el) => `${el.className} ${el.scrollWidth} in ${el.clientWidth}`));
  check(`${width} ${name}: no row holds more than fits it`, inside.length === 0, inside.slice(0, 4).join(' | '));
  const cut = await clipped(page);
  check(`${width} ${name}: nothing cut sideways`, cut.length === 0, cut.slice(0, 6).join(' | '));
  const small = await smallTargets(page, { height: 44, width: 44 });
  check(`${width} ${name}: every control is a target of 44px`, small.length === 0, small.slice(0, 8).join(' | '));
  const text = await contrastDown(page);
  const weak = text.filter((run) => run.ratio < (run.large ? LARGE : BODY));
  check(`${width} ${name}: every text at 4.5:1 at its pixels (${text.length} runs, lowest ${Math.min(...text.map((run) => run.ratio)).toFixed(2)})`, text.length > 0 && weak.length === 0,
    weak.map((run) => `${run.className} "${run.text}" ${run.ratio}`).join(' | ').slice(0, 400));
}

/* ── A free workout: nothing before the first set, last time grey after it ─ */

{
  const { ctx, page, errors } = await device(393, { day: FIRST });

  // The body is there, so what lies beneath the workout is a real viewer.
  await page.locator('.home-stage canvas').waitFor({ state: 'visible', timeout: 20000 }).catch(() => undefined);
  await page.waitForFunction(() => !document.querySelector('.home-stage .body-stage__window'), null, { timeout: 20000 }).catch(() => undefined);
  await settle(page);
  const before = await page.evaluate(() => {
    document.querySelector('.home').__beneath = true;
    return { hash: location.hash, contexts: window.__probe.contexts };
  });
  check('Home draws its body before the workout opens', before.contexts === 1, `${before.contexts} graphics contexts`);
  check('the dock offers «Training starten»', (await dock(page).innerText()).trim() === 'Training starten', await dock(page).innerText());

  await start(page);
  const over = await page.evaluate(() => ({
    hash: location.hash,
    layer: history.state?.layer,
    home: document.querySelector('.home')?.__beneath === true,
    dialog: document.querySelector('.workout')?.getAttribute('role'),
    name: document.querySelector('.workout')?.getAttribute('aria-label'),
    focus: document.activeElement?.closest('.workout') !== null,
  }));
  check('the workout lies over Home, which stays mounted', over.home && over.dialog === 'dialog' && over.name === 'Freies Training', JSON.stringify(over));
  check('it is a layer, not a place: one entry over Home\'s in the history, and the same address', over.layer === 1 && over.hash === before.hash, `layer ${over.layer}, «${before.hash}» → «${over.hash}»`);
  check('the focus is in the workout', over.focus);
  const locks = await page.evaluate(() => window.__locks);
  check('while it stands the display stays on: one lock, asked for once', locks.asked === 1 && locks.held === 1, JSON.stringify(locks));
  check('an opened workout has written nothing', (await stored(page)).sessions.length === 0 && (await stored(page)).sets.length === 0);

  await bodyAtRest(page, { held: true });
  check('the body beneath is held', await page.evaluate(() => document.querySelector('.home .body-viewer')?.hasAttribute('data-held') === true));

  await pick(page, 'Bankdrücken');
  const stage = await page.evaluate(() => ({
    progress: (document.querySelector('.workout-stage__progress')?.textContent.trim() ?? '').replace(/\u00A0/g, ' '),
    legend: [...document.querySelectorAll('.workout-legend li')].map((item) => item.textContent.replace(/\s+/g, ' ').trim()),
    bars: [...document.querySelectorAll('.workout-shares i')].map((bar) => Math.round(bar.getBoundingClientRect().width)),
    window: document.querySelector('.workout-window')?.getAttribute('aria-label') ?? '',
    still: (() => { const still = document.querySelector('.workout-window img'); return still ? still.complete && still.naturalWidth > 0 : false; })(),
    canvases: document.querySelectorAll('.workout canvas').length,
  }));
  const shares = stage.legend.map((text) => Number(/(\d+) %$/.exec(text)?.[1] ?? NaN));
  // «0 von 1 erledigt» is held together by no-break spaces; the words are read as words.
  check('the stage names the workout and says how many exercises are done', stage.progress === 'Freies Training · 0 von 1 erledigt', stage.progress);
  check('the distribution is the catalogue\'s: its groups in words with their share in percent, summing to 100, and a bar as wide as each',
    stage.legend.length === 3 && shares.reduce((sum, share) => sum + share, 0) === 100 && /^Brust/.test(stage.legend[0])
      && stage.bars.length === 3 && stage.bars[0] > stage.bars[1] && stage.bars[1] >= stage.bars[2],
    `${stage.legend.join(' · ')} | bars ${stage.bars.join(', ')}px`);
  check('the window shows the body\'s still for the exercise\'s main group, and no second 3D body', stage.window === 'Ausschnitt des Körpers: Brust' && stage.still && stage.canvases === 0, JSON.stringify(stage));
  check('a picked exercise has written nothing', (await stored(page)).sessions.length === 0 && (await stored(page)).sets.length === 0);

  // An empty row says what is missing, and writes nothing.
  const empty = await open(page);
  check('a first row stands open and empty, with nothing grey and no pill, and says how it is filled', untyped(empty) && empty.grey.join('|') === '|' && (await pills(page)).length === 0 && (await hint(page)) === 'Trag die Werte ein. Mit «Fertig» oder dem Haken ist der Satz gespeichert.', `${reads(empty)} — «${greyReads(empty)}» — ${await hint(page)}`);
  check('its fields say what they are', JSON.stringify(empty?.labels) === JSON.stringify(['Gewicht in Kilogramm, Bankdrücken, Satz 1', 'Wiederholungen, Bankdrücken, Satz 1']), JSON.stringify(empty?.labels));
  await page.locator('.workout-set__confirm').click();
  await page.waitForTimeout(300);
  check('a tap on an empty row says what is missing and writes nothing', (await missing(page)) === 'Trag zuerst Gewicht und Wiederholungen ein.' && (await stored(page)).sets.length === 0, await missing(page));

  // While the workout is used, the body beneath draws nothing.
  await page.evaluate(() => { window.__probe.draws = 0; });
  await typeInto(field(page, 'Gewicht in Kilogramm, Bankdrücken, Satz 1'), '80');
  await typeInto(field(page, 'Wiederholungen, Bankdrücken, Satz 1'), '8');
  await page.locator('.workout [data-scroll-port]').evaluate((el) => { el.scrollTo(0, 120); });
  await page.waitForTimeout(500);
  await page.locator('.workout [data-scroll-port]').evaluate((el) => { el.scrollTo(0, 0); });
  await page.waitForTimeout(500);
  const drawn = await page.evaluate(() => window.__probe);
  check('typing and scrolling in the workout draws nothing of the body beneath', drawn.draws === 0 && drawn.contexts === 1 && drawn.lost === 0, JSON.stringify(drawn));
  check('a typed row has written nothing', (await stored(page)).sessions.length === 0 && (await stored(page)).sets.length === 0);

  await confirm(page);
  let now = await stored(page);
  const first = now.sets[0];
  check('typed and checked: the session and the set are stored', now.sessions.length === 1 && now.sessions[0].date === FIRST && now.sessions[0].finishedAt === null && now.sets.length === 1,
    `${now.sessions.length} sessions, ${now.sets.length} sets`);
  check('the set carries what was done, its unit, its distribution and how it was loaded', first?.weightGrams === 80000 && first.reps === 8 && first.weightUnit === 'kg' && first.loadType === 'external'
    && JSON.stringify(first.shares) === JSON.stringify([{ muscle: 'chest', share: 70 }, { muscle: 'triceps', share: 20 }, { muscle: 'shoulders', share: 10 }]) && first.seconds === undefined && first.warmUp === undefined, JSON.stringify(first));
  check('the row is done and reads load first («80 kg × 8 Wdh.»)', reads((await done(page))[0]) === '80 kg × 8 Wdh.', reads((await done(page))[0]));
  const hints = () => page.locator('.workout-card__hint').allInnerTexts().then((texts) => texts.map(plain));
  check('under the first set a hint says where the warm-up mark is', (await hints()).includes('Tippe auf die Satznummer, um einen Satz als Aufwärmsatz zu markieren.'), (await hints()).join(' | '));

  // Without a last time an exercise is set up for three sets. The set
  // before stands grey in an empty row (D251) — and a comma is the decimal mark.
  const added = await open(page);
  check('without a last time the next row stands by itself: empty, the set before grey in it, and pills that name it', untyped(added) && greyReads(added) === '80 kg × 8 Wdh.' && same(await pills(page), pillsOfSet(1)) && (await page.locator('.workout-add').count()) === 0, `${reads(added)} — «${greyReads(added)}» — ${(await pills(page)).join(' | ')}`);
  const grey = await greyContrast(page);
  check(`the grey numbers reach 4.5:1 at their pixels (${grey.length} runs, lowest ${grey.length ? Math.min(...grey.map((run) => run.ratio)).toFixed(2) : '–'})`, grey.length >= 2 && grey.every((run) => run.ratio >= BODY), grey.map((run) => `${run.className} "${run.text}" ${run.ratio} on ${run.bg}`).join(' | '));
  await page.locator('.workout-set__confirm').click();
  await page.waitForTimeout(300);
  check('a tap on the check of an untyped row stores nothing — a grey number is never read — and names the pill that would fill it', (await missing(page)) === EMPTY('Wie Satz 1') && (await stored(page)).sets.length === 1 && (await done(page)).length === 1, `${await missing(page)} — ${(await stored(page)).sets.length} sets`);
  await typeSet(page, ['82,5', '8']);
  now = await stored(page);
  check('a load typed with a comma is stored to the gram and shown with a comma', now.sets[1]?.weightGrams === 82500 && now.sets[1].reps === 8 && reads((await done(page))[1]) === '82,5 kg × 8 Wdh.', `${now.sets[1]?.weightGrams} g — ${reads((await done(page))[1])}`);
  check('after two sets a third row stands by itself', untyped(await open(page)) && same(await pills(page), pillsOfSet(2)), `${greyReads(await open(page))} — ${(await pills(page)).join(' | ')}`);
  await shot(page, 393, 'workout-first-day');

  // The check of a done row takes the set away; «Rückgängig» puts it back.
  const second = now.sets[1];
  await page.getByRole('button', { name: 'Satz 2 von Bankdrücken entfernen', exact: true }).click();
  await page.waitForFunction(() => document.querySelectorAll('.workout-card .workout-set--done').length === 1, null, { timeout: 5000 }).catch(() => undefined);
  check('the check of a done row takes the set away', (await stored(page)).sets.length === 1 && (await done(page)).length === 1);
  await page.locator('.toast__action', { hasText: 'Rückgängig' }).click();
  await page.waitForFunction(() => document.querySelectorAll('.workout-card .workout-set--done').length === 2, null, { timeout: 5000 }).catch(() => undefined);
  now = await stored(page);
  check('«Rückgängig» puts back the same set in the same place', JSON.stringify(now.sets[1]) === JSON.stringify(second) && reads((await done(page))[1]) === '82,5 kg × 8 Wdh.', JSON.stringify(now.sets[1]));

  // A warm-up is marked on the set's number.
  const mark = page.getByRole('button', { name: 'Aufwärmsatz: Satz 1 von Bankdrücken', exact: true });
  await mark.click();
  await page.waitForFunction(() => document.querySelector('.workout-set--done')?.hasAttribute('data-warm-up'), null, { timeout: 5000 }).catch(() => undefined);
  check('the number of a set marks it as a warm-up', (await mark.getAttribute('aria-pressed')) === 'true' && (await mark.innerText()).trim() === 'A' && (await stored(page)).sets[0].warmUp === true);
  check('and the hint has gone, for good', !(await hints()).some((text) => /Satznummer/.test(text)) && (await dumpDatabase(page, DB)).stores.settings[0]?.warmUpMarkUsed === true, (await hints()).join(' | '));
  // Taken away and put back, a marked set is marked.
  const marked = (await stored(page)).sets[0];
  await page.getByRole('button', { name: 'Satz 1 von Bankdrücken entfernen', exact: true }).click();
  await page.waitForFunction(() => document.querySelectorAll('.workout-card .workout-set--done').length === 1, null, { timeout: 5000 }).catch(() => undefined);
  await page.locator('.toast__action', { hasText: 'Rückgängig' }).click();
  await page.waitForFunction(() => document.querySelectorAll('.workout-card .workout-set--done').length === 2, null, { timeout: 5000 }).catch(() => undefined);
  check('a marked set taken away comes back marked, first again', JSON.stringify((await stored(page)).sets[0]) === JSON.stringify(marked) && (await mark.getAttribute('aria-pressed')) === 'true', JSON.stringify((await stored(page)).sets[0]));
  await mark.click();
  await page.waitForFunction(() => !document.querySelector('.workout-set--done')?.hasAttribute('data-warm-up'), null, { timeout: 5000 }).catch(() => undefined);
  check('and the number takes the mark off again, leaving no trace on the set', (await mark.getAttribute('aria-pressed')) === 'false' && (await stored(page)).sets[0].warmUp === undefined);
  check('the hint does not come back', !(await hints()).some((text) => /Satznummer/.test(text)));

  // A finger into a done set's field marks nothing: the caret stands after the number (D251).
  const doneLoad = field(page, 'Gewicht in Kilogramm, Bankdrücken, Satz 2');
  const loadBox = await doneLoad.boundingBox();
  await page.touchscreen.tap(loadBox.x + 6, loadBox.y + loadBox.height / 2);
  await page.waitForTimeout(400);
  const caret = await doneLoad.evaluate((input) => ({ focused: document.activeElement === input, type: input.type, value: input.value, start: input.selectionStart, end: input.selectionEnd, chosen: String(getSelection() ?? '') }));
  check('a tap into a done set\'s field marks nothing: the caret stands after the number', caret.focused && caret.type === 'text' && caret.value === '82,5' && caret.start === caret.value.length && caret.end === caret.value.length && caret.chosen === '', JSON.stringify(caret));

  // A done row is corrected in place — and «Beenden», tapped with the
  // cursor still in the field, waits for what the tap's own blur saves.
  await typeInto(field(page, 'Wiederholungen, Bankdrücken, Satz 2'), '9');

  // «Beenden»: the closing says what was done, and «Fertig» leads to Home.
  await end(page);
  check('«Beenden» shows the closing inside the workout\'s layer: the address is the one it had', (await page.evaluate(() => location.hash)) === over.hash, await page.evaluate(() => location.hash));
  await leaveClosing(page);
  await home(page);
  now = await stored(page);
  const after = await page.evaluate(() => ({ home: document.querySelector('.home')?.__beneath === true, hash: location.hash, entries: history.length, probe: window.__probe, locks: window.__locks, focus: document.activeElement?.className ?? '' }));
  check('the workout gone, the display is let go', after.locks.held === 0, JSON.stringify(after.locks));
  check('«Beenden» finishes the workout, with the correction typed a moment before', typeof now.sessions[0].finishedAt === 'string' && now.sets.length === 2 && now.sets[1].reps === 9 && now.sets[1].weightGrams === 82500,
    `${now.sessions[0].finishedAt} — ${now.sets[1]?.weightGrams} g × ${now.sets[1]?.reps}`);
  check('Home is the Home that lay beneath: the same element, the same graphics context, none lost', after.home && after.probe.contexts === 1 && after.probe.lost === 0 && after.hash === before.hash, JSON.stringify(after));
  check('and the dock offers «Training starten» again', (await dockSays(page, 'Training starten')) === 'Training starten', await dock(page).innerText());
  check('the focus is back on the button the workout was opened with', /dock__start/.test(after.focus), after.focus);

  // A week later.
  await ctx.clock.setSystemTime(noon(TODAY));
  await page.reload({ waitUntil: 'networkidle' });
  await home(page);
  check('a week later the dock offers «Training starten»', (await dock(page).innerText()).trim() === 'Training starten', await dock(page).innerText());
  await start(page);
  await pick(page, 'Bankdrücken');
  const last = plain(await page.locator('.workout-card__last').innerText());
  check('the card says what was done last time, in the unit beside it', last === 'Zuletzt: 80 × 8, 82,5 × 9', last);
  const lastTime = await open(page);
  check('the row starts empty, last time\'s first set grey in it, and the pills say so', untyped(lastTime) && greyReads(lastTime) === '80 kg × 8 Wdh.' && same(await pills(page), PILLS), `${reads(lastTime)} — «${greyReads(lastTime)}» — ${(await pills(page)).join(' | ')}`);
  check('a row with last time grey in it has written nothing', (await stored(page)).sessions.length === 1 && (await stored(page)).sets.length === 2);
  await shot(page, 393, 'workout-grey');

  // Half-typed, and a finger on «Beenden»: what is missing is said, nothing is stored, the workout stays (D251).
  await typeInto(field(page, 'Wiederholungen, Bankdrücken, Satz 1'), '8');
  const endBox = await endButton(page).boundingBox();
  await page.touchscreen.tap(endBox.x + endBox.width / 2, endBox.y + endBox.height / 2);
  await page.waitForTimeout(600);
  check('half-typed, and «Beenden»: the row says what is missing, nothing is stored, and the workout stays open',
    (await missing(page)) === 'Trag zuerst das Gewicht ein.' && (await stored(page)).sessions.length === 1 && (await stored(page)).sets.length === 2 && (await workout(page).count()) === 1 && (await closing(page).count()) === 0,
    `${await missing(page)} — ${(await stored(page)).sets.length} sets — closing ${await closing(page).count()}`);

  // Typed in full, and a finger elsewhere: stored once.
  await typeInto(field(page, 'Gewicht in Kilogramm, Bankdrücken, Satz 1'), '80');
  const nameBox = await page.locator('.workout-stage__name').boundingBox();
  await page.touchscreen.tap(nameBox.x + 20, nameBox.y + nameBox.height / 2);
  await page.waitForFunction(() => document.querySelectorAll('.workout-card .workout-set--done').length === 1, null, { timeout: 5000 }).catch(() => undefined);
  await page.waitForTimeout(400);
  now = await stored(page);
  let today = of(now.sets, 'ex_bench_press', TODAY);
  check('typed in full and left: today\'s session, and the set as it was typed — stored once', now.sessions.length === 2 && today.length === 1 && today[0].weightGrams === 80000 && today[0].reps === 8 && today[0].weightUnit === 'kg' && (await done(page)).length === 1 && (await missing(page)) === '',
    JSON.stringify(today));
  const nextRow = await open(page);
  check('the next row stands by itself, empty, with last time\'s second set grey in it', untyped(nextRow) && greyReads(nextRow) === '82,5 kg × 9 Wdh.' && same(await pills(page), PILLS), `${reads(nextRow)} — «${greyReads(nextRow)}»`);
  await typeSet(page, ['82,5', '9']);
  today = of((await stored(page)).sets, 'ex_bench_press', TODAY);
  check('typed and checked: the second set', today.length === 2 && today[1].weightGrams === 82500 && today[1].reps === 9, JSON.stringify(today[1]));
  check('with as many sets as last time no row stands by itself', (await open(page)) === null && (await page.locator('.workout-add').count()) === 1);

  // Back keeps what was typed; the screen's own button keeps nothing.
  await another(page);
  await typeInto(field(page, 'Gewicht in Kilogramm, Bankdrücken, Satz 3'), '85');
  await page.goBack();
  await gone(page);
  await home(page);
  check('Back closes the workout like a layer and writes nothing of the row', (await page.evaluate(() => location.hash)) === before.hash && of((await stored(page)).sets, 'ex_bench_press', TODAY).length === 2);
  check('a workout left running is offered as «Training fortsetzen»', (await dockSays(page, 'Training fortsetzen')) === 'Training fortsetzen' && (await stored(page)).sessions.find((session) => session.date === TODAY)?.finishedAt === null, await dock(page).innerText());
  await start(page);
  const reopened = await open(page);
  check('opened again, the row stands as it was typed, the rest grey', reopened?.values.join('|') === '85|' && greyReads(reopened) === '82,5 kg × 9 Wdh.', `${reads(reopened)} — «${greyReads(reopened)}»`);
  await page.locator('.workout .stage-button').first().click();
  await gone(page);
  await home(page);
  await start(page);
  check('the screen\'s own back button keeps nothing of an open row', (await open(page)) === null && (await done(page)).length === 2, reads(await open(page)));

  // The picker is a layer of its own: Back closes it first.
  await page.locator('.workout-add-exercise').click();
  await page.locator('.gym-picker__row').first().waitFor({ state: 'visible' });
  await page.goBack();
  await page.waitForFunction(() => !document.querySelector('.gym-picker__row'), null, { timeout: 4000 }).catch(() => undefined);
  check('Back closes the picker first, and the workout stands', (await page.locator('.gym-picker__row').count()) === 0 && (await workout(page).count()) === 1);

  /* ── Beneath a standing layer nothing takes the keyboard (D244) ────── */
  {
    // The workout over Home: nothing of Home can be reached, and the toast above it can.
    const underWorkout = await beneath(page, '.workout');
    check('beneath the workout nothing of its host takes the keyboard', underWorkout.layer && underWorkout.outside > 0 && underWorkout.reachable.length === 0 && !underWorkout.took, JSON.stringify(underWorkout));
    // The search over the workout: the fields of a set lie under it — the
    // arrows of a phone's keyboard walked into them (question 52).
    await page.waitForTimeout(400); // a second tap at one place within 350 ms is a double tap (D276)
    await page.locator('.workout-add-exercise').click();
    await page.locator('.gym-picker__row').first().waitFor({ state: 'visible' });
    const underSearch = await beneath(page, '.sheet-scrim');
    check('beneath the search no field of the workout takes the keyboard', underSearch.layer && underSearch.fields > 0 && underSearch.reachable.length === 0 && !underSearch.took, JSON.stringify(underSearch));
    const strayed = await tabsOutside(page, '.sheet-scrim');
    check('the Tab key never leaves the search for what lies beneath', strayed.length === 0, strayed.join(' | '));
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('.gym-picker__row'), null, { timeout: 4000 }).catch(() => undefined);
    const after = await beneath(page, '.workout');
    const set = await page.evaluate(() => {
      const first = document.querySelector('.workout input');
      first?.focus();
      const took = first !== null && document.activeElement === first;
      first?.blur();
      return took;
    });
    check('the search gone, the workout takes the keyboard again and its host still does not', set && after.reachable.length === 0, JSON.stringify(after));
  }

  /* ── kg and lb at the set (K7) ─────────────────────────────────────── */
  await another(page);
  await page.getByRole('button', { name: 'Pfund', exact: true }).click();
  const inPounds = await open(page);
  check('the unit is chosen at the exercise, and the grey set before stands in it', (await page.getByRole('button', { name: 'Pfund', exact: true }).getAttribute('aria-pressed')) === 'true'
    && untyped(inPounds) && greyReads(inPounds) === '181,88 lb × 9 Wdh.', `${reads(inPounds)} — «${greyReads(inPounds)}»`);
  await typeInto(field(page, 'Gewicht in Pfund, Bankdrücken, Satz 3'), '135');
  await typeInto(field(page, 'Wiederholungen, Bankdrücken, Satz 3'), '5');
  await confirm(page);
  today = of((await stored(page)).sets, 'ex_bench_press', TODAY);
  check('a set typed in pounds is stored in grams with its unit', today.length === 3 && today[2].weightGrams === 61235 && today[2].weightUnit === 'lb' && today[2].reps === 5, JSON.stringify(today[2]));
  let read = (await done(page)).map(reads);
  check('it stands as it was typed, and the sets before it keep their own unit', JSON.stringify(read) === JSON.stringify(['80 kg × 8 Wdh.', '82,5 kg × 9 Wdh.', '135 lb × 5 Wdh.']), read.join(' | '));
  await shot(page, 393, 'workout-pounds');

  await page.locator('.workout .stage-button').first().click();
  await gone(page);
  check('the workout gone, nothing in the document is inert', (await inertLeft(page)).length === 0, (await inertLeft(page)).join(' | '));
  await page.reload({ waitUntil: 'networkidle' });
  await home(page);
  await start(page);
  read = (await done(page)).map(reads);
  check('after a reload the exercise is in the unit of its last set, the pounds unchanged', (await page.getByRole('button', { name: 'Pfund', exact: true }).getAttribute('aria-pressed')) === 'true'
    && JSON.stringify(read) === JSON.stringify(['80 kg × 8 Wdh.', '82,5 kg × 9 Wdh.', '135 lb × 5 Wdh.']), read.join(' | '));
  await another(page);
  const greyPounds = await open(page);
  check('and the next row shows the pounds grey as they were typed', untyped(greyPounds) && greyReads(greyPounds) === '135 lb × 5 Wdh.', `${reads(greyPounds)} — «${greyReads(greyPounds)}»`);
  await page.locator('.workout-set__confirm').click();
  await page.waitForTimeout(300);
  check('its check, untyped, stores nothing', of((await stored(page)).sets, 'ex_bench_press', TODAY).length === 3 && (await missing(page)) === EMPTY('Wie Satz 3'), await missing(page));
  await typeSet(page, ['135', '5']);
  today = of((await stored(page)).sets, 'ex_bench_press', TODAY);
  check('typed as it stood grey, it is the pounds typed: the same grams', today.length === 4 && today[3].weightGrams === 61235 && today[3].weightUnit === 'lb', JSON.stringify(today[3]));
  check('the device\'s own unit has not changed', (await dumpDatabase(page, DB)).stores.settings[0]?.weightUnit === 'kg', JSON.stringify((await dumpDatabase(page, DB)).stores.settings[0]?.weightUnit));

  check('no error on the page', errors.length === 0, errors.join(' | '));
  await ctx.close();
}

/* ── The three kinds (K8): three sets of each ──────────────────────────── */

{
  const { ctx, page, errors } = await device(393);
  await start(page);

  // An added weight: the body's own weight counts, and nothing added is nothing typed.
  await pick(page, 'Dips');
  let row = await open(page);
  check('a bodyweight exercise asks for the added weight, with a plus', row?.sign === '+' && JSON.stringify(row.labels) === JSON.stringify(['Zusatzgewicht in Kilogramm, Dips, Satz 1', 'Wiederholungen, Dips, Satz 1']), JSON.stringify(row));
  const weightLine = () => page.locator('.workout-weight__text').innerText().then(plain, () => '');
  check('and says that the body\'s weight is missing', (await weightLine()) === 'Trag dein Körpergewicht ein, damit diese Sätze zählen.', await weightLine());
  await typeInto(field(page, 'Wiederholungen, Dips, Satz 1'), '10');
  await confirm(page);
  await another(page);
  const dips = await open(page);
  check('the next row shows the set before grey: nothing added is «+0»', untyped(dips) && greyReads(dips) === '+0 kg × 10 Wdh.', `${reads(dips)} — «${greyReads(dips)}»`);
  await typeSet(page, [undefined, '10']);
  await another(page);
  await typeInto(field(page, 'Zusatzgewicht in Kilogramm, Dips, Satz 3'), '5');
  await typeInto(field(page, 'Wiederholungen, Dips, Satz 3'), '10');
  await confirm(page);
  let sets = of((await stored(page)).sets, 'ex_dip');
  check('three sets of it: nothing added is no weight, five kilos are five kilos', sets.length === 3 && sets.every((set) => set.loadType === 'bodyweight' && set.reps === 10 && set.weightUnit === 'kg')
    && sets.map((set) => set.weightGrams).join() === '0,0,5000', JSON.stringify(sets.map((set) => [set.loadType, set.weightGrams, set.reps, set.weightUnit])));
  // The card says it and opens the one sheet a weight is entered in (D235, D241).
  check('the card holds no field of its own', (await page.locator('.workout-weight input').count()) === 0);
  await page.getByRole('button', { name: 'Eintragen', exact: true }).click();
  await page.locator('.sheet .bodyweight').waitFor();
  await settle(page);
  check('«Eintragen» opens the bodyweight\'s own sheet, for today — it names no day',
    plain(await page.locator('.sheet__title').innerText()) === 'Körpergewicht' && (await page.locator('.sheet .bodyweight__day').count()) === 0,
    await page.locator('.sheet__title').innerText());
  await measureScreen(page, 393, 'the bodyweight\'s sheet over the workout');
  await page.getByRole('textbox', { name: 'Körpergewicht in Kilogramm', exact: true }).fill('80');
  await page.getByRole('button', { name: '80 kg sichern', exact: true }).click();
  await page.locator('.sheet').waitFor({ state: 'detached', timeout: 5000 }).catch(() => undefined);
  await page.waitForFunction(() => /80 kg/.test(document.querySelector('.workout-weight__text')?.textContent ?? ''), null, { timeout: 5000 }).catch(() => undefined);
  const weights = (await stored(page)).weights;
  check('stored as an entry of today, the sheet closes by itself and the card says the value', weights.length === 1 && weights[0].date === TODAY && weights[0].kg === 80 && (await page.locator('.sheet').count()) === 0
    && (await weightLine()) === 'Dein Körpergewicht (80 kg) zählt mit.',
    `${JSON.stringify(weights)} — ${await weightLine()}`);
  await shot(page, 393, 'workout-bodyweight');

  // An assistance: typed, never assumed.
  await pick(page, 'Klimmzüge assistiert');
  row = await open(page);
  check('an assisted exercise asks for the assistance, with a minus', row?.sign === '−' && JSON.stringify(row.labels) === JSON.stringify(['Hilfsgewicht in Kilogramm, Klimmzüge assistiert, Satz 1', 'Wiederholungen, Klimmzüge assistiert, Satz 1']), JSON.stringify(row));
  await typeInto(field(page, 'Wiederholungen, Klimmzüge assistiert, Satz 1'), '8');
  await page.locator('.workout-set__confirm').click();
  await page.waitForTimeout(300);
  check('an assistance nobody typed is not nought: the row waits', (await missing(page)) === 'Trag zuerst das Gewicht ein.' && of((await stored(page)).sets, 'ex_assisted_pull_up').length === 0, await missing(page));
  await typeInto(field(page, 'Hilfsgewicht in Kilogramm, Klimmzüge assistiert, Satz 1'), '20');
  await confirm(page);
  await another(page);
  await page.locator('.workout-set__confirm').click();
  await page.waitForTimeout(300);
  check('more help is no progress: an assistance has no pill for its load', same(await pills(page), ['Wie Satz 1', '+1 Wdh.']), (await pills(page)).join(' | '));
  check('a grey assistance is not typed either: the untyped row waits', (await missing(page)) === EMPTY('Wie Satz 1') && of((await stored(page)).sets, 'ex_assisted_pull_up').length === 1, await missing(page));
  await typeSet(page, ['20', '8']);
  await another(page);
  await typeSet(page, ['20', '8']);
  sets = of((await stored(page)).sets, 'ex_assisted_pull_up');
  check('three sets of it, each with its assistance', sets.length === 3 && sets.every((set) => set.loadType === 'assisted' && set.weightGrams === 20000 && set.reps === 8 && set.weightUnit === 'kg'),
    JSON.stringify(sets.map((set) => [set.loadType, set.weightGrams, set.reps, set.weightUnit])));
  check('the row reads «−20 kg × 8 Wdh.»', reads((await done(page))[0]) === '−20 kg × 8 Wdh.', reads((await done(page))[0]));
  await shot(page, 393, 'workout-assisted');

  // A time: seconds, and neither a weight nor a unit.
  await pick(page, 'Plank');
  row = await open(page);
  check('a hold asks for seconds and nothing else', JSON.stringify(row?.labels) === JSON.stringify(['Sekunden, Plank, Satz 1']) && row.units.join() === 'Sekunden' && (await page.locator('.workout-unit').count()) === 0
    && (await page.locator('.workout-weight').count()) === 0, JSON.stringify(row));
  await page.locator('.workout-set__confirm').click();
  await page.waitForTimeout(300);
  check('without seconds the row waits', (await missing(page)) === 'Trag zuerst die Sekunden ein.' && of((await stored(page)).sets, 'ex_plank').length === 0, await missing(page));
  await typeInto(field(page, 'Sekunden, Plank, Satz 1'), '60');
  await confirm(page);
  await another(page);
  const hold = await open(page);
  check('the next hold shows the seconds before grey, with pills of its own', untyped(hold) && greyReads(hold) === '60 Sekunden' && same(await pills(page), ['Wie Satz 1', '+5 Sek.']), `${reads(hold)} — «${greyReads(hold)}» — ${(await pills(page)).join(' | ')}`);
  await typeSet(page, ['60']);
  await another(page);
  await typeInto(field(page, 'Sekunden, Plank, Satz 3'), '45');
  await confirm(page);
  sets = of((await stored(page)).sets, 'ex_plank');
  check('three sets of it: seconds, no weight, no repetitions and no unit', sets.length === 3 && sets.every((set) => set.loadType === 'timed' && set.weightGrams === 0 && set.reps === 0 && set.weightUnit === undefined)
    && sets.map((set) => set.seconds).join() === '60,60,45', JSON.stringify(sets.map((set) => [set.loadType, set.weightGrams, set.reps, set.seconds, set.weightUnit ?? null])));
  await shot(page, 393, 'workout-timed');

  // The other exercises of the workout, and a tap to change.
  let around = await outline(page);
  check('the exercises that have their sets stand under «Erledigt», each with how many, and the head counts them', same(around.lists, [{ label: 'Erledigt', rows: ['Dips: 3 Sätze', 'Klimmzüge assistiert: 3 Sätze'] }])
    && around.progress === 'Freies Training · 3 von 3 erledigt', JSON.stringify(around));
  check('a free workout with nothing left offers another exercise, and «Beenden» beside it', same(around.bar, ['Übung hinzufügen', 'Beenden']), around.bar.join(' | '));
  await page.locator('.workout-row', { hasText: 'Dips' }).click();
  await page.locator('.workout-stage__name', { hasText: /^Dips$/ }).waitFor({ state: 'visible' });
  around = await outline(page);
  check('a tap on one makes it the exercise on the stage, and a finished one is «Erledigt» wherever it stands', around.now === 0 && around.progress === 'Freies Training · 3 von 3 erledigt'
    && same(around.lists, [{ label: 'Erledigt', rows: ['Klimmzüge assistiert: 3 Sätze', 'Plank: 3 Sätze'] }]), JSON.stringify(around));

  // «Übung entfernen», and its way back.
  const kept = of((await stored(page)).sets, 'ex_dip');
  await page.getByRole('button', { name: 'Dips aus dem Training entfernen', exact: true }).click();
  await page.waitForFunction(() => !/Dips/.test(document.querySelector('.workout-stage__name')?.textContent ?? ''), null, { timeout: 5000 }).catch(() => undefined);
  check('«Übung entfernen» takes the exercise and its sets away', of((await stored(page)).sets, 'ex_dip').length === 0 && (await stored(page)).sets.length === 6);
  await page.locator('.toast__action', { hasText: 'Rückgängig' }).click();
  await page.waitForFunction(() => document.querySelectorAll('.workout-row, .workout-stage__main').length === 3, null, { timeout: 5000 }).catch(() => undefined);
  await page.waitForTimeout(300);
  check('«Rückgängig» puts back the same three sets', JSON.stringify(of((await stored(page)).sets, 'ex_dip')) === JSON.stringify(kept), JSON.stringify(of((await stored(page)).sets, 'ex_dip').map((set) => set.id)));

  check('no error on the page', errors.length === 0, errors.join(' | '));
  await ctx.close();
}

/* ── A set confirms itself when it was typed (D237, D251) ──────────────── */

{
  const { ctx, page, errors } = await device(393, { day: FIRST });
  const KG = (n) => `Gewicht in Kilogramm, Bankdrücken, Satz ${n}`;
  const REPS = (n) => `Wiederholungen, Bankdrücken, Satz ${n}`;
  const todays = async () => of((await stored(page)).sets, 'ex_bench_press', TODAY);
  /** Waits for as many done rows as there should be, and a little for one too many. */
  const rowsDone = async (count) => {
    await page.waitForFunction((n) => document.querySelectorAll('.workout-card .workout-set--done').length === n, count, { timeout: 4000 }).catch(() => undefined);
    await page.waitForTimeout(350);
  };
  /** A finger on something that is no control: the stage's name. */
  const tapBeside = async () => {
    await page.locator('.workout-stage__name').scrollIntoViewIfNeeded();
    const box = await page.locator('.workout-stage__name').boundingBox();
    await page.touchscreen.tap(box.x + 20, box.y + box.height / 2);
  };

  // The first workout of an exercise: typed, and «Fertig» — no check was tapped.
  await start(page);
  await pick(page, 'Bankdrücken');
  await typeInto(field(page, KG(1)), '80');
  await typeInto(field(page, REPS(1)), '8');
  check('from the weight to the reps of the same row nothing is stored', (await stored(page)).sessions.length === 0 && (await stored(page)).sets.length === 0);
  await field(page, REPS(1)).press('Enter');
  await rowsDone(1);
  let now = await stored(page);
  check('typed, and «Fertig»: the session and the set are stored, as if the check had been tapped', now.sessions.length === 1 && now.sets.length === 1 && now.sets[0].weightGrams === 80000 && now.sets[0].reps === 8 && now.sets[0].weightUnit === 'kg',
    JSON.stringify(now.sets.map((set) => [set.weightGrams, set.reps])));
  check('the row is done, and the focus is in no field', reads((await done(page))[0]) === '80 kg × 8 Wdh.' && (await page.evaluate(() => document.activeElement?.tagName !== 'INPUT')), reads((await done(page))[0]));
  await another(page);
  await typeSet(page, ['80', '8']);
  await end(page);
  await leaveClosing(page);
  await home(page);

  // A week later: every row starts empty, last time grey in it.
  await ctx.clock.setSystemTime(noon(TODAY));
  await page.reload({ waitUntil: 'networkidle' });
  await home(page);
  await start(page);
  await pick(page, 'Bankdrücken');
  check('a week later the row starts empty, last time grey in it', untyped(await open(page)) && greyReads(await open(page)) === '80 kg × 8 Wdh.', `${reads(await open(page))} — «${greyReads(await open(page))}»`);

  // Nothing typed: a field visited and left writes nothing and says nothing; the check says what is missing.
  await field(page, KG(1)).focus();
  await field(page, KG(1)).press('Enter');
  await page.waitForTimeout(500);
  check('a row with nothing typed is not stored when it is left, and says nothing', (await todays()).length === 0 && (await done(page)).length === 0 && (await missing(page)) === '', `${(await todays()).length} sets — ${await missing(page)}`);
  await page.locator('.workout-set__confirm').click();
  await page.waitForTimeout(300);
  check('its check stores nothing either, and names the pill that would fill it', (await todays()).length === 0 && (await missing(page)) === EMPTY('Wie zuletzt'), await missing(page));
  await typeSet(page, ['80', '8']);
  check('typed and checked, it is stored', (await todays()).length === 1 && (await todays())[0].weightGrams === 80000 && (await todays())[0].reps === 8 && (await missing(page)) === '', JSON.stringify(await todays()));

  // Typed, a field change inside the row, then a finger elsewhere.
  await typeInto(field(page, KG(2)), '82,5');
  await touch(page, field(page, REPS(2)));
  await page.waitForTimeout(500);
  check('a finger from the weight to the reps stores nothing yet', (await todays()).length === 1 && (await page.evaluate(() => document.activeElement?.getAttribute('aria-label'))) === REPS(2), `${(await todays()).length} sets`);
  await typeInto(field(page, REPS(2)), '7');
  await tapBeside();
  await rowsDone(2);
  let sets = await todays();
  check('typed, and a finger elsewhere: the set is stored with both values', sets.length === 2 && sets[1].weightGrams === 82500 && sets[1].reps === 7, JSON.stringify(sets.map((set) => [set.weightGrams, set.reps])));
  check('with as many sets as last time no row stands by itself', (await open(page)) === null && (await page.locator('.workout-add').count()) === 1);

  // Half-typed and left: not stored, and the row says what is missing.
  await another(page);
  await typeInto(field(page, KG(3)), '82,5');
  await field(page, KG(3)).press('Enter');
  await page.waitForTimeout(500);
  check('a row left half-typed is not stored and says what is missing', (await todays()).length === 2 && (await missing(page)) === 'Trag zuerst die Wiederholungen ein.', `${(await todays()).length} sets — ${await missing(page)}`);
  await typeInto(field(page, REPS(3)), '6');
  await field(page, REPS(3)).press('Enter');
  await rowsDone(3);
  sets = await todays();
  check('filled in and left, it is stored', sets.length === 3 && sets[2].weightGrams === 82500 && sets[2].reps === 6 && (await missing(page)) === '', JSON.stringify(sets.map((set) => [set.weightGrams, set.reps])));

  // Typed by accident and emptied again: nothing typed.
  await another(page);
  await typeInto(field(page, KG(4)), '90');
  await typeInto(field(page, KG(4)), '');
  await field(page, KG(4)).press('Enter');
  await page.waitForTimeout(500);
  check('a value typed and emptied again is nothing typed: the row waits, says nothing, and shows the set before grey', (await todays()).length === 3 && (await missing(page)) === '' && untyped(await open(page)) && greyReads(await open(page)) === '82,5 kg × 6 Wdh.', `${(await todays()).length} sets — ${reads(await open(page))} — «${greyReads(await open(page))}»`);

  // Typed, and a finger on the check: the tap leaves the field and confirms — one set.
  await typeInto(field(page, KG(4)), '82,5');
  await typeInto(field(page, REPS(4)), '5');
  await touch(page, page.locator('.workout-set__confirm'));
  await rowsDone(4);
  sets = await todays();
  check('typed, and a finger on the check: one set, not two', sets.length === 4 && sets[3].weightGrams === 82500 && sets[3].reps === 5, JSON.stringify(sets.map((set) => [set.weightGrams, set.reps])));

  // The unit of the row is the row's own: a finger on it is not leaving.
  await another(page);
  await typeInto(field(page, KG(5)), '135');
  await touch(page, page.getByRole('button', { name: 'Pfund', exact: true }));
  await page.waitForTimeout(500);
  const afterUnit = await open(page);
  check('a finger on the unit of the row stores nothing and says nothing: the number stands in the other unit and waits', (await todays()).length === 4 && afterUnit?.values.join('|') === '135|' && afterUnit.units[0] === 'lb' && (await missing(page)) === '', `${(await todays()).length} sets — ${reads(afterUnit)} — ${await missing(page)}`);

  // Typed and not left: Back keeps it and writes nothing.
  await typeInto(field(page, REPS(5)), '3');
  await page.goBack();
  await gone(page);
  await home(page);
  check('typed and not left, Back writes nothing of the row', (await todays()).length === 4, `${(await todays()).length} sets`);
  await start(page);
  check('and the row stands as it was typed when the workout is opened again', reads(await open(page)) === '135 lb × 3 Wdh.', reads(await open(page)));

  // A click that took no focus (D241): what a screen reader's double tap
  // sends, and what a browser may send that leaves the focus in the field.
  await typeInto(field(page, REPS(5)), '4');
  const focusKept = await page.evaluate(() => {
    document.querySelector('.workout-stage__name').click();
    return document.activeElement?.tagName;
  });
  await rowsDone(5);
  sets = await todays();
  check('typed, and a click that took no focus: the row is left all the same, and the set is stored once',
    focusKept === 'INPUT' && sets.length === 5 && sets[4].weightGrams === 61235 && sets[4].reps === 4 && sets[4].weightUnit === 'lb',
    `focus in ${focusKept} — ${JSON.stringify(sets.map((set) => [set.weightGrams, set.reps, set.weightUnit]))}`);

  // Typed, the unit tapped, then a finger elsewhere (D241): the tap on the
  // unit took the focus out of the field, so no field is left by the next
  // tap — and the row is left all the same.
  await another(page);
  await typeInto(field(page, REPS(6)), '4');
  await typeInto(field(page, 'Gewicht in Pfund, Bankdrücken, Satz 6'), '70');
  await touch(page, page.getByRole('button', { name: 'Kilogramm', exact: true }));
  await page.waitForTimeout(500);
  const focusAfterUnit = await page.evaluate(() => document.activeElement?.tagName ?? '');
  check('typed, and a finger on the unit: the row waits in the other unit, the focus out of its fields', (await todays()).length === 5 && reads(await open(page)) === '70 kg × 4 Wdh.' && focusAfterUnit !== 'INPUT', `${(await todays()).length} sets — ${reads(await open(page))} — focus in ${focusAfterUnit}`);
  await touch(page, page.locator('.workout-stage__name'));
  await rowsDone(6);
  sets = await todays();
  check('then a finger elsewhere: the set is stored, though no field was left by that tap',
    sets.length === 6 && sets[5].weightGrams === 70000 && sets[5].reps === 4 && sets[5].weightUnit === 'kg',
    JSON.stringify(sets.map((set) => [set.weightGrams, set.reps, set.weightUnit])));

  // «Beenden» half-typed: what is missing is said, and the workout stays (D251).
  await another(page);
  await typeInto(field(page, REPS(7)), '3');
  await touch(page, endButton(page));
  await page.waitForTimeout(600);
  check('half-typed, and «Beenden»: the row says what is missing, nothing is stored, and the workout stays open',
    (await missing(page)) === 'Trag zuerst das Gewicht ein.' && (await todays()).length === 6 && (await workout(page).count()) === 1 && (await closing(page).count()) === 0,
    `${await missing(page)} — ${(await todays()).length} sets — closing ${await closing(page).count()}`);

  // «Beenden» with the row typed: the set is stored first, and the workout is finished.
  await typeInto(field(page, KG(7)), '70');
  await end(page, { tap: (target) => touch(page, target) });
  await leaveClosing(page);
  await home(page);
  now = await stored(page);
  sets = of(now.sets, 'ex_bench_press', TODAY);
  const session = now.sessions.find((entry) => entry.date === TODAY);
  check('typed, and «Beenden»: the set is stored first, and the workout it belongs to is finished',
    sets.length === 7 && sets[6].weightGrams === 70000 && sets[6].reps === 3 && sets[6].weightUnit === 'kg' && typeof session?.finishedAt === 'string',
    `${JSON.stringify(sets.map((set) => [set.weightGrams, set.reps, set.weightUnit]))} — finished ${session?.finishedAt}`);
  check('and the dock offers «Training starten»', (await dockSays(page, 'Training starten')) === 'Training starten', await dock(page).innerText());

  check('no error on the page', errors.length === 0, errors.join(' | '));
  await ctx.close();
}

/* ── A set by one tap: the pills (beside D251) ─────────────────────────── */

{
  const { ctx, page, errors } = await device(393, { day: FIRST });
  const todays = async () => of((await stored(page)).sets, 'ex_bench_press', TODAY);
  const tapPill = async (name) => {
    await touch(page, page.locator('.workout-pill', { hasText: name }));
    await page.waitForTimeout(250);
  };
  const rowsDone = async (count) => {
    await page.waitForFunction((n) => document.querySelectorAll('.workout-card .workout-set--done').length === n, count, { timeout: 4000 }).catch(() => undefined);
    await page.waitForTimeout(350);
  };

  // The first day, in pounds: grams that no rounded number says.
  await start(page);
  await pick(page, 'Bankdrücken');
  await page.getByRole('button', { name: 'Pfund', exact: true }).click();
  await typeSet(page, ['135', '5']);
  await typeSet(page, ['140', '5']);
  await end(page);
  await leaveClosing(page);
  await home(page);
  const before = of((await stored(page)).sets, 'ex_bench_press', FIRST);
  await ctx.clock.setSystemTime(noon(TODAY));
  await page.reload({ waitUntil: 'networkidle' });
  await home(page);
  await start(page);
  await pick(page, 'Bankdrücken');

  check('a week later the pills stand in the exercise\'s own unit', same(await pills(page), ['Wie zuletzt', '+1 Wdh.', '+5 lb']) && greyReads(await open(page)) === '135 lb × 5 Wdh.', `${(await pills(page)).join(' | ')} — ${greyReads(await open(page))}`);
  await tapPill('+5 lb');
  check('«+5 lb» counts from the grey load, and fills the repetitions with it', reads(await open(page)) === '140 lb × 5 Wdh.', reads(await open(page)));
  await tapPill('+1 Wdh.');
  check('«+1 Wdh.» counts from what stands in the field', reads(await open(page)) === '140 lb × 6 Wdh.', reads(await open(page)));
  await tapPill('Wie zuletzt');
  check('«Wie zuletzt» takes the steps back', reads(await open(page)) === '135 lb × 5 Wdh.', reads(await open(page)));
  check('a pill stores nothing and opens no keypad: the focus is in no field', (await todays()).length === 0 && (await stored(page)).sessions.length === 1 && (await page.evaluate(() => document.activeElement?.tagName !== 'INPUT')), `${(await todays()).length} sets`);

  await touch(page, page.locator('.workout-stage__name'));
  await page.waitForTimeout(500);
  check('a finger elsewhere stores nothing of a row that a pill filled, and nothing is said', (await todays()).length === 0 && (await missing(page)) === '' && reads(await open(page)) === '135 lb × 5 Wdh.', `${(await todays()).length} sets — ${await missing(page)}`);
  await touch(page, endButton(page));
  await page.waitForTimeout(600);
  check('«Beenden» is held once: the row says that it waits for its check, and the workout stays open',
    (await missing(page)) === 'Satz 1 ist noch nicht bestätigt.' && (await todays()).length === 0 && (await workout(page).count()) === 1 && (await closing(page).count()) === 0, await missing(page));
  await touch(page, page.locator('.workout-set__confirm'));
  await rowsDone(1);
  let sets = await todays();
  check('the check stores it: the very grams of last time', sets.length === 1 && sets[0].weightGrams === before[0].weightGrams && sets[0].reps === 5 && sets[0].weightUnit === 'lb' && (await missing(page)) === '', JSON.stringify(sets.map((set) => [set.weightGrams, set.reps, set.weightUnit])));

  // Typed over, the row is the user's own again: leaving it stores it (D237).
  await tapPill('Wie zuletzt');
  await typeInto(field(page, 'Wiederholungen, Bankdrücken, Satz 2'), '6');
  await touch(page, page.locator('.workout-stage__name'));
  await rowsDone(2);
  sets = await todays();
  check('a number typed into a filled row: left, it is stored, the load still to the gram', sets.length === 2 && sets[1].weightGrams === before[1].weightGrams && sets[1].reps === 6, JSON.stringify(sets.map((set) => [set.weightGrams, set.reps])));
  check('with the sets of last time done, neither a row nor a pill stands', (await open(page)) === null && (await pills(page)).length === 0);

  await another(page);
  check('one more: the pills name the set before', same(await pills(page), ['Wie Satz 2', '+1 Wdh.', '+5 lb']), (await pills(page)).join(' | '));
  await tapPill('Wie Satz 2');
  await touch(page, endButton(page));
  await page.waitForTimeout(600);
  const held = await closing(page).count();
  await touch(page, endButton(page));
  await closing(page).waitFor({ state: 'visible', timeout: 5000 }).catch(() => undefined);
  check('the second «Beenden» goes through, and the set nobody confirmed is not stored', held === 0 && (await closing(page).count()) === 1 && (await todays()).length === 2, `closing ${held} then ${await closing(page).count()} — ${(await todays()).length} sets`);

  check('no error on the page', errors.length === 0, errors.join(' | '));
  await ctx.close();
}

/* ── A half-typed row holds one tap, not every one (D251) ──────────────── */

{
  const { ctx, page, errors } = await device(393);
  const REPS = (n) => `Wiederholungen, Bankdrücken, Satz ${n}`;
  /**
   * «Beenden» by a click that takes no focus: what an iPhone's tap leaves,
   * and a screen reader's double tap — the focus stays in the field, so
   * every tap after it leaves the row again. Says where the focus is after.
   */
  const endKeepingFocus = () =>
    page.evaluate(() => {
      document.querySelector('.workout-end').click();
      return document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.tagName ?? '';
    });

  // Nothing stored yet, and the focus stays in the field.
  await start(page);
  await pick(page, 'Bankdrücken');
  await typeInto(field(page, REPS(1)), '8');
  let focus = await endKeepingFocus();
  await page.waitForTimeout(500);
  check('half-typed, the focus in the field, and «Beenden»: what is missing is said, nothing is stored, and the workout stays open',
    focus === REPS(1) && (await missing(page)) === 'Trag zuerst das Gewicht ein.' && (await stored(page)).sessions.length === 0 && (await stored(page)).sets.length === 0 && (await workout(page).count()) === 1,
    `focus in ${focus} — ${await missing(page)} — ${(await stored(page)).sets.length} sets`);
  // Typed into again, still half: held once more.
  await typeInto(field(page, REPS(1)), '9');
  focus = await endKeepingFocus();
  await page.waitForTimeout(500);
  check('typed into again, the next «Beenden» is held again',
    focus === REPS(1) && (await missing(page)) === 'Trag zuerst das Gewicht ein.' && (await stored(page)).sets.length === 0 && (await workout(page).count()) === 1,
    `focus in ${focus} — ${await missing(page)}`);
  // Nothing typed since: the tap goes through.
  await endKeepingFocus();
  await gone(page).catch(() => undefined);
  await home(page);
  let now = await stored(page);
  check('a second «Beenden» with nothing typed since ends the workout, and nothing of the half row is stored',
    (await workout(page).count()) === 0 && now.sessions.length === 0 && now.sets.length === 0,
    `${await workout(page).count()} workouts open — ${now.sessions.length} sessions, ${now.sets.length} sets`);
  check('and the dock offers «Training starten»', (await dockSays(page, 'Training starten')) === 'Training starten', await dock(page).innerText());

  // A set stored, then a half-typed row and a finger on «Beenden», twice.
  await start(page);
  await pick(page, 'Bankdrücken');
  await typeSet(page, ['60', '8']);
  await another(page);
  await typeInto(field(page, REPS(2)), '10');
  await touch(page, endButton(page));
  await page.waitForTimeout(600);
  check('half-typed after a set, and a finger on «Beenden»: what is missing is said, and the workout stays open',
    (await missing(page)) === 'Trag zuerst das Gewicht ein.' && (await workout(page).count()) === 1 && (await closing(page).count()) === 0 && (await stored(page)).sets.length === 1,
    `${await missing(page)} — closing ${await closing(page).count()} — ${(await stored(page)).sets.length} sets`);
  await touch(page, endButton(page));
  await closing(page).waitFor({ state: 'visible', timeout: 5000 }).catch(() => undefined);
  now = await stored(page);
  check('a second finger on «Beenden» ends it: the closing stands, the set is stored and the half row is not',
    (await closing(page).count()) === 1 && now.sets.length === 1 && now.sets[0].weightGrams === 60000 && now.sets[0].reps === 8 && typeof now.sessions[0]?.finishedAt === 'string',
    `closing ${await closing(page).count()} — ${JSON.stringify(now.sets.map((set) => [set.weightGrams, set.reps]))} — finished ${now.sessions[0]?.finishedAt}`);
  await leaveClosing(page);

  check('no error on the page', errors.length === 0, errors.join(' | '));
  await ctx.close();
}

/* ── How a row is left on a phone (D279) ───────────────────────────────── */

{
  const { ctx, page, errors } = await device(393);
  const KG = (n) => `Gewicht in Kilogramm, Bankdrücken, Satz ${n}`;
  const REPS = (n) => `Wiederholungen, Bankdrücken, Satz ${n}`;
  const sets = async () => (await stored(page)).sets.map((set) => `${set.weightGrams / 1000} × ${set.reps}`);
  /** The check of the last done row. */
  const undone = page.locator('.workout-set--done .workout-set__check').last();
  const wait = (ms) => page.waitForTimeout(ms);

  // «Fertig», and then the check that stands there by now.
  await start(page);
  await pick(page, 'Bankdrücken');
  await typeInto(field(page, KG(1)), '82,,5');
  check('a comma typed twice is one', (await field(page, KG(1)).inputValue()) === '82,5', await field(page, KG(1)).inputValue());
  await typeInto(field(page, REPS(1)), '8');
  await field(page, REPS(1)).press('Enter');
  await undone.waitFor({ state: 'visible' });
  await wait(300);
  await touch(page, undone);
  await wait(500);
  check('«Fertig», and then the check: one set, and it stays', same(await sets(), ['82.5 × 8']), (await sets()).join(', '));
  await wait(1200);
  await touch(page, undone);
  await wait(500);
  check('a tap on the check later on takes the set away', (await sets()).length === 0, (await sets()).join(', '));
  await page.getByRole('button', { name: 'Rückgängig', exact: true }).click();
  await undone.waitFor({ state: 'visible' });

  // A correction, the caret still in its field, and Back.
  await typeInto(field(page, REPS(1)), '10');
  await page.goBack();
  await gone(page);
  check('a correction with the caret still in its field is stored by Back', same(await sets(), ['82.5 × 10']), (await sets()).join(', '));

  // Safari takes no focus into a tapped button: it hands it to the nearest thing around it that takes one.
  await home(page);
  await start(page);
  await page.evaluate(() => {
    window.__safari = (event) => {
      const tapped = event.target instanceof Element ? event.target.closest('button') : null;
      if (tapped === null) return;
      event.preventDefault();
      tapped.parentElement.closest('[tabindex]')?.focus();
    };
    document.addEventListener('mousedown', window.__safari, true);
  });
  await another(page);
  await typeInto(field(page, KG(2)), '80');
  await typeInto(field(page, REPS(2)), '8');
  await touch(page, page.locator('.workout-pill', { hasText: '+1' }));
  await wait(500);
  const focus = await page.evaluate(() => document.activeElement?.className ?? '');
  check('the caret in the row, and a finger on «+1 Wdh.» as Safari leaves the focus: the row says one more and waits',
    /\bworkout\b/.test(focus) && reads(await open(page)) === '80 kg × 9 Wdh.' && (await sets()).length === 1, `focus on ${focus} — ${reads(await open(page))} — ${(await sets()).join(', ')}`);
  await touch(page, page.locator('.workout-set__confirm'));
  await page.waitForFunction(() => document.querySelectorAll('.workout-card .workout-set--done').length === 2, null, { timeout: 4000 }).catch(() => undefined);
  await another(page);
  await typeInto(field(page, KG(3)), '135');
  await typeInto(field(page, REPS(3)), '5');
  await touch(page, page.getByRole('button', { name: 'Pfund', exact: true }));
  await wait(500);
  check('and on the unit: the number stands in the other unit and waits', reads(await open(page)) === '135 lb × 5 Wdh.' && same(await sets(), ['82.5 × 10', '80 × 9']), `${reads(await open(page))} — ${(await sets()).join(', ')}`);
  await page.evaluate(() => document.removeEventListener('mousedown', window.__safari, true));

  // A whole row that Back kept: the first tap that would leave it behind is held.
  await typeInto(field(page, 'Wiederholungen, Bankdrücken, Satz 3'), '6');
  await page.goBack();
  await gone(page);
  await home(page);
  await start(page);
  check('a typed row that Back kept stands as it was', reads(await open(page)) === '135 lb × 6 Wdh.', reads(await open(page)));
  await touch(page, endButton(page));
  await wait(600);
  check('«Beenden» is held once: the row says that it waits for its check', (await missing(page)) === 'Satz 3 ist noch nicht bestätigt.' && (await closing(page).count()) === 0, `${await missing(page)} — closing ${await closing(page).count()}`);
  await end(page, { tap: (target) => touch(page, target) });
  check('the second one goes through, and only what was confirmed is stored', same(await sets(), ['82.5 × 10', '80 × 9']), (await sets()).join(', '));
  await leaveClosing(page);

  check('no error on the page', errors.length === 0, errors.join(' | '));
  await ctx.close();
}

/* ── A free workout keeps the order of the day (question 16, D245) ─────── */

{
  const { ctx, page, errors } = await device(393);
  const sessionNow = async () => (await stored(page)).sessions.find((session) => session.date === TODAY);
  const names = async (label) => (await page.locator(`.workout-list[aria-label="${label}"] .workout-row__name`).allTextContents()).map((name) => name.trim());
  const log = async (name, kg, reps) => {
    await typeInto(field(page, `Gewicht in Kilogramm, ${name}, Satz 1`), kg);
    await typeInto(field(page, `Wiederholungen, ${name}, Satz 1`), reps);
    await confirm(page);
  };
  const choose = async (name) => {
    await page.locator('.workout-row', { has: page.locator('.workout-row__name', { hasText: new RegExp(`^${name}$`) }) }).first().click();
    await page.locator('.workout-stage__name', { hasText: new RegExp(`^${name}$`) }).waitFor({ state: 'visible' });
    await settle(page);
  };

  await start(page);
  await pick(page, 'Bankdrücken');
  await log('Bankdrücken', '60', '8');
  await pick(page, 'Latzug');
  await log('Latzug', '45', '10');
  // Its one set a warm-up: begun, and still to be done.
  await page.getByRole('button', { name: 'Aufwärmsatz: Satz 1 von Latzug', exact: true }).click();
  await page.waitForFunction(() => document.querySelector('.workout-set--done')?.hasAttribute('data-warm-up'), null, { timeout: 5000 }).catch(() => undefined);
  await pick(page, 'Kniebeuge');
  await log('Kniebeuge', '80', '5');
  // A fourth, picked and not logged: a row on the page and no fact.
  await pick(page, 'Beinpresse');
  await page.waitForTimeout(300);
  let session = await sessionNow();
  check('a free workout: the session says the order of its exercises with a set, and holds no lines',
    same(session?.exerciseOrder, ['ex_bench_press', 'ex_lat_pulldown', 'ex_squat']) && session.exercises === undefined, JSON.stringify(session));

  await choose('Bankdrücken');
  const around = await outline(page);
  check('a free workout: what is left stands under «Als Nächstes» in the order it was picked — the begun one with its set —, and what is done under «Erledigt»',
    same(around.lists, [{ label: 'Als Nächstes', rows: ['Latzug: 1 Satz', 'Beinpresse: Noch nie gemacht'] }, { label: 'Erledigt', rows: ['Kniebeuge: 1 Satz'] }]), JSON.stringify(around.lists));
  await page.locator('.workout').getByRole('button', { name: 'Latzug verschieben' }).click();
  await page.getByRole('button', { name: 'Nach unten', exact: true }).click();
  await page.waitForTimeout(600);
  session = await sessionNow();
  check('a free workout: sorted, the page shows the new order, the finished exercise keeps its place, and the session follows', same(await names('Als Nächstes'), ['Beinpresse', 'Latzug'])
    && same(session?.exerciseOrder, ['ex_bench_press', 'ex_squat', 'ex_lat_pulldown']), `${(await names('Als Nächstes')).join(' | ')} — ${JSON.stringify(session?.exerciseOrder)}`);
  check('a free workout: the row without a set is on the page only', !session.exerciseOrder.includes('ex_leg_press') && session.exercises === undefined, JSON.stringify(session.exerciseOrder));

  // Reloaded: the app opens on Home, the workout goes on in the order of the
  // day. The mark at the head says at which place an exercise stands.
  await page.reload({ waitUntil: 'networkidle' });
  await home(page);
  await start(page);
  const places = {};
  for (const name of ['Bankdrücken', 'Latzug', 'Kniebeuge']) {
    await choose(name);
    places[name] = (await outline(page)).now;
  }
  check('a free workout: after a reload it opens in the order the day was given, not in that of the sets', same(places, { Bankdrücken: 0, Latzug: 2, Kniebeuge: 1 }), JSON.stringify(places));

  // The closing follows it, and so does «Als Plan speichern».
  await end(page);
  await page.getByRole('button', { name: 'Als Plan speichern', exact: true }).click();
  await page.locator('.sheet').waitFor({ state: 'visible' });
  await page.locator('.sheet input').fill('Ganzkörper');
  await page.getByRole('button', { name: 'Plan speichern', exact: true }).click();
  await page.locator('.done__saved').waitFor({ state: 'visible' });
  const plans = (await dumpDatabase(page, DB)).stores.gymPlans.filter((plan) => plan.name === 'Ganzkörper');
  check('a free workout: saved as a plan, the plan lists the exercises in the order of the day',
    plans.length === 1 && same(plans[0].exercises.map((line) => line.exerciseId), ['ex_bench_press', 'ex_squat', 'ex_lat_pulldown']), JSON.stringify(plans.map((plan) => plan.exercises.map((line) => line.exerciseId))));
  const keys = Object.keys(await sessionNow()).sort().join();
  check('a free workout: the order is the one new fact on its session', keys === 'capturedDayV1,configSnapshotId,createdAt,date,exerciseOrder,finishedAt,id,note,performedAt,planId,updatedAt,weekKey', keys);

  check('no error on the page', errors.length === 0, errors.join(' | '));
  await ctx.close();
}

/* ── A planned workout: its lines, and nothing stored before the first set ─ */

/** A plan «Oberkörper» of three exercises, written as the app writes one. Reload after it. */
const storePlan = (page) =>
  page.evaluate(async (name) => {
    const db = await new Promise((res, rej) => { const r = indexedDB.open(name); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const now = new Date().toISOString();
    await new Promise((res, rej) => {
      const tx = db.transaction(['gymPlans'], 'readwrite');
      tx.objectStore('gymPlans').put({ id: 'plan-workout', kind: 'userTrainingPlan', version: 1, name: 'Oberkörper',
        exercises: [{ exerciseId: 'ex_bench_press', name: 'Bankdrücken', order: 0 }, { exerciseId: 'ex_lat_pulldown', name: 'Latzug', order: 1 }, { exerciseId: 'ex_plank', name: 'Plank', order: 2 }],
        createdAt: now, updatedAt: now });
      tx.oncomplete = () => res();
      tx.onerror = () => rej(tx.error);
    });
    db.close();
  }, DB);
async function startPlan(page) {
  await dock(page).click();
  await page.getByText('Oberkörper', { exact: true }).click();
  await workout(page).waitFor({ state: 'visible' });
  await page.locator('.workout-stage__name', { hasText: /^Bankdrücken$/ }).waitFor({ state: 'visible' });
  await settle(page);
}

{
  const { ctx, page, errors } = await device(393);
  await storePlan(page);
  await page.reload({ waitUntil: 'networkidle' });
  await home(page);
  await startPlan(page);
  const name = await workout(page).getAttribute('aria-label');
  let says = await outline(page);
  check('a planned workout opens on its first exercise, the rest under «Als Nächstes» with what is known of them', name === 'Oberkörper' && says.progress === 'Oberkörper · 0 von 3 erledigt' && same(says.done, [false, false, false]) && says.now === 0
    && same(says.lists, [{ label: 'Als Nächstes', rows: ['Latzug: Noch nie gemacht', 'Plank: Noch nie gemacht'] }]), `${name} — ${JSON.stringify(says)}`);
  check('before the first set of its exercise the bar offers another one', same(says.bar, ['Übung hinzufügen']) && says.weight === null, says.bar.join(' | '));
  check('an opened plan has written nothing', (await stored(page)).sessions.length === 0 && (await stored(page)).sets.length === 0);
  await shot(page, 393, 'workout-planned');
  await typeInto(field(page, 'Gewicht in Kilogramm, Bankdrücken, Satz 1'), '60');
  await typeInto(field(page, 'Wiederholungen, Bankdrücken, Satz 1'), '10');
  await confirm(page);
  const now = await stored(page);
  check('the first set stores the session with its plan\'s lines', now.sessions.length === 1 && now.sets.length === 1 && now.sessions[0].exercises?.map((line) => line.exerciseId).join() === 'ex_bench_press,ex_lat_pulldown,ex_plank',
    JSON.stringify(now.sessions[0]));
  says = await outline(page);
  check('with a set the bar leads on, quietly while the row is open, and another exercise is one round button beside it', same(says.bar, ['Weiter: Latzug', 'Übung hinzufügen']) && says.weight === 'tint' && says.progress === 'Oberkörper · 0 von 3 erledigt', JSON.stringify(says));

  // An exercise added on the spot belongs to the day, never to the plan, and
  // stands directly after the one it was added at.
  const plan = JSON.stringify((await dumpDatabase(page, DB)).stores.gymPlans);
  await pick(page, 'Dips');
  await page.waitForTimeout(300);
  const lines = (await stored(page)).sessions[0].exercises.map((line) => `${line.exerciseId}:${line.source}`);
  check('an exercise added in a planned workout is an extra of the day, directly after the one on the stage, and the plan is what it was', lines.join() === 'ex_bench_press:plan,ex_dip:extra,ex_lat_pulldown:plan,ex_plank:plan'
    && JSON.stringify((await dumpDatabase(page, DB)).stores.gymPlans) === plan, lines.join());
  await page.locator('.workout-row', { hasText: 'Latzug' }).click();
  await page.locator('.workout-stage__name', { hasText: /^Latzug$/ }).waitFor({ state: 'visible' });
  says = await outline(page);
  check('an exercise passed over stays under «Als Nächstes», and only the one with its set is «Erledigt»', says.progress === 'Oberkörper · 1 von 4 erledigt' && same(says.done, [true, false, false, false]) && says.now === 2
    && same(says.lists, [{ label: 'Als Nächstes', rows: ['Dips: Noch nie gemacht', 'Plank: Noch nie gemacht'] }, { label: 'Erledigt', rows: ['Bankdrücken: 1 Satz'] }]), JSON.stringify(says));

  // Through to the end by the bar alone: the next one after it, then the one before.
  const walked = [];
  const onward = async (next) => {
    walked.push((await outline(page)).bar[0]);
    await page.locator('.workout [data-scroll-port]').evaluate((el) => el.scrollTo(0, 200));
    await page.locator('.workout-step').click();
    await page.locator('.workout-stage__name', { hasText: new RegExp(`^${next}$`) }).waitFor({ state: 'visible' });
    await settle(page);
  };
  await typeSet(page, ['45', '10']);
  await onward('Plank');
  check('«Weiter» shows the next exercise from its head', (await page.locator('.workout [data-scroll-port]').evaluate((el) => el.scrollTop)) === 0);
  await typeSet(page, ['60']);
  await onward('Dips');
  await typeSet(page, [undefined, '10']);
  says = await outline(page);
  check('«Weiter» leads to the next exercise without a set, and then to the one before', same(walked, ['Weiter: Plank', 'Weiter: Dips']), walked.join(' | '));
  check('every exercise has a set: the bar ends the workout', same(says.bar, ['Training beenden', 'Übung hinzufügen']) && says.progress === 'Oberkörper · 3 von 4 erledigt', JSON.stringify(says));
  await page.locator('.workout-step').click();
  await closing(page).waitFor({ state: 'visible', timeout: 5000 }).catch(() => undefined);
  check('and it does: the closing stands, the workout is finished', (await closing(page).count()) === 1 && typeof (await stored(page)).sessions[0].finishedAt === 'string');
  check('no error on the page', errors.length === 0, errors.join(' | '));
  await ctx.close();
}

/* ── Another exercise in the place of one, and how one has gone ─────────── */

{
  const { ctx, page, errors } = await device(393, { day: FIRST });
  await start(page);
  await pick(page, 'Bankdrücken');
  await typeSet(page, ['80', '8']);
  await end(page);
  await leaveClosing(page);
  await storePlan(page);
  await ctx.clock.setSystemTime(noon(TODAY));
  await page.reload({ waitUntil: 'networkidle' });
  await home(page);
  const plan = JSON.stringify((await dumpDatabase(page, DB)).stores.gymPlans);
  await startPlan(page);
  const stage = (name) => page.locator('.workout-stage__name', { hasText: new RegExp(`^${name}$`) }).waitFor({ state: 'visible' });

  // «Zuletzt»: how the exercise has gone, over the workout.
  await page.locator('.workout-card__last').click();
  await page.locator('.gym-detail').waitFor({ state: 'visible' });
  await settle(page);
  const under = await beneath(page, '.gym-detail');
  check('«Zuletzt» opens how the exercise has gone, a layer over the workout, which takes no input beneath it', /Bankdrücken/.test(await page.locator('.gym-detail').innerText()) && under.fields > 0 && under.reachable.length === 0 && !under.took, JSON.stringify(under));
  await page.goBack();
  await page.locator('.gym-detail').waitFor({ state: 'detached' });
  check('Back closes it alone: the workout stands on the same exercise, its row untouched', (await workout(page).count()) === 1 && untyped(await open(page)) && greyReads(await open(page)) === '80 kg × 8 Wdh.', greyReads(await open(page)));

  // «Übung tauschen»: the search, for one exercise in the place of another.
  const openSwap = async (name) => {
    await page.getByRole('button', { name: `${name} gegen eine andere Übung tauschen`, exact: true }).click();
    await page.locator('.gym-picker__row').first().waitFor({ state: 'visible' });
    await settle(page);
  };
  const take = async (name) => {
    await page.getByRole('textbox', { name: 'Suchen' }).fill(name);
    await page.waitForTimeout(250);
    await page.locator('.gym-picker__row').filter({ has: page.locator('.gym-picker__name', { hasText: new RegExp(`^${name}$`) }) }).click();
    await stage(name);
    await settle(page);
  };
  await openSwap('Bankdrücken');
  const search = await page.evaluate(() => ({
    title: document.querySelector('.sheet__title')?.textContent.trim(),
    typing: document.activeElement?.matches('input') ?? false,
    group: [...document.querySelectorAll('.sheet [role="group"][aria-label="Muskelgruppe"] button[aria-pressed="true"]')].map((chip) => chip.textContent.trim()).join(),
    marked: document.querySelectorAll('.gym-picker__row[aria-pressed]').length,
    footer: [...document.querySelectorAll('.sheet__footer button')].map((button) => button.textContent.trim()),
  }));
  check('the search opens on the muscle of the one that is swapped, without a keypad and without marks', search.title === 'Bankdrücken tauschen' && !search.typing && search.group === 'Brust' && search.marked === 0 && !search.footer.some((word) => /hinzufügen/.test(word)), JSON.stringify(search));
  await shot(page, 393, 'workout-swap');
  await take('Schrägbank Langhantel');
  let says = await outline(page);
  check('one tap swaps: the new exercise stands in the same place, the old one has gone, and nothing is stored yet', says.now === 0 && same(says.lists.map((list) => list.rows), [['Latzug: Noch nie gemacht', 'Plank: Noch nie gemacht']]) && (await stored(page)).sessions.length === 1, JSON.stringify(says));
  check('it is said, with its way back', plain(await page.locator('.toast').innerText()).startsWith('Schrägbank Langhantel statt Bankdrücken'), plain(await page.locator('.toast').innerText()));
  await page.locator('.toast__action', { hasText: 'Rückgängig' }).click();
  await stage('Bankdrücken');
  says = await outline(page);
  check('«Rückgängig» puts the first one back in its place', says.now === 0 && says.done.length === 3 && greyReads(await open(page)) === '80 kg × 8 Wdh.', JSON.stringify(says));

  // With a set the first one stays, and the other stands directly after it.
  await typeSet(page, ['80', '8']);
  await openSwap('Bankdrücken');
  await take('Schrägbank Langhantel');
  const lines = (await stored(page)).sessions.find((session) => session.date === TODAY).exercises.map((line) => line.exerciseId);
  says = await outline(page);
  check('an exercise with a set keeps it and stays, the other directly after it', lines.join() === 'ex_bench_press,ex_incline_bench_press,ex_lat_pulldown,ex_plank'
    && of((await stored(page)).sets, 'ex_bench_press', TODAY).length === 1 && says.now === 1 && says.progress === 'Oberkörper · 1 von 4 erledigt', `${lines.join()} — ${JSON.stringify(says)}`);
  check('the plan is what it was', JSON.stringify((await dumpDatabase(page, DB)).stores.gymPlans) === plan);

  check('no error on the page', errors.length === 0, errors.join(' | '));
  await ctx.close();
}

/* ── Every width: nothing cut off, targets of 44px, text at its pixels ──── */

for (const width of WIDTHS) {
  const { ctx, page, errors } = await device(width);
  await start(page);
  await shot(page, width, 'workout-empty');

  // The widest row there is: an assistance in pounds with two decimals.
  for (const name of ['Bankdrücken', 'Plank', 'Klimmzüge assistiert']) await pick(page, name);
  await page.getByRole('button', { name: 'Pfund', exact: true }).click();
  await typeInto(field(page, 'Hilfsgewicht in Pfund, Klimmzüge assistiert, Satz 1'), '132,28');
  await typeInto(field(page, 'Wiederholungen, Klimmzüge assistiert, Satz 1'), '12');
  await confirm(page);
  await another(page);
  await settle(page);

  const measure = (name) => measureScreen(page, width, name);
  await measure('an assisted exercise in pounds');
  await shot(page, width, 'workout-wide');

  // The three states of a row on one screen: done, a warm-up, open — with the lists beneath.
  await page.locator('.workout-row', { hasText: 'Bankdrücken' }).click();
  await page.locator('.workout-stage__name', { hasText: /^Bankdrücken$/ }).waitFor({ state: 'visible' });
  await typeInto(field(page, 'Gewicht in Kilogramm, Bankdrücken, Satz 1'), '40');
  await typeInto(field(page, 'Wiederholungen, Bankdrücken, Satz 1'), '12');
  await confirm(page);
  await page.getByRole('button', { name: 'Aufwärmsatz: Satz 1 von Bankdrücken', exact: true }).click();
  // A warm-up is no working set: the row stands by itself still.
  await page.locator('.workout-set--open').waitFor({ state: 'visible' });
  await typeInto(field(page, 'Gewicht in Kilogramm, Bankdrücken, Satz 2'), '62,5');
  await typeInto(field(page, 'Wiederholungen, Bankdrücken, Satz 2'), '8');
  await confirm(page);
  await another(page);
  await settle(page);
  await measure('an exercise with its rows');
  await shot(page, width, 'workout');

  await page.locator('.workout-row', { hasText: 'Plank' }).click();
  await page.locator('.workout-stage__name', { hasText: /^Plank$/ }).waitFor({ state: 'visible' });
  await typeInto(field(page, 'Sekunden, Plank, Satz 1'), '60');
  await confirm(page);
  await another(page);
  await settle(page);
  await measure('a hold');
  await shot(page, width, 'workout-hold');

  // Filled by a pill, and held at «Beenden»: the row says what it waits for.
  await page.locator('.workout-pill').first().click();
  await endButton(page).click();
  await page.locator('.workout-card__missing', { hasText: 'Satz 2 ist noch nicht bestätigt.' }).waitFor({ state: 'visible', timeout: 4000 }).catch(() => undefined);
  await measure('a row that waits for its check');
  await shot(page, width, 'workout-unconfirmed');
  await page.getByRole('button', { name: 'Plank gegen eine andere Übung tauschen', exact: true }).click();
  await page.locator('.gym-picker__row').first().waitFor({ state: 'visible' });
  await settle(page);
  const chosen = await page.locator('.sheet .filter-row button[aria-pressed="true"]').first().evaluate((chip) => {
    const box = chip.getBoundingClientRect();
    return { muscle: chip.textContent.trim(), left: Math.round(box.left), right: Math.round(box.right) };
  });
  check(`${width}: the muscle chosen for a swap stands in sight, however far to the right its chip is`, chosen.muscle === 'Rumpf' && chosen.left >= 0 && chosen.right <= width, JSON.stringify(chosen));
  await measure('the search as a swap');
  await shot(page, width, 'workout-swap');
  await page.keyboard.press('Escape');

  check(`${width}: no error on the page`, errors.length === 0, errors.join(' | '));
  await ctx.close();
}


/* ── Block 3b: a record live, the question, the closing ─────────────────── */

/** The done rows with what block 3b adds: the record's frame and the note. */
const marks = (page) =>
  page.locator('.workout-card .workout-set--done').evaluateAll((list) =>
    list.map((row) => ({
      record: row.hasAttribute('data-record'),
      fresh: row.hasAttribute('data-fresh'),
      note: (row.querySelector('.workout-set__note')?.textContent ?? '').replace(/\s+/g, ' ').trim(),
    })),
  );
const windowOf = (page) =>
  page.evaluate(() => {
    const frame = document.querySelector('.workout-window');
    const lit = [...(frame?.querySelectorAll('[data-lit]') ?? [])];
    return {
      label: frame?.getAttribute('aria-label') ?? '',
      lit: frame?.hasAttribute('data-lit') ?? false,
      pictures: lit.length,
      loaded: lit.every((picture) => picture.complete && picture.naturalWidth > 0),
      canvases: document.querySelectorAll('.workout canvas').length,
    };
  });
/** The closing as it reads. */
const closingOf = (page) =>
  page.evaluate(() => {
    const plain = (text) => (text ?? '').replace(/\s+/g, ' ').trim();
    const root = document.querySelector('.workout--done');
    const figure = (metric) => root?.querySelector(`[data-metric="${metric}"] dd`);
    return {
      label: plain(root?.querySelector('.done-stage__bar .done-stage__label')?.textContent),
      name: plain(root?.querySelector('.done-stage__name')?.textContent),
      duration: plain(figure('duration')?.textContent),
      sets: plain(figure('sets')?.textContent),
      better: plain(figure('better')?.querySelector('[aria-hidden]')?.textContent),
      betterUp: figure('better')?.hasAttribute('data-up') ?? false,
      betterSize: figure('better') ? parseFloat(getComputedStyle(figure('better')).fontSize) : 0,
      title: plain(root?.querySelector('.done-against__title')?.textContent),
      rows: [...(root?.querySelectorAll('.done-exercise') ?? [])].map((row) => ['name', 'set', 'says'].map((part) => plain(row.querySelector(`.done-exercise__${part}`)?.textContent)).join(' | ')),
      week: plain(root?.querySelector('.done-week__count')?.textContent),
      weekText: plain(root?.querySelector('.done-week__text')?.textContent),
      weekBars: [...(root?.querySelectorAll('.done-week__bar i') ?? [])].map((bar) => bar.hasAttribute('data-on')),
      body: root?.querySelector('.done-stage__body')?.getAttribute('aria-label') ?? '',
      lit: [...(root?.querySelectorAll('.done-stage__body [data-lit]') ?? [])].map((picture) => `${picture.getAttribute('data-lit')}:${picture.getAttribute('data-tone')}`),
      most: [...(root?.querySelectorAll('.done-stage__most [data-muscle]') ?? [])].map((entry) => plain(entry.textContent)),
      canvases: root?.querySelectorAll('canvas').length ?? 0,
      buttons: [...(root?.querySelectorAll('.done__bar button') ?? [])].map((button) => plain(button.textContent)),
    };
  });

for (const width of WIDTHS) {
  const { ctx, page, errors } = await device(width, { day: FIRST });
  const main = width === 393;
  const KG = (n) => `Gewicht in Kilogramm, Bankdrücken, Satz ${n}`;
  const REPS = (n) => `Wiederholungen, Bankdrücken, Satz ${n}`;

  // The first day sets the mark (A7).
  await start(page);
  await pick(page, 'Bankdrücken');
  await typeInto(field(page, KG(1)), '80');
  await typeInto(field(page, REPS(1)), '8');
  await confirm(page);
  await another(page);
  await typeSet(page, ['80', '8']);
  if (main) {
    const first = await marks(page);
    check('the first day of an exercise sets the mark: no record and no note', first.length === 2 && first.every((row) => !row.record && row.note === ''), JSON.stringify(first));
    check('and its muscle is not lit in the window', !(await windowOf(page)).lit, JSON.stringify(await windowOf(page)));
  }
  await end(page);
  await settle(page);
  if (main) {
    const said = await closingOf(page);
    check('the closing of a first day: two sets, the exercise for the first time, and no figure for a comparison there is none of', said.label === 'Training beendet' && said.name === 'Freies Training' && said.sets === '2' && said.better === '' && said.title === 'Deine Übungen' && same(said.rows, ['Bankdrücken | 80 kg × 8 | erstes Mal']), JSON.stringify(said));
    check('and nothing is said of how its groups stand: there is nothing to compare yet', said.most.length === 0, said.most.join(' / '));
    check('its duration is read from when the sets were saved: two in the same minute are one minute, never nought', said.duration === '1 min', said.duration);
    check('the week stands against its target, with one sentence in training days', said.week === '1 / 3' && JSON.stringify(said.weekBars) === JSON.stringify([true, false, false]) && said.weekText === 'Noch ein Trainingstag, und die Woche ist gehalten.', `${said.week} — ${said.weekText}`);
    check('a free workout offers «Als Plan speichern» beside «Fertig»', JSON.stringify(said.buttons) === JSON.stringify(['Als Plan speichern', 'Fertig']), said.buttons.join(' | '));
  }
  await measureScreen(page, width, 'the closing of a first day');
  await shot(page, width, 'done-first');
  await leaveClosing(page);
  await home(page);

  // A week later: the second session reports a record.
  await ctx.clock.setSystemTime(noon(TODAY));
  await page.reload({ waitUntil: 'networkidle' });
  await home(page);
  await start(page);
  await pick(page, 'Bankdrücken');
  await typeSet(page, ['82,5', '8'], { confirm: false });
  await page.locator('.workout-set__confirm').click();
  await page.waitForFunction(() => document.querySelector('.workout-card .workout-set--done[data-record]') !== null, null, { timeout: 5000 }).catch(() => undefined);
  if (main) {
    const fell = await marks(page);
    check('a set that beats the record says «Rekord» with what it is more, and its row pulses once', fell.length === 1 && fell[0].record && fell[0].fresh && fell[0].note === 'Rekord +2,5 kg', JSON.stringify(fell));
    const lit = await windowOf(page);
    check('the muscle is lit in the window: a picture over the still, and no second 3D body', lit.lit && lit.pictures >= 1 && lit.loaded && lit.canvases === 0 && lit.label === 'Ausschnitt des Körpers: Brust, Rekord', JSON.stringify(lit));
    await page.waitForFunction(() => document.querySelector('.workout-card .workout-set--done[data-fresh]') === null, null, { timeout: 4000 }).catch(() => undefined);
    const stands = await marks(page);
    check('the pulse runs once and the row stays marked', stands[0].record && !stands[0].fresh, JSON.stringify(stands));
    const frame = await page.evaluate(() => {
      const row = document.querySelector('.workout-card .workout-set--done[data-record]');
      const style = getComputedStyle(row);
      const check = getComputedStyle(row.querySelector('.workout-set__checkMark'));
      const root = getComputedStyle(document.documentElement);
      const probe = document.createElement('i');
      document.body.append(probe);
      const resolved = (name) => { probe.style.color = `var(${name})`; return getComputedStyle(probe).color; };
      const read = { surface: resolved('--state-up-surface'), up: resolved('--state-up') };
      probe.remove();
      // The edge is drawn inside the row and the ring outside it: two shadows, and no border to move the row's content.
      return { background: style.backgroundColor, shadow: style.boxShadow, check: check.backgroundColor, ...read, root: root.getPropertyValue('--state-up').trim() };
    });
    check('the record row is the contract\'s: the surface, edge and check of a rise, and a ring', frame.background === frame.surface && frame.shadow.includes(`${frame.up} 0px 0px 0px 1px inset`) && /0px 0px 0px 4px/.test(frame.shadow) && frame.check === frame.up, JSON.stringify(frame));
  } else {
    await page.waitForTimeout(1100);
  }

  // More than last time at this place, and no record: a quiet note.
  await typeInto(field(page, KG(2)), '80');
  await typeInto(field(page, REPS(2)), '9');
  await confirm(page);
  await page.waitForTimeout(1100);
  if (main) {
    const quiet = await marks(page);
    check('a set that only beats last time carries a quiet note, and no frame', quiet.length === 2 && !quiet[1].record && quiet[1].note === 'Besser als letztes Mal: +1 Wdh.', JSON.stringify(quiet));
    const sets = of((await stored(page)).sets, 'ex_bench_press', TODAY);
    const keys = [...new Set(sets.flatMap((set) => Object.keys(set)))].sort().join();
    check('nothing of a record is stored: a set is what was done', keys === 'capturedDayV1,createdAt,date,exerciseId,id,loadType,order,reps,sessionId,shares,weightGrams,weightUnit', keys);
  }
  await another(page);
  await settle(page);
  await measureScreen(page, width, 'a record row and a quiet note');
  await shot(page, width, 'workout-record');

  // Far above anything the exercise has seen: asked first (O3).
  await typeInto(field(page, KG(3)), '800');
  await typeInto(field(page, REPS(3)), '9');
  await page.locator('.workout-set__confirm').click();
  await page.locator('.sheet').waitFor({ state: 'visible' });
  await settle(page);
  if (main) {
    const sheet = plain(await page.locator('.sheet').innerText());
    check('a load far above the highest is asked about, with the figure and what it is more', /Stimmt das\?/.test(sheet) && /800 kg × 9/.test(sheet) && /Deine höchste Last bei dieser Übung: 82,5 kg\. Das wäre mehr als neunmal so viel\./.test(sheet), sheet);
    check('«Korrigieren» is the main button and «… stimmt» the second', plain(await page.locator('.sheet__footer .button--primary').innerText()) === 'Korrigieren' && plain(await page.locator('.sheet__footer .button--secondary').innerText()) === '800 kg stimmt');
    check('nothing is stored until the answer', of((await stored(page)).sets, 'ex_bench_press', TODAY).length === 2);
  }
  {
    const cut = await clipped(page);
    check(`${width} the question: nothing cut sideways`, cut.length === 0, cut.slice(0, 6).join(' | '));
    const small = await smallTargets(page, { height: 44, width: 44 });
    check(`${width} the question: every control is a target of 44px`, small.length === 0, small.slice(0, 8).join(' | '));
    const text = await textContrast(page);
    const weak = text.filter((run) => run.ratio < (run.large ? LARGE : BODY));
    check(`${width} the question: every text at 4.5:1 at its pixels (${text.length} runs, lowest ${Math.min(...text.map((run) => run.ratio)).toFixed(2)})`, text.length > 0 && weak.length === 0,
      weak.map((run) => `${run.className} "${run.text}" ${run.ratio}`).join(' | ').slice(0, 400));
  }
  await shot(page, width, 'workout-question');
  await page.getByRole('button', { name: 'Korrigieren', exact: true }).click();
  await page.locator('.sheet').waitFor({ state: 'detached' });
  if (main) {
    check('«Korrigieren» stores nothing and keeps the row as it was typed', of((await stored(page)).sets, 'ex_bench_press', TODAY).length === 2 && reads(await open(page)) === '800 kg × 9 Wdh.', reads(await open(page)));
    await page.locator('.workout-set__confirm').click();
    await page.locator('.sheet').waitFor({ state: 'visible' });
    await page.goBack();
    await page.locator('.sheet').waitFor({ state: 'detached' });
    check('Back closes the question like «Korrigieren»: nothing stored, the workout still open', of((await stored(page)).sets, 'ex_bench_press', TODAY).length === 2 && (await workout(page).count()) === 1);
  }
  await typeInto(field(page, KG(3)), '85');
  await typeInto(field(page, REPS(3)), '8');
  await confirm(page);
  await page.waitForTimeout(1100);

  // «Beenden»: what was done today.
  await end(page);
  await settle(page);
  if (main) {
    const said = await closingOf(page);
    check('the closing counts the sets, and the exercises that went better than last time', said.sets === '3' && said.better === '1 / 1' && said.betterUp && said.betterSize >= 24, JSON.stringify({ sets: said.sets, better: said.better, up: said.betterUp, size: said.betterSize }));
    check('a record stands with its exercise, its set and what it is more than the record before', said.title === 'Heute gegen letztes Mal' && same(said.rows, ['Bankdrücken | 85 kg × 8 | Rekord +5 kg']), `${said.title}: ${said.rows.join(' / ')}`);
    check('the body is a picture with what was trained today, and no second 3D body', said.body === 'Der Körper mit dem, was in diesem Training trainiert wurde: Brust, Trizeps. Grün, weil besser als letztes Mal: Brust, Trizeps.' && said.lit.some((group) => group.startsWith('chest:')) && said.canvases === 0, `${said.body} ${said.lit.join(' ')}`);
    // Two sets of 80 kg × 8 last week, three today: over as many as both days have (D274), 82,5 and 85 kg × 8 against them.
    check('the two groups that did most of the work stand with their figure', JSON.stringify(said.most) === JSON.stringify(['Brust +4,7 %', 'Trizeps +4,7 %']), said.most.join(' / '));
    // Which side: the one the day's sets went to more, by their shares (D241) — a bench press faces the front.
    check('the body stands from the front after a day of bench presses', (await page.locator('.done-stage__body').getAttribute('data-side')) === 'front', await page.locator('.done-stage__body').getAttribute('data-side'));
    const finished = (await stored(page)).sessions.find((session) => session.date === TODAY);
    const keys = Object.keys(finished ?? {}).sort().join();
    check('the workout is finished, and nothing of the closing is stored on it', typeof finished?.finishedAt === 'string' && !/record|duration|minutes|summary/.test(keys), keys);
  }
  await measureScreen(page, width, 'the closing with a record');
  await shot(page, width, 'done');

  // «Als Plan speichern».
  await page.getByRole('button', { name: 'Als Plan speichern', exact: true }).click();
  await page.locator('.sheet').waitFor({ state: 'visible' });
  await settle(page);
  {
    const small = await smallTargets(page, { height: 44, width: 44 });
    check(`${width} «Als Plan speichern»: every control is a target of 44px`, small.length === 0, small.slice(0, 8).join(' | '));
    const text = await textContrast(page);
    const weak = text.filter((run) => run.ratio < (run.large ? LARGE : BODY));
    check(`${width} «Als Plan speichern»: every text at 4.5:1 at its pixels (${text.length} runs)`, text.length > 0 && weak.length === 0, weak.map((run) => `${run.className} "${run.text}" ${run.ratio}`).join(' | ').slice(0, 400));
  }
  await shot(page, width, 'done-plan');
  if (main) {
    await page.locator('.sheet input').fill('Dienstag');
    await page.goBack();
    await page.locator('.sheet').waitFor({ state: 'detached' });
    check('Back closes the sheet and leaves the closing standing, with nothing saved', (await closing(page).count()) === 1 && (await dumpDatabase(page, DB)).stores.gymPlans.every((plan) => plan.name !== 'Dienstag'));
    await page.getByRole('button', { name: 'Als Plan speichern', exact: true }).click();
    await page.locator('.sheet').waitFor({ state: 'visible' });
    check('and the name typed stands again (D200)', (await page.locator('.sheet input').inputValue()) === 'Dienstag', await page.locator('.sheet input').inputValue());
    await page.getByRole('button', { name: 'Plan speichern', exact: true }).click();
    await page.locator('.done__saved').waitFor({ state: 'visible' });
    const plans = (await dumpDatabase(page, DB)).stores.gymPlans.filter((plan) => plan.name === 'Dienstag');
    check('the plan is saved with the exercises of the day', plans.length === 1 && plans[0].name === 'Dienstag' && plans[0].exercises.map((line) => line.exerciseId).join() === 'ex_bench_press', JSON.stringify(plans.map((plan) => [plan.name, plan.exercises.map((line) => line.exerciseId)])));
    check('and the closing says so instead of offering it again', (await page.locator('.done__bar').innerText()).replace(/\s+/g, ' ').trim() === 'Als Plan gespeichert Fertig', (await page.locator('.done__bar').innerText()).replace(/\s+/g, ' '));
    // Back leads into the workout again, and nothing is undone by that; from there it leaves.
    await page.goBack();
    await closing(page).waitFor({ state: 'detached' });
    await settle(page);
    check('Back leads from the closing into the workout, with its sets', (await workout(page).count()) === 1 && (await done(page)).length === 3, JSON.stringify((await done(page)).map(reads)));
    await page.goBack();
    await gone(page);
    await home(page);
    check('and Back again leaves it: it stays ended, and the dock offers «Training starten»', (await dockSays(page, 'Training starten')) === 'Training starten', await dock(page).innerText());
  }
  check(`${width} block 3b: no error on the page`, errors.length === 0, errors.join(' | '));
  await ctx.close();
}

/* ── A saved workout stands in chart and body at once ───────────────────── */

{
  const { ctx, page, errors } = await device(393);
  await seedGym(page);
  await page.reload({ waitUntil: 'networkidle' });
  await home(page);
  await page.locator('.home-stage .body-viewer[data-drawn]').waitFor({ timeout: 30000 }).catch(() => undefined);
  await settle(page);

  /** What Home says of the chest: its row and the tone the body draws. */
  const chestOnHome = () =>
    page.evaluate(() => {
      const row = document.querySelector('.home .muscle-row__button[data-muscle="chest"]');
      const drawn = Object.fromEntries((document.querySelector('.home-stage .body-viewer')?.getAttribute('data-drawn') ?? '').split(' ').map((part) => part.split(':')));
      return {
        state: row?.getAttribute('data-state') ?? null,
        figure: row?.querySelector('.muscle-row__figure')?.textContent?.replace(/\s+/g, ' ').trim() ?? null,
        text: (row?.textContent ?? '').replace(/\s+/g, ' ').trim(),
        drawn: drawn.chest ?? null,
      };
    });
  /** The bench press in its detail: the days it lists, each with its sets. */
  const benchDays = async () => {
    await openMuscles(page, { wait: 800 });
    await openGroupSheet(page, 'chest');
    const sheet = await page.evaluate(() => ({
      figure: document.querySelector('.sheet--detents .muscle-sheet__figure, .sheet--detents .muscle-sheet__change')?.textContent?.replace(/\s+/g, ' ').trim() ?? null,
      text: (document.querySelector('.sheet--detents')?.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 160),
    }));
    await openSheetExercise(page, 'Bankdrücken');
    const days = await page.locator('.gym-detail__day').evaluateAll((list) => list.map((day) => day.textContent.replace(/\s+/g, ' ').trim()));
    const head = await page.evaluate(() => document.querySelector('.gym-detail__change')?.textContent?.replace(/\s+/g, ' ').trim() ?? null);
    await closeExercise(page);
    await closeGroupSheet(page);
    await page.locator('.stage-header .stage-button').first().click();
    await home(page);
    return { sheet, days, head };
  };

  const before = { home: await chestOnHome(), bench: await benchDays() };
  check('before the workout, the chest stands on Home with a state and a figure, and the bench press lists its days',
    before.home.state !== null && before.home.figure !== null && before.bench.days.length >= 4 && !/^Dienstag · 17\. November/.test(before.bench.days[0] ?? ''), JSON.stringify(before.home));

  // One workout today, well under what the bench press has been: its trend moves.
  await start(page);
  await pick(page, 'Bankdrücken');
  for (let at = 1; at <= 3; at += 1) {
    await typeInto(field(page, `Gewicht in Kilogramm, Bankdrücken, Satz ${at}`), '40');
    await typeInto(field(page, `Wiederholungen, Bankdrücken, Satz ${at}`), '5');
    await confirm(page);
    if (at < 3 && (await open(page)) === null) await another(page);
  }
  await end(page);
  await leaveClosing(page);
  await home(page);
  await settle(page);

  // No reload: the screens read the sets again by themselves.
  const after = { home: await chestOnHome(), bench: null };
  check('Home\'s row of the chest reads today\'s sets at once: another figure', after.home.figure !== before.home.figure && after.home.figure !== null, `${before.home.figure} → ${after.home.figure}`);
  const TONE = { rising: 'up', holding: 'hold', new: 'hold', falling: 'down', overdue: 'down' };
  check('and the body draws the chest in the tone of the state its row says', after.home.drawn !== null && after.home.drawn === TONE[after.home.state], `${after.home.state}: ${after.home.drawn}`);
  after.bench = await benchDays();
  check('the exercise detail lists today first, with every set of it', /^Dienstag · 17\. November/.test(after.bench.days[0] ?? '') && /40 kg × 5 ?40 kg × 5 ?40 kg × 5/.test(after.bench.days[0] ?? ''), after.bench.days[0]);
  check('and its one change is another than before', after.bench.head !== before.bench.head, `${before.bench.head} → ${after.bench.head}`);
  check('every day before today reads as it did', JSON.stringify(after.bench.days.slice(1)) === JSON.stringify(before.bench.days.slice(0, after.bench.days.length - 1)),
    `${after.bench.days.slice(1, 3).join(' / ')} — ${before.bench.days.slice(0, 2).join(' / ')}`);
  check('no error on the page', errors.length === 0, errors.join(' | '));
  await ctx.close();
}

/* A short phone, and more sets than fit above the bar. */
{
  const { ctx, page, errors } = await device(375);
  await page.setViewportSize({ width: 375, height: 667 });
  await start(page);
  await pick(page, 'Bankdrücken');
  const places = [];
  for (let at = 1; at <= 7; at += 1) {
    await another(page);
    places.push(await page.evaluate(() => {
      const box = (selector) => document.querySelector(selector)?.getBoundingClientRect();
      return { check: Math.round(box('.workout-set__confirm').top), ends: Math.round((box('.workout-pills') ?? box('.workout-set--open')).bottom), bar: Math.round(box('.workout__bar').top) };
    }));
    await typeInto(field(page, `Gewicht in Kilogramm, Bankdrücken, Satz ${at}`), '60');
    await typeInto(field(page, `Wiederholungen, Bankdrücken, Satz ${at}`), '8');
    await confirm(page);
  }
  check('375x667: every open row stands with its pills above the bar', places.every((row) => row.ends <= row.bar), JSON.stringify(places));
  check('and once the page moves along, the check of every next row stays where the thumb is', new Set(places.slice(-3).map((row) => row.check)).size === 1, places.map((row) => row.check).join(', '));
  await another(page);
  await typeInto(field(page, 'Gewicht in Kilogramm, Bankdrücken, Satz 8'), '60');
  await page.locator('.workout-set__confirm').click();
  const at = await page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? '');
  check('the check of a row with a weight alone says what is missing, and the caret stands there', (await missing(page)) === 'Trag zuerst die Wiederholungen ein.' && at === 'Wiederholungen, Bankdrücken, Satz 8', `${await missing(page)} — ${at}`);
  check('no error on the page', errors.length === 0, errors.join(' | '));
  await ctx.close();
}

await browser.close();
process.exit(summary() ? 0 : 1);
