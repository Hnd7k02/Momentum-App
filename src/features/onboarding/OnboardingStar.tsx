import { useId } from 'react';

/**
 * The star of the app icon, glowing (WP4 block 1b, addendum §3): the
 * introduction's one picture. There is no 3D body here.
 *
 * **The path is the icon's own** (`public/icon-full.svg`, D198, D203) —
 * `OnboardingStar.test.ts` reads the file and holds the two together — and
 * it is drawn as the icon draws it: a wide soft glow, a tight one, then the
 * line with a faint fill. The icon itself is not touched and not loaded;
 * its colours stay in its files, and the star's stand in `tokens.css`
 * (`--onboarding-star-*`) like every colour of the app.
 */
export const ICON_STAR_PATH =
  'M512 248C525.2 395.8 628.2 498.8 776 512C628.2 525.2 525.2 628.2 512 776C498.8 628.2 395.8 525.2 248 512C395.8 498.8 498.8 395.8 512 248Z';

export function OnboardingStar({ className = '' }: { className?: string }) {
  // Each star needs filters and a gradient of its own: ids are global to a page.
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <svg className={`onboarding-star ${className}`} viewBox="100 100 824 824" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}-line`} x1="0.2" y1="0.15" x2="0.85" y2="0.9">
          <stop offset="0" className="onboarding-star__lineStart" />
          <stop offset="1" className="onboarding-star__lineEnd" />
        </linearGradient>
        <filter id={`${id}-wide`} filterUnits="userSpaceOnUse" x="0" y="0" width="1024" height="1024">
          <feGaussianBlur stdDeviation="38" />
        </filter>
        <filter id={`${id}-tight`} filterUnits="userSpaceOnUse" x="0" y="0" width="1024" height="1024">
          <feGaussianBlur stdDeviation="12" />
        </filter>
      </defs>
      <path d={ICON_STAR_PATH} className="onboarding-star__wide" filter={`url(#${id}-wide)`} />
      <path d={ICON_STAR_PATH} className="onboarding-star__tight" filter={`url(#${id}-tight)`} />
      <path d={ICON_STAR_PATH} className="onboarding-star__line" stroke={`url(#${id}-line)`} />
    </svg>
  );
}
