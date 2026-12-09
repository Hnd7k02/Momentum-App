import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { ICON_STAR_PATH } from './OnboardingStar';

/**
 * The introduction's star is the app icon's (addendum §3): the same path,
 * not a drawing that resembles it. The icon is a fixed graphic made by
 * `tools/render-icons.mjs` (D198, D203); if its star ever changes there,
 * this says that the introduction has to follow.
 */
describe('the star of the introduction', () => {
  const icon = readFileSync(fileURLToPath(new URL('../../../public/icon-full.svg', import.meta.url)), 'utf8');

  it('is the path the icon draws its star with', () => {
    expect(icon).toContain(`d="${ICON_STAR_PATH}"`);
    // The icon draws it three times: a wide glow, a tight one, the line.
    expect(icon.split(`d="${ICON_STAR_PATH}"`).length - 1).toBe(3);
  });
});
