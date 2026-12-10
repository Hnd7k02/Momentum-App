import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * The dock's start keeps its word inside its pill and its play icon whole
 * or gone. At 320px «Training fortsetzen» once ran 5.9px past the pill and
 * the icon beside it was pressed to no width by `flex-shrink`, with nothing
 * clipped; and with a larger least size of type, or a page zoomed to
 * 150 %, two sides as wide as «Achievements» left the start under its own
 * longest word. What fits is the browser's to lay out, and
 * `scripts/verify/screens.mjs` measures the dock at seven widths and with
 * a least size of type, in both languages with both of its words; this
 * holds the rules that make it so, so that none of them goes quietly.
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

/** The three numbers of a `flex` shorthand: grow, shrink, basis. */
function flexOf(selector: string): { grow: number; shrink: number; basis: string } {
  const [grow, shrink, basis] = (rule(selector).flex ?? '').split(/\s+/);
  return { grow: Number(grow), shrink: Number(shrink), basis: basis ?? '' };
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
  });

  it('is never narrower than its longest word: no least width of its own is written, so a flex item keeps its content\'s', () => {
    expect(rule('.dock__start')['min-width']).toBeUndefined();
    expect(rule('.dock__start').padding).toBe('0 var(--space-2)');
  });
});

describe('the dock\'s sides', () => {
  it('take their room before the start where there is room, and give theirs only once the start stands at its least', () => {
    const side = flexOf('.dock__item');
    const start = flexOf('.dock__start');
    // Room: a side grows a thousand times faster than the start, up to its most.
    expect(side.grow / start.grow).toBe(1000);
    expect(rule('.dock__item')['max-width']).toBe('max-content');
    // No room: from a basis of the wider word, the start gives way a million times faster — a side's share is nothing.
    expect(side.basis).toBe('auto');
    expect(rule('.dock__item').width).toBe('min-content');
    expect(start.shrink / side.shrink).toBeGreaterThanOrEqual(1_000_000);
    // Then the two sides give all that is missing between them: shrink factors that sum to one.
    expect(side.shrink * 2).toBe(1);
    // And never under a target.
    expect(rule('.dock__item')['min-width']).toBe('var(--touch-min)');
  });

  it('show their words whole or not at all: a line as wide as the side, the words on it only where they fit, a second line not shown', () => {
    const label = rule('.dock__label');
    expect(label['align-self']).toBe('stretch');
    expect(label['flex-wrap']).toBe('wrap');
    expect(label.height).toBe('1lh');
    expect(label.overflow).toBe('clip');
    expect(rule('.dock__label::before').height).toBe('1lh');
    // A basis of nothing: the line breaks before the words only where their least width does not fit.
    expect(rule('.dock__words').flex).toBe('1 0 0');
    expect(tsx.match(/<span className="dock__label">\s*<span className="dock__words">/g)).toHaveLength(2);
  });

  it('hold both words, the wider word and 44px at least, 4px either side and 64px where there is room', () => {
    expect(rule('.dock__words')['grid-template-columns']).toBe('minmax(0, var(--space-1)) minmax(max-content, 56px) minmax(0, var(--space-1))');
    expect(rule('.dock__words::before').width).toBe('var(--touch-min)');
    expect(rule('.dock__reserve').visibility).toBe('hidden');
    expect(tsx.match(/className="dock__reserve" aria-hidden="true"/g)).toHaveLength(2);
    expect(rule('.dock__label')['font-size']).toBe('var(--type-caption)');
  });
});
