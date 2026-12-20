import type { Product, Values } from '../model/v5';
import rows from './blv.json?raw';
const blv: [number, string, string, string, Values][] = JSON.parse(rows);
export const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ß/g, 'ss');
const index = blv.map(([id, de, en, synonyms, values]) => ({
  id: 'blv-' + id,
  de,
  en,
  values,
  terms: normalize([de, en, synonyms].join(' ')),
}));
export function local(query: string, language: 'de' | 'en'): Product[] {
  const words = normalize(query).trim().split(/\s+/);
  return index
    .filter((row) => words.every((w) => row.terms.includes(w)))
    .sort(
      (a, b) =>
        Number(normalize(b[language]).startsWith(words[0]!)) -
        Number(normalize(a[language]).startsWith(words[0]!)),
    )
    .map((r) => ({
      id: r.id,
      name: r[language],
      values: r.values,
      base: 100,
      unit: 'g',
      source: 'BLV',
      version: '7.1',
    }));
}
