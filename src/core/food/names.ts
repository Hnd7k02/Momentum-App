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
];
/** «at least 45% fidm» is the fat in the dry matter of a cheese, and «vollfett» in German. */
const fatInCheese = /(?:at least )?(\d\d)(?: to [\d.]+)?% fidm/;
const readable = (name: string): string =>
  everydayNames
    .reduce((text, [official, own]) => text.replace(official, own), name)
    .replace(fatInCheese, (_, fat) => (fat < 20 ? 'quarter fat' : fat < 40 ? 'half fat' : fat < 50 ? 'full fat' : 'cream'));
/** Said of the analysis or of every second row, not of the food: «(ohne Zusatz von Fett und Salz)». */
const remark =
  / i[nm] salzwasser| in salted water|\s*\((?:(?:ohne|without)(?: \w+)? (?:zu\w+|added|addition|salz|salt|fett|fat)\b|unjodiert|uniodised|mit jodiertem|with iodized|durchschnitt|average|mittelwert|mean)[^)]*\)/gi;
/** What was done to it is what tells two rows apart, so it is the first a short line has room for. */
const prepared =
  /^(roh|\w*gekocht|(?:un)?gebraten|gedämpft|gedünstet|(?:un)?gebacken|frittiert|grilliert|geräuchert|getrocknet|trocken|raw|cooked|boiled|(?:pan )?fried|steamed|baked|smoked|dried|dry)\b/i;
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
  for (const letter of name.replace(/["“”]/g, '')) {
    if (letter === '(') {
      if (!depth++) end();
      else text += letter;
    } else if (letter === ')') {
      if (!--depth) end();
      else text += letter;
    } else if (letter === ',' && !depth) end();
    else text += letter;
  }
  end();
  // «Samen, Kerne, Nüsse» and «mit Koffein, Taurin und Vitaminen» are one thing each.
  if (/^(samen|seeds?)$/i.test(found[0] ?? '')) found.splice(0, 3, found.slice(0, 3).join(', '));
  if (/ (mit|with) /.test(found[0] ?? '') && /^(?!mit |with ).* (und|and) /i.test(found[1] ?? ''))
    found.splice(0, 2, found[0] + ', ' + found[1]);
  return found;
}

export function labelOf(food: Food): Label {
  if (food.source !== 'BLV') return { title: food.name, detail: food.source === 'meal' ? '' : (food.brand ?? '') };
  return split(parts(readable(food.name).replace(remark, '')).filter((part) => !obvious.test(part)));
}
function split([title = '', second, ...rest]: string[]): Label {
  if (second && (sort.test(second) || (animals.test(title) && !cooked.test(second) && !/^(mit|ohne|with)/i.test(second))))
    title += ', ' + second;
  else if (second) rest.unshift(second);
  const first = rest.filter((part) => prepared.test(part));
  return { title, detail: [...first, ...rest.filter((part) => !first.includes(part))].join(', ') };
}

/**
 * The labels of a list: a raw carrot is just a carrot, unless a boiled one
 * stands beside it, and two rows that would read the same say in full what
 * sets them apart.
 */
export function labelsOf(foods: Food[]): Label[] {
  const labels = foods.map(labelOf);
  const titles = new Map<string, number>(),
    whole = new Map<string, number>();
  const count = (map: Map<string, number>, key: string) => map.set(key, (map.get(key) ?? 0) + 1);
  for (const { title, detail } of labels) {
    count(titles, title);
    count(whole, title + '|' + detail);
  }
  return labels.map((label, i) => {
    const food = foods[i]!;
    if (food.source !== 'BLV') return label;
    if (whole.get(label.title + '|' + label.detail)! > 1) return split(parts(readable(food.name)));
    return /^(roh|raw)$/.test(label.detail) && titles.get(label.title) === 1 && eatenRaw(food)
      ? { ...label, detail: '' }
      : label;
  });
}
