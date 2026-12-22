/** One spelling for the many ways a food is typed: «Müesli», «MUESLI», «Härdöpfel». */
export function normalize(text: string): string {
  return (
    text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/ß/g, 'ss')
      .replace(/([aou])e{1,2}/g, '$1')
      // Swiss German and Austrian, inside a compound as well («Härdöpfelsalat»), and while they are being typed.
      .replace(/h[ae]rdopf(?:el|u)|h[ae]rdop?f?e?\b|erdapfel/g, 'kartoffel')
      .replace(/\bopf(?:el|u\b|e?\b)|\bop\b/g, 'apfel')
      .replace(/\bcha{1,2}s(?!seur)|cha{1,2}s\b/g, 'kase')
      .replace(/spatzli\b/g, 'spatzle')
      .replace(/brotc(?:h(?:en?)?)?\b/g, 'brotli')
      .replace(/soss?(?:en?)?\b/g, 'sauce')
      .replace(/berr(?:i|ies?)\b/g, 'berry')
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .trim()
  );
}

/** Lower case with its umlauts, as somebody typed it. */
export const spelt = (text: string): string => text.normalize('NFC').toLowerCase().trim();
/** Who types «Möh» does not mean «Mohn», and «Rüe» no «Rührei»; «Müs» is «Müesli» all the same. */
export const beginsWith = (name: string, typed: string): boolean =>
  name.startsWith(typed) || name.replace(/([äöü])e/g, '$1').startsWith(typed);

/** Whole words only, singular or plural: never a stem of three letters. */
export function sameWord(word: string, sought: string): boolean {
  if (word === sought) return true;
  const [short, long] = word.length < sought.length ? [word, sought] : [sought, word];
  if (short.length < 4) return false;
  if (long.startsWith(short)) return /^(n|en|s|e|er|es|li)$/.test(long.slice(short.length)) && !long.endsWith('musli');
  return short.endsWith('y') && long === short.slice(0, -1) + 'ies';
}

/** How a word sounds: «Brocoli», «Brokkoli» and «Broccoli» are one. */
export const sound = (word: string): string =>
  word
    .replace(/s(ch|h)/g, 's')
    .replace(/ph|v/g, 'f')
    .replace(/ck|c|q/g, 'k')
    .replace(/([kgtr])h/g, '$1')
    .replace(/ie/g, 'i')
    .replace(/[yj]/g, 'i')
    .replace(/[zx]/g, 's')
    .replace(/(.)\1+/g, '$1');

/** Letters to change, add, leave out or swap from `a` to `b`; anything beyond `max` is just «too far». */
export function distance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let before: number[] = [];
  let last = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      let steps = Math.min(last[j]! + 1, row[j - 1]! + 1, last[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
        steps = Math.min(steps, before[j - 2]! + 1);
      row.push(steps);
    }
    if (Math.min(...row) > max) return max + 1;
    before = last;
    last = row;
  }
  return last[b.length]!;
}
