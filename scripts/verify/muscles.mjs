/**
 * One number and one state (WP4 block 2b; contract §7, §9, §16; D186, D221).
 *
 * The body, a group's row, its detail and Home each show what the one rule
 * in the core says of a group — and this is the check that they do: for
 * all ten groups, on a device that holds the check profile, the four are
 * read from the page and compared with one another and with the table the
 * profile was made to show.
 *
 * - **The table** is the profile's own (`core/backup/checkProfile.ts`), and
 *   `checkProfile.test.ts` holds that it gives these states and figures on
 *   every weekday: six states, two groups overdue, one of them later than
 *   its days say because of a pause.
 * - **The body** says what it draws for each group, read back from its
 *   colours (`data-drawn`, `drawnTone`): one of its three colours or its
 *   own. It has four tones for six states — «hält» and «neu» share the
 *   light neutral, «fällt» and «überfällig» the way from amber to red.
 *   `body-colours.mjs` holds that a tone is the colour seen.
 * - **The row** says its state (`data-state`) and prints its figure — or,
 *   where a group is overdue, that word, with the days since its last
 *   training beneath its name — on Home's card and on «Alle Muskelgruppen».
 * - **The detail** says its state, prints its figure and its chip — opened
 *   from the list for every group and from Home for the rows it shows —
 *   and the body above it draws the same tone as before.
 * - **Home** prints «Leistungstrend» — the mean of the groups' values
 *   **before rounding**, each group counting once, rounded once (K3). That
 *   is not the mean of the figures the rows print: the two can lie a tenth
 *   apart (`state.test.ts` holds a case). So the figure is held against
 *   the profile's own, and against what the rows' figures leave room for.
 *   Under «Muskeln» it counts the groups that rise, fall and are overdue,
 *   and its card shows one of each: the strongest rise, the strongest fall
 *   and the group that has waited longest.
 * - **A range chooses what a chart shows and nothing else**: state and
 *   figure stand for every range.
 * - **An exercise has one change**: the figure in its row of the detail is
 *   the figure at the head of its own detail.
 *
 * It runs on the preview build (`URL_PREVIEW`), which is the only one that
 * offers «Prüfdaten laden» — and holds that the live build does not.
 */
import { mkdirSync } from 'node:fs';
import { DB, URL_APP, bodyAtRest, check, databaseNames, launch, onboard, settle, sheetGone, summary } from './lib.mjs';

const URL_PREVIEW = process.env.URL_PREVIEW ?? 'http://127.0.0.1:4174/Momentum-App/';
const DB_PREVIEW = process.env.DB_PREVIEW ?? 'momentum-gym-preview-rc2';
const OUT = process.env.SHOTS ?? '';
if (OUT) mkdirSync(OUT, { recursive: true });

const NBSP = ' ';
/** A change as the screen prints it: a real minus, a comma, a no-break space before the percent sign. */
const figureOf = (tenths, point = ',') =>
  `${tenths < 0 ? '−' : '+'}${Math.floor(Math.abs(tenths) / 10)}${point}${Math.abs(tenths) % 10}${NBSP}%`;
const tenthsOf = (text) => {
  const match = /^([+−])(\d+)[,.](\d) %$/.exec(text ?? '');
  return match ? (match[1] === '−' ? -1 : 1) * (Number(match[2]) * 10 + Number(match[3])) : null;
};

/** The days since Monday: the profile's workouts keep their weekdays, so its days without training grow with it. */
const SINCE_MONDAY = (new Date().getDay() + 6) % 7;
/** What the check profile shows (`checkProfile.test.ts`: on every weekday). `days` since the last training of an overdue group. */
const TABLE = {
  chest: { state: 'rising', tenths: 71 },
  back: { state: 'holding', tenths: -13 },
  shoulders: { state: 'falling', tenths: -24 },
  biceps: { state: 'rising', tenths: 45 },
  triceps: { state: 'rising', tenths: 31 },
  core: { state: 'overdue', tenths: null, days: 42 + SINCE_MONDAY },
  quadriceps: { state: 'overdue', tenths: null, days: 22 + SINCE_MONDAY },
  hamstringsGlutes: { state: 'holding', tenths: 13 },
  calves: { state: 'new', tenths: null },
  forearms: { state: 'untrained', tenths: null },
};
const GROUPS = Object.keys(TABLE);
/**
 * «Leistungstrend» of the profile: what the rule gives (K3, `statusOf` in
 * `core/gym/state.ts`) — the mean of the six groups' values as they are,
 * rounded once to the shown tenth. `checkProfile.test.ts` holds it on
 * every weekday. It is a figure of the table, not one this suite derives
 * from the rows: a row prints its value rounded, and the mean of rounded
 * figures is another number.
 */
const PERFORMANCE = { state: 'rising', tenths: 20 };
/** Rounded half away from zero, as the rule rounds a figure (`shownTenths`). */
const roundTenths = (value) => Math.sign(value) * Math.round(Math.abs(value));
const WORD = { rising: 'steigt', holding: 'hält', falling: 'fällt', overdue: 'überfällig', new: 'neu', untrained: 'nicht trainiert' };
/** The body's tone for a state (contract §7): four tones for six states. */
const TONE = { rising: 'up', holding: 'hold', new: 'hold', falling: 'down', overdue: 'down', untrained: 'base' };
/** The band on the shown figure: from +1,8 % it rises, from −2,1 % it falls. */
const bandOf = (tenths) => (tenths >= 18 ? 'rising' : tenths <= -21 ? 'falling' : 'holding');
/** What stands at the end of a group's row: its figure, its word or a dash. */
const endOf = ({ state, tenths }) => (tenths !== null ? figureOf(tenths) : state === 'untrained' ? '–' : WORD[state]);
/** The states Home counts under «Muskeln», with the word for one group and for more. */
const COUNTED = { rising: ['steigt', 'steigen'], falling: ['fällt', 'fallen'], overdue: ['überfällig', 'überfällig'] };

const browser = await launch();
const errors = [];

async function device(url, { width = 393, height = 852 } = {}) {
  const ctx = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 2,
    hasTouch: true,
    locale: 'de-CH',
    serviceWorkers: 'block',
  });
  const page = await ctx.newPage();
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
  await onboard(page, { target: 3, unit: 'kg' });
  return { ctx, page };
}

/** Waits until Home stands with its history read and its body drawn. */
async function home(page) {
  await page.locator('.home').waitFor({ state: 'visible' });
  await page.waitForFunction(() => !document.querySelector('.home__scroll[aria-busy]'), null, { timeout: 15000 }).catch(() => undefined);
  await page.locator('.home-stage .body-viewer[data-drawn]').waitFor({ timeout: 30000 }).catch(() => undefined);
  await settle(page);
}

/** Einstellungen → «Prüfdaten laden» → «Ersetzen», and back to Home. */
async function loadCheckData(page) {
  await page.getByRole('button', { name: 'Einstellungen' }).click();
  await page.locator('.place:not(.home)').waitFor({ state: 'visible' });
  await page.getByText('Prüfdaten laden').click();
  await page.getByRole('button', { name: 'Ersetzen' }).click();
  await page.getByText('Prüfdaten geladen.').waitFor({ timeout: 15000 });
  await page.locator('.stage-header .stage-button').first().click();
  await home(page);
}

/** Puts the device into a language as the settings do: the stored record, read on the next load. */
const setLanguage = (page, language, name) =>
  page.evaluate(async ({ language, name }) => {
    const db = await new Promise((res, rej) => { const r = indexedDB.open(name); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const settings = await new Promise((res, rej) => { const r = db.transaction(['settings'], 'readonly').objectStore('settings').getAll(); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    await new Promise((res, rej) => { const tx = db.transaction(['settings'], 'readwrite'); tx.objectStore('settings').put({ ...settings[0], language }); tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error); });
    db.close();
  }, { language, name });

/** What the body under `scope` says it draws: a tone for each group, or `null` where no 3D body stands. */
const drawn = (page, scope) =>
  page.evaluate((scope) => {
    const said = document.querySelector(`${scope} .body-viewer`)?.getAttribute('data-drawn');
    return said ? Object.fromEntries(said.split(' ').map((part) => part.split(':'))) : null;
  }, scope);

/** The rows under `scope`: the group, its state, and what stands at its end. */
const rows = (page, scope) =>
  page.evaluate((scope) =>
    [...document.querySelectorAll(`${scope} .muscle-row__button`)].map((row) => {
      const value = row.querySelector('.muscle-row__value');
      // The figure as printed — or, where there is none, what stands in
      // its place for the eye: «neu», or a dash.
      const seen = value ? [...value.childNodes].filter((node) => !(node.nodeType === 1 && node.classList.contains('visually-hidden'))).map((node) => node.textContent).join('').trim() : '';
      const shown = value?.querySelector('.muscle-row__figure')?.textContent?.trim() ?? seen;
      return {
        id: row.getAttribute('data-muscle'),
        state: row.getAttribute('data-state'),
        shown,
        // The state as a word the eye reads beside the figure of a group that holds.
        word: value?.querySelector('.muscle-row__word')?.textContent?.trim() ?? null,
        // Under the name: when it was last trained.
        sub: [...row.querySelectorAll('.muscle-row__subPart')].map((part) => part.textContent.trim()).join(' · '),
        valueState: [...(value?.classList ?? [])].find((name) => name.startsWith('muscle-row__value--'))?.split('--')[1] ?? null,
        line: row.querySelector('.muscle-row__chart svg') !== null,
        name: row.querySelector('.muscle-row__name')?.textContent ?? '',
      };
    }), scope);

/** The open detail: its group, state, figure, chip, and the words beside the chip. */
const detail = (page) =>
  page.evaluate(() => {
    const sheet = document.querySelector('.sheet--detents .muscle-sheet');
    if (!sheet) return null;
    return {
      id: sheet.getAttribute('data-muscle'),
      state: sheet.getAttribute('data-state'),
      figure: sheet.querySelector('[data-figure]')?.textContent?.trim() ?? null,
      chip: sheet.querySelector('[data-chip]')?.textContent?.trim() ?? null,
      chipState: [...(sheet.querySelector('[data-chip]')?.classList ?? [])].find((name) => name.startsWith('state-chip--'))?.split('--')[1] ?? null,
      chart: sheet.querySelector('.trend-chart') !== null,
      sentence: sheet.querySelector('.muscle-sheet__head .muscle-sheet__sentence')?.textContent?.trim() ?? null,
      title: document.querySelector('.sheet--detents .sheet__title')?.textContent?.trim() ?? '',
      exercises: [...sheet.querySelectorAll('.muscle-sheet__exercise:not(.muscle-sheet__exercise--record)')].map((row) => ({
        id: row.getAttribute('data-exercise'),
        name: row.querySelector('.muscle-sheet__exerciseName')?.textContent ?? '',
        figure: row.querySelector('.muscle-sheet__exerciseChange')?.textContent?.trim() ?? null,
        resting: row.hasAttribute('data-resting'),
        state: [...(row.querySelector('.muscle-sheet__exerciseRight')?.classList ?? [])].find((name) => name.startsWith('muscle-sheet__exerciseRight--'))?.split('--')[1] ?? null,
      })),
    };
  });

async function openDetail(page, scope, id) {
  await page.locator(`${scope} .muscle-row__button[data-muscle="${id}"]`).click();
  await page.locator('.sheet--detents .muscle-sheet').waitFor({ state: 'visible' });
  await bodyAtRest(page);
  await page.waitForTimeout(300);
}

async function closeDetail(page) {
  await page.keyboard.press('Escape');
  await sheetGone(page);
  await page.waitForTimeout(250);
}

/** Holds one reading of a detail against the table and the row it was opened from. */
function holdDetail(where, id, open, row, tone) {
  const want = TABLE[id];
  const figure = want.tenths === null ? null : figureOf(want.tenths);
  check(`${where}, ${id}: the detail is this group's, in the state of the table`, open?.id === id && open.state === want.state, `${open?.id} ${open?.state}`);
  check(`${where}, ${id}: its figure is the row's and the table's — ${figure ?? 'none'}`, open?.figure === figure && row.shown === endOf(want), `detail ${open?.figure}, row "${row.shown}"`);
  check(`${where}, ${id}: its chip says the state in a word, in the state's own form`, open?.chip === WORD[want.state] && open.chipState === want.state, `${open?.chip} (${open?.chipState})`);
  if (want.state === 'overdue') {
    check(`${where}, ${id}: it says since when it was not trained, as its row does`, open?.sentence?.includes(`Seit ${want.days} Tagen nicht trainiert.`), open?.sentence);
    check(`${where}, ${id}: and none of its exercises speaks for it`, open?.exercises.length > 0 && open.exercises.every((exercise) => exercise.resting), open?.exercises.map((exercise) => `${exercise.name} ${exercise.resting}`).join(', '));
  }
  check(`${where}, ${id}: no figure, no chart`, (open?.figure === null) === !open?.chart, `figure ${open?.figure}, chart ${open?.chart}`);
  if (tone !== undefined) check(`${where}, ${id}: the body above the detail draws the state's tone`, tone === TONE[want.state], `${tone} for ${TONE[want.state]}`);
}

/* ── The preview build with the check profile ──────────────────────────── */
{
  const reachable = await fetch(URL_PREVIEW).then((response) => response.ok, () => false);
  if (!reachable) {
    check('the preview build is served', false, `nothing answers at ${URL_PREVIEW}`);
  } else {
    const { ctx, page } = await device(URL_PREVIEW);
    await home(page);
    check('the preview keeps its data in a database of its own', (await databaseNames(page)).includes(DB_PREVIEW) && !(await databaseNames(page)).includes(DB), (await databaseNames(page)).join(', '));
    check('before the check data the body says nothing of any group', Object.values((await drawn(page, '.home-stage')) ?? { none: 'base' }).every((tone) => tone === 'base' || tone === 'none'), JSON.stringify(await drawn(page, '.home-stage')));
    await loadCheckData(page);

    /* Home: the body, the four figures, the card's rows. */
    const body = await drawn(page, '.home-stage');
    check('Home draws the 3D body, and it says a tone for each of the ten groups', body !== null && GROUPS.every((id) => body[id]), JSON.stringify(body));
    for (const id of GROUPS) {
      check(`Home's body, ${id}: the tone of «${WORD[TABLE[id].state]}»`, body?.[id] === TONE[TABLE[id].state], `${body?.[id]} for ${TONE[TABLE[id].state]}`);
    }
    const homeRows = await rows(page, '.home-muscles');
    // The strongest rise, the strongest fall and the group that has waited
    // longest have a row; the fourth is the largest change beside them. The
    // figures stand by their size, the overdue group last.
    const size = (id) => Math.abs(TABLE[id].tenths);
    const figures = GROUPS.filter((id) => TABLE[id].tenths !== null).sort((a, b) => size(b) - size(a));
    const waited = GROUPS.filter((id) => TABLE[id].state === 'overdue').sort((a, b) => TABLE[b].days - TABLE[a].days)[0];
    const ends = ['rising', 'falling'].map((state) => figures.find((id) => TABLE[id].state === state));
    const beside = figures.find((id) => !ends.includes(id));
    const leading = [...figures.filter((id) => ends.includes(id) || id === beside), waited];
    check('Home\'s card shows the strongest rise, the strongest fall, the next largest change and the longest overdue group', JSON.stringify(homeRows.map((row) => row.id)) === JSON.stringify(leading), homeRows.map((row) => row.id).join(', '));
    for (const row of homeRows) {
      const want = TABLE[row.id];
      check(`Home's row, ${row.id}: state and figure of the table`, row.state === want.state && row.shown === endOf(want) && row.valueState === want.state, `${row.state} "${row.shown}"`);
      check(`Home's row, ${row.id}: ${want.days ? 'since when it waits' : 'nothing under its name'}`, row.sub === (want.days ? `vor ${want.days} Tagen` : ''), `«${row.sub}»`);
    }
    if (OUT) await page.screenshot({ path: `${OUT}/home.png` });

    const hero = await page.evaluate(() => {
      const figure = document.querySelector('[data-figure="trend"]');
      return {
        trend: figure?.querySelector('.home-figure__hero')?.textContent?.trim() ?? null,
        state: figure?.querySelector('.home-figure__hero')?.getAttribute('data-state') ?? null,
        word: figure?.querySelector('.home-figure__line')?.textContent?.trim() ?? null,
        counts: [...document.querySelectorAll('[data-figure="muscles"] .home-count')].map((count) => `${count.getAttribute('data-state')} ${count.textContent.trim()}`),
      };
    });
    // «Leistungstrend» (K3): the mean of the values of the groups that
    // state a figure, each counting once — of the values as they are, and
    // rounded once, half away from zero, to the shown tenth.
    const heroTenths = tenthsOf(hero.trend);
    check(
      '«Leistungstrend» is what the rule gives for the profile: the mean of the groups\' values before rounding, rounded once',
      hero.trend === figureOf(PERFORMANCE.tenths),
      `${hero.trend} for ${figureOf(PERFORMANCE.tenths)}`,
    );
    // What the rows can say about it: a row prints its value rounded to a
    // tenth, so each value lies within half a tenth of its row, and their
    // mean within half a tenth of the mean of the rows' figures. The shown
    // figure is that mean rounded — so it may differ from the rounded mean
    // of the rows by a tenth, and by no more.
    const stated = GROUPS.map((id) => TABLE[id].tenths).filter((tenths) => tenths !== null);
    const meanOfRows = stated.reduce((sum, tenths) => sum + tenths, 0) / stated.length;
    const [low, high] = [roundTenths(meanOfRows - 0.5), roundTenths(meanOfRows + 0.5)];
    check(
      'and it lies where the rows\' figures leave room for it: within half a tenth of their mean, before rounding',
      heroTenths !== null && heroTenths >= low && heroTenths <= high,
      `${hero.trend}; the ${stated.length} rows' figures have a mean of ${(meanOfRows / 10).toFixed(3)} %, which leaves ${figureOf(low)} to ${figureOf(high)}`,
    );
    check(
      'and its state is the band on the shown figure, in a word',
      heroTenths !== null && hero.state === bandOf(heroTenths) && hero.state === PERFORMANCE.state && hero.word === WORD[PERFORMANCE.state],
      `${hero.state} «${hero.word}»`,
    );
    const counts = Object.entries(COUNTED).map(([state, [one, more]]) => {
      const count = GROUPS.filter((id) => TABLE[id].state === state).length;
      return `${state} ${count}${NBSP}${count === 1 ? one : more}`;
    });
    check('«Muskeln» counts the groups that rise, fall and are overdue', JSON.stringify(hero.counts) === JSON.stringify(counts), hero.counts.join(', '));

    /* A detail opened from Home: over Home's own stage. */
    for (const row of homeRows) {
      await openDetail(page, '.home-muscles', row.id);
      const tone = (await drawn(page, '.home-stage'))?.[row.id];
      holdDetail('from Home', row.id, await detail(page), row, tone);
      if (OUT && row.id === 'chest') await page.screenshot({ path: `${OUT}/home-detail.png` });
      await closeDetail(page);
    }
    check('with its detail closed Home\'s body draws what it drew', JSON.stringify(await drawn(page, '.home-stage')) === JSON.stringify(body));

    /* «Alle Muskelgruppen»: ten rows — the counts on the stage lead there, over the body's box. */
    await page.locator('.home-counts').click();
    await page.locator('.muscles-place').waitFor({ state: 'visible' });
    // The place stands before its history is read: its rows come with it.
    await page.waitForFunction(() => document.querySelectorAll('.muscles-place .muscle-row__button').length > 0, null, { timeout: 15000 }).catch(() => undefined);
    await settle(page);
    const list = await rows(page, '.muscles-place');
    check('«Alle Muskelgruppen» shows the ten groups, each once', list.length === 10 && new Set(list.map((row) => row.id)).size === 10 && list.every((row) => GROUPS.includes(row.id)), list.map((row) => row.id).join(', '));
    check('the list shows all six states', new Set(list.map((row) => row.state)).size === 6, [...new Set(list.map((row) => row.state))].join(', '));
    for (const row of list) {
      const want = TABLE[row.id];
      check(`the list's row, ${row.id}: ${want.state} ${endOf(want)}`, row.state === want.state && row.shown === endOf(want) && row.valueState === want.state, `${row.state} "${row.shown}"`);
      check(`the list's row, ${row.id}: a line exactly where there is a figure`, row.line === (want.tenths !== null), `line ${row.line}`);
      // «hält» is neutral on the ground: its word stands beside the figure for the eye.
      if (want.state === 'holding') check(`the list's row, ${row.id}: it says «${WORD.holding}» in a word beside its figure`, row.word === WORD.holding, `«${row.word}»`);
      if (want.days) check(`the list's row, ${row.id}: and since when it waits`, row.sub === `vor ${want.days} Tagen`, `«${row.sub}»`);
      // The band is on the shown figure: figure and state cannot part.
      if (want.tenths !== null) check(`the list's row, ${row.id}: its state is the band on the figure it prints`, bandOf(tenthsOf(row.shown)) === row.state, `${row.shown} ${row.state}`);
    }
    if (OUT) await page.screenshot({ path: `${OUT}/list.png` });

    /* Every group's detail, opened from the list: over a body of its own. */
    for (const row of list) {
      await openDetail(page, '.muscles-place', row.id);
      const over = await drawn(page, '.muscle-stage--over');
      const open = await detail(page);
      holdDetail('from the list', row.id, open, row, over?.[row.id]);
      check(`from the list, ${row.id}: the body above draws every group as Home's body did`, JSON.stringify(over) === JSON.stringify(body), JSON.stringify(over));
      check(`from the list, ${row.id}: the detail is named as its row is`, open?.title === row.name, `${open?.title} for ${row.name}`);

      if (row.id === 'chest') {
        if (OUT) await page.screenshot({ path: `${OUT}/list-detail.png` });
        // A range chooses what the chart shows, and nothing else.
        const said = [];
        for (const name of ['4 Wochen', '1 Jahr', '3 Monate']) {
          await page.locator('.sheet--detents').getByRole('button', { name, exact: true }).click();
          await page.waitForTimeout(300);
          const now = await detail(page);
          said.push(`${name}: ${now?.figure} ${now?.state}`);
          check(`a range of ${name} changes neither the figure nor the state`, now?.figure === open?.figure && now?.state === open?.state && now?.chip === open?.chip, said.at(-1));
        }
        const after = await rows(page, '.muscles-place');
        check('and no row of the list', JSON.stringify(after) === JSON.stringify(list.map((entry) => ({ ...entry }))) || after.every((entry, index) => entry.shown === list[index].shown && entry.state === list[index].state));

        // One exercise, one change: the row's figure is the head of its detail.
        for (const exercise of open?.exercises ?? []) {
          if (exercise.figure === null) continue;
          const button = page.locator(`.sheet--detents .muscle-sheet__exercise[data-exercise="${exercise.id}"]`);
          await button.scrollIntoViewIfNeeded().catch(() => undefined);
          await button.click();
          await page.locator('.gym-detail').waitFor({ state: 'visible' });
          await page.waitForTimeout(400);
          const head = await page.evaluate(() => ({
            figure: document.querySelector('.gym-detail__change')?.textContent?.trim() ?? null,
            state: [...(document.querySelector('.gym-detail__change')?.classList ?? [])].find((name) => name.startsWith('gym-detail__change--'))?.split('--')[1] ?? null,
            chip: document.querySelector('.gym-detail__head .state-chip')?.textContent?.trim() ?? null,
          }));
          check(`${exercise.name}: one change — the figure of its row is the head of its detail`, head.figure === exercise.figure && bandOf(tenthsOf(head.figure)) === head.state && head.chip === WORD[head.state], `row ${exercise.figure}${exercise.resting ? ' (ruht)' : ''}, detail ${head.figure} ${head.state}`);
          await page.locator('.gym-detail .stage-button').click();
          await page.locator('.gym-detail').waitFor({ state: 'detached' });
          await page.waitForTimeout(300);
          check(`${exercise.name}: Back leads to the group's detail, which stands as it stood`, (await detail(page))?.figure === open.figure && (await detail(page))?.id === 'chest');
        }
      }
      await closeDetail(page);
    }

    /* Back on Home, and in English: the same figures with a point. */
    await page.locator('.stage-header .stage-button').first().click();
    await home(page);
    await setLanguage(page, 'en', DB_PREVIEW);
    await page.reload({ waitUntil: 'networkidle' });
    await home(page);
    const english = await rows(page, '.home-muscles');
    check('in English the rows print the same tenths with a point, and the same days', english.length === 4 && english.every((row) => (TABLE[row.id].days ? row.shown === 'overdue' && row.sub === `${TABLE[row.id].days} days ago` : row.shown === figureOf(TABLE[row.id].tenths, '.'))), english.map((row) => `${row.id} ${row.shown} ${row.sub}`).join(', '));
    check('and the body draws the same tones', JSON.stringify(await drawn(page, '.home-stage')) === JSON.stringify(body));
    await openDetail(page, '.home-muscles', 'chest');
    const englishDetail = await detail(page);
    check('and the detail prints the row\'s figure under an English word', englishDetail?.figure === figureOf(TABLE.chest.tenths, '.') && englishDetail.chip === 'rising', `${englishDetail?.figure} «${englishDetail?.chip}»`);
    await closeDetail(page);
    await ctx.close();
  }
}

/* ── The live build has no check data to load ──────────────────────────── */
{
  const { ctx, page } = await device(URL_APP);
  await page.getByRole('button', { name: 'Einstellungen' }).click();
  await page.locator('.place:not(.home)').waitFor({ state: 'visible' });
  await settle(page);
  check('the live build offers no check data', (await page.getByText('Prüfdaten laden').count()) === 0 && (await page.getByText('Einführung ansehen').count()) === 0);
  check('and keeps its data in its own database', (await databaseNames(page)).includes(DB), (await databaseNames(page)).join(', '));
  await ctx.close();
}

check('no page of this suite threw an error nothing caught', errors.length === 0, errors.join(' | '));

await browser.close();
process.exit(summary() ? 0 : 1);
