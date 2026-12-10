import { middayOf, type DateKey } from '../core/dates';
import type { Language } from '../core/model';
import { localeOf } from './index';

/**
 * All user-facing dates and numbers go through here, so the language setting
 * changes the whole interface rather than just the labels.
 */

const cache = new Map<string, Intl.DateTimeFormat>();

function formatter(language: Language, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const cacheKey = `${language}:${JSON.stringify(options)}`;
  let existing = cache.get(cacheKey);
  if (!existing) {
    existing = new Intl.DateTimeFormat(localeOf(language), options);
    cache.set(cacheKey, existing);
  }
  return existing;
}

/** "31. März" / "31 March". */
export function formatDayAndMonth(language: Language, day: DateKey): string {
  return formatter(language, { day: 'numeric', month: 'long' }).format(middayOf(day));
}

/** "17. November 2026" / "17 November 2026" — a day that may lie in another year. */
export function formatLongDate(language: Language, day: DateKey): string {
  return formatter(language, { day: 'numeric', month: 'long', year: 'numeric' }).format(middayOf(day));
}

/** "Montag, 30. November" / "Monday 30 November" — a day of this year, said in full. */
export function formatWeekdayDate(language: Language, day: DateKey): string {
  return formatter(language, { weekday: 'long', day: 'numeric', month: 'long' }).format(middayOf(day));
}

/** "12. Nov." / "12 Nov" — a day in a row or on a tile. */
export function formatShortDate(language: Language, day: DateKey): string {
  return formatter(language, { day: 'numeric', month: 'short' }).format(middayOf(day));
}

/** "Dez" / "Dec" — under a chart, where a month is a mark and not a word. */
export function formatMonthShort(language: Language, day: DateKey): string {
  return formatter(language, { month: 'short' }).format(middayOf(day)).replace(/\.$/, '');
}

/** "17.11." / "17/11" — a day under a chart of a few weeks. */
export function formatDayShort(language: Language, day: DateKey): string {
  return formatter(language, { day: 'numeric', month: 'numeric' }).format(middayOf(day));
}

/** "Montag" / "Monday". */
export function formatWeekday(language: Language, day: DateKey): string {
  return formatter(language, { weekday: 'long' }).format(middayOf(day));
}

/** "Mo" / "Mon" — for the heatmap axis, where space is scarce. */
export function formatWeekdayShort(language: Language, day: DateKey): string {
  return formatter(language, { weekday: 'short' }).format(middayOf(day));
}

export function formatNumber(language: Language, value: number, fractionDigits = 0): string {
  const formatted = new Intl.NumberFormat(localeOf(language), {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(value);
  // Some ICU versions group Swiss thousands with a typographic apostrophe
  // (U+2019) and others with a straight one. Normalise, so the same number
  // does not render differently on iOS and on desktop.
  return formatted.replace(/\u2019/g, "'");
}
