import type { Food } from '../model/v5';
import { isItself, measuresOf, type Measure } from './measures';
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
  Kugel: 'kugel, kugeln, ball, balls, scoop, scoops',
  Handvoll: 'handvoll, handful, handfuls',
  Würfel: 'würfel, würfeli, cube, cubes',
  Zehe: 'zehe, zehen, clove, cloves',
  Tafel: 'tafel, tafeln',
  Kopf: 'kopf, köpfe, head, heads',
  Kolben: 'kolben, cob, cobs',
  Portion: 'portion, portionen, teller, schüssel, reihe, reihen, serving, servings, plate, bowl',
  // Understood, but no table says what one weighs.
  other: 'flasche, flaschen, packung, packungen, pack, päckli, beutel, bund, zweig, zweige, blatt, blätter, bottle, bottles, packet, bag, leaf, leaves',
};
/** «usual»: so many of what is usual of it, for each part of «2 Käsebrot». */
type Unit = keyof typeof units | 'usual';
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
  // What a hand means by it, and next to nothing either way.
  schuss: ['ml', 20],
  prise: ['g', 1],
  prisen: ['g', 1],
  pinch: ['g', 1],
};
const unitOf = new Map<string, [Unit, number]>(Object.entries(multiples));
for (const [unit, words] of Object.entries(units))
  for (const word of words.split(', ')) unitOf.set(normalize(word), [unit as Unit, 1]);

const numbers: Record<string, number> = {
  '½': 0.5, '¼': 0.25, '¾': 0.75,
  ein: 1, eine: 1, einen: 1, einer: 1, zwei: 2, drei: 3, vier: 4, fünf: 5, sechs: 6,
  halb: 0.5, halbe: 0.5, halber: 0.5, halbes: 0.5, 'ein halber': 0.5, 'eine halbe': 0.5, 'ein halbes': 0.5,
  anderthalb: 1.5, eineinhalb: 1.5, zweieinhalb: 2.5,
  a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, half: 0.5, 'half a': 0.5, 'half an': 0.5,
}; // prettier-ignore
/** «1 1/2», «2 ½» and «1 halbe» are one number each, and so are «1/2», «1,5» and «1½». */
const digits =
  '\\d+\\s+\\d+\\s*/\\s*\\d+|\\d+\\s+[½¼¾]|\\d+\\s+halbe[rsn]?(?=\\s)|\\d+\\s*/\\s*\\d+|\\d+(?:[.,]\\d+)?[½¼¾]?|[½¼¾]';
/** «20 % Quark» and «12 vol% Wein» say what it is, and not how much: no part of that number is an amount. */
const quantity = `(?:${digits})(?![\\d.,]*\\s*(?:(?:vol\\.?\\s*)?%|prozent|percent))`;
const spoken = Object.keys(numbers)
  .filter((word) => /\p{L}/u.test(word))
  .sort((a, b) => b.length - a.length);
const unitWords = '\\p{L}+';
/** «2 dl Milch», «200g Reis», «2x Banane», «ein Glas Wasser». */
const before = new RegExp(`^(?:(${quantity})\\s*|(${spoken.join('|')})\\s+)(.*)$`, 'iu');
const firstWord = new RegExp(`^(${unitWords})\\.?(?:\\s+(.*))?$`, 'iu');
/** «Reis 200g», «Eier 2», «Eier x2». */
const after = new RegExp(`^(\\p{L}.*?)\\s+(?:x\\s*)?(${quantity})\\s*(${unitWords})?\\.?$`, 'iu');
/** «Kartoffeln 300 g gekocht». */
const between = new RegExp(`^(\\p{L}.*?)\\s+(${quantity})\\s*(${unitWords})\\.?\\s+(\\p{L}.*)$`, 'iu');
const joined = /(?:^|\s)(?:mit|und|with|and)$|[,+&]$/i;
/** «2 x 100 g». */
const times = new RegExp(`(\\d+)\\s*(?:x|mal)\\s*(${quantity})\\s*(${unitWords})`, 'giu');
const roughly = /(^|\s)(?:ca\.?|circa|zirka|etwa|ungefähr|rund|about|around|approx\.?|[~≈])\s*(?=[\d½¼¾])/gi;
/** «Reis (200 g)», «Eier (2)». */
const inBrackets = new RegExp(`\\((\\s*(?:ca\\.?|[~≈])?\\s*${quantity}\\s*(?:${unitWords})?\\.?\\s*)\\)`, 'giu');
/** «1 Paar Wienerli» are two of them. «Ein paar Mandeln» are nobody knows how many. */
const pair = new RegExp(`^(?:(${digits}|ein|eine|zwei|drei)\\s+)?paar\\s+(?=.*(?:wienerli|frankfurter|wurst|würst|landjäger|schüblig|cervelat))`, 'iu');
/** Of lemon juice. A «Spritzer» by itself is a wine with sparkling water. */
const splash = /^(?:(?:\d|ein)\s+)?spritzer\s+(?=\p{L}*(?:zitron|limett|saft|essig|sauce))/iu;
const some = /^(?:ein(?:ige)?|a)\s+(?:paar|wenig|bisschen|few)\s+(?=\p{L})|^einige\s+(?=\p{L})/iu;

export interface Amount {
  value: number;
  unit?: Unit;
}
export interface Typed {
  amount?: Amount;
  /** What is left to look for. */
  text: string;
  /** What the amount stands behind: «Poulet Reis» of «Poulet Reis 200 g», which are 200 g of rice. */
  behind?: string;
}
function read(text: string): number {
  const known = numbers[text.toLowerCase()];
  if (known) return known;
  const half = /^(\d+)\s+halb/i.exec(text);
  if (half) return Number(half[1]) / 2;
  // «1 1/2», «1½», «1,5»: the parts of a number add up.
  return text
    .replace(/[½¼¾]/g, ' $&')
    .replace(/\s*\/\s*/g, '/')
    .trim()
    .split(/\s+/)
    .reduce((sum, part) => {
      const [a, b] = part.replace(',', '.').split('/');
      return sum + (numbers[part] ?? Number(a) / (b ? Number(b) : 1));
    }, 0);
}

/** «1 Scheib», «Handv»: on the way to a unit, and no food that is missing. A «Bowl» without a number may be one. */
export const isUnit = (word: string): boolean => unitOf.has(word);
export const unitBegins = (typed: string, counted: boolean) => {
  const begun = normalize(typed);
  return !!begun && [...unitOf.keys()].some((word) => word.startsWith(begun) && (counted || word !== begun));
};

export function parseAmount(input: string): Typed {
  const whole = input.trim(),
    plain = { text: pair.test(whole) ? whole : whole.replace(some, '') };
  // A barcode is no amount, and neither is the name of «7-Korn-Brot» or a «3-Minuten-Ei».
  if (/^[\d\s]{8,}$|^\d+[\s-]*(?:korn|min(?:uten?)?\b)/i.test(plain.text)) return plain;
  const text = plain.text
    .replace(/×/g, 'x')
    .replace(inBrackets, ' $1 ')
    .trim()
    // «2xApfel»
    .replace(/^(\d+)\s*x(?=\p{L}{2})/iu, '$1 x ')
    .replace(pair, (_, count?: string) => `${2 * (count ? read(count) : 1)} `)
    .replace(splash, '5 ml ')
    // «200gReis»
    .replace(/(\d)(k?g|[mcd]?l)(?=\p{Lu})/gu, '$1 $2 ')
    .replace(roughly, '$1')
    .replace(times, (all, count: string, one: string, word: string) =>
      unitOf.has(normalize(word)) ? `${Number(count) * read(one)} ${word}` : all,
    );
  const amount = (value: number, word: string | undefined, rest: string, behind?: string): Typed => {
    const [unit, factor] = (word && unitOf.get(normalize(word))) || [undefined, 1];
    const total = value * factor;
    if (!(total > 0 && total <= 5000)) return plain;
    return { amount: { value: total, unit }, text: rest.replace(/^of\s+/i, '').trim(), ...(behind && { behind }) };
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
    if (word ? unitOf.has(normalize(word)) : /^\d+$/.test(number!)) return amount(read(number!), word, rest!, rest);
    // «Cola 0.5» is said of a bottle: half a litre.
    if (!word && /^(?:0[.,][2-9]\d*|1[.,][05])$/.test(number!)) return amount(read(number!), 'l', rest!, rest);
  }
  // The splash in «Kaffee mit 1 Schuss Milch» is one of milk.
  if ((found = between.exec(text)) && unitOf.has(normalize(found[3]!)) && !joined.test(found[1]!))
    return amount(read(found[2]!), found[3], `${found[1]} ${found[4]}`, found[1]);
  // «Handvoll Nüsse», «Glas Milch»: one of it.
  found = firstWord.exec(text);
  const unit = found && unitOf.get(normalize(found[1]!));
  if (unit && found![2] && !['g', 'ml', 'Stück'].includes(unit[0]) && !/^dose/i.test(found![1]!))
    return amount(1, found![1], found![2]);
  return plain;
}

const unitList = [...new Set([...Object.values(units).flatMap((words) => words.split(', ')), ...unitOf.keys()])].sort(
  (a, b) => b.length - a.length,
);
/** Each with its amount in front, or each with it behind. */
const inARow = [
  new RegExp(`${quantity}\\s*\\p{L}[^\\d½¼¾]*`, 'giu'),
  new RegExp(`\\p{L}[^\\d½¼¾]*${quantity}(?:\\s*(?:${unitList.join('|')})(?!\\p{L})\\.?)?`, 'giu'),
];
/** «200g Poulet 100g Reis», «Reis 100g Poulet 200g»: cut between the foods where every one brings its amount. */
export function cutAtAmounts(text: string): string[] {
  const bare = (part: string) => part.replace(/\s/g, '');
  for (const one of inARow) {
    const parts = text.match(one) ?? [];
    const whole = parts.length > 1 && bare(parts.join('')) === bare(text);
    const each = parts.map((part) => parseAmount(part.trim()));
    if (whole && each.every(({ amount, text }) => amount && /\p{L}{2}/u.test(text))) return parts.map((part) => part.trim());
  }
  return [text];
}
/** How many numbers of something were typed: «3,5 %» is none. */
export const amountsIn = (text: string) => (text.match(new RegExp(quantity, 'giu')) ?? []).length;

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
const isPiece = ({ name }: Measure) => !['Portion', 'Handvoll', 'dl', 'EL', 'TL', 'Prise'].includes(name);
/** The whole of it: a pineapple, a cauliflower, a corncob. */
const isWhole = ({ name }: Measure) => ['Frucht', 'Kopf', 'Kolben'].includes(name);
/**
 * What a number counts of a food: the thing itself, «3 Kartoffeln», then a
 * piece of it. «1 Stück Pizza» is a slice of one. And one ham is served, like
 * «1 Pommes»: only two and more of it are slices, and five are five fries.
 */
function countedAs(measures: Measure[], { value, unit }: Amount): Measure | undefined {
  const called = (name: Measure['name']) => measures.find((measure) => measure.name === name);
  const pieces = measures.filter(isPiece);
  if (unit) return called('Stück') ?? called('Scheibe') ?? pieces[0];
  const piece = pieces.find(isItself) ?? pieces.find(isWhole) ?? called('Stück') ?? pieces[0];
  const [served] = measures;
  if (served?.name !== 'Portion' || value > 1 || !piece) return piece;
  return piece.name === 'Scheibe' || (piece.name === 'Stück' && piece.grams * 8 <= served.grams) ? served : piece;
}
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
  const piece = countedAs(measures, { value, unit });
  // «2 Birchermüesli» are two portions; five of what is eaten by the handful are not five of them.
  const served = measures[0]?.name === 'Portion' ? measures[0] : undefined;
  // «3 Würfeli Schoggi» are three pieces of the bar.
  const named = unit === 'Würfel' ? 'Stück' : unit;
  const measure = counted ? (piece ?? served) : measures.find(({ name }) => name === named);
  if (!unit && value > (piece ? PIECES : PORTIONS)) return { amount: round(value) };
  if (measure) return { amount: round(value * measure.grams), measure, count: value };
  if (portion && (counted || unit === 'Portion')) return { amount: round(value * portion) };
  if ((unit === 'EL' || unit === 'TL') && isPoured(food))
    return { amount: value * spoons[unit], measure: { name: unit, grams: spoons[unit] }, count: value, about: true };
  return;
}

/** Whether an amount is one somebody typed, ate or eats, and not the 100 g that stand where nothing is known. */
export const isKnownPortion = (food: Food, typed?: Amount, last?: number): boolean =>
  !!last ||
  food.source === 'meal' ||
  !!food.portion ||
  (!!typed && typed.unit !== 'usual') ||
  measuresOf(food).length > 0;

/** What the plus books: the amount typed, else the last one, else one of the usual measure, else 100 g. */
export function portionOf(food: Food, typed?: Amount, last?: number): Portion | undefined {
  if (typed?.unit === 'usual') {
    const { amount, measure, count = 0 } = portionOf(food, undefined, last)!;
    const many = count * typed.value;
    return { amount: round(amount * typed.value), ...(many && Number.isInteger(many * 2) && { measure, count: many }) };
  }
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
