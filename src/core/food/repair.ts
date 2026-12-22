import { distance, normalize, sound } from './text';
import { beside, cuts, forms, kinds, known, made, type Language } from './words';

/** A word the search knows: how it is compared, how it is printed, how it sounds. */
interface Word {
  typed: string;
  shown: string;
  sound: string;
  /** It names a food by itself, and is not only said of one. */
  food: boolean;
  weight: number;
}
export interface Vocabulary {
  words: Word[];
  byTyped: Map<string, Word>;
}

/** They only open a name: a «Berner Platte» is no Bernese cheese, and «Hot» alone no Hot Dog. */
const openers = new Set(
  'hot, tete, blanc, petit, lemon, dulce, energy, basler, berner, bundner, engadiner, freiburger, glarner, russischer, schwarzwalder, walliser, willisauer, zuger, croque, cordon, riz, saurer, gepuffter, gepufftes, kandierte, fermentierter, halbentrahmte, teilentrahmte, wurzel, ofen'.split(', '),
);
/** Every word of the names and of the tables. The names come with how everyday their food is. */
export function vocabularyOf(names: { name: string; weight: number }[], language: Language): Vocabulary {
  const byTyped = new Map<string, Word>();
  const add = (shown: string, food: boolean, weight: number, least = 3) => {
    const typed = normalize(shown);
    if (typed.length < least || /[\d ]/.test(typed)) return;
    const old = byTyped.get(typed);
    if (old && (old.food || !food) && old.weight >= weight) return;
    byTyped.set(typed, { typed, shown, sound: sound(typed), food: food || !!old?.food, weight });
  };
  for (const { name, weight } of names)
    name.split(/[^\p{L}\p{N}]+/u).forEach((word, i) => add(word, !i && !openers.has(normalize(word)), i ? 0 : 1 + weight));
  // «Ei» and «Öl» are words, and the «in» of a name is none.
  for (const { shown, food } of known[language]) if (!/[\s-]/.test(shown)) add(shown, food, 1, 2);
  return { words: [...byTyped.values()], byTyped };
}

const endings = ['n', 'en', 's', 'e', 'er', 'es'];
/** A word as it is known, or its singular. */
export function knownWord(word: string, { byTyped }: Vocabulary): Word | undefined {
  const stems = endings
    .filter((end) => word.endsWith(end) && word.length - end.length > 3)
    .map((end) => word.slice(0, -end.length));
  const all = [word, word + 'e', word + 'n', ...stems].flatMap((form) => byTyped.get(form) ?? []);
  return all.find(({ food }) => food) ?? all[0];
}

/** «Tomätli», «Kartöffeli», «Fischstäbli»: small, and the same food. */
export function fullSize(word: string, { byTyped }: Vocabulary): string {
  // An «Apfelmüesli» is no small «Apfelmus».
  if (!word.endsWith('li') || word.endsWith('musli') || byTyped.has(word)) return word;
  const stem = word.slice(0, -2);
  return [word.slice(0, -1), stem, stem + 'e', stem + 'en', stem + 'chen'].find((form) => byTyped.get(form)?.food) ?? word;
}

/**
 * The known word that was meant. Strict, because a wrong correction is worse
 * than none: it has to sound the same, or differ by one letter from five
 * letters on and by two from nine, and begin and end alike. Of four letters
 * one may have been left out.
 */
function nearest(word: string, { words }: Vocabulary): Word | undefined {
  let best: Word | undefined,
    least = Infinity;
  for (const form of [word, ...endings.filter((end) => word.endsWith(end)).map((end) => word.slice(0, -end.length))]) {
    if (form.length < 4) continue;
    const heard = sound(form);
    for (const candidate of words) {
      if (candidate.sound[0] !== heard[0]) continue;
      const cost =
        steps(form, heard, candidate) +
        (form === word ? 0 : 0.3) +
        Math.abs(candidate.typed.length - form.length) * 0.05 -
        candidate.weight * 0.1 -
        (candidate.food ? 0.2 : 0);
      if (cost < least) {
        least = cost;
        best = candidate;
      }
    }
  }
  return best;
}
function steps(form: string, heard: string, { typed, sound }: Word): number {
  if (sound === heard) return 0;
  if (form.length > 4 && sound.startsWith(heard)) return 0.9;
  const longer = typed.length - form.length,
    max = form.length > 8 ? 2 : form.length > 4 || longer === 1 ? 1 : 0;
  // «Eiweissshake» is not a long way to write «Eiweisse».
  if (!max || Math.abs(longer) > max) return Infinity;
  // By ear, and by eye: «Hackfleich» sounds unlike «Hackfleisch» and is one letter short of it.
  const least = Math.min(
    endsAlike(sound, heard) ? distance(heard, sound, max) : Infinity,
    endsAlike(typed, form) ? distance(form, typed, max) : Infinity,
  );
  return least > max ? Infinity : least;
}
/** On the same letter, or on the last two swapped. */
const endsAlike = (a: string, b: string) => {
  const [x, y] = [a.slice(-2), b.slice(-2)];
  return x[1] === y[1] || x === y[1]! + y[0]!;
};

/** The query with its wrong words replaced, or nothing where a word stays unknown. */
export function respell(plain: string, vocabulary: Vocabulary): { text: string; shown: string } | undefined {
  const out: Word[] = [];
  let changed = false;
  for (const typed of plain.split(' ')) {
    const right = vocabulary.byTyped.get(typed) ?? knownWord(typed, vocabulary);
    const word = right ?? nearest(typed, vocabulary);
    if (!word) return;
    if (!right) changed = true;
    out.push(right ? { ...right, typed } : word);
  }
  return changed
    ? { text: out.map((word) => word.typed).join(' '), shown: out.map((word) => word.shown).join(' ') }
    : undefined;
}

export interface Parts {
  first: string;
  rest: string;
  /** What it begins with is a food: without one the two halves have to stand in one name. */
  food: boolean;
  /** «Lachstranche», «Tomatensalat»: the second half only says how the first is cut or served. */
  form: boolean;
  /** Both halves are written out: «Kartoffelsuppe» is spelt right, and no way to write «Kartoffelpüree». */
  whole: boolean;
}
/** A word at the end of another. One of two or three letters has to stand there as it is: «Ei», «Öl», «Eis». */
const ending = (rest: string, vocabulary: Vocabulary): Word | undefined =>
  rest.length > 3 ? knownWord(rest, vocabulary) : vocabulary.byTyped.get(rest);
/**
 * «Schweinsfilet» is «Schwein, Filet» and «Erdbeerjoghurt» «Joghurt, Erdbeer»:
 * two words the search knows. The second may still be being typed.
 */
export function compound(word: string, vocabulary: Vocabulary): Parts[] {
  const found: Parts[] = [];
  for (const [begun, rest] of made) {
    const first = word.slice(begun.length);
    if (word.startsWith(begun) && knownWord(first, vocabulary)?.food)
      found.push({ first, rest, food: true, form: false, whole: true });
  }
  for (let i = word.length - 2; i > 3; i--) {
    const rest = word.slice(i),
      begun = word.slice(0, i),
      link = /(en|[sn])$/.exec(begun)?.[0] ?? '';
    const first = [begun, begun.slice(0, begun.length - link.length)].find(
      (half) => half.length > 3 && knownWord(half, vocabulary),
    );
    if (!first) continue;
    const form = forms.has(rest) || cuts.has(rest),
      whole = form || !!ending(rest, vocabulary);
    if (whole || (rest.length > 2 && vocabulary.words.some(({ typed }) => typed.startsWith(rest))))
      found.push({ first, rest, food: !!knownWord(first, vocabulary)?.food, form, whole });
  }
  return found;
}
/** The name of a food, or written out from two words: «Quark», «Putenbrust». */
export const isFood = (word: string, vocabulary: Vocabulary): boolean =>
  knownWord(word, vocabulary)?.food ?? compound(word, vocabulary).some(({ food, whole }) => food && whole);

/** The food a compound ends on: «Blattspinat», and «Avocadoöl». No bakery, «Bäckerei», holds an egg. */
export function endOf(word: string, vocabulary: Vocabulary): Word | undefined {
  for (let i = 3; i <= word.length - 2; i++) {
    const typed = word.slice(i),
      end = ending(typed, vocabulary);
    // A «Zimtstange» is no «Stange», which alone is a beer.
    if (end?.food && !beside.includes(end.typed) && (typed.length > 3 || knownWord(word.slice(0, i), vocabulary)))
      return { ...end, typed };
  }
  return;
}

/** Written to its end: «Oliven» begins an olive oil as well, and is the plural of a word we know. */
const finished = (word: string, vocabulary: Vocabulary): boolean =>
  (knownWord(word, vocabulary)?.typed.length ?? Infinity) <= word.length || beside.includes(word) || kinds.de.has(word);

/** «gek», «Rüe»: no word yet, and the beginning of one we know. */
export const unfinished = (word: string, vocabulary: Vocabulary): boolean =>
  !finished(word, vocabulary) &&
  (vocabulary.words.some(({ typed }) => typed.startsWith(word)) || beside.some((other) => other.startsWith(word)));

/**
 * The word in «Rindsge» and «Vanillepud», with the first letters of what may
 * still come to it. One or two of them tell nothing yet, and «Aromat» is no aroma.
 * «Gemüse» and «Linsencurry» are written to their end: nothing more comes to them.
 */
export function begunWith(word: string, vocabulary: Vocabulary): string | undefined {
  if (finished(word, vocabulary) || compound(word, vocabulary).some(({ whole }) => whole)) return;
  for (let i = word.length - 1; i > 3; i--) {
    const begun = knownWord(word.slice(0, i), vocabulary),
      rest = word.slice(i);
    if (begun && (rest.length < 3 ? begun.food : unfinished(rest, vocabulary))) return word.slice(0, i);
  }
  return;
}
