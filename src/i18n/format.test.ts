import { describe, expect, it } from 'vitest';
import { formatDayAndMonth, formatNumber, formatWeekday } from './format';
import { translate } from './index';

describe('numbers', () => {
  it('groups German thousands the Swiss way', () => {
    expect(formatNumber('de', 4820)).toBe("4'820");
    expect(formatNumber('de', 1234567)).toBe("1'234'567");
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
});

describe('string layer', () => {
  it('speaks both languages from one set of keys', () => {
    expect(translate('de', 'home.start')).toBe('Training starten');
    expect(translate('en', 'home.start')).not.toBe('Training starten');
  });
});
