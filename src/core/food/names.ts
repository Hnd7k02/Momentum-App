import type { Food } from '../model/v5';

/**
 * A name in the database is written for the laboratory: «Poulet, Brust, ohne
 * Haut, roh». A list says it in two lines: what it is, and quietly how it
 * was prepared. Nothing is lost: the page of the food prints the whole name.
 */
export interface Label {
  title: string;
  detail: string;
}

/** Misprints of the database. Its file stays as it was published, and so does a copy somebody saved. */
const misprints: Record<string, string> = {
  brest: 'breast',
  doug: 'dough',
  entrcôte: 'entrecôte',
  'Tofu ferm': 'Tofu, firm',
  ferm: 'firm',
  hausgmacht: 'hausgemacht',
  Mueslimix: 'Muesli mix',
  Müeslimix: 'Muesli mix',
  Pätzli: 'Plätzli',
  pflanzichem: 'pflanzlichem',
  Peiti: 'Petit',
  Potatoe: 'Potato',
  raw1: 'raw',
  salat: 'salad',
  tiefgekuhlt: 'tiefgekühlt',
  vinagre: 'vinegar',
  wolemeal: 'wholemeal',
};
const misprinted = new RegExp(`\\b(${Object.keys(misprints).join('|')})\\b`, 'g');
export const corrected = (name: string) => name.replace(misprinted, (word) => misprints[word]!);
/** «1.5% Fett» as German prints it: «1,5 % Fett». */
export const germanNumbers = (name: string) =>
  name.replace(/(\d)\.(\d)/g, '$1,$2').replace(/(\d) ?%/g, '$1\u00a0%');

/** Names the database has for what everybody calls otherwise. */
const everydayNames: [string, string][] = [
  ['Vorzugsbutter', 'Butter'],
  ['Butter of choice', 'Butter'],
  ['Käse in Salzlake', 'Feta'],
  ['Curds with at most 10% fidm', 'Quark, low fat'],
  ['Curds min. 40% fidm', 'Quark, cream'],
  ['Curds,', 'Quark,'],
  ['Curd,', 'Quark,'],
  ['/-kuchen', ''],
  ['/ -gugelhopf/ -muffin', ''],
  ['/ ring cake/ -muffin', ''],
  // It is what an energy drink is.
  [' mit Koffein, Taurin und Vitaminen', ''],
  [' with caffeine, taurine and vitamins', ''],
  ['based on ', ''],
];
/** A sandwich is called after what is in it. */
const sandwich = /^Sandwich \((.+?)\) (.+)$/;
/** «at least 45% fidm» is the fat in the dry matter of a cheese, and «vollfett» in German. */
const fatInCheese = /(?:at least )?(\d\d)(?: to [\d.]+)?% fidm/;
const readable = (name: string): string =>
  everydayNames
    .reduce((text, [official, own]) => text.replace(official, own), corrected(name))
    .replace(sandwich, 'Sandwich $2, $1')
    .replace(fatInCheese, (_, fat) =>
      fat < 20 ? 'quarter fat' : fat < 40 ? 'half fat' : fat < 50 ? 'full fat' : fat < 60 ? 'cream' : 'double cream',
    );
/** Said of the analysis or of every second row, not of the food: «(ohne Zusatz von Fett und Salz)». */
const remark =
  / i[nm] salzwasser| in salted water|\s*\((?:(?:ohne|without)(?: \w+)? (?:zu\w+|added|addition|salz|salt|fett|fat)\b|unjodiert|uniodised|mit jodiertem|with iodized|durchschnitt|average|mittelwert|mean)[^)]*\)/gi;
/** What was done to it is what tells two rows apart, so it is the first a short line has room for. */
const prepared =
  /^(roh|\w*gekocht|(?:un)?gebraten|gedämpft|gedünstet|ungebacken|im Ofen|frittiert|grilliert|geräuchert|getrocknet|trocken|raw|cooked|boiled|(?:pan )?fried|steamed|oven|smoked|dried|dry)\b/i;
/** Of a pie this goes nearly without saying, so it comes last. */
const expected = /^(gebacken|hausgemacht|baked|home-?made)$/i;
/** Of these the cut belongs to the name: «Poulet, Brust» — «Poulet» alone says too little. */
const animals =
  /^(poulet|rind|kalb|schwein|lamm|truthahn|kaninchen|pferd|reh|hirsch|gitzi|ente|gans|strauss|fleischfondue|chicken|beef|veal|pork|lamb|turkey|rabbit|horse|roe deer|deer|duck|goose|ostrich)$/i;
/** A sort, and not a preparation: «Peperoni, rot». */
const sort =
  /^(rot|grün|gelb|weiss|schwarz|braun|orange|blau|red|green|yellow|white|black|brown|blue|erdbeer|haselnuss|mokka|schokolade|vanille|caramel|aroma|frucht|fruit|gemüse|rind|fleisch|strawberry|hazelnut|mocha|coffee|chocolate|vanilla|vegan|lager|dunkel|dark|hell|süss|säuerlich|französisch|italienisch|french|italian)$/i;
/** A way to prepare it is no part of the title. */
const cooked = /^(roh|gekocht|raw|cooked)$/i;
/** It goes without saying that a dish is ready to eat, and an egg a whole one. */
const obvious = /^(zubereitet|ganz|prepared|whole)$/i;
/** So does «roh» of fruit and vegetables: watery, and with little protein. Of meat and fish it does not. */
const eatenRaw = ({ values }: Exclude<Food, { source: 'meal' }>) => (values.kcal ?? 999) < 200 && (values.protein ?? 99) < 8;

function parts(name: string): string[] {
  const found: string[] = [];
  let depth = 0,
    text = '';
  const end = () => {
    if (text.trim()) found.push(text.trim());
    text = '';
  };
  const letters = name.replace(/["“”]/g, '');
  for (const [at, letter] of [...letters].entries()) {
    if (letter === '(') {
      if (!depth++) end();
      else text += letter;
    } else if (letter === ')') {
      if (!--depth) end();
      else text += letter;
    } else if (letter === ',' && !depth && !/\d/.test(letters[at + 1] ?? '')) end();
    else text += letter;
  }
  end();
  // «Samen, Kerne, Nüsse» and «mit Koffein, Taurin und Vitaminen» are one thing each.
  if (/^(samen|seeds?)$/i.test(found[0] ?? '')) found.splice(0, 3, found.slice(0, 3).join(', '));
  if (/ (mit|with) /.test(found[0] ?? '') && /^(?!mit |with ).* (und|and) /i.test(found[1] ?? ''))
    found.splice(0, 2, found[0] + ', ' + found[1]);
  return found;
}

/** A name in its title and the parts that say more about it. */
interface Name {
  title: string;
  more: string[];
}
function split([title = '', second, ...more]: string[]): Name {
  if (second && (sort.test(second) || (animals.test(title) && !cooked.test(second) && !/^(mit|ohne|with)/i.test(second))))
    title += ', ' + second;
  else if (second) more.unshift(second);
  return { title, more };
}
const nameOf = (food: Food): Name =>
  food.source === 'BLV'
    ? split(parts(readable(food.name).replace(remark, '')).filter((part) => !obvious.test(part)))
    : { title: food.name, more: food.source !== 'meal' && food.brand ? [food.brand] : [] };
/** The parts in the order a short line needs them. */
function labelled({ title, more }: Name, last = (part: string) => expected.test(part)): Label {
  const place = (part: string) => (last(part) ? 2 : prepared.test(part) ? 0 : 1);
  return { title, detail: [...more].sort((a, b) => place(a) - place(b)).join(', ') };
}
export const labelOf = (food: Food): Label => labelled(nameOf(food));

/** The letters a phone's line holds of a title, and where the last «mit …» may begin at the latest to be read there. */
const LINE = 23,
  LATEST = 19;
const joint = '(?:mit|ohne|aus|an|zum|with|without|from|\\d[\\d.,]*\\s?%)';
const addition = new RegExp(`^(.+?) ((?:(?:filled|made) )?${joint} )(?!.* ${joint} )(.+)$`);
/** «Knuspermüeslimischung mit …» would be cut before one could read with what: that moves into the second line. */
function shortened(name: Name): Name {
  const [, head, word, what] = (name.title.length > LINE && addition.exec(name.title)) || [];
  if (!head || !word || !what || head.length + word.length < LATEST) return name;
  return shortened({ title: head, more: [word + what, ...name.more] });
}

/** The letters of the second line that can be read beside its amount. */
const SEEN = 16;
/** Less than this in front hides nothing: «Konserve, abgetropft». */
const SHORT = 12;
/** For every row the numbers of all rows with the same key. */
function groups(keys: string[]): number[][] {
  const found = new Map<string, number[]>();
  keys.forEach((key, i) => found.set(key, [...(found.get(key) ?? []), i]));
  return keys.map((key) => found.get(key)!);
}

/**
 * The labels of a list: a raw carrot is just a carrot, unless a boiled one
 * stands beside it, and what a row says in common with its neighbours comes
 * after what sets it apart: «gezuckert, Getreideflocken mit Früchten und Nüssen».
 */
export function labelsOf(foods: Food[]): Label[] {
  const names = foods.map((food) => (food.source === 'BLV' ? shortened(nameOf(food)) : nameOf(food)));
  const common = (i: number, rows: number[]) =>
    names[i]!.more.filter((part) => rows.every((at) => names[at]!.more.includes(part)));

  const families = groups(names.map(({ title }) => title));
  const plain = names.map((name, i) => {
    const shared = families[i]!.length > 1 ? common(i, families[i]!) : [];
    return labelled(name, (part) => expected.test(part) || (shared.join().length > SHORT && shared.includes(part)));
  });
  // Rows that would still look the same though there is more in one of them.
  const twins = groups(plain.map(({ title, detail }) => `${title}|${detail.slice(0, SEEN)}`));
  const labels = plain.map((label, i) => {
    const energy = (at: number) => (foods[at] as Exclude<Food, { source: 'meal' }>).values?.kcal;
    if (twins[i]!.every((at) => energy(at) === energy(i))) return label;
    const shared = common(i, twins[i]!);
    return shared.length < names[i]!.more.length ? labelled(names[i]!, (part) => shared.includes(part)) : label;
  });

  const equal = groups(labels.map(({ title, detail }) => `${title}|${detail}`));
  return labels.map((label, i) => {
    const food = foods[i]!;
    if (food.source !== 'BLV') return label;
    const rice = /^Reis (poliert|unpoliert|parboiled), (gekocht|trocken)/i.exec(food.name);
    if (rice) return { title: rice[1] === 'poliert' ? 'Reis' : rice[1] === 'unpoliert' ? 'Vollkornreis' : 'Reis parboiled', detail: rice[2]! };
    if (equal[i]!.length > 1) return labelled(split(parts(readable(food.name))));
    return /^(roh|raw)$/.test(label.detail) && families[i]!.length === 1 && eatenRaw(food)
      ? { ...label, detail: '' }
      : label;
  });
}
