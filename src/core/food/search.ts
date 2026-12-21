import type { Food } from '../model/v5';

// Resolve spelling before ranking. Keep whole words, so "Ei" does not hit "Reis".
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ß/g, 'ss')
    .replace(/([aou])e/g, '$1')
    .replace(/spatzli\b/g, 'spatzle')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

// Equivalent ingredient names. Keep the original text for display and logging.
const equivalents = [
  ['ei', 'eier', 'huhnerei', 'huhnereier', 'egg', 'eggs'],
  ['eigelb', 'huhnereigelb', 'eidotter'],
  ['eiklar', 'huhnereiweiss'],
  ['ruhrei', 'ruhreier'],
  ['spiegelei', 'spiegeleier'],
  ['poulet', 'huhn', 'huhner', 'hahnchen', 'huhnchen'],
  ['pouletbrust', 'hahnchenbrust', 'huhnerbrust', 'huhnchenbrust'],
  ['teigwaren', 'nudel', 'nudeln', 'pasta'],
  ['joghurt', 'jogurt', 'yoghurt', 'yogurt'],
  ['karotte', 'mohre', 'mohren', 'rubli'],
  ['wasser', 'trinkwasser'],
  ['spatzle', 'knopfli'],
  ['gekocht', 'gekochte', 'gekochter', 'gekochtes', 'gekochten'],
  ['roh', 'rohe', 'roher', 'rohes', 'rohen'],
];
const aliases = new Map<string, string>();
for (const group of equivalents) for (const term of group) aliases.set(term, group[0]!);

function canonical(text: string) {
  return normalize(text)
    .split(' ')
    .map((word) => aliases.get(word) ?? word)
    .join(' ');
}

interface Terms {
  name: string;
  compact: string;
  head: string;
  headWords: string[];
  words: string[];
  others: string[];
  otherWords: string[];
  code?: string;
}

export function termsFor(food: Food, synonyms: string[] = []): Terms {
  const name = canonical(food.name);
  const others = [...synonyms];
  if (food.source !== 'meal' && food.brand) others.push(food.brand);
  const head = canonical(food.name.split(/[,;(]/, 1)[0]!);
  const labels = others.map(canonical).filter(Boolean);
  return {
    name,
    compact: name.replace(/ /g, ''),
    head,
    headWords: head.split(' '),
    words: name.split(' '),
    others: labels,
    otherWords: labels.flatMap((label) => label.split(' ')),
    code: food.source !== 'meal' ? food.code : undefined,
  };
}

// Limit plural expansion to whole words, never arbitrary substrings or short stems.
function sameWord(word: string, sought: string) {
  if (word === sought) return true;
  const [shorter, longer] = word.length < sought.length ? [word, sought] : [sought, word];
  return (
    shorter.length >= 4 && longer.startsWith(shorter) && /^(n|en|s|e|er)$/.test(longer.slice(shorter.length))
  );
}

export function relevance(input: string) {
  const query = canonical(input);
  const words = query.split(' ');
  const compact = words.join('');
  const egg = query === 'ei';
  // Keep the base food visible while an alias is still being typed, e.g. "Eie".
  const prefixes =
    query.length < 3
      ? []
      : equivalents.filter((group) => group.some((name) => name.startsWith(query))).map((group) => group[0]!);
  return (item: Terms): number => {
    if (!query) return -1;
    const { name, head, others } = item;
    if (item.code === compact || name === query || item.compact === compact) return 100;
    // Bare food, followed by simple preparations. Prefer the plain, unseasoned variant.
    const plain = /\b(roh|raw|nature|natural|durchschnitt|plain)\b/.test(name);
    const bonus = (plain ? 4 : 0) - Math.min(3, item.words.length / 5);
    const first = item.words[0]!;
    if (egg && head === 'chicken ei') return 97;
    if (head === query) return 94 + bonus;
    if (words.includes('ei') && !words.includes('ohne') && /\bohne ei\b|\bei free\b/.test(name)) return -1;
    if (egg && /^ei (liq|nog)/.test(name)) return 58;
    if (sameWord(first, query)) return 90 + bonus;
    if (others.includes(query)) return 86 + bonus;
    if (prefixes.includes(head)) return 84 + bonus;
    if (prefixes.includes(first)) return 68 + bonus;
    if (egg) {
      if (/^(ruhrei|spiegelei|eieromelett|eigelb|eiklar)/.test(first)) return 80 + bonus;
      if (/^(scrambled|fried|boiled) ei\b/.test(name)) return 80 + bonus;
    }
    if (name.startsWith(query + ' ')) return 82 + bonus;
    if (item.headWords.some((w) => sameWord(w, query))) return 72 + bonus;
    if (query.length >= 4 && first.endsWith(query)) return 70 + bonus;
    if (item.words.some((w) => sameWord(w, query))) return 52 + bonus;
    if (name.startsWith(query) || item.compact.startsWith(compact))
      return 65 - Math.min(4, item.words.length / 5);
    if (others.some((other) => other.startsWith(query))) return 54 + bonus;
    if (query.length <= 2) return -1;
    if (compact.length >= 3 && item.compact.includes(compact)) return 48 + bonus;
    if (item.code?.startsWith(compact)) return 45;
    // Ingredients and brand can be entered in either order. Do not let a single
    // short syllable inside a word turn an otherwise unrelated item into a hit.
    const matches = (term: string, word: string) =>
      term.startsWith(word) || (word.length >= 3 && term.includes(word)) || sameWord(term, word);
    const inName = (word: string) =>
      item.words.some((term) => matches(term, word)) || (word.length >= 4 && item.compact.includes(word));
    if (words.every(inName)) return (words.includes(first) ? 78 : 60) + bonus;
    if (words.every((word) => inName(word) || item.otherWords.some((term) => matches(term, word))))
      return 44 + bonus;
    return -1;
  };
}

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
