import { describe, expect, it } from 'vitest';
import { find } from './catalogue';
import lists from './queries.json';
import type { Language } from './words';

/*
 * What people type and what has to stand first, «query|name». A «~» before the
 * name: only under a line that says it is close to it or a part of it. A «-»:
 * the database does not have it, and nothing may pass for it.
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
  it('works in English', () => {
    expect(share(lists.english, 'en')).toBeGreaterThanOrEqual(0.95);
  });
});
