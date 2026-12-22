import { resolve } from 'node:path';
import assert from 'node:assert/strict';
import { DB, launch, phone, dumpDatabase } from './lib.mjs';
import { servePages } from './pages-server.mjs';
assert.equal(DB, 'momentum-gym-v8-test');
const server = await servePages({ dir: resolve(process.env.DIST_APP ?? 'dist'), base: '/v8/', port: 4395 });
const browser = await launch({ args: ['--disable-webgl'] });
const page = await browser.newPage({
  ...phone,
  deviceScaleFactor: 1,
  locale: 'de-CH',
  timezoneId: 'Europe/Zurich',
  reducedMotion: 'reduce',
});
page.setDefaultTimeout(14000);
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
const l = (s) => page.locator(s);
const tap = (name) => page.getByRole('button', { name, exact: true }).click();
const read = async () => (await dumpDatabase(page, DB)).stores.settings[0];
/** The field is left, then the name is written: waits until it is what is stored. */
const saved = async (name) => {
  for (let i = 0; i < 40 && (await read()).firstName !== name; i += 1) await page.waitForTimeout(50);
  return (await read()).firstName;
};
const shot = async (name) => {
  await page.waitForTimeout(220);
  const { width, height } = page.viewportSize();
  await page.screenshot({ path: 'docs/v8/screenshots/' + width + 'x' + height + '-' + name + '.png' });
};
const next = () => l('.onboarding__button').click();
try {
  await page.goto('http://127.0.0.1:4395/v8/');
  const input = l('.onboarding__name');
  await input.waitFor();
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await shot('willkommen');
  await page.setViewportSize({ width: 320, height: 568 });
  await page.evaluate(() => (document.documentElement.style.fontSize = '125%'));
  await input.fill('  Alex ');
  await page.setViewportSize({ width: 320, height: 300 });
  await input.scrollIntoViewIfNeeded();
  const box = await input.boundingBox();
  assert.ok(box.x >= 0 && box.x + box.width <= 320 && box.y >= 0 && box.y + box.height <= 301);
  await shot('eingabe');
  await input.press('Enter');
  await page.setViewportSize({ width: 320, height: 568 });
  await tap('1 pro Woche');
  await next();
  await page.locator('.onboarding-unit', { hasText: 'kg' }).click();
  await next();
  await page.getByRole('heading', { name: 'Alles bereit.', exact: true }).waitFor();
  assert.ok(!(await read()).firstName);
  await page.evaluate(() => document.documentElement.style.removeProperty('font-size'));
  await page.setViewportSize({ width: 393, height: 852 });
  await page.getByRole('heading', { name: 'Alles bereit, Alex.', exact: true }).waitFor();
  await shot('bereit');
  await next();
  await l('.home').waitFor();
  assert.equal((await read()).firstName, 'Alex');
  await page.context().setOffline(true);
  await page.reload();
  await tap('Einstellungen');
  const field = l('[data-setting=name] input');
  assert.equal(await field.inputValue(), 'Alex');
  await field.fill('Ada');
  await field.press('Enter');
  assert.equal(await saved('Ada'), 'Ada');
  await field.fill('  ');
  await field.press('Enter');
  assert.equal(await saved(undefined), undefined);
  assert.equal(await field.inputValue(), '');
  assert.ok(!('firstName' in (await read())));
  assert.deepEqual(errors, []);
  console.log('Optional, room-aware greeting, short viewport, editing and deleting offline OK');
} finally {
  await browser.close();
  server.close();
}
