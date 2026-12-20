import { it, expect, vi, afterEach } from 'vitest';
import { product } from './off';
import { validCode } from './gtin';
import { lookup } from '../../storage/services/products';
const code = '3017620422003';
const raw = {
  code,
  product_name: 'Test',
  product_quantity_unit: 'ml',
  serving_quantity: 200,
  serving_quantity_unit: 'ml',
  nutriments: { 'energy-kcal_100g': 63, proteins_100g: 9, 'vitamin-b12_100g': 0.000002, magnesium_100g: 0.204 },
};
it('accepts GTIN-8/12/13, retains zeros, normalizes units, never substitutes another product', () => {
  for (const v of [code, '036000291452', '96385074']) expect(validCode(v)).toBe(true);
  for (const v of ['00000000', '036000291453', '9638507', 'not a code']) expect(validCode(v)).toBe(false);
  expect(product(raw, 'de', code)).toMatchObject({
    unit: 'ml',
    portion: 200,
    values: { protein: 9, kcal: 63, b12: 2, magnesium: 204 },
  });
  expect(product(raw, 'de', '96385074')).toBeNull();
  expect(product({ ...raw, serving_quantity_unit: 'g' }, 'en')?.portion).toBeUndefined();
});
afterEach(() => vi.unstubAllGlobals());
it('bundles equal lookups, distinguishes absence from unavailability and respects Retry-After', async () => {
  vi.stubGlobal('navigator', { onLine: true });
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ product: raw }))
    .mockResolvedValueOnce(new Response(null, { status: 404 }))
    .mockRejectedValueOnce(new Error('timeout'))
    .mockResolvedValueOnce(new Response(null, { status: 429, headers: { 'Retry-After': '80' } }));
  vi.stubGlobal('fetch', fetch);
  const request = () => lookup('code', code, 'de');
  expect(await Promise.all([request(), request()])).toHaveLength(2);
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(await request()).toEqual([]);
  await expect(request()).rejects.toThrow('timeout');
  await expect(request()).rejects.toThrow('limited');
  await expect(request()).rejects.toThrow('limited');
  expect(fetch).toHaveBeenCalledTimes(4);
});
