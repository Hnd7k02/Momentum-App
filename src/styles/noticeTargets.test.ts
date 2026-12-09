import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * The button of the update notice is a 44px target (contract §13).
 *
 * Block 9 of WP3 found «Neu laden» at 36px — the one button the owner taps
 * on the update day. It does not appear in an ordinary walk through the
 * app, so the browser suites that measure targets never met it; WebKit on
 * GitHub did, once the notice rose in the middle of a run. This holds the
 * rule where it is written. (The second notice of that block, the one that
 * a refresh did not get through, left with the screens that showed it.)
 */
const SRC = fileURLToPath(new URL('..', import.meta.url));

function block(file: string, selector: string): string {
  const css = readFileSync(`${SRC}/${file}`, 'utf8');
  const start = css.indexOf(`${selector} {`);
  expect(start, `${selector} in ${file}`).toBeGreaterThanOrEqual(0);
  return css.slice(start, css.indexOf('}', start));
}

describe('the button of the update notice is a 44px target', () => {
  it('«Neu laden» in the update notice', () => {
    expect(block('app/appShell.css', '.update-banner__action')).toMatch(/min-height:\s*var\(--touch-min\);/);
  });

  it('and the token is 44px', () => {
    expect(readFileSync(`${SRC}/styles/tokens.css`, 'utf8')).toMatch(/--touch-min:\s*44px;/);
  });
});
