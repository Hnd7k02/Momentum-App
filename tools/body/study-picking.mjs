import { chromium } from 'playwright-core';
import { CHROMIUM } from '../../scripts/verify/lib.mjs';
import assert from 'node:assert/strict';
const contour = process.argv.includes('--contour');
const study = contour ? 'contour' : 'sport';
const model = contour ? 'contour.glb' : 'study.glb';
const browser = await chromium.launch({
  executablePath: CHROMIUM,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const page = await browser.newPage({
  viewport: { width: 393, height: 852 },
  deviceScaleFactor: 2,
  hasTouch: true,
  reducedMotion: 'reduce',
  locale: 'de-CH',
});
page.setDefaultTimeout(180000);
const l = (s) => page.locator(s);
const path = (key) => 'docs/v5/screenshots/body/393x852-de-CH-' + key + (contour ? '-contour' : '') + '.png';
try {
  await page.goto(
    `http://127.0.0.1:4380/Momentum-App/?world=stage&fixture=mixed&stage=360x480&study=${study}&model=tools/body/out/${model}#/dev/body`,
  );
  await l('[data-state=shown]').waitFor();
  const canvas = l('.body-viewer canvas');
  await canvas.scrollIntoViewIfNeeded();
  const box = await canvas.boundingBox();
  const hits = {};
  for (const [view, targets] of [
    [
      0,
      {
        chest: [318, 309],
        shoulders: [258, 287],
        biceps: [245, 350],
        forearms: [228, 422],
        core: [352, 389],
        quadriceps: [316, 524],
      },
    ],
    [2, { back: [336, 312], triceps: [250, 345], calves: [293, 737], hamstringsGlutes: [326, 476] }],
  ]) {
    await l('.body-viewer__view')
      .nth(view)
      .evaluate((b) => b.click());
    await page.waitForTimeout(500);
    await l('[data-host]').screenshot({ path: path('toene-' + view) });
    for (const [key, [x, y]] of Object.entries(targets)) {
      await page.touchscreen.tap(box.x + (box.width * x) / 720, box.y + (box.height * y) / 960);
      await page.waitForTimeout(500);
      hits[key] = await l('[data-selected-readout]').innerText();
      console.log(key, hits[key]);
      if (key === 'quadriceps' || key === 'hamstringsGlutes')
        await l('[data-host]').screenshot({ path: path('touch-' + key) });
    }
    await l('[data-action=clear]').evaluate((el) => el.click());
  }
  await l('.body-viewer__reset').evaluate((el) => el.click());
  await page.waitForFunction(() => document.querySelector('[data-angle]').innerText === '0');
  for (const key in hits) assert.equal(hits[key], key);
  console.log('10 of 10 direct taps, including both sides under the fabric');
} finally {
  await browser.close();
}
