import { describe, expect, it } from 'vitest';
import { de, type TranslationKey } from './de';
import { en } from './en';
import { translate } from './index';

/**
 * German is the source of truth for the key set and English is typed against
 * it, so a missing or misspelled key is already a compile error. What the
 * type cannot see is the inside of the string: a placeholder renamed in one
 * language only still compiles, and ships a literal `{total}` to the screen.
 */

const placeholders = (template: string): string[] =>
  [...template.matchAll(/\{(\w+)\}/g)].map((match) => match[1]!).sort();

const keys = Object.keys(de) as TranslationKey[];

describe('the string catalogues', () => {
  it('has strings to check', () => {
    expect(keys.length).toBeGreaterThan(50);
  });

  it('uses the same placeholders in every language', () => {
    const drifted = keys
      .filter((key) => placeholders(de[key]).join() !== placeholders(en[key]).join())
      .map((key) => `${key}: de(${placeholders(de[key])}) en(${placeholders(en[key])})`);

    expect(drifted).toEqual([]);
  });

  it('leaves no placeholder unfilled when the expected params are given', () => {
    for (const key of keys) {
      const params = Object.fromEntries(placeholders(de[key]).map((name) => [name, 'x']));
      for (const language of ['de', 'en'] as const) {
        expect(translate(language, key, params), key).not.toMatch(/\{\w+\}/);
      }
    }
  });

  it('has no empty string in either language', () => {
    const empty = keys.filter((key) => de[key].trim() === '' || en[key].trim() === '');
    expect(empty).toEqual([]);
  });
});

/**
 * Momentum is a Gym app (WP4 block 1b): what left the product left the
 * string layer with it. The one string that still names the old areas is
 * the row that saves their data, on a device that holds any (D214).
 */
describe('what left the product', () => {
  const both = (key: TranslationKey) => `${de[key]} | ${en[key]}`;
  const LEGACY = ['legacy.export', 'legacy.exportHint', 'legacy.exported', 'legacy.unreadable', 'legacy.failed', 'backup.failedOlder'];
  const others = keys.filter((key) => !LEGACY.includes(key));

  it('has no key of its own any more', () => {
    const gone = /^(?:nav|today|answer|question|questionDetail|category|domain|areas|rank|rating|progress|heatmap|sports|running|legacySport|food)\./;
    expect(keys.filter((key) => gone.test(key))).toEqual([]);
  });

  it('is named in no string: no Mind, no run, no rank, no Boss, no XP, no rating', () => {
    const named = /\bmind\b|wellbeing|wohlbefinden|\blaufen\b|\bläufe\b|\bruns\b|\brang\b|\brank\b|\bboss\b|\bxp\b|\brating\b|ernährung|\bfood\b/i;
    expect(others.filter((key) => named.test(both(key)))).toEqual([]);
  });
});
