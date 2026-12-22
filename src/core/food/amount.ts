import type { Food } from '../model/v5';
import { measuresOf, type Measure } from './measures';
import { labelOf } from './names';
import { normalize } from './text';

/*
 * «2 Eier», «200 g Reis», «Haferflocken 60g», «1 EL Olivenöl»: the amount
 * beside the food, read from the query, and what it comes to for one food.
 */
const units = {
  g: 'g, gr, gramm, gram, grams',
  ml: 'ml, milliliter',
  EL: 'el, essl, esslöffel, löffel, tbsp, tablespoon, tablespoons',
  TL: 'tl, teelöffel, kaffeelöffel, kl, tsp, teaspoon, teaspoons',
  Stück: 'stk, stück, stücke, stückli, x, mal, piece, pieces',
  Scheibe: 'scheibe, scheiben, scheibli, tranche, tranchen, slice, slices',
  Glas: 'glas, gläser, glass, glasses',
  Tasse: 'tasse, tassen, cup, cups',
  Becher: 'becher, becherli, pot, pots',
  Dose: 'dose, dosen, büchse, büchsen, can, cans',
  Kugel: 'kugel, kugeln, ball, balls',
  Handvoll: 'handvoll, handful, handfuls',
  Zehe: 'zehe, zehen, clove, cloves',
  Portion: 'portion, portionen, teller, schüssel, reihe, reihen, serving, servings, plate, bowl',
  // Understood, but no table says what one weighs.
  other: 'flasche, flaschen, packung, packungen, pack, päckli, beutel, bottle, bottles, packet, bag',
};
type Unit = keyof typeof units;
/** A unit that is a certain number of grams or millilitres. */
const multiples: Record<string, [Unit, number]> = {
  kg: ['g', 1000],
  kilo: ['g', 1000],
  dag: ['g', 10],
  deka: ['g', 10],
  pfund: ['g', 500],
  oz: ['g', 28.35],
  lb: ['g', 453.6],
  lbs: ['g', 453.6],
  cl: ['ml', 10],
  dl: ['ml', 100],
  l: ['ml', 1000],
  lt: ['ml', 1000],
  liter: ['ml', 1000],
  litre: ['ml', 1000],
};
const unitOf = new Map<string, [Unit, number]>(Object.entries(multiples));
for (const [unit, words] of Object.entries(units))
  for (const word of words.split(', ')) unitOf.set(normalize(word), [unit as Unit, 1]);

const numbers: Record<string, number> = {
  '½': 0.5, '¼': 0.25, '¾': 0.75,
  ein: 1, eine: 1, einen: 1, einer: 1, zwei: 2, drei: 3, vier: 4, fünf: 5, sechs: 6,
  halb: 0.5, halbe: 0.5, halber: 0.5, halbes: 0.5, 'ein halber': 0.5, 'eine halbe': 0.5, 'ein halbes': 0.5,
  a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, half: 0.5, 'half a': 0.5, 'half an': 0.5,
}; // prettier-ignore
const digits = '\\d+\\s*/\\s*\\d+|\\d+(?:[.,]\\d+)?[½¼¾]?|[½¼¾]';
const spoken = Object.keys(numbers)
  .filter((word) => /\p{L}/u.test(word))
  .sort((a, b) => b.length - a.length);
const unitWords = '\\p{L}+';
/** «2 dl Milch», «200g Reis», «2x Banane», «ein Glas Wasser». */
const before = new RegExp(`^(?:(${digits})\\s*|(${spoken.join('|')})\\s+)(?!%)(.*)$`, 'iu');
const firstWord = new RegExp(`^(${unitWords})\\.?(?:\\s+(.*))?$`, 'iu');
/** «Reis 200g», «Eier 2», «Eier x2». */
const after = new RegExp(`^(\\p{L}.*?)\\s+(?:[x×]\\s*)?(${digits})\\s*(${unitWords})?\\.?$`, 'iu');

export interface Amount {
  value: number;
  unit?: Unit;
}
export interface Typed {
  amount?: Amount;
  /** What is left to look for. */
  text: string;
}
function read(text: string): number {
  const known = numbers[text.toLowerCase()];
  if (known) return known;
  const [, whole = '', part = ''] = /^([^½¼¾]*)([½¼¾]?)$/.exec(text)!;
  const [a, b] = whole.replace(',', '.').split('/');
  return Number(a) / (b ? Number(b) : 1) + (numbers[part] ?? 0);
}

/** «1 Scheib», «Handv»: on the way to a unit, and no food that is missing. A «Bowl» without a number may be one. */
export const unitBegins = (typed: string, counted: boolean) => {
  const begun = normalize(typed);
  return !!begun && [...unitOf.keys()].some((word) => word.startsWith(begun) && (counted || word !== begun));
};

export function parseAmount(input: string): Typed {
  const text = input.trim();
  const plain = { text };
  // A barcode is no amount, and «0 %» no number of anything.
  if (/^[\d\s]{8,}$/.test(text)) return plain;
  const amount = (value: number, word: string | undefined, rest: string): Typed => {
    const [unit, factor] = (word && unitOf.get(normalize(word))) || [undefined, 1];
    const total = value * factor;
    return total > 0 && total <= 5000 ? { amount: { value: total, unit }, text: rest.replace(/^of\s+/i, '').trim() } : plain;
  };
  let found = before.exec(text);
  if (found) {
    const value = read(found[1] ?? found[2]!),
      rest = found[3]!;
    const [, word, more] = firstWord.exec(rest) ?? [];
    if (word && unitOf.has(normalize(word)) && (more !== undefined || found[1])) return amount(value, word, more ?? '');
    return found[2] && !rest ? plain : amount(value, undefined, rest);
  }
  if ((found = after.exec(text))) {
    const [, rest, number, word] = found;
    if (word ? unitOf.has(normalize(word)) : /^\d+$/.test(number!)) return amount(read(number!), word, rest!);
  }
  // «Handvoll Nüsse», «Glas Milch»: one of it.
  found = firstWord.exec(text);
  const unit = found && unitOf.get(normalize(found[1]!));
  if (unit && found![2] && !['g', 'ml', 'Stück'].includes(unit[0]) && !/^dose/i.test(found![1]!))
    return amount(1, found![1], found![2]);
  return plain;
}

const spoons = { EL: 15, TL: 5 } as const;
const poured =
  /milch|rahm|joghurt|quark|öl\b|essig|sauce|sirup|honig|konfitüre|butter|aufstrich|senf|ketchup|mayonnaise|hummus|pesto|saft|getränk|drink|limonade|wasser|wein|bier|tee\b|kaffee|café|cappuccino|espresso|macchiato|suppe|bouillon|cola|most|schorle|likör|dicksaft/i;
/** Olive oil, and not a pizza dough with some in it. */
const isPoured = (food: Food) => poured.test(labelOf(food).title);

export interface Portion {
  /** In the food's own unit. */
  amount: number;
  /** What the amount is called, where it has a name: 2 eggs. */
  measure?: Measure;
  count?: number;
  /** A spoon of something no table knows by itself. */
  about?: boolean;
}
const round = (value: number) => (value < 10 ? Math.round(value * 10) / 10 : Math.round(value));
/** A piece, a slice, a pot: a bare number counts it, up to so many. Above that it is grams. */
const isPiece = ({ name }: Measure) => !['Portion', 'Handvoll', 'dl', 'EL', 'TL'].includes(name);
const PIECES = 20,
  PORTIONS = 9;

/** What a typed amount is of this food, or nothing where it cannot be known. */
function converted(food: Food, { value, unit }: Amount): Portion | undefined {
  const byPortion = food.unit === 'portion';
  if (unit === 'g' || unit === 'ml') {
    if (byPortion) return;
    if (unit === 'g' || food.unit === 'ml') return { amount: round(value) };
    const dl = measuresOf(food).find((measure) => measure.name === 'dl');
    if (dl) return { amount: round((value * dl.grams) / 100) };
    return isPoured(food) ? { amount: round(value) } : undefined;
  }
  if (byPortion) return !unit || unit === 'Portion' || unit === 'Stück' ? { amount: value } : undefined;
  const measures = measuresOf(food);
  const portion = food.source === 'BLV' ? undefined : food.portion;
  const counted = !unit || unit === 'Stück';
  const piece = measures.find(isPiece);
  // «2 Birchermüesli» are two portions; five of what is eaten by the handful are not five of them.
  const served = measures[0]?.name === 'Portion' ? measures[0] : undefined;
  const measure = counted ? (piece ?? served) : measures.find(({ name }) => name === unit);
  if (!unit && value > (piece ? PIECES : PORTIONS)) return { amount: round(value) };
  if (measure) return { amount: round(value * measure.grams), measure, count: value };
  if (portion && (counted || unit === 'Portion')) return { amount: round(value * portion) };
  if ((unit === 'EL' || unit === 'TL') && isPoured(food))
    return { amount: value * spoons[unit], measure: { name: unit, grams: spoons[unit] }, count: value, about: true };
  return;
}

/** What the plus books: the amount typed, else the last one, else one of the usual measure, else 100 g. */
export function portionOf(food: Food, typed?: Amount, last?: number): Portion | undefined {
  if (typed) return converted(food, typed);
  const measure = measuresOf(food)[0];
  if (last) {
    const count = measure && last / measure.grams;
    return count && (count === 0.5 || (count <= 9 && Number.isInteger(count)))
      ? { amount: last, measure, count }
      : { amount: last };
  }
  if (measure) return { amount: measure.grams, measure, count: 1 };
  return { amount: food.source === 'meal' ? 1 : (food.portion ?? food.base) };
}
