/*
 * Momentum's service worker.
 *
 * Two jobs, and one thing it must never do.
 *
 * It makes the app work offline once installed, and it makes updates
 * visible instead of silent — a stale installed PWA that the user cannot
 * tell is stale is the failure mode this file exists to prevent.
 *
 * What it must never do is touch user data. Everything the user owns lives
 * in IndexedDB, which the worker does not read, write or clear. Activating a
 * new version replaces cached *code*, never a single answer or session.
 */

const REVISION = __REVISION__;
// A separately scoped prototype must never retire the installed PWA cache.
const scopePath = new URL(self.registration.scope).pathname;
const PREFIX = scopePath === '/v8-lab/' ? 'adaptive-lab-' : scopePath === '/v8/' ? 'v8-preview-' : 'momentum-';
const CACHE = `${PREFIX}${REVISION}`;
const PRECACHE = __PRECACHE__;
const SHELL = __SHELL__;

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      /*
       * Straight from the server, past the browser's own HTTP cache (WP4
       * block 1b, D217). The site is served with a freshness of ten
       * minutes; a plain `addAll` may be answered from that cache, and a
       * worker installed within ten minutes of the page's last fetch of
       * the shell then precaches the *previous* build's `index.html` under
       * the new build's name — and serves it from then on, pointing at
       * scripts the server no longer has. `update-in-place.mjs` met exactly
       * that once it served the builds as GitHub Pages does.
       */
      await cache.addAll(PRECACHE.map((url) => new Request(url, { cache: 'reload' })));
      // Deliberately no skipWaiting: a new version waits until the user
      // accepts it, so a reload never lands mid-interaction.
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      // One cache per build, so old and new assets can never be mixed.
      const names = await caches.keys();
      await Promise.all(
        names.filter((name) => name.startsWith(PREFIX) && name !== CACHE).map((name) => caches.delete(name)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  /*
   * Navigations are served from the cached shell first. Trying the network
   * first would make every offline launch wait for a timeout, and the app is
   * local-first: it has everything it needs without a request succeeding.
   */
  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        const cached = await caches.match(SHELL, { ignoreSearch: true });
        if (cached) return cached;
        try {
          return await fetch(request);
        } catch {
          return new Response('<h1>Momentum</h1><p>Offline.</p>', {
            status: 200,
            headers: { 'Content-Type': 'text/html; charset=utf-8' },
          });
        }
      })(),
    );
    return;
  }

  event.respondWith(
    (async () => {
      const cached = await caches.match(request, { ignoreSearch: true });
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (response.ok && response.type === 'basic') {
          const cache = await caches.open(CACHE);
          cache.put(request, response.clone());
        }
        return response;
      } catch (error) {
        if (cached) return cached;
        throw error;
      }
    })(),
  );
});
