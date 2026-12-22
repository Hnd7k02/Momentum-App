import { launch, phone, DB, onboard, textContrast, clipped, smallTargets, dumpDatabase } from './lib.mjs';
import { servePages } from './pages-server.mjs';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
assert.equal(DB, 'momentum-gym-v5-test');
const server = await servePages({ dir: resolve(process.env.DIST_APP ?? 'dist'), port: 4376 });
const browser = await launch({ args: ['--disable-webgl'] });
const page = await browser.newPage({ ...phone, deviceScaleFactor: 1, reducedMotion: 'reduce' });
const l = (s) => page.locator(s),
  button = (name) => page.getByRole('button', { name, exact: true }),
  tap = async (name) => {
    await button(name).click();
    await page.waitForTimeout(400);
  };
const failures = [];
const measure = async (label) => {
  const width = page.viewportSize().width;
  const ratios = await textContrast(page);
  const small = await smallTargets(page, { height: 44, width: 44 });
  const low = ratios.filter((r) => r.ratio < 4.5).map((r) => [r.text, r.ratio]);
  const cut = await clipped(page);
  const result = { label, width, small, low, cut, min: Math.min(...ratios.map((r) => r.ratio)) };
  console.log(JSON.stringify(result));
  if (small.length || low.length || cut.length || !ratios.length) failures.push(result);
};
const widths = async (label) => {
  for (const width of [320, 360, 430, 393]) {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 852 });
    await page.waitForTimeout(400);
    if (label === 'gym' && width === 320)
      await page.screenshot({ path: 'docs/v5/screenshots/gym/320x568-de-CH-start.png' });
    await measure(label);
  }
};
try {
  await page.goto('http://127.0.0.1:4376/Momentum-App/');
  await onboard(page, { unit: 'lb' });
  assert.equal((await dumpDatabase(page)).version, 8);
  await widths('gym');
  await tap('Food');
  await l('.food-ring').waitFor();
  await widths('food');
  await tap(/^Ziele/);
  await widths('question');
  await tap('Von Hand eingeben');
  await widths('goals');
  await tap('Zurück');
  await tap('Zurück');
  await tap('Gym');
  await tap('Hall of Fame');
  await l('.pr-primary').waitFor();
  await widths('room, empty');
  await l('.pr-primary').click();
  await l('.pr-query input').fill('Bank');
  await widths('pick');
  await l('[data-exercise=ex_bench_press]').click();
  await l('.pr-figure input').fill('1128,75');
  await widths('attempt');
  // Distinct gram values can have the same two-decimal lb display.
  await l('.pr-figure input').fill('1128,754');
  await tap('Geschafft');
  await l('.pr-won').waitFor();
  await measure('won');
  await tap('Fertig');
  assert.equal((await dumpDatabase(page)).stores.prAttempts[0].weightGrams, Math.round(1128.754 * 453.59237));
  await widths('room');
  await l('.pr-slide').click();
  await widths('history');
  await l('.pr-history .pr-row').first().click();
  // What is stored stands in the field unread: only a new weight moves it.
  assert.equal(await l('.pr-figure input').inputValue(), '');
  assert.equal(await l('.pr-figure input').getAttribute('placeholder'), '1128,75');
  await l('.pr-date input').fill('2024-01-15');
  await tap('Geschafft');
  await l('.pr-history').waitFor();
  const corrected = (await dumpDatabase(page)).stores.prAttempts[0];
  assert.equal(corrected.date, '2024-01-15');
  assert.equal(corrected.weightGrams, Math.round(1128.754 * 453.59237));
  await l('.pr-history .pr-row').first().click();
  await l('.pr-figure input').fill('240');
  await tap('Geschafft');
  await l('.pr-history').waitFor();
  await page.waitForTimeout(4200);
  await page.screenshot({ path: 'docs/v5/screenshots/pr/393x852-de-CH-korrektur.png' });
  assert.equal((await dumpDatabase(page)).stores.prAttempts.length, 1);
  await l('.pr-history .pr-row').first().click();
  await tap('Entfernen');
  await l('.pr-empty').waitFor();
  await tap('Rückgängig');
  await l('.pr-slide').waitFor();
  await page.reload();
  await tap('Hall of Fame');
  await l('.pr-slide').waitFor();
  assert.match(await l('.pr-slide').innerText(), /240/);
  assert.equal(failures.length, 0);
} finally {
  await browser.close();
  server.close();
}
