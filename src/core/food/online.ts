import type { Product } from '../model/v5';
import { relevance, termsFor } from './search';
import { normalize } from './text';

export interface Hit {
  food: Product;
  image?: string;
}

/** Where a product is sold: in Switzerland, next door, or nowhere near that anyone has said. */
export function market(countries: unknown): number {
  const sold = Array.isArray(countries) ? countries : [];
  if (sold.includes('en:switzerland')) return 2;
  return ['en:germany', 'en:austria', 'en:liechtenstein'].some((country) => sold.includes(country)) ? 1 : 0;
}

/**
 * What came back from the search online, best first: the products that are
 * called like that, then the ones that only mention it, and within both
 * what is in the shops here before what is not. A product entered twice,
 * with the same name, brand and energy, stands there once.
 */
export function rankHits(found: (Hit & { market: number })[], query: string, language: 'de' | 'en'): Hit[] {
  const score = relevance(query, language);
  const seen = new Map<string, number[]>();
  return found
    .map((hit) => {
      const rank = score(termsFor(hit.food));
      return { ...hit, rank, tier: rank >= 70 ? 2 : rank >= 0 ? 1 : 0 };
    })
    .sort((a, b) => b.tier - a.tier || b.market - a.market || b.rank - a.rank)
    .filter(({ food: { name, brand = '', values } }) => {
      const key = (normalize(name) + '|' + normalize(brand)).replace(/ /g, ''),
        kcal = values.kcal ?? 0,
        same = seen.get(key) ?? [];
      seen.set(key, [...same, kcal]);
      return !same.some((other) => Math.abs(other - kcal) <= 5);
    })
    .map(({ food, image }) => ({ food, image }));
}
