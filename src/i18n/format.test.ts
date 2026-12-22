import { describe, expect, it } from 'vitest';
import { formatDayAndMonth, formatMonth, formatNumber, formatShortDate, formatTimeOfDay, formatWeekday, formatWeekdayDate } from './format';
import { translate } from './index';

describe('numbers', () => {
  it('groups German thousands the Swiss way', () => {
    expect(formatNumber('de', 4820)).toBe('4\u2019820');
    expect(formatNumber('de', 1234567)).toBe('1\u2019234\u2019567');
    expect(formatNumber('de', 820)).toBe('820');
  });

  it('groups English thousands with commas', () => {
    expect(formatNumber('en', 4820)).toBe('4,820');
  });
});

describe('dates', () => {
  it('formats German dates in Hochdeutsch', () => {
    expect(formatDayAndMonth('de', '2025-03-31')).toBe('31. März');
    expect(formatWeekday('de', '2025-03-31')).toBe('Montag');
  });

  it('formats English dates', () => {
    expect(formatDayAndMonth('en', '2025-03-31')).toBe('31 March');
    expect(formatWeekday('en', '2025-03-31')).toBe('Monday');
  });

  it('says a month in one word, and its year only where it is another', () => {
    expect(formatMonth('de', '2026-09-19', '2026-12-21')).toBe('September');
    expect(formatMonth('en', '2026-03-14', '2026-12-21')).toBe('March');
    expect(formatMonth('de', '2025-11-02', '2026-12-21')).toBe('November 2025');
  });

  it('says the time of day on the clock of the device, in 24 hours in both languages (D250)', () => {
    const moment = new Date(2026, 11, 10, 17, 5).toISOString();
    expect(formatTimeOfDay('de', moment)).toBe('17:05');
    expect(formatTimeOfDay('en', moment)).toBe('17:05');
    expect(formatTimeOfDay('de', new Date(2026, 11, 10, 9, 0).toISOString())).toBe('09:00');
  });
});

describe('string layer', () => {
  it('speaks both languages from one set of keys', () => {
    expect(translate('de', 'home.start')).toBe('Training starten');
    expect(translate('en', 'home.start')).not.toBe('Training starten');
  });
});

/**
 * A day of another year than the running one carries its year (question
 * 51, D247) — wherever the caller says which day today is. Without it a
 * day reads as before: the caller knows the day is near.
 */
describe('a day of another year', () => {
  const TODAY = '2027-01-12';

  it('is said with its year, in each of the three forms and in both languages', () => {
    expect(formatDayAndMonth('de', '2026-12-28', TODAY)).toBe('28. Dezember 2026');
    expect(formatDayAndMonth('en', '2026-12-28', TODAY)).toBe('28 December 2026');
    expect(formatShortDate('de', '2026-11-12', TODAY)).toBe('12. Nov. 2026');
    expect(formatShortDate('en', '2026-11-12', TODAY)).toBe('12 Nov 2026');
    expect(formatWeekdayDate('de', '2026-12-28', TODAY)).toBe('Montag, 28. Dezember 2026');
    // The comma after the weekday is the locale's, and differs between its versions.
    expect(formatWeekdayDate('en', '2026-12-28', TODAY)).toMatch(/^Monday,? 28 December 2026$/);
  });

  it('carries none in the running year', () => {
    expect(formatDayAndMonth('de', '2027-01-03', TODAY)).toBe('3. Januar');
    expect(formatShortDate('de', '2027-01-03', TODAY)).toBe('3. Jan.');
    expect(formatWeekdayDate('de', '2027-01-03', TODAY)).toBe('Sonntag, 3. Januar');
  });

  it('carries one for a day ahead in another year too: the year is the difference, not the direction', () => {
    expect(formatDayAndMonth('de', '2027-01-03', '2026-12-30')).toBe('3. Januar 2027');
  });

  it('carries none where the caller names no today: a day that is always near', () => {
    expect(formatDayAndMonth('de', '2026-12-28')).toBe('28. Dezember');
    expect(formatShortDate('de', '2026-12-28')).toBe('28. Dez.');
    expect(formatWeekdayDate('de', '2026-12-28')).toBe('Montag, 28. Dezember');
  });
});
