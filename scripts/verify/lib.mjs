// URL_APP=http://127.0.0.1:<port>/Momentum-App/ points a suite at another preview.
export const URL_APP = process.env.URL_APP ?? 'http://127.0.0.1:4173/Momentum-App/';
/**
 * The database the build under test opens (WP4 block 1b, D214): `momentum-gym`,
 * the one place a suite names it. `DB_NAME=…` names another — a preview
 * build's. Never `momentum`: that is the database of the app before WP4,
 * which no suite of this app opens with a version.
 */
export const DB = process.env.DB_NAME ?? 'momentum-gym';
/** The database of the app before WP4, which the new app must leave as it is. */
export const LEGACY_DB = 'momentum';
// The one place the browser binary is named. `/opt/pw-browsers/chromium` is the
// image's link to its current build; CHROMIUM_PATH=<binary> points every suite
// and tool at another one. Never `npx playwright install`.
export const CHROMIUM = process.env.CHROMIUM_PATH ?? '/opt/pw-browsers/chromium';

/*
 * The browser a suite launches (block 9, step 3). `BROWSER=webkit` launches
 * WebKit — on GitHub, where the workflow installs it at the version of
 * `playwright-core`; a cloud session has Chromium only and never installs a
 * browser. `WEBKIT_PATH` names another WebKit binary. Only the suites in
 * `WEBKIT_SUITES` launch through `launch()`; the others are bound to
 * Chromium and say why in `scripts/verify/README.md`.
 *
 * WebKit under Linux is an early warning, not Safari on an iPhone.
 */
export const BROWSER = process.env.BROWSER ?? 'chromium';
export const WEBKIT = BROWSER === 'webkit';
// None of the suites of WP4 runs in WebKit yet; block 6 names the first (inventory, part 3).
export const WEBKIT_SUITES = [];
export async function launch(options = {}) {
  const { chromium, webkit } = await import('playwright-core');
  if (WEBKIT) return webkit.launch({ ...(process.env.WEBKIT_PATH ? { executablePath: process.env.WEBKIT_PATH } : {}), ...options });
  return chromium.launch({ executablePath: CHROMIUM, ...options });
}
export const results = [];
export const check = (n, p, d = '') => {
  results.push({ n, p, d });
  console.log(`${p ? 'PASS' : 'FAIL'}  ${n}${d ? '  — ' + d : ''}`);
};
export const summary = () => {
  console.log('\n--- summary ---');
  console.log(`${results.filter((r) => r.p).length}/${results.length} checks passed`);
  const bad = results.filter((r) => !r.p);
  if (bad.length) console.log('FAILED:\n' + bad.map((f) => `  • ${f.n}${f.d ? ' — ' + f.d : ''}`).join('\n'));
  return bad.length === 0;
};

/**
 * What a keyboard can still come to rest on outside the layer `top` names
 * (D244): every field, button and link that is not inert — and whether the
 * first field among them takes the focus when it is asked to. Beneath a
 * standing layer both are nothing. The toast stands above every layer and is
 * not beneath one.
 */
export const beneath = (page, top) =>
  page.evaluate((selector) => {
    const layer = document.querySelector(selector);
    const all = Array.from(document.querySelectorAll('input, textarea, select, button, a[href], [tabindex]:not([tabindex="-1"])'));
    const outside = all.filter((el) => !layer?.contains(el) && !el.closest('[data-above-layers]'));
    const reachable = outside.filter((el) => !el.closest('[inert]'));
    const field = outside.find((el) => el.matches('input, textarea'));
    const before = document.activeElement;
    field?.focus();
    const took = field !== undefined && document.activeElement === field;
    if (took && before instanceof HTMLElement) before.focus();
    return {
      layer: layer !== null,
      outside: outside.length,
      fields: outside.filter((el) => el.matches('input, textarea')).length,
      reachable: reachable.map((el) => `${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]}`).slice(0, 6),
      took,
    };
  }, top);

/**
 * Walks the Tab key `steps` times and says where the focus came to rest
 * outside the layer `top` names — nowhere, beneath a standing layer (D244).
 */
export async function tabsOutside(page, top, steps = 40) {
  const strayed = [];
  for (let step = 0; step < steps; step += 1) {
    await page.keyboard.press('Tab');
    const where = await page.evaluate((selector) => {
      const el = document.activeElement;
      if (!el || el === document.body) return null;
      if (document.querySelector(selector)?.contains(el) || el.closest('[data-above-layers]')) return null;
      return `${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]}`;
    }, top);
    if (where !== null) strayed.push(where);
  }
  return strayed;
}

/** What is inert in the document — nothing, once no layer stands. */
export const inertLeft = (page) => page.evaluate(() => Array.from(document.querySelectorAll('[inert]')).map((el) => `${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]}`));

export const phone = { viewport: { width: 393, height: 852 }, deviceScaleFactor: 3, hasTouch: true, acceptDownloads: true };

/**
 * Walks the introduction (WP4 block 1b, addendum §3): Willkommen, the
 * weekly target, the unit, «Alles bereit», and on to Home.
 *
 * Nothing is chosen for the user, so a walk names both. A button that waits
 * is `aria-disabled` and still takes a tap — that is how it says why — so
 * the walk taps where a finger would rather than asking Playwright whether
 * the button is "enabled".
 */
export async function onboard(page, { target = 3, unit = 'kg' } = {}) {
  const step = (name) => page.locator(`.onboarding[data-step="${name}"]`).waitFor({ state: 'visible' });
  const next = () => page.locator('.onboarding__button').click();
  await step('welcome');
  await next();
  await step('target');
  await page.getByRole('button', { name: `${target} pro Woche`, exact: true }).click();
  await next();
  await step('unit');
  await page.locator('.onboarding-unit', { hasText: unit }).click();
  await next();
  await step('done');
  await next();
  await page.locator('.home').waitFor({ state: 'visible' });
  await page.waitForTimeout(600);
}

/** The user's plans on «Pläne»; the Sixpack workout stands after them as a card of its own. */
export const PLAN_CARD = '.plan-card[data-plan]';
/** On «Pläne»: takes away the three plans a new device starts with, for a suite that makes its own. */
export async function deletePlans(page) {
  await page.locator(PLAN_CARD).first().waitFor({ state: 'visible' });
  for (let left = (await page.locator(PLAN_CARD).count()) - 1; left >= 0; left -= 1) {
    await page.locator(`${PLAN_CARD} .plan-card__main`).first().focus();
    await page.keyboard.press('Delete');
    await page.waitForFunction(([selector, count]) => document.querySelectorAll(selector).length === count, [PLAN_CARD, left]);
  }
  await page.locator('.toast').waitFor({ state: 'detached', timeout: 8000 }).catch(() => undefined);
}
/**
 * «Freies Training» from the choice «Training starten» opens: the workout
 * stands, and its search with it — a new free workout begins with an exercise.
 */
export async function chooseFree(page) {
  const free = page.locator('.plan-chooser .plan-choice--free');
  await free.waitFor();
  // The choice rises under the finger that opened it: within a moment a second tap there is the same tap (D276).
  await page.waitForTimeout(400);
  await free.click();
  await page.locator('.workout').waitFor({ state: 'visible' });
  await page.locator('.gym-picker__row').first().waitFor();
}
/** The same from Home. The dock always asks which workout: the Sixpack can be done on any day. */
export async function startFree(page) {
  await page.locator('.dock__start').click();
  await chooseFree(page);
}
/** The search of a workout: it stands in a new free one, and lies behind «Übung hinzufügen» afterwards. */
export async function openSearch(page) {
  if ((await page.locator('.gym-search__input').count()) === 0) await page.locator('.workout-add-exercise').click();
}
/** Closes the search that stands by itself — in a new free workout, in a new plan — as Back does: nothing is chosen. */
export async function leaveSearch(page) {
  await page.locator('.gym-picker__row').first().waitFor();
  await page.goBack();
  await page.locator('.gym-search__input').waitFor({ state: 'detached' });
  await page.waitForTimeout(400);
}

/**
 * Takes the plans off the device that the end of the introduction puts on a
 * new one (`starterPlans.ts`), and loads the app again: a device without a
 * plan, where the choice «Training starten» opens holds the free workout alone.
 */
export async function withoutPlans(page) {
  await page.evaluate(async (name) => {
    const db = await new Promise((res, rej) => { const r = indexedDB.open(name); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    await new Promise((res, rej) => { const tx = db.transaction(['gymPlans'], 'readwrite'); tx.objectStore('gymPlans').clear(); tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error); });
    db.close();
  }, DB);
  await page.reload({ waitUntil: 'networkidle' });
}

/** Every row of every store of a database, read without a version: `null` where there is no such database. */
export async function dumpDatabase(page, name = DB) {
  return page.evaluate(async (name) => {
    if (!(await indexedDB.databases()).some((database) => database.name === name)) return null;
    const db = await new Promise((res, rej) => { const r = indexedDB.open(name); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const stores = [...db.objectStoreNames].sort();
    const out = { version: db.version, stores: {} };
    if (stores.length) {
      const tx = db.transaction(stores, 'readonly');
      await Promise.all(stores.map((store) => new Promise((res, rej) => { const r = tx.objectStore(store).getAll(); r.onsuccess = () => { out.stores[store] = r.result; res(); }; r.onerror = () => rej(r.error); })));
    }
    db.close();
    return out;
  }, name);
}

/** The names of the databases this origin holds. */
export const databaseNames = (page) => page.evaluate(async () => (await indexedDB.databases()).map((database) => database.name).sort());

/**
 * Puts the app into a language the way the settings do: the stored record,
 * read again on the next load. Reload after it.
 */
export async function setLanguage(page, language) {
  await page.evaluate(async ({ language, name }) => {
    const db = await new Promise((res, rej) => { const r = indexedDB.open(name); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const settings = await new Promise((res, rej) => { const r = db.transaction(['settings'], 'readonly').objectStore('settings').getAll(); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    await new Promise((res, rej) => { const tx = db.transaction(['settings'], 'readwrite'); tx.objectStore('settings').put({ ...settings[0], language }); tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error); });
    db.close();
  }, { language, name: DB });
}

/**
 * Home → «Alle 10» → Muskelgruppen (`#/muscles`, contract §15): the body,
 * the range and the ten rows as WP3 left them, until block 2b.
 */
export async function openMuscles(page, { wait = 4500 } = {}) {
  await page.locator('.home-muscles__all').click();
  await page.locator('.muscles-place').waitFor({ state: 'visible' });
  await page.waitForTimeout(wait);
}

/*
 * ── The muscle sheet (block 7C) ─────────────────────────────────────────
 *
 * A tap on a group's row, or on its muscle on the body, opens the group's
 * sheet; the exercises of a group stand in it, and an exercise's detail is
 * opened from there. Until block 7C a row was a toggle that filtered a list
 * of exercises under the ten rows, and the suites looked there.
 */

/** The group whose sheet stands — by the name in the sheet's title — or `null`. */
export const openGroup = (page) =>
  page.evaluate(() => {
    const scrim = document.querySelector('.sheet-scrim--clear:not([data-leaving])');
    return scrim?.querySelector('.sheet__title')?.textContent?.trim() ?? null;
  });

/** The group whose row is marked as open — by the row's own name — or `null`. */
export const openRow = (page) =>
  page.evaluate(() => document.querySelector('.muscle-row__button[data-open] .muscle-row__name')?.textContent ?? null);

/** Waits until no muscle sheet is in the document any more: it travels out. */
export async function sheetGone(page, { timeout = 4000 } = {}) {
  await page.waitForFunction(() => !document.querySelector('.sheet-scrim--clear'), null, { timeout }).catch(() => undefined);
}

/**
 * Opens a group's sheet from its row. `group` is the row's name as shown
 * ("Brust") or the group's id ("chest"). Waits until the sheet has risen
 * and the body above it has come to rest.
 */
export async function openGroupSheet(page, group, { wait = 500 } = {}) {
  const row = /^[a-z]/.test(group)
    ? page.locator(`.muscle-row__button[data-muscle="${group}"]`)
    : page.locator('.muscle-row__button').filter({ has: page.locator('.muscle-row__name', { hasText: new RegExp(`^${group}$`) }) });
  await row.click();
  await page.locator('.sheet--detents').waitFor({ state: 'visible' });
  await bodyAtRest(page);
  await page.waitForTimeout(wait);
}

/** Closes the muscle sheet as Escape does, and waits until it has gone and the body has come back. */
export async function closeGroupSheet(page, { wait = 300 } = {}) {
  await page.keyboard.press('Escape');
  await sheetGone(page);
  await bodyAtRest(page, { held: false });
  await page.waitForTimeout(wait);
}

/**
 * Waits for the body above a sheet to stand (`held`), or — after the sheet
 * has gone — to have travelled back to the whole picture. Where no 3D body
 * is drawn there is nothing to wait for.
 */
export async function bodyAtRest(page, { held = true, timeout = 8000 } = {}) {
  await page
    .waitForFunction(
      (held) => {
        const viewer = document.querySelector('.body-viewer');
        if (!viewer) return true;
        return held ? viewer.hasAttribute('data-held') : !viewer.hasAttribute('data-held') && viewer.dataset.zoom === '1';
      },
      held,
      { timeout },
    )
    .catch(() => undefined);
}

/** The exercises the open sheet lists: name, best working set, and the change with its word — or the note where there is none. */
export const sheetExercises = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('.sheet--detents .muscle-sheet__exercise')].map((row) => {
      const right = row.querySelector('.muscle-sheet__exerciseRight');
      return {
        id: row.getAttribute('data-exercise'),
        name: row.querySelector('.muscle-sheet__exerciseName')?.textContent ?? '',
        set: row.querySelector('.muscle-sheet__exerciseSet')?.textContent ?? '',
        change: row.querySelector('.muscle-sheet__exerciseChange')?.textContent ?? null,
        word: row.querySelector('.muscle-sheet__exerciseState')?.textContent ?? null,
        state: [...(right?.classList ?? [])].find((c) => c.startsWith('muscle-sheet__exerciseRight--'))?.split('--')[1] ?? null,
        color: right ? getComputedStyle(row.querySelector('.muscle-sheet__exerciseChange') ?? right).color : null,
      };
    }),
  );

/** Opens an exercise's detail from the open sheet, by the name its row shows. */
export async function openSheetExercise(page, name, { wait = 600 } = {}) {
  const row = page.locator('.sheet--detents .muscle-sheet__exercise').filter({
    has: page.locator('.muscle-sheet__exerciseName', { hasText: name instanceof RegExp ? name : new RegExp(`^${name}$`) }),
  });
  // The exercises may begin under the fold of the lower height.
  await row.first().scrollIntoViewIfNeeded().catch(() => undefined);
  await row.first().click();
  await page.locator('.gym-detail').waitFor({ state: 'visible' });
  await page.waitForTimeout(wait);
}

/**
 * Opens an exercise's detail wherever the exercise stands: the first group,
 * in the rows' order, whose sheet lists it. For the tools that look at one
 * exercise by name and do not care which group led to it. Returns that
 * group's name, or `null` when no sheet lists the exercise.
 */
export async function openExerciseAnywhere(page, name) {
  const groups = await page.locator('.muscle-row__name').allTextContents();
  for (const group of groups) {
    await openGroupSheet(page, group.trim(), { wait: 200 });
    const row = page.locator('.sheet--detents .muscle-sheet__exercise').filter({
      has: page.locator('.muscle-sheet__exerciseName', { hasText: name instanceof RegExp ? name : new RegExp(`^${name}$`) }),
    });
    if ((await row.count()) > 0) {
      await row.first().scrollIntoViewIfNeeded().catch(() => undefined);
      await row.first().click();
      await page.locator('.gym-detail').waitFor({ state: 'visible' });
      await page.waitForTimeout(600);
      return group.trim();
    }
    await closeGroupSheet(page, { wait: 100 });
  }
  return null;
}

/** Leaves an exercise's detail by its own back button: the sheet it was opened from stands again. */
export async function closeExercise(page, { wait = 400 } = {}) {
  await page.locator('.gym-detail .stage-button').click();
  await page.locator('.gym-detail').waitFor({ state: 'detached' });
  await page.waitForTimeout(wait);
}


/**
 * Turns the body with a finger that keeps moving, as a real one does: an
 * event every `every` ms whatever the frames do, back and forth across the
 * body, for `ms`, and then lets go while it moves.
 *
 * `page.mouse.move` waits until each event has been handled, and a browser
 * that draws slowly handles one a frame: a finger that hops once a frame,
 * which no finger does — and which the measuring display rightly reads as a
 * finger that pauses between hops (D181). Here the events are sent on a
 * clock and none waits for the one before; the browser hands the page
 * several at once, each with the time it was made, as it does on a phone.
 */
export async function fingerTurn(page, { ms = 2000, y = 0.5, from = 0.2, to = 0.8, step = 4, every = 8 } = {}) {
  const client = await page.context().newCDPSession(page);
  const box = await page.locator('.body-viewer canvas').boundingBox();
  const py = box.y + box.height * y;
  const left = box.x + box.width * from;
  const right = box.x + box.width * to;
  const send = (type, x, extra) => client.send('Input.dispatchMouseEvent', { type, x, y: py, pointerType: 'mouse', ...extra });
  await send('mouseMoved', left, { button: 'none' });
  await send('mousePressed', left, { button: 'left', buttons: 1, clickCount: 1 });
  const sent = [];
  let x = left;
  let direction = 1;
  await new Promise((resolve) => {
    const begun = Date.now();
    const timer = setInterval(() => {
      if (Date.now() - begun >= ms) {
        clearInterval(timer);
        resolve();
        return;
      }
      x += direction * step;
      if (x >= right || x <= left) direction = -direction;
      sent.push(send('mouseMoved', x, { button: 'left', buttons: 1 }).catch(() => undefined));
    }, every);
  });
  await Promise.all(sent);
  await send('mouseReleased', x, { button: 'left', buttons: 0, clickCount: 1 });
  await client.detach().catch(() => undefined);
}

export async function clipped(page) {
  return page.evaluate(() => {
    const bad = [];
    const clipper = (el) => {
      let p = el.parentElement;
      while (p) {
        const s = getComputedStyle(p);
        if (s.overflow !== 'visible' && s.overflowX !== 'visible') return p;
        p = p.parentElement;
      }
      return document.documentElement;
    };
    for (const el of document.querySelectorAll('button, a, input, .card, h1, h2, p, span')) {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      const c = clipper(el);
      const cr = c.getBoundingClientRect();
      const overflowX = r.right - cr.right;
      if (overflowX > 1.5 && getComputedStyle(c).overflowX !== 'auto' && getComputedStyle(c).overflowX !== 'scroll') {
        bad.push(`${el.className || el.tagName} cut by ${overflowX.toFixed(1)}px inside ${c.className || c.tagName}`);
      }
    }
    return [...new Set(bad)];
  });
}

/**
 * Words wider than their button: cut by its own shape, which no ancestor's
 * clip shows. The words themselves are measured and not `scrollWidth`: the
 * chevron at a row's end reaches past the row with the empty rim of its box,
 * so that its tip ends where the values end. What a screen reader alone
 * reads, what an ellipsis cuts on purpose, and what lies beneath a sheet
 * (it is inert, D244) is not counted.
 */
export const wordsPastButton = (page) =>
  page.evaluate(() => {
    const out = [];
    const range = document.createRange();
    for (const button of document.querySelectorAll('button')) {
      if (button.closest('[inert]') || button.getClientRects().length === 0) continue;
      const box = button.getBoundingClientRect();
      const texts = document.createTreeWalker(button, NodeFilter.SHOW_TEXT);
      let past = 0;
      while (texts.nextNode()) {
        const text = texts.currentNode;
        if (text.data.trim() === '' || text.parentElement.closest('.visually-hidden')) continue;
        range.selectNodeContents(text);
        for (const line of range.getClientRects()) {
          let { left, right } = line;
          for (let p = text.parentElement; p && p !== button; p = p.parentElement) {
            if (getComputedStyle(p).overflowX === 'visible') continue;
            const clip = p.getBoundingClientRect();
            [left, right] = [Math.max(left, clip.left), Math.min(right, clip.right)];
          }
          if (right > left) past = Math.max(past, right - box.right, box.left - left);
        }
      }
      if (past > 1) out.push(`${button.className.split(' ')[0]} "${button.textContent.trim().slice(0, 24)}" ${past.toFixed(1)}px`);
    }
    return out;
  });

/**
 * Every tap target smaller than the minimum. The limits default to the
 * lenient 40 × 24 the earlier suites were written against; a suite that
 * holds the contract's 44px passes them (`onboarding-7e.mjs`).
 */
/**
 * Waits until nothing on the page is on its way — no finite animation or
 * transition running — for at most `ms`. A measurement that reads the
 * page's boxes and then its pixels must not straddle a sheet still rising:
 * the two would describe different moments. WebKit on a slow runner showed
 * it first (block 9). An endless animation is not waited for.
 *
 * And then as long as somebody looks before the next tap: two taps in one
 * place within 350 ms are one for the app (D276, `app/useDoubleTap.ts`).
 */
export async function settle(page, ms = 3000) {
  await page
    .waitForFunction(
      () => document.getAnimations().every((animation) => animation.playState !== 'running' || animation.effect?.getComputedTiming().endTime === Infinity),
      null,
      { timeout: ms },
    )
    .catch(() => undefined);
  await page.waitForTimeout(360);
}

export async function smallTargets(page, { height: minHeight = 40, width: minWidth = 24 } = {}) {
  return page.evaluate(({ minHeight, minWidth }) => {
    const bad = [];
    for (const el of document.querySelectorAll('button, a[href], input, [role="radio"], [role="switch"]')) {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      // A visually hidden control is operated through the visible one that
      // labels it — the file input behind an Import button, for instance.
      if (el.closest('.visually-hidden') || el.classList.contains('visually-hidden')) continue;
      // Several controls grow their hit area with a ::before overlay rather
      // than by growing the box, which is how a 31px iOS switch is a 45px
      // target. Measure what the finger actually hits.
      const before = getComputedStyle(el, '::before');
      let height = r.height;
      let width = r.width;
      if (before.content !== 'none' && before.position === 'absolute') {
        // Only a *negative* inset grows the target. A hairline separator is
        // also an absolutely positioned ::before, and counting it would
        // shrink the box to the height of the line.
        const grow = (v) => (v.endsWith('px') && parseFloat(v) < 0 ? -parseFloat(v) : 0);
        height += grow(before.top) + grow(before.bottom);
        width += grow(before.left) + grow(before.right);
      }
      if (height < minHeight || width < minWidth) bad.push(`${el.className || el.tagName} ${width.toFixed(0)}x${height.toFixed(0)}`);
    }
    return [...new Set(bad)];
  }, { minHeight, minWidth });
}

/**
 * Types a set into the open row of the workout and, unless asked not to,
 * taps its check and waits for the set it makes (D251): a row starts
 * empty, last time stands grey in it, and only what is typed is stored —
 * so every suite types what it means to store, and through here. The
 * values stand in the order of the row's fields — load, then the
 * repetitions; a hold's seconds alone — as the words of the language
 * write them («82,5»); `undefined` leaves a field as it stands, and `''`
 * empties it.
 */
export async function typeSet(page, values, { confirm = true } = {}) {
  const fields = page.locator('.workout-set--open .workout-set__value');
  for (const [at, value] of values.entries()) {
    if (value === undefined) continue;
    await typeInto(fields.nth(at), value);
  }
  if (confirm) await confirmSet(page);
}

/**
 * Types a value into one field of a set's row as a finger would: the field
 * takes the focus first — and with it the caret after its number, on focus
 * and once more a frame later, for no field is marked (D251) — and only then
 * is what stands in it replaced. Filled at once, that frame would fall
 * between the old number being marked for the new one and the new one
 * being typed, and the new number would be added to the old.
 */
export async function typeInto(locator, value) {
  await locator.focus();
  await locator.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
  await locator.fill(String(value));
}

/** A tap on the open row's check, and the done row it makes — if it makes one. */
export async function confirmSet(page) {
  const before = await page.locator('.workout-card .workout-set--done').count();
  await page.locator('.workout-set__confirm').click();
  await page
    .waitForFunction((count) => document.querySelectorAll('.workout-card .workout-set--done').length === count + 1, before, { timeout: 5000 })
    .catch(() => undefined);
  await page.waitForTimeout(150);
}

/** Writes past history directly, so Verlauf has something to draw. */

/**
 * A device that has trained for six weeks (WP4 block 1b).
 *
 * The introduction was walked today; this moves the device's first day
 * back to where its history begins — the one snapshot and the settings —
 * and writes the workouts a build could have written on those days: a
 * finished session a day, every set with the distribution and the load
 * type it was logged under (K2, block 2a) — the catalogue's, as `addSet`
 * writes it — referring to the snapshot in force. What the app derives from
 * them is the app's business.
 *
 * The sets are those the suites of WP3 trained with: squat and bench rising
 * over twelve days, a pulldown on three days, curls on two, one carry, one
 * day of calves — and, asked for with `older`, shoulders pressed on three
 * days before the last thirty. That is four groups with a figure (chest and
 * triceps from the bench press, quadriceps and hamstrings with glutes from
 * the squat), five that are new (back, biceps, forearms, calves, and the
 * trunk from the one carry) and one never trained: the bench press is a
 * tenth shoulders, and a group counts from a fifth. With `older` the
 * shoulders are overdue.
 */
export async function seedGym(page, { older = false } = {}) {
  return page.evaluate(async ({ older, name }) => {
    const open = () => new Promise((res, rej) => { const r = indexedDB.open(name); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const all = (db, s) => new Promise((res, rej) => { const r = db.transaction([s], 'readonly').objectStore(s).getAll(); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const putAll = (db, s, recs) => new Promise((res, rej) => { const tx = db.transaction([s], 'readwrite'); for (const r of recs) tx.objectStore(s).put(r); tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error); });
    const pad = (n, l = 2) => String(n).padStart(l, '0');
    const key = (d) => `${pad(d.getFullYear(), 4)}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const shift = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d; };
    const isoWeek = (d) => { const t = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12); t.setDate(t.getDate() - ((t.getDay() + 6) % 7) + 3); const y = t.getFullYear(); const f = new Date(y, 0, 4, 12); f.setDate(f.getDate() - ((f.getDay() + 6) % 7) + 3); return `${pad(y, 4)}-W${pad(1 + Math.round((t - f) / 604800000))}`; };

    const db = await open();
    const [snapshot] = await all(db, 'configSnapshots');
    const [settings] = await all(db, 'settings');
    if (!snapshot || !settings) throw new Error('seedGym: walk the introduction first');
    // The device's first day: before its first workout.
    const firstDay = shift(older ? -90 : -42);
    const begun = new Date(firstDay.getTime()); begun.setHours(8, 0, 0, 0);
    await putAll(db, 'configSnapshots', [{ ...snapshot, effectiveFrom: key(firstDay), createdAt: begun.toISOString() }]);
    await putAll(db, 'settings', [{ ...settings, firstUseDate: key(firstDay), onboardingCompletedAt: begun.toISOString(), createdAt: begun.toISOString() }]);

    const sessions = [], sets = [];
    const sessionOn = (back) => {
      const at = shift(-back);
      const date = key(at);
      const id = `seed-gym-${date}`;
      if (!sessions.some((s) => s.id === id)) {
        const done = new Date(shift(-back).setHours(19, 0, 0, 0)).toISOString();
        sessions.push({ id, date, weekKey: isoWeek(at), performedAt: new Date(shift(-back).setHours(18, 0, 0, 0)).toISOString(),
          planId: null, note: null, configSnapshotId: snapshot.id, finishedAt: done, createdAt: done, updatedAt: done });
      }
      return { id, date };
    };
    /** The catalogue's distributions (`core/gym/catalogue.ts`), in the order of each entry's groups. */
    const SHARES = {
      ex_squat: [['quadriceps', 60], ['hamstringsGlutes', 30], ['core', 10]],
      ex_bench_press: [['chest', 70], ['triceps', 20], ['shoulders', 10]],
      ex_lat_pulldown: [['back', 75], ['biceps', 25]],
      ex_hammer_curl: [['biceps', 65], ['forearms', 35]],
      ex_farmers_carry: [['forearms', 70], ['core', 30]],
      ex_calf_raise: [['calves', 100]],
      ex_overhead_press: [['shoulders', 65], ['triceps', 25], ['core', 10]],
    };
    const log = (back, exerciseId, kg, reps) => {
      const { id, date } = sessionOn(back);
      const order = sets.filter((set) => set.sessionId === id).length;
      sets.push({ id: `seed-set-${exerciseId}-${date}`, sessionId: id, exerciseId, date,
        weightGrams: Math.round(kg * 1000), reps, order,
        shares: SHARES[exerciseId].map(([muscle, share]) => ({ muscle, share })),
        // The unit it was typed in, as every set with a load carries one since block 3a (K7).
        loadType: 'external', weightUnit: 'kg', createdAt: new Date(shift(-back).setHours(18, 10 + order, 0, 0)).toISOString() });
    };

    for (let i = 0; i < 12; i += 1) {
      const back = 26 - i * 2;
      log(back, 'ex_squat', 80 + i * 2.5, 5);
      log(back, 'ex_bench_press', 60 + i * 1.5, 5 + (i % 3));
    }
    // Three sessions: one short of a trend.
    for (const back of [19, 12, 5]) log(back, 'ex_lat_pulldown', 55, 8);
    // Two sessions of one exercise.
    for (const back of [15, 6]) log(back, 'ex_hammer_curl', 16, 10);
    log(10, 'ex_farmers_carry', 30, 12);
    // One session: trained, with nothing to compare against.
    log(8, 'ex_calf_raise', 40, 12);
    // Before the last 30 days and inside the last 90.
    if (older) [80, 62, 44].forEach((back, i) => log(back, 'ex_overhead_press', 40 + i * 2, 8));

    // The catalogue rows the app writes when a workout is first opened, so
    // a row can name its exercise. A device that trained has them.
    const known = new Set((await all(db, 'exercises')).map((e) => e.id));
    const catalogue = [
      ['ex_squat', 'Back Squat', ['quadriceps', 'hamstringsGlutes', 'core'], ['quadriceps']],
      ['ex_bench_press', 'Bench Press', ['chest', 'triceps', 'shoulders'], ['chest']],
      ['ex_lat_pulldown', 'Lat Pulldown', ['back', 'biceps'], ['back']],
      ['ex_hammer_curl', 'Hammer Curl', ['biceps', 'forearms'], ['biceps']],
      ['ex_calf_raise', 'Calf Raise', ['calves'], ['calves']],
      ['ex_farmers_carry', "Farmer's Carry", ['forearms', 'core'], ['forearms']],
      ['ex_overhead_press', 'Overhead Press', ['shoulders', 'triceps'], ['shoulders']],
    ].filter(([id]) => !known.has(id)).map(([id, name, muscles, primaryMuscles]) => ({
      id, name, muscles, primaryMuscles, builtIn: true, loadType: 'external',
      durationSeconds: null, attributes: {}, createdAt: begun.toISOString(), updatedAt: begun.toISOString(),
    }));

    await putAll(db, 'gymSessions', sessions);
    await putAll(db, 'gymSets', sets);
    if (catalogue.length) await putAll(db, 'exercises', catalogue);
    db.close();
    return { sessions: sessions.length, sets: sets.length };
  }, { older, name: DB });
}

/**
 * Text over glass, measured (WP3 Stage 6).
 *
 * A token test can hold an ink against a solid, but a glass card has no one
 * colour: what is behind the text is the fill over whatever the blur made
 * of the ground. So this reads the real pixels. It screenshots the page,
 * draws the image onto a canvas inside the page, and for every visible run
 * of text takes the most common colour in its glyph box that is not the
 * text's own — the background the glyphs actually sit on — and works out
 * the WCAG ratio against the computed text colour (alpha composited).
 *
 * A field that shows its placeholder — nothing typed, a placeholder given —
 * is text too (D251: last time stands grey in a set's empty fields): its
 * grey words are measured in their own box, the width they take in the
 * field's font from the start of its content, one line high, at the
 * pixels, against the placeholder's computed colour. Its class carries
 * `::placeholder`.
 *
 * Returns one entry per text element: the text, its class, size, weight,
 * whether WCAG counts it as large, the measured background, the ratio, and
 * whether its colour is the scope's `--text-tertiary` — the caption weight.
 * Stage 6a reported captions apart because the light theme carried them at
 * about 2.5:1; since Stage 6b they are held like any other text (D149), and
 * the flag only says which runs they are.
 */
/**
 * Where every visible text stands, as one string: a screen still settling —
 * a history arriving, a badge pushing the line beneath it down — changes it.
 */
const textLayout = (page) =>
  page.evaluate(() => {
    const out = [String(Math.round(scrollY))];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode()) && out.length < 400) {
      if (!node.textContent.trim()) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      const r = range.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) out.push(`${Math.round(r.left)},${Math.round(r.top)}`);
    }
    // A placeholder is text that stands where its field stands.
    for (const field of document.querySelectorAll('input[placeholder], textarea[placeholder]')) {
      if (field.value !== '' || out.length >= 400) continue;
      const r = field.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) out.push(`${Math.round(r.left)},${Math.round(r.top)}:${field.placeholder}`);
    }
    return out.join(' ');
  });

export async function textContrast(page) {
  // The pixels come from a screenshot and the boxes from the page a moment
  // later: both must describe the same layout. Where a text moved in
  // between, the screen was still settling, and it is measured again.
  let rows = [];
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const before = await textLayout(page);
    const png = (await page.screenshot({ type: 'png' })).toString('base64');
    rows = await measureText(page, png);
    if ((await textLayout(page)) === before) break;
    await page.waitForTimeout(500);
  }
  return rows;
}

function measureText(page, png) {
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
    const hexToRgb = (hex) => { const h = hex.trim().replace('#', ''); return h.length === 6 ? [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)] : null; };
    const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    const out = [];
    const seen = new Set();
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      const text = node.textContent.trim();
      // One character is text too: a bubble's digit, a scale's value, the
      // "–" where no group improved (block 9; two characters until then).
      if (text.length === 0) continue;
      const el = node.parentElement;
      if (!el || seen.has(el) || el.closest('.visually-hidden, script, style')) continue;
      // Hidden from assistive technology is not hidden from the eye: a
      // chart's axis, its dates and its end value are read like any caption
      // and are held like one. Only a drawing's own lettering is left out.
      if (el.closest('[aria-hidden="true"]') && el.closest('svg')) continue;
      // A disabled control is exempt from the contrast requirement, and its
      // reduced opacity is not composited here, so it is left out.
      if (el.closest(':disabled, [aria-disabled="true"]')) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      const rects = [...range.getClientRects()].filter((r) => r.width > 2 && r.height > 2);
      if (rects.length === 0) continue;
      const r = rects[0];
      if (r.top < 0 || r.bottom > window.innerHeight || r.left < 0 || r.right > window.innerWidth) continue;
      const top = document.elementFromPoint(r.left + Math.min(6, r.width / 2), r.top + r.height / 2);
      if (!top || !(el.contains(top) || top.contains(el))) continue;
      seen.add(el);
      const fg = parse(cs.color);
      if (!fg) continue;
      const x0 = Math.floor(r.left * dpr), y0 = Math.floor(r.top * dpr);
      const w = Math.max(1, Math.ceil(r.width * dpr)), h = Math.max(1, Math.ceil(r.height * dpr));
      const data = ctx.getImageData(x0, y0, w, h).data;
      const buckets = new Map();
      for (let i = 0; i < data.length; i += 8) {
        const key = ((data[i] >> 4) << 8) | ((data[i + 1] >> 4) << 4) | (data[i + 2] >> 4);
        const b = buckets.get(key) ?? { n: 0, r: 0, g: 0, b: 0 };
        b.n += 1; b.r += data[i]; b.g += data[i + 1]; b.b += data[i + 2];
        buckets.set(key, b);
      }
      const ranked = [...buckets.values()].sort((a, b) => b.n - a.n).map((b) => [b.r / b.n, b.g / b.n, b.b / b.n]);
      // The glyphs are the text colour; the background is the most common
      // colour that is not it.
      const bg = ranked.find((c) => distance(c, fg) > 48) ?? ranked[0];
      const alpha = fg[3];
      const ink = alpha < 1 ? fg.slice(0, 3).map((v, i) => v * alpha + bg[i] * (1 - alpha)) : fg.slice(0, 3);
      const size = parseFloat(cs.fontSize);
      const weight = parseInt(cs.fontWeight, 10) || 400;
      const tertiary = hexToRgb(cs.getPropertyValue('--text-tertiary'));
      out.push({
        text: text.slice(0, 30),
        className: String(el.className || el.tagName).slice(0, 48),
        size,
        weight,
        large: size >= 24 || (size >= 18.66 && weight >= 700),
        fg: ink.map(Math.round),
        bg: bg.map(Math.round),
        ratio: Number(contrast(ink, bg).toFixed(2)),
        tertiary: tertiary !== null && distance(ink, tertiary) < 6,
      });
    }

    // A field that shows its placeholder (D251): the grey words in their own
    // box, at their pixels, like any run of text.
    const meter = document.createElement('canvas').getContext('2d');
    for (const field of document.querySelectorAll('input[placeholder], textarea[placeholder]')) {
      const text = field.placeholder.trim();
      if (field.value !== '' || text.length === 0 || field.disabled) continue;
      if (field.closest('.visually-hidden')) continue;
      const cs = getComputedStyle(field);
      if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0) continue;
      const ph = getComputedStyle(field, '::placeholder');
      const fg = parse(ph.color);
      if (!fg || fg[3] === 0) continue;
      const box = field.getBoundingClientRect();
      if (box.width <= 2 || box.height <= 2) continue;
      const px = (value) => parseFloat(value) || 0;
      const startX = px(cs.paddingLeft) + px(cs.borderLeftWidth);
      const inner = box.width - startX - px(cs.paddingRight) - px(cs.borderRightWidth);
      meter.font = `${ph.fontStyle} ${ph.fontWeight} ${ph.fontSize} ${ph.fontFamily}`;
      const width = Math.min(inner, meter.measureText(field.placeholder).width);
      if (width <= 2) continue;
      const align = cs.textAlign;
      const left = box.left + startX + (align === 'center' ? (inner - width) / 2 : align === 'right' || align === 'end' ? inner - width : 0);
      const size = px(ph.fontSize);
      const line = px(cs.lineHeight) || size * 1.2;
      // A single line stands in the middle of its field; a text area's first line at its top.
      const top = field instanceof HTMLTextAreaElement ? box.top + px(cs.paddingTop) + px(cs.borderTopWidth) : box.top + (box.height - line) / 2;
      const r = { left, top, width, height: line, right: left + width, bottom: top + line };
      if (r.top < 0 || r.bottom > window.innerHeight || r.left < 0 || r.right > window.innerWidth) continue;
      const hit = document.elementFromPoint(r.left + Math.min(6, r.width / 2), r.top + r.height / 2);
      if (!hit || !(field.contains(hit) || hit.contains(field))) continue;
      const x0 = Math.floor(r.left * dpr), y0 = Math.floor(r.top * dpr);
      const w = Math.max(1, Math.ceil(r.width * dpr)), h = Math.max(1, Math.ceil(r.height * dpr));
      const data = ctx.getImageData(x0, y0, w, h).data;
      const buckets = new Map();
      for (let i = 0; i < data.length; i += 8) {
        const key = ((data[i] >> 4) << 8) | ((data[i + 1] >> 4) << 4) | (data[i + 2] >> 4);
        const b = buckets.get(key) ?? { n: 0, r: 0, g: 0, b: 0 };
        b.n += 1; b.r += data[i]; b.g += data[i + 1]; b.b += data[i + 2];
        buckets.set(key, b);
      }
      const ranked = [...buckets.values()].sort((a, b) => b.n - a.n).map((b) => [b.r / b.n, b.g / b.n, b.b / b.n]);
      const bg = ranked.find((c) => distance(c, fg) > 48) ?? ranked[0];
      const alpha = fg[3];
      const ink = alpha < 1 ? fg.slice(0, 3).map((v, i) => v * alpha + bg[i] * (1 - alpha)) : fg.slice(0, 3);
      const weight = parseInt(ph.fontWeight, 10) || 400;
      const tertiary = hexToRgb(cs.getPropertyValue('--text-tertiary'));
      out.push({
        text: text.slice(0, 30),
        className: `${String(field.className || field.tagName).slice(0, 36)}::placeholder`,
        size,
        weight,
        large: size >= 24 || (size >= 18.66 && weight >= 700),
        fg: ink.map(Math.round),
        bg: bg.map(Math.round),
        ratio: Number(contrast(ink, bg).toFixed(2)),
        tertiary: tertiary !== null && distance(ink, tertiary) < 6,
        placeholder: true,
      });
    }
    return out;
  }, png);
}
