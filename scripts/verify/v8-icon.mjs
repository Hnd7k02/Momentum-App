// Verify the private preview's installation metadata and the local offline
// copies. CHECK_PUBLISHED_ICON=1 also compares the public PNG without cookies.
// Only an iPhone can confirm what Safari offers on the Home Screen.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
import { DB, launch, phone } from './lib.mjs';
import { servePages } from './pages-server.mjs';

assert.equal(DB, 'momentum-gym-v8-test');
const dir = resolve(process.env.DIST_APP ?? 'dist');
const shellHash = createHash('sha256').update(readFileSync(dir + '/index.html')).digest('hex').slice(0, 16);
assert.ok(readFileSync(dir + '/sw.js', 'utf8').includes(shellHash), 'worker must track icon-only HTML changes');
const server = await servePages({ dir, base: '/v8/', port: 4429 });
const browser = await launch({ args: ['--disable-webgl'] });
const page = await browser.newPage({ ...phone, deviceScaleFactor: 1 });
try {
  const base = 'http://127.0.0.1:4429/v8/';
  await page.goto(base + '?open=gym');
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  const manifest = page.locator('link[rel=manifest]');
  assert.equal(await manifest.getAttribute('crossorigin'), 'use-credentials');
  assert.equal(await manifest.evaluate(el => el.href), base + 'manifest.webmanifest');
  const apple = page.locator('link[rel=apple-touch-icon]');
  assert.equal(await apple.count(), 1);
  assert.equal(await apple.getAttribute('referrerpolicy'), 'no-referrer');
  assert.equal(await apple.getAttribute('sizes'), '180x180');
  const href = await apple.evaluate(el => el.href);
  assert.equal(href, 'https://hnd7k02.github.io/Momentum-App/apple-touch-icon.png');
  const png = readFileSync('public/apple-touch-icon.png');
  assert.deepEqual(await (await page.request.get(base + 'apple-touch-icon.png')).body(), png);
  if (process.env.CHECK_PUBLISHED_ICON === '1') {
    const response = await fetch(href, { credentials: 'omit', redirect: 'error', signal: AbortSignal.timeout(15000) });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('content-type'), 'image/png');
    assert.deepEqual(Buffer.from(await response.arrayBuffer()), png);
    console.log('Public Apple icon matches the original byte for byte');
  }
  await page.context().setOffline(true);
  await page.reload();
  assert.equal(await apple.evaluate(el => el.href), href);
  const result = await page.evaluate(async () => {
    const manifest = await (await fetch(document.querySelector('link[rel=manifest]').href)).json();
    const sources = ['./apple-touch-icon.png', ...manifest.icons.filter(i => i.purpose === 'any').map(i => i.src)];
    const sizes = await Promise.all(sources.map(async src => {
      const image = new Image();
      image.src = src;
      await image.decode();
      return [image.naturalWidth, image.naturalHeight];
    }));
    return { sizes, start: new URL(manifest.start_url, location.href).href };
  });
  assert.deepEqual(result, { sizes: [[180, 180], [192, 192], [512, 512]], start: base });
  console.log('Single Apple icon, unchanged V8 start URL, original and manifest icons offline OK');
} finally {
  await browser.close();
  server.close();
}
