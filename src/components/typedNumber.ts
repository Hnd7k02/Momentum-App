/**
 * What a field for a number lets through: digits, and of the decimal marks
 * the first. «82,,5» is a slip of the thumb and 82,5 — read to its second
 * comma it was stored as 82.
 */
export const onlyNumber = (text: string): string => {
  const kept = text.replace(/[^\d.,]/g, '');
  const mark = kept.search(/[.,]/);
  return mark === -1 ? kept : kept.slice(0, mark + 1) + kept.slice(mark + 1).replace(/[.,]/g, '');
};

/** Digits and nothing else. */
export const onlyDigits = (text: string): string => text.replace(/\D/g, '');
