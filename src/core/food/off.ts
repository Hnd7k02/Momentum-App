import { MAX_FOOD_AMOUNT, units, type Nutrient, type Product, type Values } from '../model/v5';
import { validCode } from './gtin';
const mapping: Partial<Record<Nutrient, string>> = {
  kcal: 'energy-kcal',
  protein: 'proteins',
  carbs: 'carbohydrates',
  fat: 'fat',
  sat: 'saturated-fat',
  mono: 'monounsaturated-fat',
  poly: 'polyunsaturated-fat',
  sugar: 'sugars',
  fibre: 'fiber',
  starch: 'starch',
  b6: 'vitamin-b6',
  b12: 'vitamin-b12',
  c: 'vitamin-c',
  d: 'vitamin-d',
  e: 'vitamin-e',
  folate: 'folates',
  calcium: 'calcium',
  iron: 'iron',
  zinc: 'zinc',
  magnesium: 'magnesium',
  potassium: 'potassium',
  iodine: 'iodine',
  selenium: 'selenium',
};
const string = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
const number = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : undefined);
// OFF normalises product_quantity to g or ml. Multi-packs can name the
// total there, so prefer the explicit inner unit printed on the package.
function packageSize(p: Record<string, unknown>, unit: 'g' | 'ml') {
  const label = string(p.quantity).toLowerCase().replace(',', '.');
  const measures: Record<string, number> = unit === 'ml' ? { ml: 1, cl: 10, dl: 100, l: 1000 } : { g: 1, kg: 1000 };
  const multi = /(?:^|[^\d.])\d+\s*[×x*]\s*(\d+(?:\.\d+)?)\s*(ml|cl|dl|l|kg|g)\b/.exec(label)
    ?? /(\d+(?:\.\d+)?)\s*(ml|cl|dl|l|kg|g)\s*[×x*]\s*\d+/.exec(label);
  const single = /^(\d+(?:\.\d+)?)\s*(ml|cl|dl|l|kg|g)\b/.exec(label);
  const read = (match: RegExpExecArray) => Number(match[1]) * (measures[match[2]!] ?? 0);
  const quantity = Number(p.product_quantity);
  const size = multi ? read(multi) : quantity > 0 && (!p.product_quantity_unit || p.product_quantity_unit === unit)
    ? quantity : single ? read(single) : 0;
  return Number.isFinite(size) && size > 0 && size <= MAX_FOOD_AMOUNT ? size : undefined;
}

export function product(input: unknown, lang: string, requested?: string): Product | null {
  if (!input || typeof input !== 'object') return null;
  const p = input as Record<string, unknown>,
    code = string(p.code),
    name =
      string(p['product_name_' + lang]) ||
      string(p.product_name) ||
      string(p.product_name_en) ||
      string(p.product_name_de);
  if (
    !validCode(code) ||
    !name ||
    ['1', 'true', 'on'].includes(String(p.obsolete)) ||
    !p.nutriments ||
    typeof p.nutriments !== 'object' ||
    (requested && code !== requested && '0' + requested !== code && '0' + code !== requested)
  )
    return null;
  const nut = p.nutriments as Record<string, unknown>,
    values: Values = {};
  for (const k of Object.keys(mapping) as Nutrient[]) {
    const value = number(nut[mapping[k] + '_100g']);
    if (value === undefined) continue;
    const scaled = value * (units[k] === 'µg' ? 1e6 : units[k] === 'mg' ? 1000 : 1);
    if (scaled <= MAX_FOOD_AMOUNT) values[k] = scaled;
  }
  if (values.kcal === undefined) return null;
  const unit =
    p.nutrition_data_per === '100ml' ||
    p.product_quantity_unit === 'ml' ||
    /\d\s*(ml|cl|dl|l)\b/i.test(string(p.quantity))
      ? 'ml'
      : 'g';
  const packageAmount = packageSize(p, unit);
  const portion = p.serving_quantity_unit === unit ? number(p.serving_quantity) : undefined;
  const brand = Array.isArray(p.brands)
    ? p.brands
        .map(string)
        .join(', ')
        .replace(/\b\w\w:/g, '')
    : string(p.brands);
  return {
    id: 'off-' + (requested ?? code),
    name,
    brand,
    source: 'OFF',
    code: requested ?? code,
    version: String(number(p.last_modified_t) ?? (string(p.last_indexed_datetime) || new Date().toISOString())),
    unit,
    base: 100,
    values,
    ...(packageAmount ? { packageAmount } : {}),
    ...(portion && portion <= MAX_FOOD_AMOUNT ? { portion } : {}),
  };
}
