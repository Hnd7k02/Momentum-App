// Headless validation of the actual WebGL preview with genuine touch input.
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { readFileSync } from 'node:fs';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { CHROMIUM } from '../../scripts/verify/lib.mjs';
import { servePages } from '../../scripts/verify/pages-server.mjs';
const out = '.artifacts/sculpt-shots';
mkdirSync(out, { recursive: true });
const server = await servePages({ dir: resolve('.artifacts/sculpt'), base: '/', port: 4433 });
const browser = await chromium.launch({
  executablePath: CHROMIUM,
  args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'],
});
try {
  const page = await browser.newPage({
    viewport: { width: 393, height: 852 },
    deviceScaleFactor: 1.5,
    hasTouch: true,
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  const l = (s) => page.locator(s);
  const cdp = await page.context().newCDPSession(page);
  const ready = async () => {
    await l('#state[hidden]').waitFor({ state: 'attached', timeout: 80000 });
    assert.ok(await l('canvas').evaluate((c) => !!c.getContext('webgl2')));
    await page.waitForTimeout(200);
  };
  const shot = async (n) => {
    await page.waitForTimeout(250);
    const png = await page.screenshot({ path: out + '/' + n + '.png' });
    console.log(n, png.length);
    assert.ok(png.length > 30000);
    return png;
  };
  const fit = async () => {
    assert.ok(
      await page.evaluate(() => {
        const r = document.querySelector('footer').getBoundingClientRect();
        return (
          r.bottom <= innerHeight &&
          r.right <= innerWidth &&
          r.left >= 0 &&
          document.documentElement.scrollWidth <= innerWidth
        );
      }),
    );
  };
  await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 59, bottom: 34 } });
  await page.goto(process.env.STUDY_URL || 'http://127.0.0.1:4433/');
  await ready();
  const first = await shot('front');
  const defaultHint = await l('#hint').innerText();
  await fit();
  const idle = await page.evaluate(async () => {
    const gl = document.querySelector('canvas').getContext('webgl2');
    const draw = gl.drawElements.bind(gl);
    let count = 0;
    gl.drawElements = (...args) => {
      count++;
      return draw(...args);
    };
    await new Promise((r) => setTimeout(r, 1000));
    gl.drawElements = draw;
    return count;
  });
  assert.equal(idle, 0);
  const tap = (s) => l(s).tap();
  await tap('#detail');
  await shot('detail');
  // Probe both sides of the front deltoid with the pitched camera.
  // Use the visible section, since the canvas extends under the controls.
  const portrait = await l('section').boundingBox();
  for (const [label, x, y] of [
    ['Brust', -0.015, 0.32],
    ['Schultern', 0.128, 0.305],
    ['Bizeps', 0.16, 0.405],
  ]) {
    await page.touchscreen.tap(
      portrait.x + portrait.width / 2 + portrait.height * x,
      portrait.y + portrait.height * y,
    );
    assert.equal(await l('#hint').innerText(), label, 'Detail selection ' + label);
  }
  await tap('#reset');
  await page.waitForTimeout(250);
  assert.equal(await l('#hint').innerText(), defaultHint);
  assert.equal(await l('#detail').getAttribute('aria-pressed'), 'false');
  assert.equal(await l('[data-view="0"]').getAttribute('aria-pressed'), 'true');
  const reset = await shot('reset');
  // Decode screenshots rather than comparing compressed bytes. The
  // compositor may round individual colour channels by a few levels.
  const changed = await page.evaluate(
    async (frames) => {
      const pixels = async (data) => {
        const png = Uint8Array.from(atob(data), (ch) => ch.charCodeAt(0));
        const bitmap = await createImageBitmap(new Blob([png], { type: 'image/png' }));
        const ctx = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d');
        ctx.drawImage(bitmap, 0, 0);
        return ctx.getImageData(0, 0, bitmap.width, bitmap.height).data;
      };
      const [a, b] = await Promise.all(frames.map(pixels));
      return a.reduce((sum, v, i) => sum + Number(Math.abs(v - b[i]) > 4), 0);
    },
    [first, reset].map((png) => png.toString('base64')),
  );
  console.log('Changed channels after reset', changed);
  assert.ok(changed < 80, 'Reset must restore the complete figure');
  await tap('#paint');
  assert.ok(!(await shot('neutral')).equals(first));
  await tap('#paint');
  const box = await l('canvas').boundingBox();
  const scale = Math.min(box.height / 556, box.width / 272);
  const pos = (x, y) => ({
    x: box.x + box.width / 2 + x * scale,
    y: box.y + box.height / 2 + (y - 268) * scale,
  });
  for (const [view, targets] of [
    [
      0,
      [
        ['Brust', 28, 134],
        ['Schultern', 73, 119],
        ['Bizeps', 76, 171],
        ['Unterarme', 94, 225],
        ['Bauch', 12, 187],
        ['Quadrizeps', 33, 343],
      ],
    ],
    [
      180,
      [
        ['Rücken', 23, 122],
        ['Trizeps', 73, 167],
        ['Beinbeuger', 34, 343],
        ['Waden', 44, 422],
      ],
    ],
  ]) {
    await tap('[data-view="' + view + '"]');
    await page.waitForTimeout(300);
    if (view === 180) await shot('back');
    for (const [label, x, y] of targets) {
      const p = pos(x, y);
      await page.touchscreen.tap(p.x, p.y);
      const hit = await l('#hint').innerText();
      console.log(label, hit);
      assert.equal(hit, label);
      if (['Quadrizeps', 'Beinbeuger', 'Waden'].includes(label)) await shot(label);
    }
    const covered = pos(29, 289);
    await page.touchscreen.tap(covered.x, covered.y);
    assert.equal(await l('#hint').innerText(), defaultHint, 'Shorts should not select a muscle');
    await tap('#reset');
  }
  await tap('[data-view="90"]');
  await shot('side');
  await tap('#reset');
  const send = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  await send('touchStart', [pos(-45, 221)]);
  for (const x of [-28, 0, 32, 62]) await send('touchMove', [pos(x, 221)]);
  await send('touchEnd', []);
  assert.equal(await l('[data-view="0"]').getAttribute('aria-pressed'), 'false');
  const points = (spread) => [-1, 1].map((k, id) => ({ ...pos(k * spread, 350), id }));
  await send('touchStart', points(32));
  await send('touchMove', points(59));
  await send('touchEnd', []);
  assert.equal(await l('#detail').getAttribute('aria-pressed'), 'true');
  await shot('pinch');
  await tap('#reset');
  for (const [width, height] of [
    [320, 568],
    [852, 393],
    [1100, 860],
  ]) {
    await cdp.send('Emulation.setSafeAreaInsetsOverride', {
      insets: { top: 0, bottom: width === 852 ? 21 : 0 },
    });
    await page.setViewportSize({ width, height });
    await fit();
    await shot('viewport-' + width);
  }
  // Validate the exact packaged document without a server or subrequests.
  await page.goto('about:blank');
  await page.context().setOffline(true);
  const requests = [];
  page.on('request', (r) => requests.push(r.url()));
  await page.setContent(readFileSync('.artifacts/Momentum-Studio.html', 'utf8'));
  await ready();
  await tap('#detail');
  await shot('standalone');
  assert.deepEqual(requests, []);
  assert.deepEqual(errors, []);
  console.log('Offline, gestures, fit, 10 regions and idle OK');
} finally {
  await browser.close();
  server.close();
}
