import { afterEach, expect, it, vi } from 'vitest';
import { lookup } from '../../storage/services/products';

afterEach(() => vi.unstubAllGlobals());

const raw = (code: string, name: string, brands: string, kcal: number, countries?: string[]) => ({
  code,
  product_name: name,
  brands: [brands],
  countries_tags: countries,
  nutriments: { 'energy-kcal_100g': kcal },
});
const answer = (hits: unknown[]) => {
  vi.stubGlobal('navigator', { onLine: true });
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({ hits })));
};

it('shows what is sold in Switzerland first, then next door, and what is called like that before what mentions it', async () => {
  answer([
    raw('3017620422003', 'Skyr', 'Danone', 60, ['en:france']),
    raw('96385074', 'Müesli mit Skyr', 'Coop', 380, ['en:switzerland']),
    raw('4006381333931', 'Skyr Natur', 'Arla', 63, ['en:germany', 'en:austria']),
    raw('7613035974685', 'Quark', 'Emmi', 70, ['en:switzerland']),
    raw('7610029000214', 'Skyr nature', 'Migros', 59, ['en:switzerland', 'en:france']),
  ]);
  const hits = await lookup('search', 'Skyr', 'de');
  expect(hits.map(({ food }) => food.name)).toEqual(['Skyr nature', 'Skyr Natur', 'Skyr', 'Müesli mit Skyr', 'Quark']);
  expect(hits[0]).toEqual({ food: expect.objectContaining({ brand: 'Migros' }), image: undefined });
});

it('shows a product that was entered twice once, and never hides another one', async () => {
  answer([
    raw('3017620422003', 'Hafer Drink', 'Oatly', 46),
    raw('96385074', 'Haferdrink', 'Oatly', 47, ['en:switzerland']),
    raw('4006381333931', 'Haferdrink', 'Oatly', 61),
    raw('7613035974685', 'Haferdrink', 'Alnatura', 46),
  ]);
  const hits = await lookup('search', 'Haferdrink', 'de');
  expect(hits.map(({ food }) => [food.name, food.brand, food.values.kcal])).toEqual([
    ['Haferdrink', 'Oatly', 47],
    ['Haferdrink', 'Oatly', 61],
    ['Haferdrink', 'Alnatura', 46],
  ]);
});
