import type { Food } from '../model/v5';
import { labelOf } from './names';
import { beginsWith, normalize, sameWord, spelt } from './text';
import { canonical, entry, kinds, known, meaning, type Language } from './words';

/** What is compared of a food, written down once: every keystroke reads all of them. */
export interface Terms {
  id: string;
  /** The name in the words of the tables, and as it is printed: «hu» begins «Hühnerei», which is an «ei». */
  name: string;
  printed: string;
  spelt: string;
  compact: string;
  head: string;
  /** What a list prints as the title, «Rind, Siedfleisch», and its words. */
  title: string;
  headWords: string[];
  /** The title up to what it is made of or served with: «Pizza» of «Pizza mit Gemüse». */
  core: string[];
  words: string[];
  /** The words without a space between them, and without what is not in it. */
  whole: string;
  /** «Joghurt» of «Joghurt-Butter», which is a butter. */
  before: string;
  /** Synonyms and the brand. */
  others: string[];
  otherWords: string[];
  code: string;
  /** How everyday and how plain the food is: settles equal matches. */
  bonus: number;
  all: string;
}

export function termsFor(food: Food, synonyms: string[] = [], weight = 0): Terms {
  const { brand = '', code = '' } = food.source === 'meal' ? {} : food;
  const name = canonical(food.name);
  const head = canonical(food.name.split(/[,;(]/, 1)[0]!);
  const compact = name.replace(/ /g, '');
  const others = [...synonyms, brand].map(canonical).filter(Boolean);
  // «ohne Ei» and «(ohne Zusatz von Fett und Salz)» are no egg and no fat.
  const words = canonical(food.name.replace(/\b(ohne|without) [^,)]*|\S+-free\b/g, ' ')).split(' ');
  const plain = /\b(roh|raw|nature)\b/.test(name) ? 3 : /\b(durchschnitt|average)\b/.test(name) ? 2 : 0;
  const printed = normalize(food.name);
  const title = canonical(labelOf(food).title);
  return {
    id: food.id,
    name,
    printed,
    spelt: spelt(food.name),
    compact,
    head,
    title,
    headWords: title.split(' '),
    core: title.split(/ (?:mit|aus|im?|an|with|from|on|of) /, 1)[0]!.split(' '),
    words,
    whole: words.filter((word) => !word.startsWith('unge')).join(''),
    before: canonical(/^\p{L}+(?=-\p{L})/u.exec(food.name)?.[0] ?? ''),
    others,
    otherWords: others.flatMap((other) => other.split(' ')),
    code,
    bonus: weight * 3 + plain - Math.min(3, words.length / 5),
    all: [printed, name, compact, code, ...others].join(' '),
  };
}

/** Ways to cook that people do not tell apart when they search: «Broccoli gekocht» is steamed in the database. */
const preparations: Record<string, Record<string, number>> = {
  gekocht: { festgekocht: 0.95, gedampft: 0.95, gedunstet: 0.95, gebraten: 0.5, gebacken: 0.5, zubereitet: 0.5 },
  gebraten: { gebacken: 0.6, gekocht: 0.5, gedampft: 0.5, gedunstet: 0.5 },
  gebacken: { gebraten: 0.6 },
  roh: { trocken: 0.9, getrocknet: 0.9 },
  trocken: { getrocknet: 0.95 },
  getrocknet: { trocken: 0.9 },
  cooked: { steamed: 0.95, boiled: 0.95, stewed: 0.95, fried: 0.5, baked: 0.5 },
  boiled: { cooked: 0.95, steamed: 0.95 },
  fried: { roasted: 0.6, baked: 0.6, cooked: 0.5 },
  grilled: { fried: 0.95, roasted: 0.6 },
  baked: { fried: 0.6, roasted: 0.6 },
  raw: { dry: 0.9, dried: 0.9 },
  dry: { dried: 0.95 },
};

/** What passes for cooked this way, and «gek» is on its way to «gekocht». */
function way(word: string): Record<string, number> | undefined {
  if (preparations[word] || word.length < 2) return preparations[word];
  const whole = Object.keys(preparations).find((known) => known.startsWith(word));
  return whole
    ? Object.fromEntries(Object.entries(preparations[whole]!).map(([own, worth]) => [own, worth * 0.7]))
    : undefined;
}

/**
 * Whether a word stands inside another, behind at least three letters of its
 * own: there is no «Lassi» in «klassisch» and no «Mate» in a tomato.
 */
const inside = (own: string, word: string): boolean => own.startsWith(word) || own.indexOf(word, 3) > 0;

/** How well one of several words is met by a food: 1 is the word itself, 0 is not at all. */
function met(word: string, item: Terms, words: string[], alike = way(word)): number {
  let best = 0;
  for (const own of words) {
    if (own === word) return 1;
    if (sameWord(own, word)) best = 0.95;
    // «Eieromeletten» are «Omelette»; «Käse» only begins a «Käsekuchen», and what is «gebraten» is no «Braten».
    else if (best < 0.8 && word.length > 3 && /^(?:e?n|e?r|e?s|e)?$/.test(own.split(word).slice(-1)[0]!) && inside(own, word) && !preparations[own])
      best = 0.8;
    // «Rohes Ei» is written to its end: no Eisbergsalat.
    else if (best < 0.7 && word.length > (kinds.de.has(word) ? 2 : 1) && own.startsWith(word)) best = 0.7;
    // What is «ungezuckert» holds no sugar.
    else if (best < 0.4 && word.length > 4 && inside(own, word) && !preparations[own] && !own.startsWith('unge')) best = 0.4;
    best = Math.max(best, alike?.[own] ?? 0);
  }
  if (best < 0.6 && item.otherWords.some((own) => sameWord(own, word) || (word.length > 2 && own.startsWith(word))))
    return 0.6;
  return best || (word.length > 4 && item.whole.includes(word) ? 0.5 : 0);
}

/** «Wurstkäsesalat» is «Wurst-Käse-Salat», and «wasserm» no «Wasser, Mittelwert». */
function joined({ compact, name }: Terms, typed: string): boolean {
  if (!compact.startsWith(typed)) return false;
  let length = 0;
  return name.split(' ').some((word) => (length += word.length) === typed.length);
}

/**
 * A score for every food, −1 for none. The ladder is exactness: the name
 * itself, its first word, a synonym, a beginning, an ending, a word further
 * back. How everyday a food is only decides within a step.
 */
export function scorer(
  query: string,
  typed: string,
  input: string,
  language: Language,
): (item: Terms) => number {
  const words = query.split(' '),
    compact = words.join('');
  // Every match shares its first four letters with the word: one look rules out nine foods in ten.
  const ways = new Map(words.map((word) => [word, way(word)]));
  const stems = words.filter((word) => !ways.get(word)).map((word) => word.slice(0, 4));
  const umlaut = /[äöü]/i.test(input.normalize('NFC')) && !typed.includes(' ') ? spelt(input) : '';
  const kind = entry(kinds[language], query)?.ids;
  // «Reiswaffeln» stands as «Vollkornreiswaffel» in the database.
  const one = query.replace(/(en|er|es|[nse])$/, '');
  const singular = one.length > 4 ? one : query;
  const without = /\b(?:ohne|without) \S+/.exec(query)?.[0] ?? '';
  const sought = query.replace(without, '').split(' ').filter(Boolean);
  const ends = [words[0]!, words[words.length - 1]!],
    [start, end] = (language === 'de' ? ends : ends.reverse()) as [string, string];

  const base = (item: Terms): number => {
    const begun = item.printed.startsWith(typed);
    if (!query || !(begun || stems.every((stem) => item.all.includes(stem)) || item.all.includes(compact)))
      return -1;
    const { name, head, others, bonus } = item,
      first = item.words[0]!;
    if (item.code === compact || name === query || item.compact === compact) return 110;
    if (head === query) return 90 + bonus;
    const before = !!item.before && sameWord(item.before, query);
    if (sameWord(first, query) && !before) return 86 + bonus;
    if (others.some((other) => sameWord(other, query))) return 82 + bonus;
    if (name.startsWith(query + ' ') && !without && !before) return 80 + bonus;
    if (query.length > 2 && item.headWords.some((word) => sameWord(word, query)) && !item.words.every((word) => word !== query))
      return 68 + bonus;
    // «Vorzugsbutter» is printed as «Butter», and «Hütten Käse» is one word.
    if (begun || name.startsWith(query) || item.title.startsWith(query) || first.startsWith(compact) || joined(item, compact))
      return (umlaut && !beginsWith(item.spelt, umlaut) ? 52 : 62) + bonus;
    if (words.length < 2) {
      const ends = (word: string, end: string) => word.endsWith(end) && inside(word, end);
      if (query.length > 3 && (ends(first, query) || ends(first, singular))) return 56 + bonus;
      if (query.length > 1 && others.some((other) => other.startsWith(query))) return 52 + bonus;
      if (item.words.some((word) => sameWord(word, query))) return 48 + bonus;
      if (query.length < 3) return -1;
      if (item.words.some((word) => word.startsWith(query))) return 44 + bonus;
      if (query.length > 4 && item.headWords.some((word) => inside(word, query) || ends(word, singular))) return 40 + bonus;
      return item.code.startsWith(compact) ? 45 : -1;
    }
    if (without && !name.includes(without)) return -1;
    let sum = 0,
      most = 0,
      least = 1;
    for (const word of sought) {
      const part = met(word, item, item.words, ways.get(word));
      if (!part) return -1;
      sum += part;
      most = Math.max(most, part);
      least = Math.min(least, part);
    }
    // «Mon Chéri» is no «Vacherin Mont d'Or», and «roter Reis» no flakes with rice and red berries.
    if (most < 0.9 && least < 0.6) return -1;
    if (least < 0.9 && !sought.some((word) => met(word, item, item.core, ways.get(word)))) return -1;
    // A name begins with the food; a query may end with it, as English does: «Rind Filet», «rote Linsen», «minced beef».
    const lead = sameWord(first, start) ? 14 : sameWord(first, end) ? 12 : words.some((word) => sameWord(first, word)) ? 6 : 0;
    return 40 + 25 * (sum / sought.length) + lead + bonus;
  };
  if (kind)
    return (item) => {
      const at = kind.indexOf(item.id);
      return at < 0 ? Math.min(base(item), 90) : 100 - at;
    };
  const hints = unfinished(typed, umlaut, language);
  if (!hints.length) return base;
  return (item) => {
    let best = base(item);
    for (const { ids, words, rank, share, nearly } of hints) {
      if (ids) {
        const at = ids.indexOf(item.id);
        if (at >= 0 && at < 3) best = Math.max(best, nearly ? 100 - at : (at ? Math.min(rank, 56) : rank) + 12 - at);
      } else if (words.every((word) => item.words.includes(word)))
        best = Math.max(best, rank + item.bonus * share);
    }
    return best;
  };
}

/** What a word of the tables means while it is still being typed: «spag», «rüeb», «häh». */
function unfinished(typed: string, umlaut: string, language: Language) {
  if (typed.length < 2) return [];
  const seen = new Set<string>();
  return known[language]
    .filter((word) => word.food && !word.close && word.typed.startsWith(typed) && word.typed !== typed && word.means !== typed)
    .map(({ typed: whole, shown, means }) => {
      const missing = whole.length - typed.length;
      const rank =
        missing === 1 && typed.length > 3
          ? 74
          : umlaut && !beginsWith(spelt(shown), umlaut)
            ? 44
            : 56 - Math.min(4, missing / 2);
      // Three letters of «Fleischtomaten» are no reason yet to put the everyday tomato first.
      const share = Math.min(1, typed.length / (whole.length * 0.6));
      // «Schokol»: the list is that of «Schokolade» already, and stays it with the last letters.
      return { means, rank, share, nearly: typed.length > 3 && missing * 2 <= typed.length };
    })
    .sort((a, b) => b.rank - a.rank)
    .filter(({ means }) => !seen.has(means) && seen.add(means))
    .slice(0, 12)
    .map((hint) => ({ ...hint, ids: kinds[language].get(hint.means)?.ids, words: hint.means.split(' ') }));
}

/** The score of one food for what somebody typed. */
export function relevance(input: string, language: Language = 'de'): (item: Terms) => number {
  const typed = normalize(input);
  return scorer(meaning(typed, language), typed, input, language);
}

/** Is every word of the query a word of the name, and no mere ending of one? */
export const holds = (item: Terms, query: string, least = 0.95): boolean =>
  query.split(' ').every((word) => met(word, item, item.words) >= least);

// Ask for at most one alternative spelling, and only after an empty response.
// OFF indexes some compounds with a space, e.g. "Spinat Spätzle".
export function alternateQuery(input: string): string | undefined {
  const query = input.trim();
  const spaced = query.replace(/(\p{L})[- ]?(sp(?:ä|ae|a)tzl[ei])\b/iu, '$1 Spätzle');
  if (spaced !== query) return spaced;
  if (/^[\p{L}]+ spätzle$/iu.test(query)) return query.replace(' ', '');
  const spelling = query.replace(/sp(?:ä|ae|a)tzl[ei]\b/iu, 'Spätzle');
  return spelling !== query ? spelling : undefined;
}
