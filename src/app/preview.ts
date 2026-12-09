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
