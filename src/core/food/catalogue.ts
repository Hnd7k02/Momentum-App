import type { Product, SavedFood, Values } from '../model/v5';
import { relevance, termsFor } from './search';
import rows from './blv.json?raw';

const blv: [number, string, string, string, Values][] = JSON.parse(rows);
const index = blv.map(([id, de, en, synonyms, values]) => {
  const food: Product = {
    id: 'blv-' + id,
    name: de,
    values,
    base: 100,
    unit: 'g',
    source: 'BLV',
    version: '7.1',
  };
  const alternate = synonyms.split(';');
  return {
    food,
    en,
    terms: {
      de: termsFor(food, [en, ...alternate]),
      en: termsFor({ ...food, name: en }, [de, ...alternate]),
    },
  };
});
const byId = new Map(index.map((row) => [row.food.id, row]));

function product(row: (typeof index)[number], language: 'de' | 'en'): Product {
  return language === 'de' ? row.food : { ...row.food, name: row.en };
}

// A saved edition of a BLV item keeps its own portion, values and favorite flag,
// but still matches the catalogue's synonyms and both languages.
export function searchFoods(query: string, language: 'de' | 'en', library: SavedFood[], favorites = false) {
  const score = relevance(query);
  const ids = new Set(library.map((row) => row.id));
  const results: { row: SavedFood; rank: number }[] = [];
  for (const row of library) {
    if (favorites && !row.favorite) continue;
    const original = byId.get(row.id);
    const rank = Math.max(score(termsFor(row.food)), original ? score(original.terms[language]) : -1);
    if (rank >= 0) results.push({ row, rank });
  }
  if (!favorites) {
    for (const entry of index) {
      if (ids.has(entry.food.id)) continue;
      const rank = score(entry.terms[language]);
      if (rank < 0) continue;
      const food = product(entry, language);
      results.push({ row: { food, id: food.id, favorite: false }, rank });
    }
  }
  // Personal matches win ties. Their input order already puts recent uses first.
  return results
    .sort((a, b) => b.rank - a.rank || Number(b.row.favorite) - Number(a.row.favorite))
    .map((result) => result.row);
}

export function local(query: string, language: 'de' | 'en'): Product[] {
  if (!query) return index.map((entry) => product(entry, language));
  return searchFoods(query, language, []).map((row) => row.food as Product);
}
