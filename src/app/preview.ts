/**
 * Whether this build is the preview (`…/Momentum-preview/`).
 *
 * A statement of the build, `VITE_MOMENTUM_PREVIEW=1`, and nothing else
 * (WP4 block 1b, D214). Until then a build knew it was the preview by the
 * name of its database not being `momentum`; with a database of its own,
 * `momentum-gym`, the live app would have taken itself for the preview.
 *
 * Two things hang on it. **The introduction as a rehearsal** (D191):
 * walked as a new device walks it and ended without a write, so the owner
 * can see it again on a device that holds his data — the live app has no
 * such entry and never will. And **which older database is looked for**
 * (`storage/legacyData.ts`): the preview looks for the preview of before
 * WP4, the live app for the live app's, never one for the other's.
 */
export function isPreviewBuild(flag: unknown = import.meta.env.VITE_MOMENTUM_PREVIEW): boolean {
  return flag === '1' || flag === 'true';
}

/**
 * The same statement, as a constant the bundler reads (WP4 block 6, D248).
 *
 * `vite.config.ts` writes the build's statement into the source as a text,
 * so this line is `'1' === '1' || …` or `'' === '1' || …` before anything
 * is bundled — and what stands behind a `false` is left out of the build:
 * its code, its words, its data. **What only a preview build may carry
 * hangs on this constant, never on a call** (`features/backup/previewOnly.ts`):
 * a function is asked when the app runs, and by then the code it guards
 * has long been packed. `scripts/verify/release.mjs` reads the files of
 * both builds for it.
 */
export const PREVIEW_BUILD: boolean =
  import.meta.env.VITE_MOMENTUM_PREVIEW === '1' || import.meta.env.VITE_MOMENTUM_PREVIEW === 'true';

/**
 * The private page (D258): a preview build with a relative base, shown in a
 * frame that registers no worker and hands no file on. Whoever would say
 * «gesichert» after a download asks this first: there the download comes to
 * nothing, and the page is never told.
 */
export const PRIVATE_PAGE: boolean = import.meta.env.BASE_URL === './';
