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

/** Said of the analysis or of every second row, not of the food: «(ohne Zusatz von Fett und Salz)». */
const remark =
  /\s*\((?:(?:ohne|without)(?: \w+)? (?:zu\w+|added|addition|salz|salt|fett|fat)\b|unjodiert|uniodised|mit jodiertem|with iodized|durchschnitt|average|mittelwert|mean)[^)]*\)/gi;
/** Of these the cut belongs to the name: «Poulet, Brust» — «Poulet» alone says too little. */
const animals =
  /^(poulet|rind|kalb|schwein|lamm|truthahn|kaninchen|pferd|reh|hirsch|gitzi|ente|gans|strauss|fleischfondue|chicken|beef|veal|pork|lamb|turkey|rabbit|horse|roe deer|deer|duck|goose|ostrich)$/i;
/** A sort, and not a preparation: «Peperoni, rot». */
const sort =
  /^(rot|grün|gelb|weiss|schwarz|braun|orange|blau|red|green|yellow|white|black|brown|blue|erdbeer|haselnuss|mokka|schokolade|vanille|caramel|aroma|frucht|fruit|gemüse|rind|fleisch|strawberry|hazelnut|mocha|coffee|chocolate|vanilla|vegan|lager|dunkel|dark|hell|süss|säuerlich|französisch|italienisch|french|italian)$/i;
/** A way to prepare it is no part of the title, and that a dish is ready to eat goes without saying. */
const cooked = /^(roh|gekocht|raw|cooked)$/i;
const ready = /^(zubereitet|prepared)$/i;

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
  return split(parts(food.name.replace(remark, '').replace('/-kuchen', '')).filter((part) => !ready.test(part)));
}
function split([title = '', second, ...rest]: string[]): Label {
  if (second && (sort.test(second) || (animals.test(title) && !cooked.test(second))))
    return { title: `${title}, ${second}`, detail: rest.join(', ') };
  return { title, detail: [second, ...rest].filter(Boolean).join(', ') };
}

/** The labels of a list. Two rows that would read the same say in full what sets them apart. */
export function labelsOf(foods: Food[]): Label[] {
  const labels = foods.map(labelOf);
  const seen = new Map<string, number>();
  for (const { title, detail } of labels) {
    const key = title + '|' + detail;
    seen.set(key, (seen.get(key) ?? 0) + 1);
  }
  return labels.map((label, i) =>
    foods[i]!.source === 'BLV' && seen.get(label.title + '|' + label.detail)! > 1 ? split(parts(foods[i]!.name)) : label,
  );
}
