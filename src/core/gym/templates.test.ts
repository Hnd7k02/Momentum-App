import { describe, expect, it } from 'vitest';
import { templateGroups, copyName, planOfTemplate } from './templates';
import { catalogueEntry } from './catalogue';

const all = templateGroups.flatMap((group) => [...group.templates]);
/** The groups an exercise trains primarily, as its catalogue entry says. */
const primary = (id: string) => catalogueEntry(id)!.primary as readonly string[];
const LOWER = ['quadriceps', 'hamstringsGlutes', 'calves'];

describe('the templates', () => {
  it('are eleven in three splits, the owner’s six first', () => {
    expect(templateGroups.map(({ title, templates }) => [title, templates.map(({ names }) => names.de)])).toEqual([
      ['splitPushPullLegs', ['Push A', 'Push B', 'Pull A', 'Pull B', 'Beine A', 'Beine B']],
      ['splitUpperLower', ['Oberkörper', 'Unterkörper']],
      ['splitFullBody', ['Ganzkörper A', 'Ganzkörper B', 'Ganzkörper zu Hause']],
    ]);
    expect(all.map(({ names }) => names.en)).toEqual([
      'Push A', 'Push B', 'Pull A', 'Pull B', 'Legs A', 'Legs B', 'Upper body', 'Lower body', 'Full body A', 'Full body B', 'Full body at home',
    ]);
  });

  it('hold five to seven exercises, each once, that the catalogue still offers in both languages', () => {
    for (const { names, exercises } of all) {
      expect(exercises.length, names.de).toBeGreaterThanOrEqual(5);
      expect(exercises.length, names.de).toBeLessThanOrEqual(7);
      expect(new Set(exercises).size, names.de).toBe(exercises.length);
      for (const id of exercises) {
        const entry = catalogueEntry(id);
        expect(entry, id).toBeDefined();
        expect(entry!.deprecated, id).not.toBe(true);
        expect(entry!.names.de, id).toBeTruthy();
        expect(entry!.names.en, id).toBeTruthy();
      }
    }
  });

  it('train what their names say: the upper body, the lower body, and all of it', () => {
    const groups = (de: string) => new Set(all.find(({ names }) => names.de === de)!.exercises.flatMap((id) => [...primary(id)]));
    expect([...groups('Oberkörper')].filter((group) => LOWER.includes(group))).toEqual([]);
    for (const group of LOWER) expect(groups('Unterkörper'), group).toContain(group);
    expect([...groups('Unterkörper')].filter((group) => !LOWER.includes(group))).toEqual(['core']);
    for (const name of ['Ganzkörper A', 'Ganzkörper B', 'Ganzkörper zu Hause']) {
      for (const group of ['chest', 'back', 'shoulders', 'quadriceps', 'hamstringsGlutes', 'core']) {
        expect(groups(name), `${name} ${group}`).toContain(group);
      }
    }
  });
});

describe('a plan that carries a template’s name already', () => {
  const legs = all.find(({ names }) => names.de === 'Beine A')!;

  it('is found in either language, whatever its letters', () => {
    expect(planOfTemplate(legs, [{ name: 'Push A' }, { name: ' beine a ' }])).toEqual({ name: ' beine a ' });
    // Taken over before the template had a German name; it keeps its own.
    expect(planOfTemplate(legs, [{ name: 'Legs A' }])).toEqual({ name: 'Legs A' });
    expect(planOfTemplate(legs, [{ name: 'Legs' }, { name: 'Beine B' }])).toBeUndefined();
  });

  it('and earlier copies are left alone', () => {
    expect(copyName('Push A', [], 'Kopie')).toBe('Push A');
    expect(copyName('Push A', [' push a ', 'Push A (Kopie)'], 'Kopie')).toBe('Push A (Kopie 2)');
  });
});
