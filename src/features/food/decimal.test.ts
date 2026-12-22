import { expect, it } from 'vitest';
import { numeric, shown } from './decimal';

it('reads both decimal marks and refuses everything else', () => {
  expect(['82,5', '82.5', ' 7 ', ',5', '5,'].map(numeric)).toEqual([82.5, 82.5, 7, 0.5, 5]);
  for (const text of ['', '-1', '1,2,3', '1’000', 'zwei']) expect(numeric(text), text).toBeNaN();
});

it('writes the mark of the language and reads itself back', () => {
  expect([shown(82.5, 'de'), shown(82.5, 'en'), shown(2400, 'de'), shown(0.1 + 0.2, 'de')]).toEqual(['82,5', '82.5', '2400', '0,3']);
  expect(numeric(shown(283.25, 'de'))).toBe(283.25);
});
