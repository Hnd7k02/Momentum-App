import type { Product, SavedFood, Values } from '../model/v5';
import { amountsIn, cutAtAmounts, isUnit, parseAmount, portionOf, unitBegins, type Amount, type Typed } from './amount';
import { everyday } from './everyday';
import { corrected, germanNumbers } from './names';
import {
  begunWith,
  compound,
  endOf,
  fullSize,
  isFood,
  knownWord,
  respell,
  unfinished,
  vocabularyOf,
  type Parts,
  type Vocabulary,
} from './repair';
import { holds, scorer, termsFor, type Terms } from './search';
import { normalize } from './text';
import {
  absent,
  beside,
  canonical,
  cuts,
  entry,
  essential,
  flavoured,
  forms,
  isFiller,
  isPhrase,
  kinds,
  known,
  list,
  meaning,
  pairs,
  phraseIn,
  similar,
  unmatched,
  type Language,
} from './words';
import rows from './blv.json?raw';

const blv: [number, string, string, string, Values][] = JSON.parse(rows);
const index = blv.map(([id, de, en, synonyms, values]) => {
  const food: Product = {
    id: 'blv-' + id,
    name: germanNumbers(corrected(de)).replace(' and ', ' und '),
    values,
    base: 100,
    unit: 'g',
    source: 'BLV',
    version: '7.1',
  };
  return { food, en: corrected(en), synonyms: synonyms.split(';') };
});
type Row = (typeof index)[number];
const byId = new Map(index.map((row) => [row.food.id, row]));
/** «Rührei mit 3 Eiern», «Porridge mit 50 g Haferflocken»: the second food is what the first is made of. */
const madeOf: readonly [dish: RegExp, of: RegExp][] = [
  [/^(?:rührei|eieromelett|hühnerei)/i, /^hühnerei/i],
  [/^haferbrei/i, /^haferflocken/i],
  [/^(?:latte macchiato|cappuccino|milchkaffee|trinkschokolade)/i, /^(?:milch|vollmilch|halbentrahmte milch|magermilch)\b/i],
];
/** The name of a food of the database, in German whatever language is spoken. */
const germanOf = (row: SavedFood | undefined): string => (row && byId.get(row.id)?.food.name) ?? '';
const isMadeOf = (dish: SavedFood | undefined, part: SavedFood | undefined) =>
  madeOf.some(([a, b]) => a.test(germanOf(dish)) && b.test(germanOf(part)));

const cup = /^(?:kaffee|espresso|ristretto|café|cappuccino|milchkaffee|tee)(?!\p{L})/iu,
  bread = /brot|toast|semmeli|gipfeli|bürli|weggli|mütschli|zwieback|reiswaffel/i,
  milk = /^(?:(?:halb|teil)entrahmte )?(?:voll|mager)?milch\b(?! und)|getränk, nature/i;
/** What stands beside a dish is another amount than on its own: a splash of milk in a coffee is no glass of it. */
const company: readonly [dish: RegExp, part: RegExp, grams: number][] = [
  [cup, milk, 30],
  [/^(?:rührei|eieromelett)/i, milk, 30],
  [/^(?:teigwaren|kartoffelgnocchi|spätzli)/i, /^pestosauce/i, 45],
  [bread, /^(?:quark|hüttenkäse)/i, 50],
];
/** And here and there another food: nobody puts a raw fillet on bread, or a cup of cocoa into a yogurt. */
const instead: readonly [dish: RegExp, word: RegExp, means: string][] = [
  [bread, /^lachs$/, 'Räucherlachs'],
  [/^(?:joghurt|quark|haferbrei|haferflocken|porridge|griessbrei|milchreis)/i, /^kakao$/, 'Kakaopulver'],
];
/** What one of a small kind weighs, where the food found for it is the big one: ten cherry tomatoes are no ten tomatoes. */
const small: readonly [name: RegExp, grams: number][] = [
  [/^(?:cherry|kirsch|cocktail|dattel|mini) ?tomat|^(?:datterini|tomatli)$/, 15],
  [/^wachtel ?ei/, 10],
  [/nuggets?$/, 18],
  [/wings?$|flugeli?$/, 35],
  [/^kase ?(?:chuchli|kuchlein|tortchen)$/, 70],
];
function sized({ amount, text }: Typed): Amount | undefined {
  if (!amount) return wholeBird({ amount, text }) ? { value: 1 } : undefined;
  if (amount.unit && amount.unit !== 'Stück') return amount;
  const plain = normalize(text),
    one = small.find(([name]) => name.test(plain));
  // «250 Cherrytomaten» are grams, as of everything one counts to twenty.
  if (one) return amount.unit || amount.value <= 20 ? { value: amount.value * one[1], unit: 'g' } : amount;
  // What a «Mini Gipfeli» weighs nobody here knows: the page asks.
  return /^mini(?!pic)/.test(plain) ? { ...amount, unit: 'other' } : amount;
}
/** Half a chicken is half of a roast one, and no half of a breast. */
function wholeBird({ amount, text }: Typed): boolean {
  const plain = canonical(normalize(text));
  return /^ganz\p{L}* poulet$/u.test(plain) || (plain === 'poulet' && !!amount && !amount.unit && amount.value < 1);
}
const soughtIn = (typed: Typed): string => (wholeBird(typed) ? 'Grillpoulet' : typed.text);
const product = (row: Row, language: Language): Product =>
  language === 'de' ? row.food : { ...row.food, name: row.en };

/** Made once, when they are first needed: a language nobody searches in costs nothing. */
function once<T>(make: (language: Language) => T): (language: Language) => T {
  const made: Partial<Record<Language, T>> = {};
  return (language) => (made[language] ??= make(language));
}
const terms = once(
  (language) =>
    new Map(
      index.map((row) => [
        row.food.id,
        termsFor(product(row, language), row.synonyms, everyday.get(row.food.id)),
      ]),
    ),
);
const vocabulary = once((language) =>
  vocabularyOf(
    index.map((row) => ({ name: product(row, language).name, weight: everyday.get(row.food.id) ?? 0 })),
    language,
  ),
);
const own = new WeakMap<object, Terms>();
function ownTerms({ food }: SavedFood): Terms {
  let found = own.get(food);
  if (!found) own.set(food, (found = termsFor(food)));
  return found;
}

export interface Note {
  /**
   * What the rows are, where they are not simply what was typed: close to
   * `word`, found under this spelling of it, or found for this part alone.
   */
  kind: 'similar' | 'meant' | 'part';
  word: string;
}
export interface Group {
  word: string;
  rows: SavedFood[];
  note?: Note;
  amount?: Amount;
}
export interface Found {
  rows: SavedFood[];
  note?: Note;
  /** Of something put together, «Zopf mit Butter»: each part with its own foods. */
  groups: Group[];
  /**
   * The parts are no sum: one is made of the other, «Rührei mit 3 Eiern», or
   * an amount that was typed belongs to none of them for certain. Each is
   * chosen by hand.
   */
  oneByOne?: boolean;
  amount?: Amount;
  /** What was typed without its amount: the only thing that is ever sent anywhere. */
  text: string;
}
interface Hit {
  row: SavedFood;
  rank: number;
  item: Terms;
}
interface Result {
  hits: Hit[];
  note?: Note;
}

/** The yogurt in «Joghurt Mango» and in «Mangojoghurt», where the rest only says which. */
function anyOf(plain: string, vocabulary: Vocabulary): string[] | undefined {
  return flavoured.find(({ typed }) => {
    // «Klebreis» is no ice cream.
    if (!plain.includes(' ')) return plain.endsWith(typed) && plain.length > typed.length + 2 && !plain.endsWith('reis');
    const rest = ` ${plain} `.replace(` ${typed} `, ' ').trim();
    return rest.length < plain.length && !!rest && rest.split(' ').every((word) => knownWord(word, vocabulary));
  })?.ids;
}

/** The query with its compounds taken apart: every way for one word, the first way for each of several. */
function taken(all: string[], parts: Parts[][]): string[] {
  const written = ({ first, rest }: Parts) => `${first} ${rest}`;
  if (all.length < 2) return (parts[0] ?? []).map(written);
  if (!parts.some((ways) => ways.some(({ whole }) => whole))) return [];
  return [all.map((word, i) => (parts[i]!.find(({ whole }) => whole) ? written(parts[i]!.find(({ whole }) => whole)!) : word)).join(' ')];
}
/** A part of the query as it was typed: «Haferdrink» of «Haferdrink Barista». */
function saidOf(typed: string, part: string): string {
  const kept = new Set(words(part));
  return typed.split(/\s+/).filter((word) => words(normalize(word)).some((plain) => kept.has(plain))).join(' ');
}

/** Whether the number typed is part of the name that was found, and no amount of it. */
function isNamed(hit: Hit | undefined, plain: string): boolean {
  if (!hit || hit.rank < 60) return false;
  const { name, printed, others } = hit.item;
  const holds = (text: string) => ` ${text} `.includes(` ${plain.replace(/\D+/g, ' ').trim()} `);
  const names = [printed, name, ...others];
  return /^\d+ \p{L}/u.test(plain)
    ? names.some((text) => text.startsWith(plain.slice(0, plain.indexOf(' ') + 1)))
    : names.some(holds);
}

const words = (plain: string) => plain.split(' ').filter(Boolean);
const strip = (plain: string, set: Set<string>) =>
  words(plain)
    .filter((word) => !set.has(word))
    .join(' ') || plain;
/** Strong enough to need no help from the tables: a whole word of the name. */
const STRONG = 78;
/** A word of the other language has to begin the name: «Prot» is no reason to offer a vegan burger. */
const FOREIGN = 59;

/**
 * Everything that can be found on the device, best first. A close food, a
 * corrected word and a dish taken apart are never passed off as the thing
 * itself: `note` and `groups` say what the rows are.
 */
export function find(input: string, language: Language, library: SavedFood[], favorites = false): Found {
  const other: Language = language === 'de' ? 'en' : 'de';
  const saved = new Set(library.map((row) => row.id));

  function ranked(score: (item: Terms) => number, mine = score, names = language, sure = score): Hit[] {
    const hits: Hit[] = [];
    for (const row of library) {
      if (favorites && !row.favorite) continue;
      const item = ownTerms(row),
        printed = terms(names).get(row.id);
      const by = (score: (item: Terms) => number) => Math.max(score(item), printed ? score(printed) : -1);
      // A name of one's own is a name; one of the database means what the tables say it means.
      const rank = by(printed ? score : mine);
      // What someone has eaten before goes first among equals, and first of all when its name was typed:
      // milk chocolate only begins like milk, and «Pommes» are no crisps.
      if (rank >= 0)
        hits.push({ row, item: printed ?? item, rank: rank + (row.used ? (by(printed ? sure : mine) < 80 ? 16 : 32) : 0) });
    }
    if (!favorites)
      for (const item of terms(names).values()) {
        if (saved.has(item.id)) continue;
        const rank = score(item);
        if (rank >= 0) hits.push({ row: catalogued(item.id), item, rank });
      }
    return hits.sort((a, b) => b.rank - a.rank || Number(b.row.favorite) - Number(a.row.favorite));
  }
  function catalogued(id: string): SavedFood {
    const food = product(byId.get(id)!, language);
    return { food, id, favorite: false };
  }
  /** «Rosen» is on its way to «Rosenkohl», and no plural of «Rosé». */
  const closeTo = (plain: string) =>
    similar.get(plain) ??
    (vocabulary(language).words.some(({ typed }) => typed !== plain && typed.startsWith(plain)) ? undefined : entry(similar, plain));
  /** What a text finds as it stands: in the words of the database, and under its own. */
  function look(plain: string, typed = '', names = language): Hit[] {
    const meant = meaning(plain, names),
      said = canonical(plain);
    const first = scorer(meant, plain, typed, names);
    if (meant === said) return ranked(first, first, names);
    const second = scorer(said, plain, typed, names);
    return ranked(
      (item) => {
        const direct = second(item);
        return Math.max(first(item), direct < 86 ? direct - 30 : direct - 8);
      },
      (item) => Math.max(first(item), second(item)),
      names,
      first,
    );
  }
  const then = (first: Hit[], more: Hit[]): Hit[] => {
    const ids = new Set(first.map(({ row }) => row.id));
    return [...first, ...more.filter(({ row }) => !ids.has(row.id))];
  };
  const close = (ids: string[], hits: Hit[] = []): Hit[] =>
    then(
      ids.map((id) => ({
        row: library.find((row) => row.id === id) ?? catalogued(id),
        item: terms(language).get(id)!,
        rank: 0,
      })),
      hits,
    );
  /** Only the steamed salmon is called a fillet in the database, and the raw one is no other piece of it. */
  function served(hits: Hit[], written: string): Hit[] {
    const [first, form, more] = canonical(written).split(' ');
    return hits[0] && !more && forms.has(form!) && !hits[0].item.headWords.includes(form!) ? then(hits, look(first!)) : hits;
  }

  /** One food, by the first of these that finds it: as typed, close to it, taken apart, spelt right, or a part. */
  function single(text: string): Result {
    const typed = text.trim(),
      known = vocabulary(language),
      all = words(essential(normalize(text), language)).map((word) => fullSize(word, known)),
      plain = all.join(' '),
      joined = all.join('');
    if (!plain) return { hits: [] };
    if (all.some((word) => absent.has(word)) && !isPhrase(joined, language))
      return { hits: look(plain).filter(({ row }) => saved.has(row.id)) };
    const hits = served(look(plain, typed.split(/\s+/).slice(-all.length).join(' ')), plain),
      best = hits[0]?.rank ?? 0;
    // «Apfels» is on its way to the juice: nobody writes the apple with an s.
    if (/[^s]s$/.test(plain) && known.byTyped.has(plain.slice(0, -1)) && !known.byTyped.has(plain))
      hits.sort((a, b) => Number(b.item.name.startsWith(plain)) - Number(a.item.name.startsWith(plain)));
    if (favorites) return { hits };
    // «milk» is no beginning of «Milken» to someone who writes English.
    const translated = best < 60 && kinds[other].has(plain);
    const foreign = hits.length && !translated ? [] : look(plain, typed, other),
      abroad = foreign[0]?.rank ?? 0;
    if (translated && abroad > best) return { hits: foreign };

    const near = closeTo(canonical(typed.length > (best ? 3 : 2) && best < 60 && abroad < 70 ? closeWord(plain) : plain));
    if (near && best < STRONG)
      return near.ids.length
        ? { hits: close(near.ids, hits), note: { kind: 'similar', word: near.word } }
        : { hits: hits.filter(({ row }) => saved.has(row.id)) };

    if (all.length > 1 && best < STRONG && (isPhrase(joined, language) || knownWord(joined, known)?.food))
      return single(joined);
    // «Egli Filet» is one food, and «Poulet Salat» are two.
    if (all.length === 2 && !hits.length && forms.has(all[1]!) && all[1] !== 'salat') return single(joined);

    // «Schweinsplätzli» stands inside «Cordon bleu aus Schweinsplätzli», and means «Schwein, Plätzli».
    const parts =
      best >= STRONG ? [] : all.map((word) => (all.length > 1 && knownWord(word, known) ? [] : compound(word, known)));
    let partly: Hit[] = [];
    for (const written of taken(all, parts)) {
      const both = served(look(written), written);
      if (both[0] && holds(both[0].item, meaning(written, language))) return { hits: then(both, hits) };
      if (!partly.length) partly = both;
    }
    const note: Note = { kind: 'similar', word: typed },
      last = all[all.length - 1]!,
      coming = unfinished(last, known) || begins(plain),
      typing = coming || !!begunWith(last, known);
    const misspelt = (): Result | undefined => {
      const right = respell(plain, known);
      if (!right) return;
      const again = entry(similar, canonical(right.text));
      if (again) return { hits: close(again.ids), note: { kind: 'similar', word: again.word } };
      const meant = look(right.text);
      return meant.length ? { hits: meant, note: { kind: 'meant', word: right.shown } } : undefined;
    };
    // «Erbeere» ends the elderberry, «Holunderbeere», and nobody means that.
    const meant = hits.length && best < 60 && !typing ? misspelt() : undefined;
    if (meant) return { ...meant, hits: then(meant.hits, hits) };
    if (hits.length) return best < STRONG && !typing && within(hits[0]!, all) ? { hits, note } : { hits };
    if (abroad >= 70) return { hits: foreign };
    // «Reis t», «Rindsge»: until one can tell what comes, the list stays what it was.
    if (partly.length && typing) return { hits: partly };
    const before = typing && (all.length > 1 ? all.slice(0, -1).join(' ') : begunWith(plain, known));
    if (before) {
      // «Rotewin» is a red wine with two letters swapped, and not on its way from «rote» to anything.
      const swapped = !coming && all.length < 2 && !isFood(before, known) ? misspelt() : undefined;
      if (swapped) return swapped;
      const found = single(before),
        left = all.length > 1 ? last : plain.slice(before.length);
      // Four letters more may be another food altogether, and then it says what was found. «Bier Dose» is a beer.
      return left.length < 4 || isUnit(left) || found.note || !found.hits.length
        ? found
        : { ...found, note: { kind: 'part', word: saidOf(typed, before) || (knownWord(before, known)?.shown ?? before) } };
    }

    const part = (text: string, word = saidOf(typed, text)): Result => {
      const found = single(text);
      return found.hits.length ? { hits: found.hits, note: found.note ?? { kind: 'part', word } } : found;
    };
    const phrase = phraseIn(all, language) ?? strip(plain.replace(/ (?:ohne|without) \S+/, ''), unmatched);
    if (phrase !== plain) return part(phrase);
    const flavour = anyOf(plain, known);
    if (flavour) return { hits: close(flavour), note };
    // «Skyr Heidelbeere»: what is close to a skyr is close to this one.
    const closest = all.length > 1 && all.find((word) => entry(similar, canonical(word)));
    if (closest) return part(closest);
    if (partly.length) return { hits: partly, note };
    const halves = all.length > 1 ? [] : parts[0]!;
    const cut = halves.find(({ form, food }) => form && food);
    if (cut) return cuts.has(cut.rest) ? single(cut.first) : part(cut.first, knownWord(cut.first, known)!.shown);

    // «Kartoffelsuppe» is spelt right, and no way to write «Kartoffelpüree».
    const right = typing || halves.some(({ food, whole }) => food && whole) ? undefined : misspelt();
    if (right) return right;
    // «Haferdrink Barista», «gemischter Salat»: the food in it, without a word that nobody here knows.
    const foods = all.filter((word) => isFood(word, known));
    if (foods.length && foods.length < all.length) return part(foods.join(' '));
    // «Blattspinat», «Kürbissuppe»: a German word ends on what it is.
    const end = all.length < 2 && language === 'de' ? endOf(plain, known) : undefined;
    if (end) return part(end.typed, end.shown);
    // Still being typed in the other language: «salmo».
    return { hits: abroad >= FOREIGN ? foreign : [] };
  }
  /** The bulgur in «Taboulé (mit Bulgur)» is not what was looked for. «Grüne» names nothing yet. */
  function within({ row: { id, food }, item }: Hit, all: string[]): boolean {
    if (saved.has(id) || all.every((word) => beside.includes(word))) return false;
    const itself = canonical(food.name.replace(/\b(?:mit|aus|an|in|with|from|of) [^,()]*/gi, ' ')).split(' ');
    // «Hotdog» is a «Hot Dog», and «Reiswaffeln» are made of wholemeal rice.
    const own = [...itself, itself.join(''), ...item.otherWords];
    return all.every((word) => {
      const said = canonical(word),
        one = said.length > 6 ? said.replace(/e?n$/, '') : said;
      return !own.some((name) => name.includes(one));
    });
  }
  /** «rote bet», «crème frai»: on the way to a phrase of the tables. */
  const begins = (plain: string) =>
    known[language].some(({ typed }) => typed.length > plain.length && typed.startsWith(plain));
  /** «Nutella» is no «Crêpe mit Nutella», and «Nute» can only be on the way there. */
  function closeWord(plain: string): string {
    // «Nutellabrot» comes after «Nutella», and says nothing against it.
    const begun = known[language].filter(({ typed }) => typed.startsWith(plain)),
      ways = begun.filter((way) => !begun.some(({ typed }) => typed !== way.typed && way.typed.startsWith(typed)));
    const other = vocabulary(language).words.some(
      ({ typed }) => typed.startsWith(plain) && !begun.some((way) => way.typed === typed),
    );
    return ways[0] && !other && ways.every(({ close, means }) => close || similar.has(means)) ? ways[0].typed : plain;
  }

  const text = input.trim(),
    written = normalize(text);
  const typed = parseAmount(text);
  // «7 Korn Brot» and «Milch 3,5» are names, not amounts: the number stands in the name as it was typed.
  // «2 Wein» is no cider of 6,2 vol%, and «400 Mehl» none of the type 400: a count in front begins the name.
  const named =
    typed.amount &&
    typed.text &&
    !favorites &&
    (isPhrase(written, language) || similar.has(canonical(written)) || isNamed(look(written)[0], written));
  const query: Typed = named ? { text } : typed;
  const found = { ...query, amount: sized(query), rows: [] as SavedFood[], groups: [] as Group[] };
  // «1/» and «0.» are half an amount; five digits may be a barcode.
  if (!/\p{L}|\d{5}/u.test(query.text)) return { ...found, text: '' };

  const group = (word: string): Group & { hits: Hit[] } => {
    const part = parseAmount(word);
    const { hits, note } = single(soughtIn(part));
    return { word: part.text, amount: sized(part), note, hits, rows: hits.slice(0, 3).map(({ row }) => row) };
  };
  /** The foods of something put together. A little of it eaten before stays; the glass of milk with the cereal is none for a coffee. */
  const put = (names: string[]): (Group & { hits: Hit[] })[] => {
    const first = group(names[0]!),
      dish = germanOf(first.rows[0]);
    return names.map((name, i) => {
      if (!i) return first;
      const other = instead.find(([a, b]) => a.test(dish) && b.test(canonical(name)))?.[2];
      const part = other ? { ...group(other), word: name } : group(name),
        [row] = part.rows;
      const grams = !part.amount && !(row?.last && row.last < 100) && company.find(([a, b]) => a.test(dish) && b.test(germanOf(row)))?.[2];
      return grams ? { ...part, amount: { value: grams, unit: 'g' as const } } : part;
    });
  };
  const plain = essential(normalize(query.text), language);
  const inOne = (text: string, least?: number) =>
    look(text)
      .filter(({ item }) => holds(item, meaning(text, language), least))
      .map(({ row }) => row);
  /** Dishes that hold some of it all come first, and nothing stands twice. */
  const apart = (groups: Group[], dishes: SavedFood[], oneByOne = false): Found => ({
    ...found,
    amount: undefined,
    rows: dishes.filter((row) => !groups.some((group) => group.rows.some(({ id }) => id === row.id))).slice(0, 3),
    groups,
    oneByOne,
  });
  /** «2 Käsebrot» are two of each part, and «300 g Spaghetti Bolognese» 300 g in the usual proportion. */
  const dish = (names: string[], dishes: SavedFood[]): Found => {
    const groups = put(names),
      amount = found.amount;
    if (!amount) return apart(groups, dishes);
    const { value, unit } = amount;
    const usual = ({ rows: [first], amount }: Group) =>
      first ? (portionOf(first.food, amount, first.last)?.amount ?? 0) : 0;
    const whole = groups.reduce((sum, part) => sum + usual(part), 0);
    const weighed = unit === 'g' || (!unit && value > 9);
    const share = weighed
      ? groups.every(({ rows: [first] }) => first?.food.unit !== 'portion') && value / whole
      : (!unit || ['Stück', 'Scheibe', 'Portion'].includes(unit)) && value;
    return share
      ? apart(
          groups.map((part) => ({
            ...part,
            amount: part.amount
              ? { value: Math.round(part.amount.value * share), unit: 'g' as const }
              : { value: share, unit: 'usual' as const },
          })),
          dishes,
        )
      : apart(groups, dishes, true);
  };
  // «Rühreier aus 3 Eiern» as well, but not «Saft aus Orangen».
  const split = (text: string) =>
    text
      .split(/\s+(?:mit|und|with|and|(?:aus|from)(?= \d))\s+|\s*[+&]\s*|,(?!\d)\s*/i)
      .flatMap(cutAtAmounts)
      // «Zopf mit b»: not yet. And the pepper in «Ei mit Salz und Pfeffer» is nothing to count.
      .filter((part) => /\p{L}{2}/u.test(part))
      .filter((part, _, all) => all.length < 2 || !isFiller(normalize(part)))
      .slice(0, 5);
  // «Käsebrote» are «Käsebrot».
  const said = canonical(plain),
    paired = pairs.get(said) ?? pairs.get(said.replace(/(?:en?|[ns])$/, '')),
    parts = split(text);
  // Of «Brot mit Butter» both were typed. «Kaffee mit Schuss» says one of its two foods, and the tables the other.
  const both = !paired || list(paired).every((food) => words(canonical(food)).some((word) => words(said).includes(word)));
  // «Rührei mit Käse» is a food of its own.
  if (parts.length > 1 && !favorites && (paired ? both : !isPhrase(plain, language) && !inOne(plain).length)) {
    const groups = put(parts);
    if (groups.every(({ hits }) => hits.length)) {
      const [dish, ...others] = groups.map(({ rows: [first] }) => first);
      const made = /\s(?:aus|from) \d/i.test(text) || others.some((part) => isMadeOf(dish, part));
      return apart(groups, inOne(plain, 0.4), made);
    }
  } else if (paired && !favorites) {
    const parts = dish(split(paired), inOne(plain, 0.4));
    if (parts.groups.every(({ rows }) => rows.length)) return parts;
  }
  const { hits, note } = single(soughtIn(query));
  // «Spagetti Bolognese» are the same two foods, and only one of them was found.
  const right = (note || !hits.length) && !favorites && plain.includes(' ') && respell(plain, vocabulary(language));
  const meant = right && pairs.get(canonical(right.text));
  if (meant) return dish(list(meant), []);
  if (!hits.length && !favorites) {
    // «Poulet Reis Broccoli»: every word the name of a food, and no food of all of them.
    const each = words(plain).filter((word) => isFood(word, vocabulary(language)));
    const groups = each.length > 1 && each.length < 4 ? each.map(group) : [];
    if (groups.length && groups.every(({ hits }) => hits[0] && hits[0].rank >= 86)) {
      // The amount belongs to the food beside it: «Poulet Reis 200 g» are 200 g of rice.
      const before = query.behind ? words(normalize(query.behind)) : [],
        single = amountsIn(text) < 2;
      const at = Math.max(0, each.filter((word) => before.includes(word)).length - 1);
      if (single) groups[at]!.amount = found.amount;
      // «Schinken Käse Sandwich» is still a sandwich with ham.
      const last = each[each.length - 1]!;
      return apart(groups, each.length > 2 ? each.slice(0, -1).flatMap((word) => inOne(`${last} ${word}`)) : [], !single);
    }
  }
  // «1 Scheib», «Handv», «lakto»: nothing is missing before the food is named. «Whey» is a food, and missing.
  const measure = unitBegins(query.text, !!query.amount),
    naming = measure || (!beside.includes(plain) && beside.some((word) => word.startsWith(plain)));
  // «Schmelzkäse in Scheiben» is not what «1 Scheib» is about.
  const sure = hits[0] && note?.kind !== 'meant' && !(measure && hits[0].rank < 60);
  if (naming && !sure && (query.amount || plain.length > 2)) return { ...found, text: '' };
  // «7up» is a name, where no «up» is known to eat seven of.
  if (!hits.length && query.amount && !query.amount.unit && /^\d+\p{L}/u.test(text)) return { ...found, amount: undefined, text };
  if (plain === 'reis' || plain === 'rice') {
    const priority = ({ row }: Hit) => {
      const name = germanOf(row) || row.food.name;
      if (/^(reis(?: |,|$)|rice\b)/i.test(name)) return 0;
      if (/^(milchreis|puffreis|reiswaffel|wildreis)/i.test(name)) return 1;
      if (/wassereis|reisessig/i.test(name)) return 4;
      return /flakes|flocken/i.test(name) ? 3 : 2;
    };
    hits.sort((a,b) => priority(a) - priority(b));
  }
  return { ...found, rows: hits.map(({ row }) => row), note };
}

export function searchFoods(query: string, language: Language, library: SavedFood[], favorites = false) {
  return find(query, language, library, favorites).rows;
}

/** Everything the first keystroke would otherwise wait for. */
export function prepare(language: Language) {
  find('ab', language, []);
  vocabulary(language);
}

/** Foods of the database by their id, in this order. */
export const foodsOf = (ids: string[], language: Language): Product[] =>
  ids.flatMap((id) => {
    const row = byId.get(id);
    return row ? [product(row, language)] : [];
  });

export function local(query: string, language: Language): Product[] {
  if (!query) return index.map((row) => product(row, language));
  return searchFoods(query, language, []).map((row) => row.food as Product);
}
