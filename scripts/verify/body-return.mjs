/**
 * The body comes back whole (D236; contract §8, §9).
 *
 * On Home a tap on a muscle opens its detail and the camera goes to the
 * group. When the detail closes, the body stands whole again — at its own
 * size, in its own place — whichever way the detail was closed, and
 * whatever the fingers did before or do meanwhile. This is the check that
 * it does, with touches as a phone sends them (through the browser's own
 * input, not a script's click).
 *
 * What it reads: the viewer's zoom (`data-zoom`), whether it is still held,
 * whether the detail and its scrim are gone — and **the picture**: the
 * stage as drawn, compared with the stage before anything was opened. The
 * numbers alone are not enough: a camera that kept another aspect drew the
 * body narrower at zoom 1.0 with every number in order.
 *
 * - **The ways to close**: the cross, the disc on the stage, a tap on the
 *   stage beside it, Back, a swipe down on the grabber, Escape — each with
 *   the camera at rest above the sheet, and the taps and Back again while
 *   it is still on its way there.
 * - **A tap closes what it is on, and opens nothing it is not**: the tap
 *   that opens a detail does not close it with the click that follows.
 * - **After two fingers**: a zoom the fingers left is replaced by the
 *   close-up, and the body comes back to the whole picture at 1.0.
 * - **After a turn**: the angle stays the body's, the zoom comes back, and
 *   the reset shows the picture of the start.
 * - **A finger on the body while it comes back** — a tap beside it, a
 *   finger that rests, the start of a scroll — does not stop it.
 * - **Under reduced motion** it is there at once.
 *
 * The body's place in the picture is the session browser's: this suite
 * proves the logic and the camera, not the iPhone's own timing.
 */
import { mkdirSync } from 'node:fs';
import { URL_APP, check, launch, onboard, phone, seedGym, summary } from './lib.mjs';

const OUT = process.env.SHOTS ?? '';
if (OUT) mkdirSync(OUT, { recursive: true });
/** The stage as far down as the body stands on Home at 393. */
const STAGE_CLIP = { x: 0, y: 0, width: 393, height: 500 };
/** Mean difference per channel a picture may have and still be the same picture (one that kept another aspect has 6, a close-up 28). */
const SAME = 0.5;

const browser = await launch();

async function session({ reducedMotion = 'no-preference' } = {}) {
  const context = await browser.newContext({ ...phone, deviceScaleFactor: 1, isMobile: true, reducedMotion });
  const page = await context.newPage();
  await page.goto(URL_APP);
  await onboard(page);
  await seedGym(page);
  await page.reload();
  await page.locator('.home').waitFor();
  await page.locator('.body-viewer[data-state="shown"]').waitFor({ timeout: 60000 });
  await page.waitForTimeout(1200);
  const cdp = await context.newCDPSession(page);

  const touch = (type, points) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, id, radiusX: 8, radiusY: 8, force: 1 })) });
  const tap = async (x, y) => {
    await touch('touchStart', [[x, y]]);
    await page.waitForTimeout(40);
    await touch('touchEnd', []);
  };
  const swipe = async (x0, y0, x1, y1, { steps = 10, every = 12 } = {}) => {
    await touch('touchStart', [[x0, y0]]);
    for (let i = 1; i <= steps; i += 1) {
      await page.waitForTimeout(every);
      await touch('touchMove', [[x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps]]);
    }
    await touch('touchEnd', []);
  };
  const pinch = async (cx, cy, from, to, { steps = 12, every = 14 } = {}) => {
    await touch('touchStart', [[cx - from, cy]]);
    await touch('touchStart', [[cx - from, cy], [cx + from, cy]]);
    for (let i = 1; i <= steps; i += 1) {
      const d = from + ((to - from) * i) / steps;
      await page.waitForTimeout(every);
      await touch('touchMove', [[cx - d, cy], [cx + d, cy]]);
    }
    await touch('touchEnd', [[cx - to, cy]]);
    await touch('touchEnd', []);
  };

  const state = () =>
    page.evaluate(() => {
      const viewer = document.querySelector('.body-viewer');
      const box = document.querySelector('.muscle-stage__body');
      return {
        zoom: viewer?.dataset.zoom ?? null,
        azimuth: viewer?.dataset.azimuth ?? null,
        held: viewer?.hasAttribute('data-held') ?? false,
        focus: box?.hasAttribute('data-focus') ?? false,
        detail: document.querySelector('.home-stage')?.hasAttribute('data-detail') ?? false,
        sheet: document.querySelector('.sheet-scrim--clear') !== null,
      };
    });
  /** The stage's picture as numbers: every fourth pixel's colour. */
  const picture = async () => {
    const png = (await page.screenshot({ type: 'png', clip: STAGE_CLIP })).toString('base64');
    return page.evaluate(async (b64) => {
      const image = new Image();
      image.src = `data:image/png;base64,${b64}`;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const context = canvas.getContext('2d');
      context.drawImage(image, 0, 0);
      return Array.from(context.getImageData(0, 0, canvas.width, canvas.height).data.filter((_, i) => i % 16 < 3));
    }, png);
  };
  const apart = (a, b) => {
    let sum = 0;
    for (let i = 0; i < a.length; i += 1) sum += Math.abs(a[i] - b[i]);
    return sum / a.length;
  };

  const canvas = await page.locator('.body-viewer canvas').boundingBox();
  /** The chest, as the body stands on Home at the start. */
  const chest = { x: canvas.x + canvas.width * 0.5 - 14, y: canvas.y + canvas.height * 0.3 };
  /** The canvas beside the body: a finger here is on the viewer and on no muscle. */
  const beside = { x: canvas.x + canvas.width - 12, y: canvas.y + 40 };

  const open = async () => {
    await tap(chest.x, chest.y);
    return page.locator('.sheet--detents').waitFor({ state: 'visible', timeout: 5000 }).then(() => true, () => false);
  };
  /** Waits until the camera stands above the sheet. */
  const rested = () =>
    page.waitForFunction(() => document.querySelector('.body-viewer')?.hasAttribute('data-held'), null, { timeout: 8000 }).then(() => true, () => false);
  /** Waits for the way back, as long as a way back may take, and then a little. */
  const back = async () => {
    await page
      .waitForFunction(
        () => document.querySelector('.body-viewer')?.dataset.zoom === '1' && !document.querySelector('.sheet-scrim--clear'),
        null,
        { timeout: 4000 },
      )
      .catch(() => undefined);
    await page.waitForTimeout(500);
  };
  const boxOf = async (selector) => {
    const box = await page.locator(selector).first().boundingBox();
    return { x: box.x + box.width / 2, y: box.y + box.height / 2, top: box.y };
  };
  const closers = {
    'the cross': async () => {
      const at = await boxOf('.sheet--detents .sheet__close');
      await tap(at.x, at.y);
    },
    'the disc': async () => {
      const at = await boxOf('.muscle-stage__back');
      await tap(at.x, at.y);
    },
    'a tap on the stage': async () => tap(300, 160),
    Back: async () => page.goBack(),
    'a swipe down': async () => {
      const at = await boxOf('.sheet--detents .sheet__grabber');
      await swipe(at.x, at.top + 8, at.x, at.top + 500, { steps: 14 });
    },
    Escape: async () => page.keyboard.press('Escape'),
  };
  return { context, page, tap, touch, swipe, pinch, state, picture, apart, open, rested, back, closers, chest, beside, canvas };
}

/** What "whole again" is: the numbers, and the picture. */
async function whole(s, reference, name) {
  const after = await s.state();
  const numbers = after.zoom === '1' && !after.held && !after.focus && !after.detail && !after.sheet;
  const off = reference ? s.apart(reference, await s.picture()) : 0;
  const ok = numbers && off <= SAME;
  if (!ok && OUT) await s.page.screenshot({ path: `${OUT}/body-return-${name.replace(/[^a-z0-9]+/gi, '-')}.png`, clip: STAGE_CLIP });
  return {
    ok,
    detail: `zoom ${after.zoom}${after.held ? ', held' : ''}${after.focus ? ', the box still in close-up' : ''}${after.sheet ? ', the sheet still there' : ''}${reference ? `, the picture ${off.toFixed(2)} from the start (≤ ${SAME})` : ''}`,
  };
}

/* ── 1. Every way to close ─────────────────────────────────────────────── */

{
  const s = await session();
  const start = await s.state();
  const reference = await s.picture();
  if (OUT) await s.page.screenshot({ path: `${OUT}/body-return-start.png`, clip: STAGE_CLIP });
  check('Home starts with the whole body', start.zoom === '1' && !start.held, `zoom ${start.zoom}`);

  // The tap that opens a detail must not close it with its own click.
  const opened = await s.open();
  await s.page.waitForTimeout(700);
  const stays = await s.state();
  check('a touch on a muscle opens its detail, and it stays open', opened && stays.sheet && stays.detail, `sheet ${stays.sheet}, detail ${stays.detail}`);
  const atRest = await s.rested();
  const close = await s.state();
  check('above the sheet the camera goes to the group and rests', atRest && Number(close.zoom) > 1.2, `zoom ${close.zoom}, held ${close.held}`);
  if (OUT) await s.page.screenshot({ path: `${OUT}/body-return-close-up.png`, clip: STAGE_CLIP });
  await s.closers.Escape();
  await s.back();

  for (const [name, closer] of Object.entries(s.closers)) {
    const isOpen = await s.open();
    const resting = isOpen && (await s.rested());
    await closer();
    await s.back();
    const result = await whole(s, reference, `rested ${name}`);
    check(`closed by ${name}, the body stands whole again`, resting && result.ok, resting ? result.detail : 'the detail did not open or the camera did not rest');
  }

  // The camera still on its way to the group: a close-up half made.
  for (const name of ['the cross', 'a tap on the stage', 'the disc', 'Back']) {
    const isOpen = await s.open();
    await s.page.waitForTimeout(350);
    const during = await s.state();
    await s.closers[name]();
    await s.back();
    const result = await whole(s, reference, `on the way ${name}`);
    check(
      `closed by ${name} while the camera is still on its way, the body stands whole again`,
      isOpen && result.ok,
      `${result.detail}; closed at zoom ${during.zoom}`,
    );
  }

  /* ── 2. A finger while it comes back ──────────────────────────────────── */

  {
    await s.open();
    await s.rested();
    await s.closers.Back();
    await s.page.waitForTimeout(110);
    const during = await s.state();
    await s.tap(s.beside.x, s.beside.y);
    await s.back();
    const result = await whole(s, reference, 'tap during');
    check('a tap on the viewer while the body comes back does not stop it', result.ok, `${result.detail}; tapped at zoom ${during.zoom}`);
  }
  {
    await s.open();
    await s.rested();
    await s.closers['the cross']();
    await s.page.waitForTimeout(110);
    await s.touch('touchStart', [[s.beside.x, s.beside.y]]);
    await s.page.waitForTimeout(900);
    const under = await s.state();
    await s.touch('touchEnd', []);
    await s.back();
    const result = await whole(s, reference, 'finger resting');
    check('a finger resting on the viewer does not stop it either', under.zoom === '1' && result.ok, `under the finger zoom ${under.zoom}; ${result.detail}`);
  }
  {
    await s.open();
    await s.rested();
    await s.closers['a tap on the stage']();
    await s.page.waitForTimeout(110);
    // Up the page from the viewer: the drag is the page's, and the body scrolls away.
    await s.swipe(s.beside.x, 320, s.beside.x, 180, { steps: 8 });
    await s.page.waitForTimeout(700);
    await s.page.evaluate(() => {
      for (const element of [document.scrollingElement, ...document.querySelectorAll('*')]) {
        if (element && element.scrollTop > 0) element.scrollTop = 0;
      }
    });
    await s.back();
    const result = await whole(s, reference, 'scroll during');
    check('the start of a scroll while the body comes back leaves it whole', result.ok, result.detail);
  }

  /* ── 3. After two fingers ─────────────────────────────────────────────── */

  {
    await s.pinch(s.chest.x, s.chest.y + 60, 30, 90);
    await s.page.waitForTimeout(600);
    const zoomed = await s.state();
    check('two fingers zoom the body on Home', Number(zoomed.zoom) > 1.3, `zoom ${zoomed.zoom}`);
    const isOpen = await s.open();
    const resting = isOpen && (await s.rested());
    await s.closers['the disc']();
    await s.back();
    const result = await whole(s, reference, 'after pinch');
    check('after a zoom of the fingers, the body comes back to the whole picture at 1.0', resting && result.ok, resting ? result.detail : 'the detail did not open');
  }

  /* ── 4. After a turn ──────────────────────────────────────────────────── */

  {
    await s.swipe(s.chest.x - 30, s.chest.y + 80, s.chest.x + 10, s.chest.y + 80);
    await s.page.waitForTimeout(1800);
    const turned = await s.state();
    const isOpen = await s.open();
    if (isOpen) await s.rested();
    await s.closers['a tap on the stage']();
    await s.back();
    const after = await s.state();
    check(
      'after a turn, the zoom comes back and the angle stays where the detail left it',
      turned.azimuth !== '0' && after.zoom === '1' && !after.held && !after.sheet,
      `turned to ${turned.azimuth}°, opened ${isOpen}, afterwards zoom ${after.zoom} at ${after.azimuth}°`,
    );
    const reset = s.page.locator('.body-viewer__reset');
    if (await reset.count()) await reset.click();
    await s.page.waitForFunction(() => document.querySelector('.body-viewer')?.dataset.azimuth === '0', null, { timeout: 4000 }).catch(() => undefined);
    await s.page.waitForTimeout(900);
    const result = await whole(s, reference, 'after turn and reset');
    check('and the reset shows the picture of the start', result.ok, result.detail);
  }
  await s.context.close();
}

/* ── 5. Reduced motion ─────────────────────────────────────────────────── */

{
  const s = await session({ reducedMotion: 'reduce' });
  const reference = await s.picture();
  for (const name of ['a tap on the stage', 'a swipe down']) {
    const isOpen = await s.open();
    await s.page.waitForTimeout(900);
    await s.closers[name]();
    await s.back();
    const result = await whole(s, reference, `reduced ${name}`);
    check(`under reduced motion, closed by ${name}, the body stands whole again`, isOpen && result.ok, result.detail);
  }
  await s.context.close();
}

await browser.close();
process.exit(summary() ? 0 : 1);
