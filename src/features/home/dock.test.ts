import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * The dock's start keeps its word inside its pill and its play icon whole
 * or gone. At 320px «Training fortsetzen» once ran 5.9px past the pill and
 * the icon beside it was pressed to no width by `flex-shrink`, with nothing
 * clipped. What fits is the browser's to lay out, and
 * `scripts/verify/screens.mjs` measures the dock at five widths in both
 * languages with both of its words; this holds the rules that make it so,
 * so that none of them goes quietly.
 */
const css = readFileSync(new URL('./home.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const tsx = readFileSync(new URL('./HomeScreen.tsx', import.meta.url), 'utf8');

/** The declarations of one rule, by its exact selector. */
function rule(selector: string): Record<string, string> {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const found = css.match(new RegExp(`(?:^|\\n)${escaped} \\{([^}]*)\\}`));
  if (!found?.[1]) throw new Error(`no rule ${selector} in home.css`);
  return Object.fromEntries(
    found[1]
      .split(';')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const at = line.indexOf(':');
        return [line.slice(0, at).trim(), line.slice(at + 1).trim()];
      }),
  );
}

describe('the dock\'s start', () => {
  it('never presses its icon: the icon does not shrink, it falls to a line of its own that the row clips', () => {
    expect(rule('.dock__startIcon').flex).toBe('none');
    const row = rule('.dock__startRow');
    expect(row['flex-flow']).toBe('row-reverse wrap');
    expect(row['overflow-y']).toBe('clip');
    // No height in the row, and wholly under the word's last line once on a line of its own.
    expect(rule('.dock__startIcon')['margin-top']).toBe('calc((1lh - 14px) / 2)');
    expect(rule('.dock__startIcon')['margin-bottom']).toBe('calc((1lh + 14px) / -2)');
    expect(tsx).toMatch(/<PlayIcon size=\{14\} className="dock__startIcon" \/>/);
  });

  it('puts its word first in the row, so that the word keeps the first line and the icon is the one that goes', () => {
    const row = tsx.slice(tsx.indexOf('className="dock__startRow"'));
    expect(row.indexOf('dock__startWord')).toBeGreaterThan(0);
    expect(row.indexOf('dock__startWord')).toBeLessThan(row.indexOf('dock__startIcon'));
  });

  it('lets its word break between its words rather than leave the pill, at the size of the scale', () => {
    expect(rule('.dock__startWord')['white-space']).toBe('normal');
    expect(rule('.dock__start')['font-size']).toBe('var(--type-subhead)');
    expect(rule('.dock__start')['min-width']).toBe('0');
  });

  it('takes its room from the sides first, and a side keeps its word and a target of 44px', () => {
    const side = rule('.dock__item');
    // The sides grow from their least width a thousand times faster than the start, and never shrink.
    expect(side.flex).toBe('1000 0 0');
    expect(side['max-width']).toBe('max-content');
    expect(rule('.dock__start').flex).toBe('1 1 auto');
    expect(rule('.dock__label::before').width).toBe('var(--touch-min)');
    expect(rule('.dock__label')['grid-template-columns']).toBe('minmax(max-content, 56px)');
    expect(rule('.dock__label')['font-size']).toBe('var(--type-caption)');
  });
});
