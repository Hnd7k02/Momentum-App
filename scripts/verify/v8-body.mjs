// Run against the Vite dev harness. Uses the mobile GLB, production shader,
// raycaster, gesture handling, one-frame hold and camera, without user data.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { launch } from './lib.mjs';

const output = process.env.SHOTS ?? '.artifacts/body3/qa';
mkdirSync(output, { recursive: true });
const browser = await launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
try {
  const page = await browser.newPage({
    viewport: { width: 480, height: 1030 }, deviceScaleFactor: 2, reducedMotion: 'reduce', hasTouch: true,
  });
  const issues = [];
  page.on('pageerror', e => issues.push(e.message));
  page.on('console', m => { if (m.type() === 'error') issues.push(m.text()); });
  const url = 'http://127.0.0.1:' + (process.env.PORT ?? 5173) + '/Momentum-App/?stage=430x690&world=stage&lit=none#/dev/body';
  await page.goto(url);
  const canvas = page.locator('.body-viewer[data-state=shown] canvas');
  await canvas.waitFor({ timeout: 90000 });
  const frame = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  const shot = async name => {
    await frame();
    await canvas.screenshot({ path: output + '/' + name + '.png' });
  };
  await page.locator('[data-action=toggle-pause]').click();
  await page.locator('.body-viewer[data-held]').waitFor();
  await shot('front');
  await page.locator('[data-action=toggle-pause]').click();
  await page.locator('.body-viewer:not([data-held])').waitFor();
  const view = async (name, id) => {
    await page.locator('[data-action=clear]').click();
    await page.locator('.body-viewer__views').getByRole('button', { name }).click();
    await page.waitForFunction(id => document.querySelector('[data-view-readout]').textContent === id, id);
    await page.waitForFunction(id => {
      const angle = Number(document.querySelector('[data-angle]').textContent);
      return id === 'side' ? angle === 90 || angle === 270 : angle === 180;
    }, id);
    await frame();
  };
  const read = () => page.locator('[data-selected-readout]').textContent();
  async function tap(x, y, muscle) {
    const box = await canvas.boundingBox();
    const scale = box.height * .82 / 536;
    await page.touchscreen.tap(box.x + box.width / 2 + x * scale, box.y + box.height * .5328 + (y - 268) * scale);
    await frame();
    const actual = await read();
    console.log(x, y, muscle, actual);
    assert.equal(actual, muscle);
  }
  await tap(28, 287, '–');
  await tap(25, 134, 'chest');
  await tap(72, 119, 'shoulders');
  await tap(77, 169, 'biceps');
  await tap(94, 221, 'forearms');
  await tap(12, 191, 'core');
  await tap(31, 341, 'quadriceps');
  await tap(27, 308, 'quadriceps'); // tapping shorts keeps the previous selection
  await view('Seite', 'side');
  await shot('side');
  await view('Hinten', 'back');
  await shot('back');
  await tap(23, 130, 'back');
  await tap(75, 171, 'triceps');
  await tap(34, 345, 'hamstringsGlutes');
  await tap(43, 426, 'calves');
  await tap(34, 308, 'calves');
  await shot('calves');
  await page.goto(url.replace('lit=none', 'fixture=study'));
  await canvas.waitFor({ timeout: 90000 });
  await page.locator('[data-action=toggle-pause]').click();
  await page.locator('.body-viewer[data-held]').waitFor();
  await shot('study');
  assert.deepEqual(issues, []);
} finally {
  await browser.close();
}
