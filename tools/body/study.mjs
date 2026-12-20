// V5 study on the real viewer. Run from root under Vite, see docs/v5/screenshots/body.
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';
import { CHROMIUM } from '../../scripts/verify/lib.mjs';
import assert from 'node:assert/strict';
const out = 'docs/v5/screenshots/body';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: CHROMIUM,
  args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'],
});
try {
  const reference = process.argv.includes('--reference');
  for (const variant of process.argv.slice(2).filter((arg) => arg !== '--reference')) {
    const page = await browser.newPage({
      viewport: { width: 393, height: 852 },
      deviceScaleFactor: 2,
      hasTouch: true,
      reducedMotion: 'reduce',
      locale: 'de-CH',
    });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 400));
    });
    page.setDefaultTimeout(100000);
    const l = (s) => page.locator(s);
    const start = Date.now();
    const file = (key) => out + '/393x852-de-CH-' + (reference ? 'vorlage-' : '') + key + '-' + variant;
    const model = ['contour', 'shorts'].includes(variant)
      ? '&model=tools/body/out/contour.glb'
      : ['head', 'sport'].includes(variant)
        ? '&model=tools/body/out/study.glb'
        : '';
    await page.goto(
      'http://127.0.0.1:4380/Momentum-App/?world=stage&fixture=' +
        (reference ? 'reference' : 'empty') +
        '&stage=360x480&study=' +
        variant +
        model +
        '#/dev/body',
    );
    await l('[data-state=shown]').waitFor({ timeout: 180000 });
    const show = Date.now() - start;
    const canvas = l('.body-viewer canvas');
    await canvas.scrollIntoViewIfNeeded();
    await l('.body-viewer__views').evaluate((el) => (el.style.visibility = 'hidden'));
    await page.evaluate(() => {
      window.framesDrawn = 0;
      window.drawTimes = [];
      const gl = document.querySelector('canvas').getContext('webgl2');
      const draw = gl.drawElements.bind(gl);
      gl.drawElements = (...args) => {
        window.framesDrawn++;
        window.drawTimes.push(performance.now());
        return draw(...args);
      };
    });
    const capture = async (key) => {
      await page.waitForTimeout(500);
      await l('[data-host]').screenshot({ path: file(key) + '.png', timeout: 90000 });
      console.log(variant, key, Date.now() - start);
    };
    await capture('front');
    const draws = await page.evaluate(() => window.framesDrawn);
    await page.waitForTimeout(1000);
    const idle = (await page.evaluate(() => window.framesDrawn)) - draws;
    const view = async (i) => {
      await l('.body-viewer__view')
        .nth(i)
        .evaluate((btn) => btn.click());
      await page.waitForTimeout(300);
    };
    if (!reference && variant !== 'light') {
      await view(1);
      await capture('seite');
      await view(2);
      await capture('ruecken');
      await view(0);
    }
    const bounds = await canvas.boundingBox();
    const x = bounds.x + bounds.width / 2,
      y = bounds.y + bounds.height / 2;
    await page.mouse.move(x, y);
    await page.evaluate(() => (window.drawTimes.length = 0));
    await page.mouse.down();
    await page.mouse.move(x - 70, y, { steps: 9 });
    await page.mouse.up();
    if (!reference) await capture('drehung');
    const angle = await l('[data-angle]').innerText();
    // Timestamps of actual submissions within the drag. Ignore the sub-ms
    // interval between render passes of a single frame. No GPU timing implied.
    const intervalsMs = await page.evaluate(() =>
      window.drawTimes
        .slice(1)
        .map((value, i) => Math.round(value - window.drawTimes[i]))
        .filter((ms) => ms > 1),
    );
    assert.notEqual(angle, '0');
    assert.equal(idle, 0);
    if (!reference) await view(0);
    await page.mouse.move(x, y);
    const client = await page.context().newCDPSession(page);
    const points = (spread) =>
      [-1, 1].map((sign, id) => ({ id, x: x + spread * sign, y: bounds.y + bounds.height * 0.14 }));
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: points(30) });
    await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: points(55) });
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.waitForFunction(() => Number(document.querySelector('.body-viewer').dataset.zoom) > 1.65);
    await capture('nah');
    if (reference) {
      await page.close();
      assert.deepEqual(errors, []);
      continue;
    }
    await l('.body-viewer__reset').evaluate((el) => el.click());
    await view(0);
    const groups = await l('[data-muscle]').evaluateAll((nodes) => nodes.map((n) => n.dataset.muscle));
    assert.equal(groups.length, 10);
    if (['sport', 'basis', 'contour', 'shorts'].includes(variant)) {
      for (const group of groups) {
        await l('[data-muscle="' + group + '"]').evaluate((el) => el.click());
        await page.waitForFunction(
          (key) => document.querySelector('[data-selected-readout]').innerText === key,
          group,
        );
        if (['quadriceps', 'hamstringsGlutes'].includes(group)) await capture(group);
      }
      await l('[data-action=clear]').evaluate((el) => el.click());
    }
    const result = { variant, showMs: show, idleDraws: idle, angle, intervalsMs, groups, errors };
    console.log(JSON.stringify(result));
    writeFileSync(file('daten') + '.json', JSON.stringify(result, null, 2) + '\n');
    await page.close();
    assert.deepEqual(errors, []);
  }
} finally {
  await browser.close();
}
