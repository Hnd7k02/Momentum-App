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

/**
 * **A day of another year than the running one is said with its year**
 * (question 51, D247). A caller that shows a day which can lie further back
 * than the last seven — a record, a milestone, the first day of a pause, a
 * weight entry, a session of an exercise — passes `today`, and the day
 * carries its year where the two years differ. A day that is always near
 * (the last seven days, a workout's own day) is passed without, and never
 * carries one.
 */
const withYear = (day: DateKey, today: DateKey | undefined): Intl.DateTimeFormatOptions =>
  today !== undefined && day.slice(0, 4) !== today.slice(0, 4) ? { year: 'numeric' } : {};

/** "31. März" / "31 March" — "31. März 2025" seen from another year. */
export function formatDayAndMonth(language: Language, day: DateKey, today?: DateKey): string {
  return formatter(language, { day: 'numeric', month: 'long', ...withYear(day, today) }).format(middayOf(day));
}

/** "Montag, 30. November" / "Monday 30 November" — a day said in full; with its year seen from another one. */
export function formatWeekdayDate(language: Language, day: DateKey, today?: DateKey): string {
  return formatter(language, { weekday: 'long', day: 'numeric', month: 'long', ...withYear(day, today) }).format(middayOf(day));
}

/** "12. Nov." / "12 Nov" — a day in a row or on a tile; "12. Nov. 2025" seen from another year. */
export function formatShortDate(language: Language, day: DateKey, today?: DateKey): string {
  return formatter(language, { day: 'numeric', month: 'short', ...withYear(day, today) }).format(middayOf(day));
}

/** "September" — "September 2025" seen from another year. */
export function formatMonth(language: Language, day: DateKey, today?: DateKey): string {
  return formatter(language, { month: 'long', ...withYear(day, today) }).format(middayOf(day));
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
  // (U+2019) and others with a straight one. Normalise to the typographic
  // one, as Food writes its figures: the same number renders alike on iOS
  // and on desktop, and in both halves of the app.
  return formatted.replace(/'/g, '\u2019');
}

/**
 * "17:05" — the time of day a moment fell on, on this device's clock: when
 * a workout began, where two of one name on one day are told apart (D250).
 */
export function formatTimeOfDay(language: Language, iso: string): string {
  return formatter(language, { hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
}
