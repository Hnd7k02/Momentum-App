// The way to the daily targets: four questions that open unanswered, a
// suggestion, the numbers by hand. Only synthetic inputs. Nothing is stored
// before «Als Ziel übernehmen», and then the targets with the answers behind
// them; an undo takes both back. Every page is measured at four widths.
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
import { DB, launch, phone, onboard, clipped, dumpDatabase, sheetGone, smallTargets, textContrast } from './lib.mjs';
import { servePages } from './pages-server.mjs';

assert.equal(DB, 'momentum-gym-v8-test');
const out = process.env.SHOTS ?? '.artifacts/estimate';
mkdirSync(out, { recursive: true });
const server = await servePages({ dir: resolve(process.env.DIST_APP ?? 'dist'), base: '/v8/', port: 4427 });
const browser = await launch({ args: ['--disable-webgl'] });
const page = await browser.newPage({ ...phone, deviceScaleFactor: 1, locale: 'de-CH', reducedMotion: 'reduce' });
page.setDefaultTimeout(12000);
const errors = [];
page.on('pageerror', e => errors.push(String(e)));

const plain = text => text.replace(/\u00A0/g, ' ');
const at = '.food-layer:not([hidden]) ';
const l = selector => page.locator(at + selector);
const tap = name => page.getByRole('button', { name, exact: true }).tap();
/** The page's one button. While something is missing it waits, and a tap on it says what. */
const main = async () => {
  // Two taps within a third of a second are one: a person has to see the page first.
  await page.waitForTimeout(400);
  await l('.main-button').tap({ force: true });
};
const twice = async () => {
  const { x, y, width, height } = await l('.main-button').boundingBox();
  await page.touchscreen.tap(x + width / 2, y + height / 2);
  await page.waitForTimeout(120);
  await page.touchscreen.tap(x + width / 2, y + height / 2);
};
const heading = text => l('h1').getByText(text, { exact: true }).waitFor();
const choose = title => l('.option').filter({ has: page.locator('b').getByText(title, { exact: true }) }).tap();
const chosen = () => l('.option:has(input:checked) b').allInnerTexts();
const field = name => page.getByRole('textbox', { name, exact: true });
/** Into the field, the number, and out of it again. */
const fill = async (name, value) => {
  await field(name).fill(String(value));
  await field(name).blur();
};
const row = name => l('.goal-rows button').filter({ has: page.locator('span').getByText(name, { exact: true }) }).tap();
/** One answer, from the suggestion and back to it. */
const reopen = async (name, change) => {
  await heading('Dein Vorschlag');
  await row(name);
  await change();
  await page.goBack();
  await heading('Dein Vorschlag');
};
const words = async () => plain(await l('.goal-page').innerText());
const numbers = () => l('.number-field input').evaluateAll(nodes => nodes.map(el => el.value));
const says = async (pattern) => {
  const alert = l('[role=alert]');
  await alert.waitFor();
  assert.match(plain(await alert.innerText()), pattern);
  // It stands where it is read, not under the button that asked for it.
  assert.ok(await alert.evaluate(el => {
    const foot = document.querySelector('.food-layer:not([hidden]) .goal-foot').getBoundingClientRect().top;
    const box = el.getBoundingClientRect();
    return box.top > 0 && box.bottom <= foot;
  }), 'Out of sight: ' + pattern);
};
const read = async () => {
  const { foodGoals, settings, weightEntries } = (await dumpDatabase(page, DB)).stores;
  return { goals: foodGoals, body: settings[0].body, weights: weightEntries.map(entry => entry.kg) };
};
const nothingStored = async () => {
  const { goals, body } = await read();
  assert.deepEqual([goals, body], [[], undefined]);
};
/** The weight in force is entered where weights are entered; far off the last one, it is asked about. */
const weigh = async (kg) => {
  await tap((await words()).includes('Noch nicht eingetragen') ? 'Eintragen' : 'Ändern');
  await field('Körpergewicht in Kilogramm').fill(String(kg));
  await tap(kg + ' kg sichern');
  const sure = page.getByRole('button', { name: kg + ' kg stimmt', exact: true });
  await sure.or(page.locator('.sheet').first()).first().waitFor({ timeout: 700 }).catch(() => undefined);
  await page.waitForTimeout(250);
  if (await sure.count()) await sure.tap();
  await sheetGone(page);
};
const measured = [];
const measure = async (name) => {
  for (const width of [320, 360, 430, 393]) {
    await page.setViewportSize({ width, height: { 320: 568, 360: 740 }[width] ?? 852 });
    await page.waitForTimeout(150);
    const port = l('.place__scroll');
    assert.ok(await port.evaluate(el => el.scrollWidth <= el.clientWidth), name + ' is wider than ' + width);
    const down = await port.evaluate(el => el.scrollHeight - el.clientHeight);
    for (const y of down > 60 ? [0, down] : [0]) {
      await port.evaluate((el, y) => el.scrollTo(0, y), y);
      await page.waitForTimeout(80);
      const low = (await textContrast(page)).filter(run => run.ratio < (run.large ? 3 : 4.5)).map(run => [run.text, run.ratio]);
      assert.deepEqual([low, await smallTargets(page, { height: 44, width: 44 }), await clipped(page)], [[], [], []], name + ' at ' + width);
    }
    await port.evaluate(el => el.scrollTo(0, 0));
    if (width === 393 || width === 320) await page.screenshot({ path: out + '/' + name + '-' + width + '.png' });
  }
  measured.push(name);
};

try {
  const born = age => new Date().getFullYear() - age;
  await page.goto('http://127.0.0.1:4427/v8/');
  await onboard(page);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await tap('Food');
  await tap(/^Ziele/);

  // Four questions. None is answered for the user, and each says what is missing.
  await heading('Was möchtest du erreichen?');
  assert.deepEqual(await chosen(), []);
  await main();
  await says(/erreichen möchtest/);
  await measure('1-aim');
  await choose('Abnehmen');
  await main();
  await heading('Über dich');
  assert.deepEqual(await chosen(), []);
  assert.deepEqual(await numbers(), ['', '']);
  await main();
  await says(/beiden Angaben/);
  await choose('Männlich');
  await main();
  await says(/Geburtsjahr/);
  await fill('Geburtsjahr', born(17));
  await says(/18 bis 64 Jahre/);
  await fill('Geburtsjahr', born(30));
  await main();
  await says(/Grösse/);
  await fill('Grösse in Zentimeter', 180);
  await measure('2-about');
  await main();
  await heading('Dein Alltag');
  assert.deepEqual(await chosen(), []);
  await main();
  await says(/am ehesten/);
  await choose('Sitzend');
  await main();
  await says(/am ehesten/);
  await choose('Wenig');
  await measure('3-day');
  // Back is one question back, with the answer in it.
  await page.goBack();
  await heading('Über dich');
  assert.deepEqual(await numbers(), [String(born(30)), '180']);
  await main();
  await heading('Dein Alltag');
  assert.deepEqual(await chosen(), ['Sitzend', 'Wenig']);
  await main();
  await heading('Dein Gewicht');
  await main();
  await says(/zuerst dein Gewicht/);
  await weigh(87);
  assert.deepEqual((await read()).weights, [87]);
  assert.match(await words(), /Möglich sind 74 bis 86,9 kg/);
  await main();
  await says(/Zielgewicht/);
  await fill('Zielgewicht in Kilogramm', 82);
  await main();
  await says(/beiden Schritte/);
  await choose('200 kcal');
  await measure('4-weight');
  // Twice on the button is one tap: the second one hit the next page's button, and nobody saw the suggestion.
  await twice();
  await page.waitForTimeout(300);
  await nothingStored();

  // The suggestion, its numbers by hand, and still nothing stored.
  await heading('Dein Vorschlag');
  assert.match(await words(), /2’390 kcal\s+200 kcal unter deinem geschätzten Bedarf von 2’590 kcal/);
  assert.match(await words(), /120 g[\s\S]*298 g[\s\S]*80 g/);
  await measure('5-suggestion');
  await tap('Von Hand anpassen');
  await heading('Tagesziele');
  assert.deepEqual(await numbers(), ['2’390', '120', '298', '80']);
  assert.match(await words(), /Passt zu 2’390 kcal/);
  await fill('Kalorien pro Tag', 2500);
  assert.deepEqual(await numbers(), ['2’500', '120', '298', '80']);
  assert.match(await words(), /2’392 von 2’500 kcal verteilt/);
  await measure('6-by-hand');
  await page.goBack();
  await heading('Dein Vorschlag');
  await tap('Von Hand anpassen');
  assert.equal(await field('Kalorien pro Tag').inputValue(), '2’500');
  await page.goBack();
  await nothingStored();

  // Down to a weight that is low for the height: the need, and nothing filled in.
  await row('Über dich');
  await fill('Grösse in Zentimeter', 200);
  await main();
  await heading('Dein Vorschlag');
  await row('Gewicht');
  await weigh(75);
  await fill('Zielgewicht in Kilogramm', '73,9');
  assert.equal(await l('.options').count(), 0);
  await main();
  await heading('Dein Vorschlag');
  assert.match(await words(), /Geschätzter Bedarf\s+2’600 kcal/);
  assert.doesNotMatch(await words(), /Tagesziel\s+\d/);
  await measure('7-need');
  await tap('Kalorien selbst festlegen');
  assert.deepEqual(await numbers(), ['', '', '', '']);
  await fill('Kalorien pro Tag', 2200);
  await page.goBack();
  await tap('Kalorien selbst festlegen');
  assert.equal(await field('Kalorien pro Tag').inputValue(), '2’200');
  await page.goBack();

  // The limits, on the smallest display. An answer that no longer fits is the page one is led to.
  await page.setViewportSize({ width: 320, height: 568 });
  await row('Über dich');
  await fill('Grösse in Zentimeter', 160);
  await main();
  await heading('Dein Gewicht');
  await says(/Möglich sind 63,8 bis 72,3 kg/);
  await weigh('91,52');
  await main();
  await says(/macht Momentum keinen Vorschlag/);
  await page.goBack();
  await page.goBack();
  await reopen('Ziel', () => choose('Zunehmen'));
  await reopen('Über dich', () => fill('Grösse in Zentimeter', 200));
  await row('Gewicht');
  await weigh(110);
  assert.match(await words(), /Möglich sind 110,1 bis 113 kg/);
  await fill('Zielgewicht in Kilogramm', '113,01');
  await main();
  await says(/110,1 bis 113 kg/);
  // The longest number there is, and its unit is whole beside it.
  assert.ok((await l('.step-field__unit').boundingBox()).height < 26);
  await page.screenshot({ path: out + '/8-limit-320.png' });
  await page.goBack();
  await reopen('Ziel', () => choose('Abnehmen'));
  await reopen('Über dich', () => fill('Grösse in Zentimeter', 180));
  await row('Gewicht');
  await weigh(80);
  assert.match(await words(), /Möglich sind 68 bis 79,9 kg/);
  await fill('Zielgewicht in Kilogramm', 67);
  await main();
  await says(/68 bis 79,9 kg/);
  await weigh(87);
  await fill('Zielgewicht in Kilogramm', 82);
  await choose('200 kcal');
  await main();
  await heading('Dein Vorschlag');
  await nothingStored();

  // Taken over: the targets and the answers together, and both go with the undo.
  await tap('Als Ziel übernehmen');
  await l('.food-ring').waitFor();
  await page.waitForTimeout(200);
  const expected = { kcal: 2390, protein: 120, fat: 80, carbs: 298 };
  assert.deepEqual((await read()).goals.map(goal => [goal.targets, goal.profile]), [[expected, 'm']]);
  await tap('Rückgängig');
  await page.waitForTimeout(400);
  await nothingStored();
  await tap(/^Ziele/);
  await heading('Was möchtest du erreichen?');
  assert.deepEqual(await chosen(), ['Abnehmen']);
  for (const question of ['Über dich', 'Dein Alltag', 'Dein Gewicht', 'Dein Vorschlag']) {
    await main();
    await heading(question);
  }
  await tap('Als Ziel übernehmen');
  await l('.food-ring').waitFor();
  await page.waitForTimeout(200);
  const saved = await read();
  assert.deepEqual(saved.goals.map(goal => goal.targets), [expected]);
  assert.deepEqual(saved.body, { aim: 'lose', sex: 'm', birthYear: born(30), heightCm: 180, day: 0, sport: 0, goalKg: 82, pace: 200 });

  // The same offline after a restart, and in English.
  await page.setViewportSize(phone.viewport);
  await page.context().setOffline(true);
  await page.reload();
  await tap('Food');
  await l('.food-ring').waitFor();
  assert.deepEqual(await read(), saved);
  await tap('Gym');
  await tap('Einstellungen');
  await page.getByText('English', { exact: true }).tap();
  await page.goBack();
  await tap('Food');
  await tap(/^Goals/);
  await heading('Daily goals');
  assert.match(await words(), /Lose weight to 82 kg · now 87 kg/);
  await measure('9-goals-en');
  await tap('Calculate again');
  await heading('Your suggestion');
  assert.match(await words(), /2,390 kcal\s+200 kcal below your estimated need of 2,590 kcal/);
  await row('Weight');
  await fill('Goal weight in kilograms', '86.95');
  await says(/74 to 86\.9 kg is possible/);
  assert.deepEqual(await read(), saved);
  assert.deepEqual(errors, []);
  console.log('Four questions, limits, numbers by hand, undo, offline restart and English passed. Measured at four widths: ' + measured.join(', '));
} catch (error) {
  console.log(errors, (await words().catch(() => '')).slice(0, 600));
  await page.screenshot({ path: out + '/failed.png' });
  throw error;
} finally {
  await browser.close();
  server.close();
}
