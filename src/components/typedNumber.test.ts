import { describe, expect, it } from 'vitest';
import { onlyDigits, onlyNumber } from './typedNumber';

describe('what a field for a number lets through', () => {
  it.each([
    ['82,5', '82,5'],
    ['82.5', '82.5'],
    ['82,,5', '82,5'],
    ['82,.5', '82,5'],
    ['1,2,5', '1,25'],
    ['80 kg', '80'],
    ['-7', '7'],
    [',5', ',5'],
    ['', ''],
  ])('«%s» is «%s»', (typed, read) => {
    expect(onlyNumber(typed)).toBe(read);
  });

  it('digits are digits', () => {
    expect(onlyDigits('1o,2')).toBe('12');
  });
});
