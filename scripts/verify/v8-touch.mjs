// Reproduce the short Gym page and the browser contact picker with a fresh test profile.
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { mkdirSync } from 'node:fs';
import { DB, launch, phone, onboard, seedGym } from './lib.mjs';
import { servePages } from './pages-server.mjs';
assert.equal(DB, 'momentum-gym-v8-test');
const server = await servePages({ dir: resolve(process.env.DIST_APP ?? 'dist'), base: '/v8/', port: 4418 });
const browser = await launch({ args: [process.env.GL ? '--enable-unsafe-swiftshader' : '--disable-webgl'] });
const page = await browser.newPage({ ...phone, deviceScaleFactor: 1, locale: 'de-CH', reducedMotion: 'reduce' });
const out = process.env.SHOTS ?? '.artifacts/touch';
mkdirSync(out, { recursive: true });
const l = (s) => page.locator(s);
const cdp = await page.context().newCDPSession(page);
const send = (method, data) => cdp.send(method, data);
const shot = (key) => page.screenshot({ path: out + '/' + key + '.png' });
const check = async (selector) =>
  l(selector).evaluate((el) => ({
    range: el.scrollHeight - el.clientHeight,
    top: el.scrollTop,
    root: window.scrollY,
    dock: document.querySelector('.dock').getBoundingClientRect().bottom,
  }));
const pull = async (x, y, to) => {
  const touch = (type, y) => send('Input.dispatchTouchEvent', { type, touchPoints: y == null ? [] : [{ x, y }] });
  await touch('touchStart', y);
  for (let i = 1; i <= 10; i++) await touch('touchMove', y + ((to - y) * i) / 10);
  await touch('touchEnd');
  await page.waitForTimeout(450);
};
try {
  await send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 59, bottom: 34 } });
  await page.goto('http://127.0.0.1:4418/v8/');
  const name = l('.onboarding__name');
  await name.waitFor();
  const delta = () =>
    name.evaluate((el) => {
      const rect = el.getBoundingClientRect(),
        shell = el.parentElement.getBoundingClientRect();
      return {
        left: rect.x - shell.x,
        right: shell.right - rect.right,
        indent: rect.x + parseFloat(getComputedStyle(el).paddingLeft),
        auto: el.matches(':autofill'),
      };
    });
  const before = await delta();
  await name.tap();
  await send('Autofill.enable');
  await send('DOM.enable');
  const { root } = await send('DOM.getDocument');
  const { nodeId } = await send('DOM.querySelector', { nodeId: root.nodeId, selector: '.onboarding__name' });
  const { node } = await send('DOM.describeNode', { nodeId });
  await send('Autofill.trigger', {
    fieldId: node.backendNodeId,
    address: {
      fields: [
        { name: 'NAME_FIRST', value: 'Alex' },
        { name: 'NAME_FULL', value: 'Alex Test' },
      ],
    },
  });
  await page.waitForTimeout(300);
  await name.blur();
  const after = await delta();
  console.log('Name', before, after, await name.inputValue());
  await shot('autofill');
  await onboard(page);
  if (process.env.GL) await l('.home .body-viewer[data-state=shown] canvas').waitFor({ timeout: 120000 });
  const home = '.home__scroll';
  const empty = await check(home);
  await pull(250, 430, 210);
  const up = await check(home);
  await shot('gym-up');
  await pull(60, 250, 490);
  const down = await check(home);
  console.log('Gym', empty, up, down);
  await page.getByRole('button', { name: 'Food', exact: true }).tap();
  await l('.food-ring').waitFor();
  const food = await check('.food-layer:not([hidden]) .place__scroll');
  console.log('Food', food);
  await page.getByRole('button', { name: 'Gym', exact: true }).tap();
  await seedGym(page);
  await page.reload();
  await l('.home-muscles .muscle-row').first().waitFor();
  if (process.env.GL) await l('.home .body-viewer[data-state=shown] canvas').waitFor({ timeout: 120000 });
  await pull(238, 446, 220);
  const full = await check(home);
  console.log('Gym with data', full);
  await shot('gym-data');
  assert.ok(after.auto && after.indent === before.indent && after.left === 0 && after.right === 0);
  assert.ok(empty.range > 0 && up.top > 0 && down.top === 0 && food.range > 0 && full.top > 1);
  for (const state of [up, down, full]) {
    assert.equal(state.root, 0);
    assert.equal(state.dock, empty.dock);
  }
} finally {
  await browser.close();
  server.close();
}
