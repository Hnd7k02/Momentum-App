import { describe, expect, it } from 'vitest';
import { portionOf } from './amount';
import { find } from './catalogue';
import lists from './queries.json';
import type { Language } from './words';

/*
 * What people type and what has to stand first, «query|name». A «~» before the
 * name: only under a line that says it is close to it or a part of it. A «-»:
 * the database does not have it, and nothing may pass for it. «amounts» says
 * how many grams the plus enters, «query|grams + grams», part by part.
 */
function misses(entries: string[], language: Language = 'de'): string[] {
  return entries.filter((entry) => {
    const [query = '', want = '-'] = entry.split(/\|(.*)/, 2);
    const { rows, note, groups } = find(query, language, []);
    const first = (rows[0] ?? groups[0]?.rows[0])?.food.name;
    // The headings of a dish taken apart say what each part is.
    const announced = !!note || (!rows.length && groups.length > 0);
    if (want === '-') return first && !announced;
    if (want.startsWith('~')) return first && !(announced && new RegExp(want.slice(1), 'i').test(first));
    return !first || !new RegExp(want, 'i').test(first);
  });
}
const share = (entries: string[], language?: Language) =>
  1 - misses(entries, language).length / entries.length;

describe('what people type', () => {
  it.each(Object.entries(lists.known))('finds first what was meant: %s', (_, entries) => {
    expect(misses(entries)).toEqual([]);
  });
  it('never passes something else off as a brand or a dish the database lacks', () => {
    expect(misses(lists.missing.map((query) => `${query}|-`))).toEqual([]);
  });
  // Written down before they were first run: at that time A found 80 %, B 91 %, «eine Woche» 98 %, «vertippt» 94 %.
  it.each(Object.entries(lists.control))('holds up on lists it was not made for: %s', (_, entries) => {
    expect(share(entries)).toBeGreaterThanOrEqual(0.95);
  });
  it('enters as much of it as one eats', () => {
    const wrong = lists.amounts.filter((entry) => {
      const [query = '', want = ''] = entry.split('|');
      const { rows, amount, groups } = find(query, 'de', []);
      const parts = rows.length ? [{ rows, amount }] : groups;
      const grams = parts.map(({ rows: [first], amount }) => first && portionOf(first.food, amount)?.amount);
      const ranges = want.split(' + ').map((range) => range.split('-').map(Number));
      return (
        grams.length !== ranges.length ||
        ranges.some(([least = 0, most = 0], i) => !((grams[i] ?? 0) >= least && (grams[i] ?? 0) <= most))
      );
    });
    expect(wrong).toEqual([]);
  });
  it('works in English', () => {
    expect(share(lists.english, 'en')).toBeGreaterThanOrEqual(0.95);
  });
});

describe('while it is being typed', () => {
  const first = (query: string, language: Language) => find(query, language, []).rows[0]?.food.id;
  // Of 182 everyday words in German and 143 in English, these need no more than three letters.
  it.each(Object.entries(lists.early) as [Language, string[]][])('three letters are enough: %s', (language, words) => {
    expect(words.filter((word) => first(word.slice(0, 3), language) !== first(word, language))).toEqual([]);
  });
  it('the list of a plain food is never empty on the way there, and claims nothing', () => {
    const known = Object.values(lists.known).flat();
    let letters = 0,
      odd = 0;
    for (const entry of known) {
      const query = entry.split('|')[0]!,
        end = find(query, 'de', []);
      if (end.note || !end.rows.length) continue;
      for (let n = 3; n < query.length; n++) {
        const { rows, groups, note, text } = find(query.slice(0, n), 'de', []);
        letters++;
        if (note || (text && !rows.length && !groups.length)) odd++;
      }
    }
    // Before a word was read as unfinished it was one in six.
    expect(odd / letters).toBeLessThan(0.02);
  });
});
