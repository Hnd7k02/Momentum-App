import { expect, it } from 'vitest';
import { numeric, shown } from './decimal';

it('reads a comma and a point, and never turns an empty or broken field into a zero', () => {
  expect(numeric('82,5')).toBe(82.5);
  expect(numeric(' 82.5 ')).toBe(82.5);
  expect(numeric('120,')).toBe(120);
  expect(numeric(',5')).toBe(0.5);
  expect(numeric('0')).toBe(0);
  for (const text of ['', ' ', '1,2,3', '-5', '5 g', '1e3', '.']) expect(numeric(text)).toBeNaN();
});

it('shows the decimal mark of the language, two places at most, and reads back', () => {
  expect(shown(1.5, 'de')).toBe('1,5');
  expect(shown(1.5, 'en')).toBe('1.5');
  expect(shown(120, 'de')).toBe('120');
  expect(shown(0, 'de')).toBe('0');
  expect(shown(0.30000001192092896, 'de')).toBe('0,3');
  expect(shown(133.33333, 'de')).toBe('133,33');
  expect(shown(1e7, 'de')).toBe('10000000');
  expect(shown(undefined, 'de')).toBe('');
  expect(shown(NaN, 'en')).toBe('');
  for (const value of [0.05, 7, 72.35, 1640]) expect(numeric(shown(value, 'de'))).toBe(value);
});
