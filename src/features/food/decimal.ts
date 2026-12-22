import type { Language } from '../../core/model';

/** What stands in a field, as a number: a comma and a point both mean the decimal mark. */
export const numeric = (text: string) =>
  /^(?:\d+([.,]\d*)?|[.,]\d+)$/.test(text.trim()) ? Number(text.replace(',', '.')) : NaN;

/** A number as it stands in a field: without a thousands mark, with the decimal mark of the language. */
export const shown = (value: number, language: Language) =>
  String(Number(value.toFixed(2))).replace('.', language === 'de' ? ',' : '.');
