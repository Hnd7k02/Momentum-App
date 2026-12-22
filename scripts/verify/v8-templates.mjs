import { resolve } from 'node:path';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { DB, launch, phone, onboard, dumpDatabase } from './lib.mjs';
import { servePages } from './pages-server.mjs';

assert.equal(DB, 'momentum-gym-v8-test');
const server = await servePages({ dir: resolve(process.env.DIST_APP ?? 'dist'), base: '/v8/', port: 4392 });
const browser = await launch({ args: ['--disable-webgl'] });
const page = await browser.newPage({ ...phone, deviceScaleFactor: 1, locale: 'de-CH', reducedMotion: 'reduce' });
page.setDefaultTimeout(10000);
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
const l = (s) => page.locator(s);
const button = (name) => page.getByRole('button', { name, exact: true });
const tap = (name) => button(name).click();
const read = async () => (await dumpDatabase(page, DB)).stores;
const shot = async (name) => {
  await page.waitForTimeout(300);
  const { width, height } = page.viewportSize();
  await page.screenshot({ path: 'docs/v8/screenshots/' + width + 'x' + height + '-' + name + '.png' });
};
// The owner's six of «Push, Pull, Beine». The document says «Legs», the German app «Beine».
const spec = readFileSync('docs/v8/04-trainingsplaene-und-name.md', 'utf8');
const templates = spec
  .split('\n')
  .filter((s) => s.startsWith('| **'))
  .map((line) => [line.split('**')[1].replace('Legs', 'Beine'), line.split('|')[3].trim().split(' → ')]);
assert.equal(templates.length, 6);
async function choose(name, lines) {
  await l('.template-toggle').filter({ hasText: name }).click();
  assert.deepEqual(
    await l('.template-contents li').evaluateAll((rows) => rows.map((el) => el.lastChild.textContent)),
    lines,
  );
}
try {
  await page.goto('http://127.0.0.1:4392/v8/');
  await onboard(page);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.context().setOffline(true);
  await page.reload();
  await tap('Pläne');
  const before = await read();
  // The three plans a new device starts with.
  const own = before.gymPlans.length;
  assert.equal(own, 3);
  await tap('Vorlagen');
  await shot('vorlagen');
  for (const [name, lines] of templates) await choose(name, lines);
  assert.equal((await read()).gymPlans.length, own);
  await page.setViewportSize({ width: 320, height: 568 });
  await l('.template-contents button').last().scrollIntoViewIfNeeded();
  await shot('beine');
  await page.setViewportSize({ width: 393, height: 852 });
  for (const [i, [name, lines]] of templates.entries()) {
    if (i) await tap('Vorlagen');
    await choose(name, lines);
    await button('Übernehmen').evaluate((el) => {
      el.click();
      el.click();
    });
    await l('.plan-line__name').first().waitFor();
    assert.equal(await l('.plan-name__field').inputValue(), name);
    assert.deepEqual(await l('.plan-line__name').allInnerTexts(), lines);
    assert.equal((await read()).gymPlans.length, own + i + 1);
    if (!i) await shot('plan');
    await l('.plan-place .stage-button').first().click();
    await l('.plan-card').first().waitFor();
    console.log(name, lines.length);
  }
  await tap('Vorlagen');
  await choose(...templates[0]);
  await button('Bestehenden öffnen').waitFor();
  await tap('Als Kopie übernehmen');
  await l('.plan-line__name').first().waitFor();
  assert.equal(await l('.plan-name__field').inputValue(), 'Push A (Kopie)');
  const after = await read();
  assert.equal(after.gymPlans.length, own + 7);
  for (const key of ['gymSessions', 'gymSets', 'prAttempts', 'prPin', 'settings', 'foodEntries'])
    assert.deepEqual(after[key], before[key]);
  assert.deepEqual(errors, []);
  console.log('Offline templates, exercise sequence, editor, double tap and independent copies OK');
} finally {
  await browser.close();
  server.close();
}
