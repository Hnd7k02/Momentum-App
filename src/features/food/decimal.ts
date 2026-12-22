/** What a field says as a number: a comma or a point. Anything else, an empty field too, is no number. */
export const numeric = (text: string) =>
  /^(?:\d+([.,]\d*)?|[.,]\d+)$/.test(text.trim()) ? Number(text.trim().replace(',', '.')) : NaN;

/**
 * A stored number as a field shows it: in the decimal mark of the language,
 * with two places at most and without separators, so that it reads back with
 * `numeric`. It is for showing: a value nobody typed is never read back from
 * its own text, or what was rounded for the eye would be stored.
 */
export function shown(value: number | undefined, language: 'de' | 'en') {
  if (value === undefined || !Number.isFinite(value)) return '';
  const text = String(Math.round(value * 100) / 100);
  return language === 'de' ? text.replace('.', ',') : text;
}
