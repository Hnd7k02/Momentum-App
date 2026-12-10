import { lazy } from 'react';
import { PREVIEW_BUILD } from '../../app/preview';

/**
 * What only a preview build carries: the check data (WP4 block 6, the
 * owner's order of 10 December 2026, D248).
 *
 * «Prüfdaten laden» was hidden in the live app and packed into it all the
 * same — the row's code, its words and the whole check profile, some
 * four hundred lines that write a device nobody has. Hidden is not absent:
 * the live build now holds none of it.
 *
 * **This is the one place that names the check data to the rest of the
 * app, and it names it as a file of its own.** In a build that says it is
 * the preview this is the row, loaded when the settings first show it; in
 * every other build it is `null` — decided on the build's constant
 * (`PREVIEW_BUILD`), which is `false` before the bundler starts, so the
 * `import()` behind it is never written and `CheckData.tsx` and
 * `core/backup/checkProfile.ts` are no part of the build.
 *
 * It has to be an `import()`. Imported in the ordinary way and merely not
 * used, the profile's tables stayed in the live build: a bundler keeps a
 * call it cannot prove harmless, and the tables are made by calls. A file
 * that is asked for by nothing leaves no line behind.
 *
 * Import `CheckData` or the profile anywhere else in what ships and they
 * are back. `scripts/verify/release.mjs` reads every file of the live
 * build — its source maps too — for the profile's own marks and for the
 * row's words, and holds that the preview build has them.
 */
export const PreviewCheckData = PREVIEW_BUILD
  ? lazy(() => import('./CheckData').then((module) => ({ default: module.CheckData })))
  : null;
