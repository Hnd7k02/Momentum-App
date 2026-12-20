// Optional, live read-only CORS probe. Use synthetic inputs, no profile or app storage.
import { launch } from './lib.mjs';
import { createServer } from 'vite';
import assert from 'node:assert/strict';
const server = await createServer({
  server: { middlewareMode: true, hmr: false },
  optimizeDeps: { noDiscovery: true },
});
const browser = await launch({ args: ['--disable-webgl'] });
try {
  const p = await browser.newPage();
  const { product } = await server.ssrLoadModule('/src/core/food/off.ts');
  // The requesting origin matters for CORS. No navigation to the live app.
  await p.route('https://hnd7k02.github.io/Momentum-App/', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }),
  );
  await p.goto('https://hnd7k02.github.io/Momentum-App/');
  const urls = [
    'https://search.openfoodfacts.org/search?q=skyr&page_size=20',
    'https://world.openfoodfacts.org/api/v3/product/3017620422003.json?app_name=Momentum&app_version=5',
  ];
  for (const [i, url] of urls.entries()) {
    const data = await p.evaluate(async (url) => {
      const r = await fetch(url, { cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' });
      if (!r.ok) throw Error(String(r.status));
      return r.json();
    }, url);
    const accepted = (i ? [data.product] : data.hits)
      .map((item) => product(item, 'de', i ? '3017620422003' : undefined))
      .filter(Boolean);
    console.log(i ? 'Code' : 'Search', accepted.length);
    assert.ok(accepted.length);
  }
} finally {
  await browser.close();
  await server.close();
}
