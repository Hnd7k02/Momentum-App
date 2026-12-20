import { it, expect } from 'vitest';
import { templates, copyName } from './templates';
import { catalogueEntry } from './catalogue';
it('uses exactly six independently selectable sequences with active names in both languages', () => {
  expect(templates.map(([name]) => name)).toEqual(['Push A', 'Push B', 'Pull A', 'Pull B', 'Legs A', 'Legs B']);
  for (const [name, , ids] of templates) {
    expect(new Set(ids).size).toBe(name.startsWith('Legs') ? 5 : 6);
    for (const id of ids) {
      const entry = catalogueEntry(id)!;
      expect(entry.names.de).toBeTruthy();
      expect(entry.names.en).toBeTruthy();
      expect(entry.deprecated).not.toBe(true);
    }
  }
});
it('leaves an existing plan and earlier copies alone', () => {
  expect(copyName('Push A', [], 'Kopie')).toBe('Push A');
  expect(copyName('Push A', [' push a ', 'Push A (Kopie)'], 'Kopie')).toBe('Push A (Kopie 2)');
});
