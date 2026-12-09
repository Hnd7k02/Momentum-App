import { chromium } from 'playwright-core';
import { CHROMIUM, URL_APP, check, summary, onboard, seedGym } from './lib.mjs';

/**
 * How much of the body each region offers a finger, measured, not assumed.
 *
 * Taps a 12px grid over the whole stage at 320, 360, 393 and 430, from the
 * front and from the back, and counts which regions respond.
 *
 * **What block 2b of WP4 changed here** (contract §8, D227, D228): the body
 * that shows all ten groups stands on **Home's stage** — «Alle
 * Muskelgruppen» has none any more — so the grid is tapped there. A hit is
 * a tap after which Home's stage says a detail is open (`data-detail`);
 * its group is the title of the sheet that stands, and Escape closes it.
 * The body's box lies shifted to the right on Home and the four figures
 * stand beside the body: a cell under a figure, the view switch or a
 * button is not body a finger can reach, and is left out as before.
 *
 * **What block 7C changed here** (contract §9): a tap on a muscle opens the
 * group's sheet. A hit is therefore a tap after which a sheet stands — its
 * group is read from the row it marks — and the sheet is closed again at
 * once, before the next tap. Until block 7C a tap selected without opening
 * anything, a miss left the selection alone, and only a *change* of
 * selection was a hit; the counts per group are higher now (two taps in a
 * row on one group are two hits), the groups reached are held to the same
 * rule. The grid runs under reduced motion, where the camera jumps: the
 * sheet's group would otherwise travel into the strip above it and back
 * after every hit, and the next tap must find the whole body where the
 * grid expects it. How a tap, a sheet and the camera behave with motion is
 * `gym-muscles.mjs`'s and `muscle-sheet.mjs`'s to hold.
 *
 * **What block 7B changed here** (contract §8):
 *
 * - The goal is 10 of 10 at every width, 320 included. The accepted value
 *   for 320px used to be 9 of 10; a tap now reaches a group from up to
 *   twelve pixels beside it, which is what the narrow forearms needed.
 * - Each pass is also held to its own groups: from the front the six that
 *   face the front, from the back the four that face the back, every one.
 * - **A tap never turns the body.** Until block 7B a tap that selected a
 *   group on the far side turned the body to it, and this suite put the
 *   body back to the pass's view after each such hit — four runs of one
 *   build had given four results without that. Nothing is put back any
 *   more: after every tap the angle must be the pass's view, and a single
 *   tap that finds the body turned fails the suite.
 *
 * The grid covers the body and 24px to either side of it. A cell under the
 * buttons at the top of the stage is not body a finger can reach, and is
 * left out. **Two taps in a row are never a double tap** — which would set
 * the view back, and in the pass from the back turn the body to the front.
 * The columns are walked every third one, so two taps usually lie three
 * steps apart; where the cells between them were left out they can lie
 * nearer (at 320 the buttons leave two columns of the top rows, 24px
 * apart), and then the second waits until it is too late to be the second
 * tap of a pair.
 */
/** `STEP=8 WIDTHS=430` for a finer probe of one width. */
const STEP = Number(process.env.STEP ?? 12);
const WIDTHS = (process.env.WIDTHS ?? '393,430,360,320').split(',').map(Number);
const browser = await chromium.launch({ executablePath: CHROMIUM });
const results = {};
/** A second tap this near the one before it waits this long: no double tap (28px, 320 ms). */
const PAIR_PX = 40;
const PAIR_MS = 420;
/** Which way each region faces (`REGION_FACING`), by the names their rows show. */
const FACING = {
  Vorne: ['Brust', 'Rumpf', 'Quadrizeps', 'Bizeps', 'Unterarme', 'Schultern'],
  Hinten: ['Rücken', 'Beinbeuger und Gesäss', 'Trizeps', 'Waden'],
};
for (const [width, height] of [[393, 852], [430, 932], [360, 780], [320, 693]].filter(([w]) => WIDTHS.includes(w))) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 3, hasTouch: true, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.goto(URL_APP, { waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
  await onboard(page, { target: 3, unit: 'kg' });
  await seedGym(page);
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  // Home, with its history read and its body drawn.
  await page.locator('.home').waitFor({ state: 'visible' });
  await page.waitForFunction(() => !document.querySelector('.home__scroll[aria-busy]'), null, { timeout: 15000 });
  await page.waitForFunction(() => document.querySelector('.home-stage [data-stage]')?.getAttribute('data-stage') === 'shown', null, { timeout: 30000 });
  await page.waitForTimeout(800);
  let box = await page.locator('.home-stage .body-viewer canvas').boundingBox();
  const tally = new Map();
  /** The same hits, by the view they were tapped in. */
  const byView = { Vorne: new Map(), Hinten: new Map() };
  let taps = 0;
  let turned = 0;
  let last = null;
  /** A view pill pressed in place — `locator.click()` would scroll the stage first. */
  const press = (view) => page.getByRole('group', { name: 'Ansicht' }).getByRole('button', { name: view }).evaluate((el) => el.click());
  /** Closes the sheet a hit opened and waits until the whole body stands in the stage again. */
  const close = async () => {
    await page.keyboard.press('Escape');
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
    await page.waitForFunction(() => {
      const viewer = document.querySelector('.home-stage .body-viewer');
      return !document.querySelector('.sheet-scrim') && !document.querySelector('.home-stage[data-detail]')
        && viewer.dataset.zoom === '1' && !viewer.hasAttribute('data-focus') && !viewer.hasAttribute('data-held');
    }, null, { timeout: 8000 });
  };
  /** The group whose detail a hit opened: the title of the sheet that stands. */
  const opened = () => page.waitForFunction(
    () => document.querySelector('.sheet-scrim--clear:not([data-leaving]) .sheet__title')?.textContent?.trim() || null,
    null, { timeout: 8000 },
  ).then((handle) => handle.jsonValue());
  const azimuth = async () => Number(await page.locator('.home-stage .body-viewer').getAttribute('data-azimuth'));
  for (const [view, facing] of [['Vorne', 0], ['Hinten', 180]]) {
    await press(view);
    for (let waited = 0; waited < 12000 && (await azimuth()) !== facing; waited += 100) await page.waitForTimeout(100);
    await page.waitForTimeout(600);
    box = await page.locator('.home-stage .body-viewer canvas').boundingBox();
    // The body stands on its box's middle axis and is about 0.36 of the
    // stage's height wide; the grid covers it and 24px to either side.
    const half = box.height * 0.18 + 24;
    const columns = [];
    for (let x = 6; x < box.width; x += STEP) if (Math.abs(x - box.width / 2) <= half) columns.push(x);
    for (let y = 6; y < box.height; y += STEP) {
      // Every third column, three times over: two taps in a row are then
      // three steps apart, unless the cells between them were left out.
      for (let offset = 0; offset < 3; offset += 1) {
        for (let index = offset; index < columns.length; index += 3) {
          const x = columns[index];
          const onCanvas = await page.evaluate(([px, py]) => document.elementFromPoint(px, py)?.tagName === 'CANVAS', [box.x + x, box.y + y]);
          if (!onCanvas) continue;
          if (last && Math.hypot(x - last.x, y - last.y) < PAIR_PX) {
            const since = Date.now() - last.at;
            if (since < PAIR_MS) await page.waitForTimeout(PAIR_MS - since);
          }
          await page.mouse.click(box.x + x, box.y + y);
          last = { x, y, at: Date.now() };
          taps += 1;
          const after = await page.evaluate(() => ({
            hit: document.querySelector('.home-stage')?.hasAttribute('data-detail') ?? false,
            azimuth: Number(document.querySelector('.home-stage .body-viewer').getAttribute('data-azimuth')),
          }));
          if (after.hit) {
            const group = await opened();
            tally.set(group, (tally.get(group) ?? 0) + 1);
            byView[view].set(group, (byView[view].get(group) ?? 0) + 1);
            await close();
            // The sheet's own closing is not a tap; the next one is no second of a pair.
            last = null;
          }
          if (after.azimuth !== facing) turned += 1;
        }
      }
    }
    // And once more after the last tap has had time to do anything at all.
    await page.waitForTimeout(900);
    if ((await azimuth()) !== facing) turned += 1;
  }
  const line = (hits) => [...hits.entries()].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(' · ');
  results[width] = {
    reachable: tally.size,
    canvas: `${Math.round(box.width)}×${Math.round(box.height)}`,
    cells: line(tally),
    taps,
    turned,
    missing: Object.fromEntries(Object.entries(FACING).map(([view, names]) => [view, names.filter((name) => !byView[view].has(name))])),
    views: Object.fromEntries(Object.entries(byView).map(([view, hits]) => [view, `${hits.size} · ${line(hits)}`])),
  };
  console.log(`--- ${width}px, stage ${results[width].canvas}, ${STEP}px grid, ${taps} taps: ${tally.size}/10 · ${results[width].cells}`);
  for (const [view, text] of Object.entries(results[width].views)) console.log(`    ${view}: ${text}`);
  await ctx.close();
}
await browser.close();
for (const width of WIDTHS) {
  const result = results[width];
  if (!result) continue;
  check(`${width}: every region is reachable by a tap on the body — 10 of 10`, result.reachable === 10, `${result.reachable}/10 — ${result.cells}`);
  check(`${width}: from the front every group that faces the front, from the back every group that faces the back`,
    result.missing.Vorne.length === 0 && result.missing.Hinten.length === 0,
    `front misses ${result.missing.Vorne.join(', ') || 'none'} · back misses ${result.missing.Hinten.join(', ') || 'none'}`);
  check(`${width}: no tap turned the body`, result.turned === 0, `${result.taps} taps, ${result.turned} met a body that had turned`);
}
process.exit(summary() ? 0 : 1);
