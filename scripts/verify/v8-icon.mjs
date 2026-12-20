// Verify the identity of both icon sources and decode the embedded copy
// without access to the preview host. Only iOS can confirm its icon choice.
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
  const icons = await page.locator('link[rel=apple-touch-icon]').evaluateAll(nodes => nodes.map(n => n.href));
  const fallback = base + 'apple-touch-icon.png';
  assert.ok(icons.includes(fallback));
  const png = readFileSync('public/apple-touch-icon.png');
  const inline = icons.find(i => i.startsWith('data:image/png;base64,'));
  assert.ok(inline);
  assert.deepEqual(Buffer.from(inline.split(',')[1], 'base64'), png);
  assert.deepEqual(await (await page.request.get(fallback)).body(), png);
  await page.context().setOffline(true);
  await page.reload();
  const sizes = await page.evaluate(async () => Promise.all(
    [...document.querySelectorAll('link[rel=apple-touch-icon]')].map(async link => {
      const image = new Image();
      image.src = link.href;
      await image.decode();
      return [image.naturalWidth, image.naturalHeight];
    }),
  ));
  assert.deepEqual(sizes, [[180, 180], [180, 180]]);
  console.log('Original 180px Apple PNG from both sources, credentialed manifest, offline decode OK');
} finally {
  await browser.close();
  server.close();
}
