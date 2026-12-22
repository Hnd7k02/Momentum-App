// Chromium clamps scrollTop at zero. Test real touch scrolling and the
// pixels behind each moving layer separately. Native rubber banding and the
// operating system's status bar still require the installed iPhone app.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { DB, launch, onboard, phone, seedGym } from './lib.mjs';
import { servePages } from './pages-server.mjs';

assert.equal(DB, 'momentum-gym-v5-test');
const out = process.env.SHOTS ?? '.artifacts/edges-v5';
mkdirSync(out, { recursive: true });
const server = await servePages({ dir: resolve(process.env.DIST_APP ?? 'dist'), port: 4377 });
const browser = await launch({ args: process.env.GL ? ['--enable-unsafe-swiftshader'] : ['--disable-webgl'] });
const page = await browser.newPage({ ...phone, deviceScaleFactor: 1, reducedMotion: 'reduce' });
page.setDefaultTimeout(process.env.GL ? 120000 : 30000);
const cdp = await page.context().newCDPSession(page);
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
const shot = (name) => page.screenshot({ path: out + '/' + name + '.png' });
const tap = (name) => page.getByRole('button', { name, exact: true }).tap();

async function logFood() {
  for (const [name, value] of [['Kalorien pro Tag', '2400'], ['Protein (g)', '180'], ['Fett (g)', '72']])
    await page.getByRole('textbox', { name, exact: true }).fill(value);
  await tap('Kohlenhydrate anpassen');
  await tap('Ziele speichern');
  const fields = page.locator('.food-layer:not([hidden]) input');
  await tap('Eintragen');
  // A second tap at the foot within a moment is the same tap.
  await page.waitForTimeout(400);
  await tap('Eigenes Lebensmittel anlegen');
  // Name, calories, protein, carbohydrates, fat.
  for (const [i, value] of ['Lunch', '1640', '110', '140', '57'].entries()) await fields.nth(i).fill(value);
  await tap('Speichern und Menge wählen');
  await page.waitForTimeout(400);
  await tap(/ · 1’640 kcal$/);
  await tap('Fertig');
  await page.locator('.food-ring').filter({ hasText: '760' }).waitFor();
  await page.locator('.toast').waitFor({ state: 'hidden' });
}

async function landscape() {
  await page.setViewportSize({ width: 852, height: 393 });
  await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 0, left: 59, right: 59, bottom: 21 } });
  const bad = [];
  async function check(name, selector) {
    const el = page.locator(selector).first();
    await el.waitFor();
    const box = await el.boundingBox();
    if (box.x < 59 || box.x + box.width > 852 - 59) bad.push([name, box.x, box.x + box.width]);
  }
  await check('Gym', '.areas');
  await check('Dock', '.dock');
  await tap('Food');
  await check('Food', '.food-stage .home-stage__top');
  for (const [width, height, side, bottom] of [[568, 320, 0, 0], [812, 375, 44, 21], [852, 393, 59, 21]]) {
    await page.setViewportSize({ width, height });
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 0, left: side, right: side, bottom } });
    await shot('landscape-food-' + width);
    assert.match(await page.locator('.food-ring').innerText(), /760/);
    const { overlap, overflow, sideBySide } = await page.evaluate(() => {
      const dock = document.querySelector('.food .dock').getBoundingClientRect();
      const stage = document.querySelector('.food-stage');
      return {
        sideBySide: stage.querySelector('.macro-cols').getBoundingClientRect().left >=
          stage.querySelector('.food-ring').getBoundingClientRect().right,
        overlap: [...stage.querySelectorAll('button, .food-ring, .macro-cols')].some((b) => b.getBoundingClientRect().bottom > dock.top),
        overflow: stage.scrollWidth > stage.clientWidth,
      };
    });
    assert.ok(!overlap && !overflow && sideBySide, 'Food summary at ' + width);
  }
  await tap(/^Ziele/);
  await check('Goals', '.food-head .stage-button');
  await tap('Zurück');
  await tap('Gym');
  await tap('Hall of Fame');
  await check('PR', '.pr-head button');
  await page.locator('.pr-primary').click();
  if (await page.locator('.pr-choice').count()) await page.locator('.pr-choice').click();
  await page.locator('.pr-query input').fill('Bank');
  await page.locator('[data-exercise=ex_bench_press]').click();
  await check('Attempt', '.pr-figure');
  await page.locator('.pr-figure input').fill('118,75');
  await shot('landscape-attempt');
  await tap('Geschafft');
  await check('Result', '.pr-won .pr-weight');
  assert.deepEqual(bad, []);
  console.log('Landscape side insets OK');
}

async function pull(from, to) {
  const at = (y) => [{ x: 22, y }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(from) });
  for (let i = 1; i <= 8; i++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(from + (to - from) * i / 8) });
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

async function layout(top, bottom) {
  const info = await page.evaluate(() => {
    const rect = (s) => document.querySelector(s).getBoundingClientRect();
    return {
      rootScroll: window.scrollY,
      overflow: document.documentElement.scrollHeight - innerHeight,
      shell: getComputedStyle(document.querySelector('.app')).position,
      band: rect('.stage-band').bottom,
      header: rect('.home-stage__top button').top,
      dock: innerHeight - rect('.dock').bottom,
    };
  });
  assert.equal(info.rootScroll, 0);
  assert.equal(info.overflow, 0);
  assert.equal(info.shell, 'fixed');
  assert.equal(info.band, top);
  assert.ok(info.header >= top);
  assert.equal(info.dock, Math.max(16, bottom - 8)); // Dock offset, contract §5.
  return info;
}

async function expose(layer, name, shift = 170) {
  // Displace only this layer. Never supply any colour from the test.
  // A transform would also displace the fixed status band in descendants.
  const move = await page.addStyleTag({
    content: layer + ' { ' + (layer === '.app' ? '' : 'position:relative;') + 'top:' + shift + 'px; }',
  });
  try {
    const pixels = await shot(name);
    const result = await page.evaluate(async ({ data, shift }) => {
      const image = new Image();
      image.src = 'data:image/png;base64,' + data;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.width;
      canvas.height = image.height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(image, 0, 0);
      const band = [...document.querySelectorAll('.stage-band')].find((el) => el.getClientRects().length);
      const top = band.getBoundingClientRect().bottom - 1;
      if (top < 0 || top > shift) throw new Error('Missing visible safe area');
      const token = getComputedStyle(document.documentElement).getPropertyValue('--stage-surface').trim();
      const target = token.slice(1).match(/../g).map((pair) => parseInt(pair, 16));
      const strip = ctx.getImageData(0, top, image.width, shift - top + 1).data;
      let worst = 0;
      for (let i = 0; i < strip.length; i++) {
        if (i % 4 !== 3) worst = Math.max(worst, Math.abs(strip[i] - target[i % 4]));
      }
      return { worst, height: shift - top + 1 };
    }, { data: pixels.toString('base64'), shift });
    console.log(name, result);
    assert.ok(result.height > 0);
    assert.ok(result.worst <= 2, name + ' exposed a different colour');
  } finally {
    await move.evaluate((node) => node.remove());
  }
}

try {
  await page.goto('http://127.0.0.1:4377/Momentum-App/');
  await onboard(page);
  await seedGym(page);
  await page.reload();
  await page.locator('.home-stage').waitFor();
  await page.locator('.home-muscles .muscle-row').first().waitFor();
  if (process.env.GL) await page.locator('.home-stage canvas').waitFor();
  for (const [width, height, top, bottom] of [[320, 568, 20, 0], [360, 780, 44, 34], [430, 932, 59, 34], [393, 852, 59, 34]]) {
    await page.setViewportSize({ width, height });
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top, bottom } });
    const before = await layout(top, bottom);
    await pull(245, 482);
    await page.waitForTimeout(240);
    assert.deepEqual(await layout(top, bottom), before);
    if (width === 393) await shot('gym');
    await expose('.home__scroll > .place__ground', 'gym-pull-' + width);
    if (width === 393) {
      await expose('.home__scroll', 'gym-port');
      await expose('.app', 'gym-root');
    }
    await pull(475, 145);
    await page.waitForFunction(() => {
      const port = document.querySelector('.home__scroll');
      return port.scrollTop > 0;
    });
    const after = await layoutAfterScroll();
    assert.deepEqual(after, { root: 0, dock: before.dock, band: top });
    if (width === 393) {
      await page.locator('.home__scroll').evaluate((port) => port.scrollTo(0, 44));
      await shot('gym-scroll');
    }
    await page.waitForTimeout(250);
    await page.locator('.home__scroll').evaluate((port) => port.scrollTo(0, 0));
  }
  await tap('Food');
  await page.locator('.food-ring').waitFor();
  await expose('.food-layer:not([hidden]) .place__ground', 'food-pull');
  await tap(/^Ziele/);
  await page.locator('.goal-stage').waitFor();
  await expose('.food-layer:not([hidden]) .place__ground', 'question-pull');
  await tap('Von Hand eingeben');
  await page.locator('.food-head').waitFor();
  await expose('.food-layer:not([hidden]) .place__ground', 'goals-pull');
  await logFood();
  await tap('Gym');
  await tap('Einstellungen');
  await page.locator('.settings-place').waitFor();
  await expose('.settings-place .place__ground', 'settings-pull');
  await tap('Zurück');
  await landscape();
  assert.deepEqual(errors, []);
  console.log('Touch, dock, root, status band and underlays OK');
} finally {
  await browser.close();
  server.close();
}

async function layoutAfterScroll() {
  return page.evaluate(() => ({
    root: scrollY,
    dock: innerHeight - document.querySelector('.dock').getBoundingClientRect().bottom,
    band: document.querySelector('.stage-band').getBoundingClientRect().bottom,
  }));
}
