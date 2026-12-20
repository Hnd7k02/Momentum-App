// Verify the private preview's icons and the local offline copies.
//
// The preview answers a request without a session with a sign-in page, and
// what keeps a bookmark or a Home Screen icon asks without one. So no icon
// the document or its manifest names may lie on the preview's own address:
// each is the published file. CHECK_PUBLISHED_ICON=1 also compares every
// published file with the original, without cookies.
// Only an iPhone can confirm what Safari shows for a bookmark and on the
// Home Screen.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
import { DB, launch, phone } from './lib.mjs';
import { servePages } from './pages-server.mjs';

assert.equal(DB, 'momentum-gym-v8-test');
const PUBLISHED = 'https://hnd7k02.github.io/Momentum-App/';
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
  assert.equal(await apple.getAttribute('sizes'), '180x180');
  const href = await apple.evaluate(el => el.href);
  assert.equal(href, PUBLISHED + 'apple-touch-icon.png');

  // Every icon the page names: the Home Screen's, the two a bookmark and a
  // tab show, and the manifest's.
  const named = await page.evaluate(async () => {
    const link = document.querySelector('link[rel=manifest]');
    const { icons } = await (await fetch(link.href)).json();
    return {
      links: [...document.querySelectorAll('link[rel~=icon], link[rel=apple-touch-icon]')]
        .map(el => ({ href: el.href, referrer: el.getAttribute('referrerpolicy') })),
      manifest: icons.map(icon => new URL(icon.src, link.href).href),
    };
  });
  assert.deepEqual(named.links.map(link => link.href), ['apple-touch-icon.png', 'icon-192.png', 'icon.svg'].map(file => PUBLISHED + file));
  assert.ok(named.links.every(link => link.referrer === 'no-referrer'), 'the preview address must not travel with an icon request');
  assert.deepEqual(named.manifest, ['icon-192.png', 'icon-512.png', 'icon-maskable-512.png'].map(file => PUBLISHED + file));
  const addresses = [...new Set([...named.links.map(link => link.href), ...named.manifest])];
  assert.deepEqual(addresses.filter(address => address.startsWith(new URL(base).origin)), [], 'no icon may need the session');

  // The originals stay in the build, for the worker and for a run offline.
  const files = addresses.map(address => address.slice(PUBLISHED.length));
  for (const file of files) {
    assert.deepEqual(await (await page.request.get(base + file)).body(), readFileSync('public/' + file), file);
  }
  if (process.env.CHECK_PUBLISHED_ICON === '1') {
    for (const file of files) {
      const response = await fetch(PUBLISHED + file, { credentials: 'omit', redirect: 'error', signal: AbortSignal.timeout(15000) });
      assert.equal(response.status, 200, file);
      assert.equal(response.headers.get('content-type'), file.endsWith('.svg') ? 'image/svg+xml' : 'image/png', file);
      assert.deepEqual(Buffer.from(await response.arrayBuffer()), readFileSync('public/' + file), file);
    }
    console.log(`The ${files.length} published icons match the originals byte for byte`);
  }
  await page.context().setOffline(true);
  await page.reload();
  assert.equal(await apple.evaluate(el => el.href), href);
  const result = await page.evaluate(async () => {
    const manifest = await (await fetch(document.querySelector('link[rel=manifest]').href)).json();
    const sizes = await Promise.all(['./apple-touch-icon.png', './icon-192.png', './icon-512.png'].map(async src => {
      const image = new Image();
      image.src = src;
      await image.decode();
      return [image.naturalWidth, image.naturalHeight];
    }));
    return { sizes, start: new URL(manifest.start_url, location.href).href };
  });
  assert.deepEqual(result, { sizes: [[180, 180], [192, 192], [512, 512]], start: base });
  console.log('No icon on the preview address, unchanged V8 start URL, the originals offline OK');
} finally {
  await browser.close();
  server.close();
}
