// This fixture supplies pixels, not decoded results. The app runs its real
// ZXing reader against both the stream and the still. No physical camera.
import { launch, onboard, dumpDatabase, DB } from './lib.mjs';
import { servePages } from './pages-server.mjs';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
assert.equal(DB, 'momentum-gym-v5-test');
const server = await servePages({ dir: resolve(process.env.DIST_APP ?? 'dist'), port: 4374 });
const browser = await launch({ args: ['--disable-webgl'] });
const page = await browser.newPage({ viewport: { width: 393, height: 852 } });
const code = '3017620422003';
const button = (name) => page.getByRole('button', { name, exact: true });
// The button names the meal the clock suggests; the amount is what counts here.
const add = button(/ · 126 kcal$/);
const input = page.locator('.food-layer:not([hidden]) input').first();
const file = page.locator('input[type=file]');
let requests = 0;
await page.route('https://world.openfoodfacts.org/**', async (route) => {
  assert.equal(new URL(route.request().url()).pathname, '/api/v3/product/' + code + '.json');
  requests++;
  await route.fulfill({
    json: {
      product: {
        code,
        product_name: 'Skyr Fixture',
        serving_quantity: 200,
        serving_quantity_unit: 'g',
        nutriments: { 'energy-kcal_100g': 63, proteins_100g: 9 },
      },
    },
    headers: { 'Access-Control-Allow-Origin': '*' },
  });
});
try {
  await page.goto('http://127.0.0.1:4374/Momentum-App/');
  await onboard(page);
  await button('Food').click();
  const pixels = await page.evaluate((code) => {
    // EAN-13, leading digit 3 = A A B B B A
    const a = [
      '0001101',
      '0011001',
      '0010011',
      '0111101',
      '0100011',
      '0110001',
      '0101111',
      '0111011',
      '0110111',
      '0001011',
    ];
    const inv = (s) => s.replace(/[01]/g, (c) => (c === '1' ? '0' : '1'));
    const bits =
      '101' +
      [...code.slice(1, 7)]
        .map((d, i) => ('AABBBA'[i] === 'A' ? a[d] : [...inv(a[d])].reverse().join('')))
        .join('') +
      '01010' +
      [...code.slice(7)].map((d) => inv(a[d])).join('') +
      '101';
    const c = document.createElement('canvas');
    c.width = 600;
    c.height = 320;
    const ctx = c.getContext('2d');
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, 600, 320);
    ctx.fillStyle = 'black';
    [...bits].forEach((b, i) => {
      if (b === '1') ctx.fillRect(62 + i * 5, 54, 5, 210);
    });
    window.tracks = [];
    navigator.mediaDevices.getUserMedia = async () => {
      const stream = c.captureStream(5);
      window.tracks.push(...stream.getTracks());
      ctx.fillRect(0, 0, 1, 1);
      if (window.delay) await new Promise((r) => (window.resume = r));
      return stream;
    };
    return c.toDataURL().split(',')[1];
  }, code);
  await button('Scannen').click();
  await page.getByText('Barcode erkannt').waitFor();
  await button('Online suchen').waitFor();
  assert.equal(await input.inputValue(), code);
  assert.equal(requests, 0);
  assert.deepEqual(await page.evaluate(() => tracks.map((t) => t.readyState)), ['ended']);
  await page.screenshot({ path: 'docs/v5/screenshots/food/393x852-de-CH-scan.png' });
  await file.setInputFiles({ name: 'fixture.png', mimeType: 'image/png', buffer: Buffer.from(pixels, 'base64') });
  await page.waitForTimeout(900);
  assert.equal(await input.inputValue(), code);
  // The camera starts again on a tap, and reads the same code again.
  await button('Nochmals scannen').click();
  await page.waitForFunction(() => tracks.length === 2 && tracks.every((t) => t.readyState === 'ended'));
  await page.getByText('Barcode erkannt').waitFor();
  assert.equal(requests, 0);
  await button('Online suchen').click();
  // Twice on the button enters once, and does not reach the dock that then stands in its place.
  await add.dblclick();
  await page.locator('.food-ring').filter({ hasText: '126' }).waitFor();
  await page.waitForTimeout(500);
  assert.equal(await page.locator('video').count(), 0);
  assert.equal((await dumpDatabase(page)).stores.foodEntries.length, 1);
  assert.equal(requests, 1);
  await page.context().setOffline(true);
  await button('Scannen').click();
  await add.waitFor();
  assert.equal(requests, 1);
  assert.equal((await dumpDatabase(page)).stores.foodEntries.length, 1);
  await page.evaluate(() => (window.delay = true));
  await button('Zurück').click();
  await page.waitForFunction(() => window.resume);
  await button('Zurück').click();
  await page.evaluate(() => resume());
  await page.waitForFunction(() => tracks.length === 4 && tracks.every((t) => t.readyState === 'ended'));
  console.log('PASS EAN-13 from synthetic camera pixels, scanned again, fixture lookup once, offline reuse, late tracks closed');
} finally {
  await browser.close();
  server.close();
}
