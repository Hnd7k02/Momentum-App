import { readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { CHROMIUM, DB, URL_APP, check, clipped, leaveSearch, onboard, setLanguage, smallTargets, startFree, summary } from './lib.mjs';

/**
 * The exercise catalogue and its search, in the workout and in a plan
 * (block 7D, D171; its sheet since WP4 block 4, D239).
 *
 * **What each of the owner's four words must find is read from the
 * catalogue's source here, not from the search**: "bauch" every exercise
 * whose primary group is the core, "zieh" every one that names the pulling
 * movement, "maschine" every one on a machine, "eigengewicht" every one
 * done with the body's own weight — loaded by it, or held with it as the
 * plank is since block 3a. The search is then held to that list exactly — no
 * row missing, no row more. And each row says why it was found: for the
 * equipment and for body weight the word stands in the row.
 *
 * Also: case and the spellings of an umlaut make no difference; two words
 * narrow; a word nobody knows says so and makes "Eigene Übung" the primary
 * action, with the word as its name; the list without a query shows every
 * offered exercise exactly once, by name; a found exercise is marked and
 * added, and lands in the workout and in the plan; the English screen
 * finds "abs", "pull", "machine" and "bodyweight"; and at 320, 360, 393
 * and 430 nothing is cut off and every row is a target.
 *
 * Since block 4 (contract §9, question 30): the sheet has a fixed height
 * and does not jump while the hits change; **the focus is in the search
 * field when it opens** and stays there while one types; a filter for the
 * muscle and one for the equipment narrow — by the catalogue's own entry,
 * read here; several exercises are marked and added at once, in the order
 * they were marked; and what was logged last stands first. **«Suche leeren»
 * stands in the field once something is in it**, a target of 44px that
 * keeps the focus there; and what was searched stays after a mark, so more
 * of its hits can be marked.
 *
 * Since D271: other forms, other names, words run together and typing
 * errors; what is only close says so; and with a phone's keyboard open the
 * hits and the button that adds them stand above it.
 *
 * On a fixed day, against the production build as Pages serves it.
 */
const WIDTHS = (process.env.WIDTHS ?? '320,360,393,430').split(',').map(Number);
const HEIGHT = { 320: 693, 360: 780, 393: 852, 430: 932 };
const CLOCK = process.env.CLOCK ?? '2026-11-17';

/* ── The catalogue, read from its source: one entry a line ─────────────── */
const list = (text) => [...(text ?? '').matchAll(/'([^']+)'/g)].map((match) => match[1]);
const CATALOGUE = readFileSync('src/core/gym/catalogue.ts', 'utf8')
  .split('\n')
  .filter((line) => /^\s*\{ id: 'ex_/.test(line) && !/deprecated: true/.test(line))
  .map((line) => ({
    id: /id: '([^']+)'/.exec(line)[1],
    de: /names: de\((['"])(.*?)\1/.exec(line)[2],
    en: /names: de\((['"]).*?\1, (['"])(.*?)\2\)/.exec(line)[3],
    primary: list(/primary: \[([^\]]*)\]/.exec(line)?.[1]),
    equipment: /equipment: '([^']+)'/.exec(line)?.[1] ?? null,
    loadType: /loadType: '([^']+)'/.exec(line)?.[1] ?? 'external',
    movement: list(/movement: \[([^\]]*)\]/.exec(line)?.[1]),
  }));
const sorted = (names, language = 'de') => [...names].sort((a, b) => a.localeCompare(b, language));
const namesWhere = (test, language = 'de') => sorted(CATALOGUE.filter(test).map((entry) => entry[language]), language);
const ownWeight = (entry) => entry.loadType === 'bodyweight' || entry.equipment === 'bodyweight';
const WANT = {
  bauch: namesWhere((entry) => entry.primary.includes('core')),
  zieh: namesWhere((entry) => entry.movement.includes('pull')),
  maschine: namesWhere((entry) => entry.equipment === 'machine'),
  // Done with the body's own weight: loaded by it, or held with it — the
  // plank is held for time since block 3a (K8) and is still found here.
  eigengewicht: namesWhere(ownWeight),
};
check('the catalogue is read: over a hundred entries, every one with its equipment and its movement',
  CATALOGUE.length > 100 && CATALOGUE.every((entry) => entry.equipment && entry.movement.length > 0),
  `${CATALOGUE.length} entries`);
check('and each of the four words has exercises to find', Object.values(WANT).every((names) => names.length >= 10),
  Object.entries(WANT).map(([word, names]) => `${word} ${names.length}`).join(' · '));

const browser = await chromium.launch({ executablePath: CHROMIUM });

/** The Berlin noon of a day, as an instant. */
function noon(day) {
  for (const offset of ['+01:00', '+02:00']) {
    const instant = new Date(`${day}T12:00:00${offset}`);
    if (Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Zurich', hour: '2-digit', hourCycle: 'h23' }).format(instant)) === 12) return instant;
  }
  throw new Error(`no noon on ${day}`);
}

async function device(width, { language = 'de' } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height: HEIGHT[width] ?? 852 }, deviceScaleFactor: 2, hasTouch: true, timezoneId: 'Europe/Zurich', locale: 'de-CH' });
  await ctx.clock.setSystemTime(noon(CLOCK));
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  await page.goto(URL_APP, { waitUntil: 'networkidle' });
  await page.waitForTimeout(300);
  await onboard(page, { target: 3, unit: 'kg' });
  if (language !== 'de') {
    await setLanguage(page, language);
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForTimeout(800);
  }
  return { ctx, page, errors };
}

const searchBox = (page, language = 'de') => page.getByRole('textbox', { name: language === 'de' ? 'Suchen' : 'Search' });
async function search(page, query, language = 'de') {
  await searchBox(page, language).fill(query);
  await page.waitForTimeout(300);
}
const rows = (page) =>
  page.locator('.gym-picker__row').evaluateAll((list) =>
    list.map((row) => ({
      name: row.querySelector('.gym-picker__name')?.textContent.trim() ?? '',
      meta: row.querySelector('.gym-picker__meta')?.textContent.trim() ?? '',
      height: row.getBoundingClientRect().height,
    })),
  );
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const diff = (got, want) => {
  const missing = want.filter((name) => !got.includes(name));
  const extra = got.filter((name) => !want.includes(name));
  return `${got.length} rows${missing.length ? ` · missing ${missing.join('|')}` : ''}${extra.length ? ` · extra ${extra.join('|')}` : ''}`;
};

/** The four words, in an open picker: exactly the exercises they must find, each row saying why. */
async function fourWords(page, P) {
  for (const [word, want] of Object.entries(WANT)) {
    await search(page, word);
    const found = await rows(page);
    const names = sorted(found.map((row) => row.name));
    check(`${P}: «${word}» finds exactly the ${want.length} exercises it must`, same(names, want), diff(names, want));
    if (word === 'maschine' || word === 'eigengewicht') {
      // The screen has one word for the equipment and the kind of load
      // (question 25): «Körpergewicht». «Eigengewicht» still finds, and a
      // row found by it says the screen's word, or carries the typed one in its name.
      const labels = word === 'maschine' ? ['Maschine'] : ['Körpergewicht', 'Eigengewicht'];
      // In the name — inside a word too, "Bauchmaschine" — or beside the groups.
      const silent = found.filter((row) => !labels.some((label) => `${row.name} ${row.meta}`.toLowerCase().includes(label.toLowerCase())));
      check(`${P}: «${word}» — every row says «${labels[0]}», in its name or beside its groups`, silent.length === 0, silent.map((row) => row.name).join('|'));
      if (word === 'eigengewicht') {
        const old = found.filter((row) => row.meta.includes('Eigengewicht'));
        check(`${P}: no row says «Eigengewicht» beside its groups: the screen has one word for it`, old.length === 0, old.map((row) => `${row.name}: ${row.meta}`).join('|'));
        await search(page, 'körpergewicht');
        const again = sorted((await rows(page)).map((row) => row.name));
        check(`${P}: «körpergewicht» finds the same ${want.length} exercises`, same(again, want), diff(again, want));
      }
    }
    if (word === 'bauch') {
      const silent = found.filter((row) => !/Rumpf|Bauch/.test(`${row.name} ${row.meta}`));
      check(`${P}: «bauch» — every row names the core or the belly`, silent.length === 0, silent.map((row) => row.name).join('|'));
    }
  }
}

/* ── The workout, at four widths ───────────────────────────────────────── */
const sheetBox = (page) => page.locator('.sheet--tall').evaluate((el) => { const r = el.getBoundingClientRect(); return { top: Math.round(r.top), height: Math.round(r.height) }; });
const chip = (page, group, name) => page.getByRole('group', { name: group }).getByRole('button', { name, exact: true });
const addMarked = (page, count) => page.getByRole('button', { name: `${count} hinzufügen`, exact: true });
const rowNamed = (page, name) => page.locator('.gym-picker__row').filter({ has: page.locator('.gym-picker__name', { hasText: new RegExp(`^${name}$`) }) });

for (const width of WIDTHS) {
  const W = `${width}`;
  const { ctx, page, errors } = await device(width);
  // A new free workout begins with its search.
  await startFree(page);
  await page.waitForTimeout(400);

  // The focus is in the search field as the sheet opens (the check of WP3, B1, kept).
  check(`${W}: the search opens with the focus in its field`, await searchBox(page).evaluate((el) => el === document.activeElement));
  const tall = await sheetBox(page);
  check(`${W}: the sheet begins 10px under the top and reaches the bottom`, tall.top === 10 && tall.top + tall.height === HEIGHT[width], JSON.stringify(tall));
  check(`${W}: it has no grabber: it is not dragged`, (await page.locator('.sheet--tall .sheet__grabber').count()) === 0);

  // Without a query: every offered exercise once, by name.
  const all = await rows(page);
  const allNames = all.map((row) => row.name);
  check(`${W}: without a query every offered exercise stands exactly once (${allNames.length} of ${CATALOGUE.length})`,
    allNames.length === CATALOGUE.length && new Set(allNames).size === allNames.length && same(sorted(allNames), sorted(CATALOGUE.map((entry) => entry.de))),
    diff(sorted(allNames), sorted(CATALOGUE.map((entry) => entry.de))));
  check(`${W}: in the order of their names`, same(allNames, sorted(allNames)), allNames.slice(0, 4).join(' | '));
  const headings = (await page.locator('.gym-picker__group').allTextContents()).map((text) => text.trim());
  check(`${W}: under one heading — nothing was logged yet, so nothing is «zuletzt genutzt»`, same(headings, ['Alle ÜbungenA–Z']), headings.join(' | '));
  const placeholder = await searchBox(page).getAttribute('placeholder');
  check(`${W}: the field says what can be searched for, in everyday words`, placeholder === 'Name, Muskel oder Gerät', placeholder ?? '');
  check(`${W}: every row is a target of 44px or more`, all.every((row) => row.height >= 44), all.filter((row) => row.height < 44).map((row) => row.name).join('|'));
  check(`${W}: nothing is cut off, without a query`, (await clipped(page)).length === 0, (await clipped(page)).slice(0, 3).join(' | '));
  check(`${W}: no small target, without a query`, (await smallTargets(page)).length === 0, (await smallTargets(page)).slice(0, 3).join(' | '));
  check(`${W}: nothing scrolls sideways`, await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));

  await fourWords(page, `${W} workout`);
  check(`${W}: nothing is cut off with a query`, (await clipped(page)).length === 0, (await clipped(page)).slice(0, 3).join(' | '));

  // Typed key by key, the focus stays in the field and the sheet does not move.
  await search(page, '');
  await searchBox(page).click();
  let kept = true;
  let typed = '';
  for (const letter of 'plank') {
    await page.keyboard.type(letter);
    await page.waitForTimeout(140);
    typed += letter;
    kept = kept && (await searchBox(page).evaluate((el, text) => el === document.activeElement && el.value === text, typed));
  }
  const few = await sheetBox(page);
  check(`${W}: typed key by key, the field keeps the focus and every letter`, kept);
  check(`${W}: with two hits the sheet stands where it stood with ${CATALOGUE.length}`, same(few, tall), `${JSON.stringify(few)} against ${JSON.stringify(tall)}`);
  const hits = (await page.locator('.gym-picker__group').first().textContent())?.trim();
  check(`${W}: the hits are counted over the list`, /^\d+ Treffer$/.test(hits ?? ''), hits ?? '');

  // What people type (D271; every line of it is held by search.test.ts).
  for (const [typed, first, why] of [['facepull', 'Face Pulls'], ['Kniebeugen', 'Kniebeuge'], ['bank drücken', 'Bankdrücken'], ['trizepsdrücken', 'Pushdown Seil', 'Trizepsdrücken']]) {
    await search(page, typed);
    const [row] = await rows(page);
    check(`${W}: «${typed}» finds ${first} first${why ? ` and says «${why}»` : ''}`, row?.name === first && (why ? row.meta.startsWith(why) : true), JSON.stringify(row ?? null));
  }
  await search(page, 'bankdrüken');
  const near = (await page.locator('.gym-picker__group').first().textContent())?.trim();
  check(`${W}: with a typing error the hits are said to be only similar`, near === 'Ähnliche Übungen' && (await rows(page))[0]?.name === 'Bankdrücken', `${near} · ${(await rows(page))[0]?.name}`);
  await search(page, 'Adduktoren');
  check(`${W}: an exercise that is not here is not taken for one written almost like it`, (await rows(page)).length === 0, (await rows(page)).map((row) => row.name).join('|'));

  // A phone's keyboard tells only the visual viewport: what is found stands above it.
  const KEYS = 336;
  const keyboard = async (covers) => {
    await page.evaluate((height) => {
      if (height) Object.defineProperty(visualViewport, 'height', { configurable: true, value: innerHeight - height });
      else delete visualViewport.height;
      visualViewport.dispatchEvent(new Event('resize'));
    }, covers);
    await page.waitForTimeout(150);
  };
  await search(page, 'rudern');
  await keyboard(KEYS);
  const above = HEIGHT[width] - KEYS;
  const whole = await page.locator('.gym-picker__row').evaluateAll((list, end) => list.filter((row) => row.getBoundingClientRect().bottom <= end).length, above);
  check(`${W}: with the keyboard open ${width < 393 ? 'two' : 'four'} hits and more stand above it, and no filter in their way`,
    whole >= (width < 393 ? 2 : 4) && (await page.locator('.filter-row:visible').count()) === 0 && (await page.locator('.sheet__footer:visible').count()) === 0, `${whole} rows`);
  await page.locator('.gym-picker__row').first().click();
  const foot = await addMarked(page, 1).boundingBox();
  check(`${W}: once one is marked, its button stands on the keyboard`, foot !== null && foot.y + foot.height <= above && foot.y + foot.height > above - 30, JSON.stringify(foot));
  await page.locator('.gym-picker__row').first().click();
  await search(page, '');
  check(`${W}: with nothing typed the filters are there with the keyboard open`, (await page.locator('.filter-row:visible').count()) === 2);
  await keyboard(0);
  check(`${W}: and once the keyboard has gone the sheet stands as before`, same(await sheetBox(page), tall) && (await page.locator('.sheet__footer:visible').count()) === 1, JSON.stringify(await sheetBox(page)));
  await search(page, 'plank');

  // «Suche leeren»: only where there is something to empty.
  const clear = page.getByRole('button', { name: 'Suche leeren', exact: true });
  const target = await clear.boundingBox();
  await clear.click();
  await page.waitForTimeout(250);
  check(`${W}: «Suche leeren» is a target of 44px, empties the field and keeps the focus in it`,
    target !== null && target.width >= 44 && target.height >= 44 && (await searchBox(page).inputValue()) === '' && (await searchBox(page).evaluate((el) => el === document.activeElement)), JSON.stringify(target));
  check(`${W}: the whole list is back, and the button has gone`, (await page.locator('.gym-picker__row').count()) === CATALOGUE.length && (await clear.count()) === 0, String(await page.locator('.gym-picker__row').count()));

  // The beginning of a word, case and umlauts.
  await search(page, 'ziehen');
  const ziehen = sorted((await rows(page)).map((row) => row.name));
  check(`${W}: «zieh» finds what «ziehen» finds`, same(ziehen, WANT.zieh), diff(ziehen, WANT.zieh));
  const backs = [];
  for (const spelling of ['RÜCKEN', 'rücken', 'ruecken', 'rucken']) {
    await search(page, spelling);
    backs.push((await rows(page)).map((row) => row.name).join('|'));
  }
  check(`${W}: «RÜCKEN», «rücken», «ruecken» and «rucken» find the same`, new Set(backs).size === 1 && backs[0].length > 0, `${backs.map((list) => list.split('|').length).join(' / ')} rows`);
  await search(page, 'kabel brust');
  const cableChest = sorted((await rows(page)).map((row) => row.name));
  const wantCableChest = namesWhere((entry) => entry.equipment === 'cable' && entry.primary.includes('chest'));
  check(`${W}: «kabel brust» narrows to the chest exercises on the cable`, same(cableChest, wantCableChest), diff(cableChest, wantCableChest));
  // What the search found before, it still finds.
  await search(page, 'Bench Press');
  check(`${W}: the stored English name still finds its exercise first: «Bench Press» → Bankdrücken`, (await rows(page))[0]?.name === 'Bankdrücken', (await rows(page)).slice(0, 3).map((row) => row.name).join('|'));
  await search(page, 'Schulterdrücken Langhantel');
  check(`${W}: «Schulterdrücken Langhantel» finds the Overhead Press first (Festlegung 1e)`, (await rows(page))[0]?.name === 'Overhead Press', (await rows(page)).slice(0, 3).map((row) => row.name).join('|'));

  // The two filters (K9): by the entry's primary group and by its equipment.
  await search(page, '');
  await chip(page, 'Muskelgruppe', 'Rücken').click();
  await page.waitForTimeout(250);
  const back = sorted((await rows(page)).map((row) => row.name));
  const wantBack = namesWhere((entry) => entry.primary.includes('back'));
  check(`${W}: the filter «Rücken» leaves the exercises whose main group is the back`, same(back, wantBack), diff(back, wantBack));
  await chip(page, 'Gerät', 'Kabel').click();
  await page.waitForTimeout(250);
  const backCable = sorted((await rows(page)).map((row) => row.name));
  const wantBackCable = namesWhere((entry) => entry.primary.includes('back') && entry.equipment === 'cable');
  check(`${W}: with «Kabel» beside it, the back exercises on the cable`, same(backCable, wantBackCable) && wantBackCable.length > 0, diff(backCable, wantBackCable));
  check(`${W}: a chosen filter says so to a screen reader, and the other does not`,
    (await chip(page, 'Muskelgruppe', 'Rücken').getAttribute('aria-pressed')) === 'true' && (await chip(page, 'Muskelgruppe', 'Brust').getAttribute('aria-pressed')) === 'false');
  await search(page, 'lat');
  const narrowed = (await rows(page)).map((row) => row.name);
  check(`${W}: a query narrows inside the filters`, narrowed.length > 0 && narrowed.every((name) => wantBackCable.includes(name)), narrowed.join('|'));
  check(`${W}: nothing is cut off with filters`, (await clipped(page)).length === 0, (await clipped(page)).slice(0, 3).join(' | '));
  await search(page, '');
  await chip(page, 'Muskelgruppe', 'Alle Muskeln').click();
  await chip(page, 'Gerät', 'Jedes Gerät').click();
  await page.waitForTimeout(250);
  check(`${W}: «Alle Muskeln» and «Jedes Gerät» give the whole list back`, (await page.locator('.gym-picker__row').count()) === CATALOGUE.length, String(await page.locator('.gym-picker__row').count()));

  // Nothing found: said, and the one action there is.
  await search(page, 'Zercher');
  const empty = (await page.locator('.gym-picker__empty').textContent())?.replace(/\s+/g, ' ').trim() ?? '';
  const footer = page.locator('.sheet__footer').getByRole('button', { name: 'Eigene Übung' });
  check(`${W}: a word without a hit says what was searched, and offers «Eigene Übung» as the primary action`,
    (await page.locator('.gym-picker__row').count()) === 0 && empty.includes('Keine Übung passt zu «Zercher».') && empty.includes('Lege sie als eigene Übung an.') &&
      /button--primary/.test((await footer.getAttribute('class')) ?? ''), empty);
  check(`${W}: nothing is cut off in the empty state`, (await clipped(page)).length === 0, (await clipped(page)).slice(0, 3).join(' | '));
  await footer.click();
  await page.waitForTimeout(400);
  const ownName = page.getByRole('textbox', { name: 'Name', exact: true });
  check(`${W}: «Eigene Übung» goes on, with what was searched as the name`, (await ownName.inputValue()) === 'Zercher' && (await ownName.evaluate((el) => el === document.activeElement)));
  check(`${W}: nothing is cut off in the form of an own exercise`, (await clipped(page)).length === 0, (await clipped(page)).slice(0, 3).join(' | '));
  check(`${W}: no small target in the form`, (await smallTargets(page)).length === 0, (await smallTargets(page)).slice(0, 3).join(' | '));
  await page.keyboard.press('Escape');
  await page.waitForTimeout(500);

  // Marked and added: several at once, in the order they were marked (question 30).
  await page.getByRole('button', { name: /Übung hinzufügen/ }).first().click();
  await page.locator('.gym-picker__row').first().waitFor();
  await search(page, 'bauch');
  await rowNamed(page, 'Rumpfrotation Maschine').click();
  check(`${W}: a marked row says so, and the button counts`, (await rowNamed(page, 'Rumpfrotation Maschine').getAttribute('aria-pressed')) === 'true' && (await addMarked(page, 1).count()) === 1);
  check(`${W}: what was searched stays after a mark, with its hits`, (await searchBox(page).inputValue()) === 'bauch' && (await page.locator('.gym-picker__row').count()) === WANT.bauch.length, `«${await searchBox(page).inputValue()}» ${await page.locator('.gym-picker__row').count()}`);
  await search(page, 'plank');
  await rowNamed(page, 'Plank').click();
  await search(page, '');
  check(`${W}: what was marked stays marked while the query changes`, (await addMarked(page, 2).count()) === 1 && (await rowNamed(page, 'Rumpfrotation Maschine').getAttribute('aria-pressed')) === 'true');
  // Into the form of an own exercise and back (D241): the form has a way
  // back to the list, and the marked rows are still marked.
  await page.locator('.sheet__footer').getByRole('button', { name: 'Nicht dabei? Eigene Übung anlegen', exact: true }).click();
  await page.getByRole('textbox', { name: 'Name', exact: true }).waitFor({ state: 'visible', timeout: 4000 });
  const wayBack = page.locator('.sheet__footer').getByRole('button', { name: 'Zurück zur Suche', exact: true });
  check(`${W}: the form of an own exercise has a way back to the list, a target of 44px`, (await wayBack.count()) === 1 && (await smallTargets(page)).length === 0 && (await clipped(page)).length === 0, (await smallTargets(page)).slice(0, 3).join(' | '));
  // The two buttons lie on each other, and within a moment two taps there are one (D276).
  await page.waitForTimeout(400);
  await wayBack.click();
  await page.locator('.gym-picker__row').first().waitFor({ state: 'visible', timeout: 4000 });
  check(`${W}: «Zurück zur Suche» leads to the list, and what was marked is still marked`, (await addMarked(page, 2).count()) === 1 && (await rowNamed(page, 'Rumpfrotation Maschine').getAttribute('aria-pressed')) === 'true' && (await page.getByRole('textbox', { name: 'Name', exact: true }).count()) === 0);
  await page.waitForTimeout(400);
  await addMarked(page, 2).click();
  await page.waitForTimeout(700);
  // The first of them is the one on the workout's stage, the other follows.
  const inWorkout = (await page.locator('.workout-stage__name').allTextContents()).map((name) => name.trim());
  const next = (await page.locator('.workout-list[aria-label="Als Nächstes"] .workout-row__name').allTextContents()).map((name) => name.trim());
  check(`${W}: two marked exercises land in the workout, the first on the stage`, inWorkout.some((name) => name.startsWith('Rumpfrotation Maschine')) && same(next, ['Plank']), `${inWorkout.join('|')} — ${next.join('|')}`);
  // An exercise that is in the workout is not offered a second time.
  await page.getByRole('button', { name: /Übung hinzufügen/ }).first().click();
  await page.locator('.gym-picker__row').first().waitFor();
  await search(page, 'plank');
  const taken = await rowNamed(page, 'Plank').evaluate((row) => ({ disabled: row.getAttribute('aria-disabled'), meta: row.querySelector('.gym-picker__meta')?.textContent ?? '' }));
  check(`${W}: an exercise of the workout stands as «Schon dabei» and takes no tap`, taken.disabled === 'true' && /^Schon dabei/.test(taken.meta), JSON.stringify(taken));
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);

  if (width === 393) {
    // What was logged last stands first, once a set exists.
    await page.getByLabel('Gewicht in Kilogramm, Rumpfrotation Maschine, Satz 1', { exact: true }).fill('40');
    await page.getByLabel('Wiederholungen, Rumpfrotation Maschine, Satz 1', { exact: true }).fill('12');
    await page.getByRole('button', { name: 'Satz 1 von Rumpfrotation Maschine bestätigen' }).click();
    await page.locator('.workout-set--done').first().waitFor({ state: 'visible' });
    await page.waitForTimeout(400);
    const stored = await page.locator('.workout-set--done').count();
    await page.getByRole('button', { name: /Übung hinzufügen/ }).first().click();
    await page.locator('.gym-picker__row').first().waitFor();
    await page.waitForTimeout(400);
    const groups = (await page.locator('.gym-picker__group').allTextContents()).map((text) => text.trim());
    const first = (await rows(page))[0]?.name;
    check('393: once a set is logged, «Zuletzt genutzt» stands first with that exercise', stored === 1 && same(groups, ['Zuletzt genutzt', 'Alle ÜbungenA–Z']) && first === 'Rumpfrotation Maschine', `${stored} set(s) · ${groups.join(' | ')} · ${first}`);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
  }
  check(`${W}: no page errors in the workout`, errors.length === 0, errors.join(' | '));
  await ctx.close();
}

/* ── A plan: the same search, the same hits ────────────────────────────── */
{
  const { ctx, page, errors } = await device(393);
  // «Pläne» in Home's dock (contract §15).
  await page.locator('.dock').getByRole('button', { name: 'Pläne' }).click();
  await page.locator('.plans-place').waitFor({ state: 'visible' });
  await page.waitForTimeout(500);
  await page.getByRole('button', { name: 'Neuer Plan', exact: true }).click();
  await page.locator('.plan-place').waitFor({ state: 'visible' });
  await leaveSearch(page);
  await page.getByLabel('Name des Plans').fill('Rumpf');
  await page.getByRole('button', { name: /Übung hinzufügen/ }).first().click();
  await page.locator('.gym-picker__row').first().waitFor();
  await page.waitForTimeout(300);
  check('plan: the search opens with the focus in its field', await searchBox(page).evaluate((el) => el === document.activeElement));
  check('plan: without a query every offered exercise stands exactly once', (await page.locator('.gym-picker__row').count()) === CATALOGUE.length, String(await page.locator('.gym-picker__row').count()));
  await fourWords(page, 'plan');
  await search(page, 'eigengewicht');
  await rowNamed(page, 'Nordic Curls').click();
  await addMarked(page, 1).click();
  await page.waitForTimeout(700);
  const lines = await page.locator('.plan-line__name').allTextContents();
  check('plan: a found exercise is marked, added and stands in the plan', lines.map((line) => line.trim()).includes('Nordic Curls'), lines.join('|'));
  const stored = await page.evaluate(async (name) => {
    const db = await new Promise((res, rej) => { const r = indexedDB.open(name); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const plans = await new Promise((res, rej) => { const r = db.transaction(['gymPlans'], 'readonly').objectStore('gymPlans').getAll(); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    db.close();
    return plans;
  }, DB);
  check('plan: stored at once with its name and the exercise by its id — there is no «Sichern»',
    stored.filter((plan) => plan.name === 'Rumpf' && plan.exercises.some((line) => line.exerciseId === 'ex_nordic_hamstring_curl')).length === 1, JSON.stringify(stored.map((plan) => plan.name)));
  check('plan: no page errors', errors.length === 0, errors.join(' | '));
  await ctx.close();
}

/* ── The English screen ────────────────────────────────────────────────── */
{
  const { ctx, page, errors } = await device(393, { language: 'en' });
  await startFree(page);
  await page.waitForTimeout(300);
  const english = {
    abs: namesWhere((entry) => entry.primary.includes('core'), 'en'),
    pull: namesWhere((entry) => entry.movement.includes('pull') || /pull/i.test(entry.en), 'en'),
    machine: namesWhere((entry) => entry.equipment === 'machine' || /machine/i.test(entry.en), 'en'),
    bodyweight: namesWhere(ownWeight, 'en'),
  };
  for (const [word, want] of Object.entries(english)) {
    await search(page, word, 'en');
    const names = sorted((await rows(page)).map((row) => row.name), 'en');
    check(`en: «${word}» finds exactly the ${want.length} exercises it must — by the word, or by the name`, same(names, want), diff(names, want));
  }
  await search(page, '', 'en');
  const heading = (await page.locator('.gym-picker__group').first().textContent())?.trim();
  check('en: without a query the heading and the filters are English', heading === 'All exercisesA–Z'
    && (await page.getByRole('group', { name: 'Muscle group' }).getByRole('button', { name: 'Back', exact: true }).count()) === 1, heading ?? '');
  check('en: nothing is cut off', (await clipped(page)).length === 0, (await clipped(page)).slice(0, 3).join(' | '));
  check('en: no page errors', errors.length === 0, errors.join(' | '));
  await ctx.close();
}

await browser.close();
process.exit(summary() ? 0 : 1);
