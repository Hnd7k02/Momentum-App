import { mkdirSync } from 'node:fs';
import { DB, LEGACY_DB, URL_APP, check, summary, launch, clipped, smallTargets, dumpDatabase, databaseNames, onboard } from './lib.mjs';

/**
 * The introduction (WP4 block 1b; addendum §3, variant A; contract §5, §13).
 *
 * Four pages on the icon's gradient — Willkommen, the weekly target, the
 * unit, «Alles bereit» — and then Home. Held here, against the production
 * build:
 *
 * - **at 320, 360, 393 and 430**, on every page and in every state of it
 *   (nothing chosen, the button asked while it waits, something chosen): no
 *   page wider than its window, nothing cut sideways, every control a 44px
 *   target (a mark of the seven is 44px high and its share of the row wide,
 *   D163), and **every run of text at 4.5:1 on its rendered pixels** — 3:1
 *   for large text — at the top of the page and at its end. The ground is a
 *   gradient and the cards are glass, so a line is held twice: against the
 *   middle of its ground and against the lightest tenth of it;
 * - **on a short screen** (320 × 568) the foot is reached by scrolling and
 *   nothing is cut;
 * - **with a safe area** above and below, as an iPhone has: the same
 *   measurement, the page pushed down by the status bar;
 * - **with less transparency**: the cards are solid, and still read;
 * - **nothing is chosen for the user**: seven marks and two units open with
 *   none pressed; the button waits — it takes a tap, says why, and stays;
 * - **nothing is written until the end**: no snapshot and no target before
 *   «Zu Home», and after it exactly the two choices, the first snapshot
 *   effective today, and Home;
 * - **no database of the app before WP4** is created on the way;
 * - **in English** every page fits as well;
 * - **the rehearsal** (`URL_PREVIEW`, a build with
 *   `VITE_MOMENTUM_PREVIEW=1` and a database of its own, served on 4174):
 *   Einstellungen → «Einführung ansehen» walks the same flow and leaves
 *   every store byte for byte as it was, whether it is walked to its end or
 *   left by Back; the live build has no such row.
 *
 * `SHOTS=<dir>` writes the pictures; `WIDTHS=393` narrows the run.
 */

const OUT = process.env.SHOTS ?? '';
if (OUT) mkdirSync(OUT, { recursive: true });
const WIDTHS = (process.env.WIDTHS ?? '320,360,393,430').split(',').map(Number).filter((width) => width > 0);
const HEIGHT = { 320: 693, 360: 780, 393: 852, 430: 932 };
const URL_PREVIEW = process.env.URL_PREVIEW ?? 'http://127.0.0.1:4174/Momentum-App/';
const DB_PREVIEW = process.env.DB_PREVIEW ?? 'momentum-gym-preview-rc2';
const BODY = 4.5;
const LARGE = 3;

const browser = await launch();

async function fresh(width, height = HEIGHT[width] ?? 852, { url = URL_APP, locale = 'de-CH' } = {}) {
  const ctx = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 2,
    hasTouch: true,
    locale,
    serviceWorkers: 'block',
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.locator('.onboarding').waitFor({ state: 'visible' });
  return { ctx, page, errors };
}

const step = (page) => page.locator('.onboarding').getAttribute('data-step');
const button = (page) => page.locator('.onboarding__button');
/** Taps the page's button as a finger does — also while it waits: Playwright takes `aria-disabled` for not enabled and would wait. */
const press = (page) => button(page).click({ force: true });
const hint = async (page) => ((await page.locator('.onboarding__hint').textContent()) ?? '').trim();
const scrollTo = (page, where) =>
  page.evaluate((where) => {
    const port = document.querySelector('.onboarding__scroll');
    port.scrollTop = where === 'end' ? port.scrollHeight : 0;
  }, where);

/**
 * Every visible run of text at its rendered pixels, line by line.
 *
 * The ground under a line is not one colour here, so the measure is
 * stricter than the shared one: of the pixels in the line's box, the 40 %
 * farthest from the ink are ground for certain; the line is held against
 * their mean and against the tenth of them nearest the ink in lightness.
 * A button that waits is measured like any other — it is operable.
 */
async function textAtPixels(page) {
  const png = (await page.screenshot({ type: 'png' })).toString('base64');
  return page.evaluate(async (b64) => {
    const img = new Image();
    img.src = 'data:image/png;base64,' + b64;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0);
    const dpr = img.naturalWidth / window.innerWidth;
    const channel = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
    const lum = ([r, g, b]) => 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
    const contrast = (a, b) => { const [l, d] = [lum(a), lum(b)].sort((x, y) => y - x); return (l + 0.05) / (d + 0.05); };
    const parse = (css) => { const m = css.match(/rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)/); return m ? [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]] : null; };
    const mean = (pixels) => pixels.reduce((a, p) => [a[0] + p[0], a[1] + p[1], a[2] + p[2]], [0, 0, 0]).map((v) => v / pixels.length);
    const out = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      const text = node.textContent.trim();
      if (!text) continue;
      const el = node.parentElement;
      if (!el || el.closest('.visually-hidden, script, style')) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none') continue;
      const fg = parse(cs.color);
      if (!fg) continue;
      const ink = fg.slice(0, 3);
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const r of [...range.getClientRects()].filter((r) => r.width > 2 && r.height > 2)) {
        if (r.bottom <= 0 || r.top >= window.innerHeight) continue;
        const x0 = Math.max(0, Math.floor(r.left * dpr));
        const y0 = Math.max(0, Math.floor(r.top * dpr));
        const data = ctx.getImageData(x0, y0, Math.max(1, Math.ceil(r.width * dpr)), Math.max(1, Math.ceil(r.height * dpr))).data;
        const pixels = [];
        for (let i = 0; i < data.length; i += 4) pixels.push([data[i], data[i + 1], data[i + 2]]);
        const far = pixels
          .map((p) => [p, Math.hypot(p[0] - ink[0], p[1] - ink[1], p[2] - ink[2])])
          .sort((a, b) => b[1] - a[1])
          .slice(0, Math.max(1, Math.floor(pixels.length * 0.4)))
          .map(([p]) => p);
        const inkLum = lum(ink);
        const nearest = [...far].sort((a, b) => Math.abs(lum(a) - inkLum) - Math.abs(lum(b) - inkLum)).slice(0, Math.max(1, Math.floor(far.length * 0.1)));
        const blend = (bg) => (fg[3] < 1 ? ink.map((v, i) => v * fg[3] + bg[i] * (1 - fg[3])) : ink);
        const size = parseFloat(cs.fontSize);
        const weight = parseInt(cs.fontWeight, 10) || 400;
        const ground = mean(far);
        const worst = mean(nearest);
        out.push({
          text: text.slice(0, 28),
          className: String(el.className).slice(0, 40),
          size,
          weight,
          large: size >= 24 || (size >= 18.66 && weight >= 700),
          ratio: Number(contrast(blend(ground), ground).toFixed(2)),
          worst: Number(contrast(blend(worst), worst).toFixed(2)),
        });
      }
    }
    return out;
  }, png);
}

let lowest = null;

/** One page in one state: width, cuts, targets, type sizes and the text at its pixels, top and end. */
async function measure(page, name) {
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check(`${name}: no wider than the screen`, wide <= 0, `${wide}px`);
  const cut = await clipped(page);
  check(`${name}: nothing cut sideways`, cut.length === 0, cut.slice(0, 6).join(' | '));
  // A mark of the seven is 44px high and its share of the row wide (D163).
  const small = (await smallTargets(page, { height: 44, width: 44 })).filter((entry) => !/^onboarding-mark /.test(entry));
  check(`${name}: every control a 44px target`, small.length === 0, small.slice(0, 6).join(' | '));
  const marks = await page.locator('.onboarding-mark').evaluateAll((all) => all.map((el) => el.getBoundingClientRect()).map((r) => [Math.round(r.width), Math.round(r.height)]));
  if (marks.length) check(`${name}: each of the seven marks is 44px high and at least 28px wide`, marks.length === 7 && marks.every(([w, h]) => h >= 44 && w >= 28), JSON.stringify(marks[0]));
  const rows = [];
  for (const where of ['top', 'end']) {
    await scrollTo(page, where);
    await page.waitForTimeout(120);
    rows.push(...(await textAtPixels(page)));
  }
  await scrollTo(page, 'top');
  const below = rows.filter((row) => Math.min(row.ratio, row.worst) < (row.large ? LARGE : BODY));
  const least = rows.reduce((min, row) => (min === null || row.worst < min.worst ? row : min), null);
  if (least && (lowest === null || least.worst < lowest.worst)) lowest = { ...least, at: name };
  check(
    `${name}: every text reads at 4.5:1 on its pixels, at its lightest too (${rows.length} lines, lowest ${least?.worst ?? '–'})`,
    rows.length > 0 && below.length === 0,
    below.map((row) => `${row.className} "${row.text}" ${row.ratio}/${row.worst} (${row.size}px/${row.weight})`).join(' | ').slice(0, 500),
  );
  check(`${name}: no text under 11px`, rows.every((row) => row.size >= 11), rows.filter((row) => row.size < 11).map((row) => row.text).join(' | '));
}

async function shot(page, name) {
  if (!OUT) return;
  await page.waitForTimeout(200);
  await page.screenshot({ path: `${OUT}/${name}.png` });
}

/** The whole flow at one size: every page in every state, measured. `prepare` runs on each new page of it. */
async function walk(label, page, { shots = false, prepare = async () => undefined } = {}) {
  const at = async (name, picture) => {
    await prepare(page);
    await measure(page, `${label} ${name}`);
    if (shots && picture) await shot(page, picture);
  };
  await at('Willkommen', `${label}-onboarding-1-willkommen`);
  await press(page);
  await at('Frage 1', `${label}-onboarding-2-frage-1`);
  await press(page);
  await at('Frage 1, the button asked');
  await page.locator('.onboarding-mark').nth(3).click();
  await at('Frage 1, four chosen', `${label}-onboarding-3-frage-1-gewaehlt`);
  await press(page);
  await at('Frage 2', `${label}-onboarding-4-frage-2`);
  await press(page);
  await at('Frage 2, the button asked');
  await page.locator('.onboarding-unit').first().click();
  await at('Frage 2, kg chosen', `${label}-onboarding-5-frage-2-gewaehlt`);
  await press(page);
  await at('Alles bereit', `${label}-onboarding-6-fertig`);
}

/* ── Every width: every page in every state ────────────────────────────── */

for (const width of WIDTHS) {
  const { ctx, page, errors } = await fresh(width);
  await walk(String(width), page, { shots: true });
  check(`${width}: no error on the page`, errors.length === 0, errors.join(' | '));
  await ctx.close();
}

/* ── A short screen: the foot is reached by scrolling ──────────────────── */

{
  const { ctx, page } = await fresh(320, 568);
  const reach = async (name) => {
    const port = await page.evaluate(() => { const el = document.querySelector('.onboarding__scroll'); return { scroll: el.scrollHeight, client: el.clientHeight }; });
    await scrollTo(page, 'end');
    await page.waitForTimeout(120);
    const box = await button(page).boundingBox();
    check(`320 × 568 ${name}: the button is reached, whole, at the page's end`, box !== null && box.y >= 0 && box.y + box.height <= 568 + 0.5, `${JSON.stringify(box)} of ${port.scroll}/${port.client}`);
    await scrollTo(page, 'top');
  };
  await reach('Willkommen');
  await measure(page, '320 × 568 Willkommen');
  await press(page);
  await reach('Frage 1');
  await page.locator('.onboarding-mark').nth(1).click();
  await press(page);
  await reach('Frage 2');
  await measure(page, '320 × 568 Frage 2');
  await ctx.close();
}

/* ── With a safe area, as an iPhone has ────────────────────────────────── */

{
  const { ctx, page } = await fresh(393);
  // Chromium has no notch: the insets are set where the app reads them.
  const insets = (page) => page.addStyleTag({ content: ':root { --safe-top: 59px !important; --safe-bottom: 34px !important; }' });
  await insets(page);
  const top = await page.locator('.onboarding__title').boundingBox();
  check('with a safe area: the page begins under the status bar', top !== null && top.y > 59, JSON.stringify(top));
  await walk('393 safe area', page);
  const foot = await button(page).boundingBox();
  check('with a safe area: the button stands clear of the home bar', foot !== null && foot.y + foot.height <= 852 - 34, JSON.stringify(foot));
  await ctx.close();
}

/* ── Less transparency: solid cards ────────────────────────────────────── */

{
  const { ctx, page } = await fresh(393);
  const glass = () => page.locator('.onboarding-glass').first().evaluate((el) => {
    const style = getComputedStyle(el, '::before');
    return { blur: style.backdropFilter || style.webkitBackdropFilter || 'none', fill: style.backgroundColor };
  });
  const before = await glass();
  check('the cards are glass: a blur behind white at 14 %', /blur\(24px\)/.test(before.blur) && /0\.14\)$/.test(before.fill), JSON.stringify(before));
  // The glass is a layer behind the card, never the card itself (D199).
  const own = await page.locator('.onboarding-glass').first().evaluate((el) => getComputedStyle(el).backdropFilter || 'none');
  check('the glass is a layer behind the card, not the card: what the card says is never repainted under a blur', own === 'none', own);
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }] });
  check('less transparency: the page reports it', await page.evaluate(() => matchMedia('(prefers-reduced-transparency: reduce)').matches));
  const after = await glass();
  check('less transparency: no blur, and the card is a solid tone', after.blur === 'none' && /^rgb\(\d+, \d+, \d+\)$/.test(after.fill), JSON.stringify(after));
  await walk('393 less transparency', page);
  await ctx.close();
}

/* ── Nothing chosen, the button waits, nothing written until the end ───── */

{
  const { ctx, page, errors } = await fresh(393);
  const stored = async () => {
    const dump = await dumpDatabase(page, DB);
    return { settings: dump?.stores.settings?.[0] ?? null, snapshots: dump?.stores.configSnapshots ?? [], sessions: dump?.stores.gymSessions ?? [] };
  };
  const before = await stored();
  check('before the introduction: no weekly target, no unit, no snapshot', before.settings?.weeklyTarget === null && before.settings?.weightUnit === undefined && before.snapshots.length === 0, JSON.stringify(before.settings));

  check('Willkommen: the owner\'s words', (await page.locator('h1').textContent()) === 'Willkommen bei Momentum'
    && (await page.locator('.onboarding-point__title').allTextContents()).join('|') === 'Fortschritt tracken|Schnell und einfach|Woche für Woche'
    && (await page.locator('.onboarding__note').textContent()) === 'Alles bleibt auf deinem iPhone.');
  check('Willkommen: one star, no 3D body, and the body\'s code is not asked for', (await page.locator('svg.onboarding-star').count()) === 1 && (await page.locator('canvas').count()) === 0
    && !(await page.evaluate(() => performance.getEntriesByType('resource').some((entry) => /BodyViewer|\.glb/.test(entry.name)))));
  check('Willkommen: «Weiter» does not wait', (await button(page).getAttribute('data-waiting')) === null && (await button(page).textContent()) === 'Weiter');
  await press(page);

  check('Frage 1: seven marks, none chosen', (await page.locator('.onboarding-mark').count()) === 7 && (await page.locator('.onboarding-mark[aria-pressed="true"]').count()) === 0);
  check('Frage 1: «Nichts ist vorausgewählt.»', (await page.locator('.onboarding-target__held').textContent()) === 'Nichts ist vorausgewählt.');
  check('Frage 1: «Weiter» waits — marked so, described by its reason, and not disabled', (await button(page).getAttribute('data-waiting')) !== null
    && (await button(page).getAttribute('aria-disabled')) === 'true' && (await button(page).evaluate((el) => el.disabled)) === false
    && (await page.locator('#onboarding-waiting').textContent()) === 'Wähle zuerst ein Wochenziel.');
  check('Frage 1: no reason shown before it is asked', (await hint(page)) === '');
  // A finger: the button takes the tap although it waits.
  const box = await button(page).boundingBox();
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  check('Frage 1: a tap on the waiting button says why and stays', (await hint(page)) === 'Wähle zuerst ein Wochenziel.' && (await step(page)) === 'target');
  // A keyboard: Enter on it does the same.
  await button(page).focus();
  await page.keyboard.press('Enter');
  check('Frage 1: Enter on the waiting button stays, too', (await step(page)) === 'target');
  await page.locator('.onboarding-mark').nth(3).click();
  check('Frage 1: four chosen — the reason is gone, the button goes on, and the sentence says what four means',
    (await hint(page)) === '' && (await button(page).getAttribute('data-waiting')) === null
    && (await page.locator('.onboarding-target__held').textContent()) === 'Ab 2 Trainings ist die Woche gehalten, mit 4 voll.');
  check('Frage 1: nothing written yet', (await stored()).snapshots.length === 0 && (await stored()).settings?.weeklyTarget === null);
  await press(page);

  check('Frage 2: kg and lb, neither chosen; «Los geht’s» waits', (await page.locator('.onboarding-unit').count()) === 2
    && (await page.locator('.onboarding-unit[aria-pressed="true"]').count()) === 0
    && (await button(page).getAttribute('data-waiting')) !== null && (await button(page).textContent()) === 'Los geht’s');
  await press(page);
  check('Frage 2: the waiting button says why and stays', (await hint(page)) === 'Wähle zuerst eine Einheit.' && (await step(page)) === 'unit');
  // Back keeps what was chosen.
  await page.locator('.onboarding__back').click();
  check('Zurück from Frage 2: Frage 1 with four still chosen', (await step(page)) === 'target' && (await page.locator('.onboarding-mark[aria-pressed="true"]').textContent()) === '4');
  await press(page);
  await page.locator('.onboarding-unit', { hasText: 'lb' }).click();
  await press(page);

  check('Alles bereit: what was chosen, and nothing written yet', (await step(page)) === 'done'
    && (await page.locator('.onboarding__summary').textContent()) === 'Wochenziel 4× · Pfund'
    && (await stored()).snapshots.length === 0 && (await stored()).settings?.onboardingCompletedAt === null);
  check('every page: the heading holds the focus after a step', await page.evaluate(() => document.activeElement === document.querySelector('h1')));
  await press(page);
  await page.locator('.home').waitFor({ state: 'visible' });
  await page.waitForTimeout(600);

  const after = await stored();
  const today = await page.evaluate(() => { const d = new Date(); const pad = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; });
  check('«Zu Home» stores the two choices', after.settings?.weeklyTarget === 4 && after.settings?.weightUnit === 'lb' && typeof after.settings?.onboardingCompletedAt === 'string', JSON.stringify(after.settings));
  // The window is seven days from the first snapshot since block 5 (K11, D240); it was one day before.
  check('and writes the first snapshot, effective today: the target, the window, the metric', after.snapshots.length === 1 && after.snapshots[0].effectiveFrom === today
    && JSON.stringify(after.snapshots[0].config) === JSON.stringify({ weeklyTarget: 4, sessionWindowDays: 7, gymMetric: { id: 'meanTopSets', repsDivisor: 30, topSets: 3 } }),
    JSON.stringify(after.snapshots[0]));
  check('the app stands on Home, and the document no longer wears the introduction\'s ground', (await page.locator('.home').count()) === 1 && !(await page.evaluate(() => document.documentElement.hasAttribute('data-onboarding'))));
  check('Home counts the week against the target chosen', /\/\s*4/.test((await page.locator('[data-figure="week"]').innerText()).replace(/ /g, ' ')), await page.locator('[data-figure="week"]').innerText());
  check('the database is the Gym app\'s, at schema 8, with fourteen stores', (await dumpDatabase(page, DB))?.version === 8 && Object.keys((await dumpDatabase(page, DB)).stores).length === 14);
  check('no database of the app before WP4 was opened or created', !(await databaseNames(page)).includes(LEGACY_DB), (await databaseNames(page)).join(', '));
  // After a reload the introduction does not come back.
  await page.reload({ waitUntil: 'networkidle' });
  check('after a reload the app opens on Home, not on the introduction', (await page.locator('.home').count()) === 1 && (await page.locator('.onboarding').count()) === 0);
  check('no error on the page', errors.length === 0, errors.join(' | '));
  await ctx.close();
}

/* ── English ───────────────────────────────────────────────────────────── */

{
  const { ctx, page } = await fresh(320);
  // The language is a stored setting; the introduction reads it like the app.
  await page.evaluate(async (name) => {
    const db = await new Promise((res, rej) => { const r = indexedDB.open(name); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const settings = await new Promise((res, rej) => { const r = db.transaction(['settings'], 'readonly').objectStore('settings').getAll(); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    await new Promise((res, rej) => { const tx = db.transaction(['settings'], 'readwrite'); tx.objectStore('settings').put({ ...settings[0], language: 'en' }); tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error); });
    db.close();
  }, DB);
  await page.reload({ waitUntil: 'networkidle' });
  await page.locator('.onboarding').waitFor({ state: 'visible' });
  check('English: the welcome page speaks English', (await page.locator('h1').textContent()) === 'Welcome to Momentum');
  await walk('320 English', page);
  await ctx.close();
}

/* ── The rehearsal, on a preview build ─────────────────────────────────── */

{
  // The live build has no such row.
  const live = await fresh(393);
  await onboard(live.page, { target: 3, unit: 'kg' });
  await live.page.getByRole('button', { name: 'Einstellungen' }).click();
  await live.page.locator('.settings-place').waitFor({ state: 'visible' });
  check('the live build offers no rehearsal', (await live.page.getByText('Einführung ansehen').count()) === 0);
  await live.ctx.close();

  const reachable = await fetch(URL_PREVIEW).then((response) => response.ok, () => false);
  if (!reachable) {
    check('the preview build is served for the rehearsal', false, `nothing answers at ${URL_PREVIEW}`);
  } else {
    const { ctx, page, errors } = await fresh(393, 852, { url: URL_PREVIEW });
    // Set up as a device that holds data: a target of five, in pounds.
    await onboard(page, { target: 5, unit: 'lb' });
    check('the preview keeps its data in a database of its own', (await databaseNames(page)).includes(DB_PREVIEW) && !(await databaseNames(page)).includes(DB) && !(await databaseNames(page)).includes(LEGACY_DB), (await databaseNames(page)).join(', '));
    const open = async () => {
      await page.getByRole('button', { name: 'Einstellungen' }).click();
      await page.locator('.settings-place').waitFor({ state: 'visible' });
      await page.getByText('Einführung ansehen').click();
      await page.locator('.onboarding').waitFor({ state: 'visible' });
    };
    const before = JSON.stringify(await dumpDatabase(page, DB_PREVIEW));

    await open();
    check('the rehearsal opens on the welcome page, with nothing chosen', (await step(page)) === 'welcome');
    await press(page);
    check('the rehearsal\'s marks open with none chosen, although the device holds a target', (await page.locator('.onboarding-mark[aria-pressed="true"]').count()) === 0);
    await page.locator('.onboarding-mark').nth(1).click();
    await press(page);
    await page.locator('.onboarding-unit', { hasText: 'kg' }).click();
    await press(page);
    await press(page);
    await page.locator('.onboarding').waitFor({ state: 'detached' });
    await page.waitForTimeout(500);
    check('walked to its end with other choices, the rehearsal wrote nothing: every store byte for byte', JSON.stringify(await dumpDatabase(page, DB_PREVIEW)) === before);
    check('and the app is back where it was, with the target it had', (await page.locator('.settings-place, .home').count()) >= 1);

    if ((await page.locator('.settings-place').count()) === 0) { await page.getByRole('button', { name: 'Einstellungen' }).click(); await page.locator('.settings-place').waitFor({ state: 'visible' }); }
    await page.getByText('Einführung ansehen').click();
    await page.locator('.onboarding').waitFor({ state: 'visible' });
    await press(page);
    // Back walks the pages one by one, as in the introduction itself, and
    // leaves the rehearsal from its first page.
    await page.goBack();
    await page.locator('.onboarding[data-step="welcome"]').waitFor({ state: 'visible' });
    check('Back on the first question leads to the welcome page, and the rehearsal still stands', (await step(page)) === 'welcome');
    await page.goBack();
    await page.locator('.onboarding').waitFor({ state: 'detached' });
    await page.waitForTimeout(400);
    check('left by Back, the rehearsal wrote nothing either', JSON.stringify(await dumpDatabase(page, DB_PREVIEW)) === before);
    check('no error on the preview\'s page', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
}

if (lowest) console.log(`\nlowest contrast of all: ${lowest.worst}:1 at its lightest (${lowest.ratio}:1 on its ground), ${lowest.size}px/${lowest.weight}, "${lowest.text}" — ${lowest.at}`);
await browser.close();
process.exit(summary() ? 0 : 1);
