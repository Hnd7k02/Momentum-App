import { defineConfig } from 'vitest/config';
import type { Plugin } from 'vite';
import projects from './vitest.workspace';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

/**
 * The private preview, and where its icons stand in public.
 *
 * The preview under `/v8/` answers every request that carries no session
 * with a sign-in page — a request for an icon included. Whatever keeps a
 * bookmark or a Home Screen icon asks for the picture on its own, without
 * that session, and shows a letter where it is handed a page. The live site
 * serves the same icon files to anyone (`scripts/verify/v8-icon.mjs` holds
 * them byte for byte against `public/`), so in that one build every icon the
 * document or its manifest names is addressed there. The files stay in the
 * build as well: the worker's offline list and every other build use them.
 */
const PRIVATE_PREVIEW_BASE = '/v8/';
const PUBLISHED_ICONS = 'https://hnd7k02.github.io/Momentum-App/';

/** Replaces a reference that must be there: one that is gone stops the build. */
function swap(text: string, from: string, to: string): string {
  if (!text.includes(from)) throw new Error(`The private preview's page no longer holds «${from}»`);
  return text.replace(from, to);
}

/**
 * Generates the service worker with the real list of built files.
 *
 * A hand-maintained precache list drifts the first time a filename changes,
 * and the symptom — an installed app serving half an old build — is exactly
 * what §4 warns about. Taking the list from the bundle removes the
 * possibility.
 */
function serviceWorkerPlugin(): Plugin {
  // The resolved base, so the same list is right for the production site
  // (/Momentum-App/) and for a preview build passed a different --base.
  // Hardcoding it here once precached the production paths into a preview
  // build's worker.
  let base = '/';
  return {
    name: 'momentum-service-worker',
    apply: 'build',
    enforce: 'post',
    configResolved(config) {
      base = config.base;
    },
    transformIndexHtml(html) {
      // Only the private preview requires cookies even to fetch an icon.
      // Every icon its document names gets the HTTPS URL of the identical,
      // already published file: the Home Screen's, and the two a bookmark
      // and a tab show — those were left on the protected address, and a
      // bookmark took a letter for it. The app URL, the offline cache and
      // every other build stay local.
      if (base !== PRIVATE_PREVIEW_BASE) return;
      let page = swap(
        html,
        `href="${base}apple-touch-icon.png"`,
        `href="${PUBLISHED_ICONS}apple-touch-icon.png"`,
      );
      for (const file of ['icon-192.png', 'icon.svg']) {
        // The preview's address is nobody's business on the way there.
        page = swap(page, `href="./${file}"`, `referrerpolicy="no-referrer" href="${PUBLISHED_ICONS}${file}"`);
      }
      return page;
    },
    generateBundle(_options, bundle) {
      const assets = Object.keys(bundle)
        .filter((name) => !name.endsWith('.map'))
        .map((name) => `${base}${name}`);
      // The shell and everything it needs on a cold, offline launch.
      const precache = Array.from(
        new Set([
          base,
          `${base}index.html`,
          `${base}manifest.webmanifest`,
          `${base}icon-192.png`,
          `${base}icon-512.png`,
          `${base}apple-touch-icon.png`,
          // The body model is fetched by URL, not bundled, so it is listed
          // here by hand like the icons. Without it the Gym muscle map would
          // be the one thing in the app that needs a network.
          `${base}models/momentum-body.glb`,
          ...assets,
        ]),
      );

      const template = readFileSync(
        fileURLToPath(new URL('./src/sw/serviceWorker.js', import.meta.url)),
        'utf8',
      );
      // The cache name changes with the build, so activating a new version
      // cannot leave a mix of old and new assets behind.
      // An icon-only change also needs a fresh offline document.
      const html = bundle['index.html'];
      if (html?.type !== 'asset') throw new Error('Missing generated app shell');
      const shellHash = createHash('sha256').update(html.source).digest('hex').slice(0, 16);
      const revision = Object.keys(bundle)
        .filter((name) => name.endsWith('.js') || name.endsWith('.css'))
        .sort()
        .concat(shellHash)
        .join('|');

      if (base === PRIVATE_PREVIEW_BASE) {
        // The manifest's icons are asked for without a session too. The
        // manifest is a file of public/, copied before the bundle is
        // written, so this one takes its place in the preview's build and
        // in no other; name, start and scope are untouched.
        const manifest = JSON.parse(
          readFileSync(fileURLToPath(new URL('./public/manifest.webmanifest', import.meta.url)), 'utf8'),
        ) as { icons: { src: string }[] };
        for (const icon of manifest.icons) icon.src = PUBLISHED_ICONS + icon.src.replace(/^\.\//, '');
        this.emitFile({
          type: 'asset',
          fileName: 'manifest.webmanifest',
          source: `${JSON.stringify(manifest, null, 2)}\n`,
        });
      }

      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: template
          .replace('__PRECACHE__', JSON.stringify(precache, null, 2))
          .replace('__REVISION__', JSON.stringify(revision))
          .replace('__SHELL__', JSON.stringify(`${base}index.html`)),
      });
    },
  };
}

// Deployed to GitHub Pages under https://<user>.github.io/Momentum-App/
export default defineConfig({
  base: '/Momentum-App/',
  plugins: [react(), serviceWorkerPlugin()],
  /*
   * Whether this build is the preview, as a text in the source (D248).
   *
   * A build that does not say so has no such variable, and what a bundler
   * makes of a variable that is not there is its own business — a lookup
   * at run time, as often as not. Written here, the statement is `"1"` or
   * `""` in every build, `PREVIEW_BUILD` (`src/app/preview.ts`) is a
   * comparison of two texts, and what only the preview may carry is left
   * out of every other build instead of being packed and hidden.
   */
  define: {
    'import.meta.env.VITE_MOMENTUM_PREVIEW': JSON.stringify(process.env.VITE_MOMENTUM_PREVIEW ?? ''),
  },
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    /*
     * TypeScript before JavaScript.
     *
     * Vite's default order resolves `./useDay` to a `useDay.js` sitting next
     * to `useDay.ts` — so a stray build artefact in `src/` silently shadows
     * the source it was compiled from, and the bundle stops matching the
     * repository. The `typecheck` script used to emit exactly those files.
     * That is fixed at the source, and this makes it unable to happen again.
     */
    extensions: ['.mts', '.ts', '.tsx', '.mjs', '.js', '.jsx', '.json'],
  },
  build: {
    target: 'es2020',
    sourcemap: true,
  },
  // Test time zones and file selection are defined per project in
  // vitest.workspace.ts — date logic is proved in more than one zone.
  test: {
    projects,
    environment: 'node',
    // Vitest replaces every CSS module with an empty string unless told
    // otherwise — including a `?raw` import, which is how the status palette
    // reaches TypeScript (src/styles/statusPalette.ts). The token file is the
    // one CSS module a test must read as written.
    css: { include: [/tokens\.css(\?raw)?$/] },
  },
});
