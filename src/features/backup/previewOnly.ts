import { lazy, type ComponentType } from 'react';
import { PREVIEW_BUILD, PRIVATE_PAGE } from '../../app/preview';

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
 * **A file that does not arrive leaves the row out, and nothing else.** The
 * preview has no worker to keep the file: offline, or after a newer
 * preview replaced it while a page stood open, the `import()` fails — and
 * a failed lazy component throws in the render, where no boundary of the
 * settings would catch it and the whole app would go blank. So a failed
 * load is a row that is not there; the next start asks again.
 *
 * Import `CheckData` or the profile anywhere else in what ships and they
 * are back. `scripts/verify/release.mjs` reads every file of the live
 * build — its source maps too — for the profile's own marks and for the
 * row's words, and holds that the preview build has them.
 */
export const PreviewCheckData = PREVIEW_BUILD
  ? lazy(() =>
      import('./CheckData').then(
        (module): { default: ComponentType<RowProps> } => ({ default: module.CheckData }),
        (): { default: ComponentType<RowProps> } => ({ default: NoRow }),
      ),
    )
  : null;

/** The same data in one tap on the introduction's first page: the private page alone (D258). */
export const PreviewStart = PREVIEW_BUILD && PRIVATE_PAGE
  ? lazy(() =>
      import('./CheckData').then(
        (module): { default: ComponentType<RowProps> } => ({ default: module.CheckStart }),
        (): { default: ComponentType<RowProps> } => ({ default: NoRow }),
      ),
    )
  : null;

/** What the settings, or the introduction, hand it. */
interface RowProps {
  onLoaded(): void;
}

/** The row that did not arrive. */
function NoRow(): null {
  return null;
}
