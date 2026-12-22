import { describe, expect, it } from 'vitest';
import { createTranslator } from '../../i18n';
import type { BackupCounts } from '../../core/backup/format';
import { backupContents, backupRange } from './backupWords';

/**
 * What a backup says it holds (WP4 block 6): one workout is one workout,
 * and one day is named once.
 */
describe('the words of a backup', () => {
  const de = createTranslator('de');
  const en = createTranslator('en');

  const holds = (part: Partial<BackupCounts>): BackupCounts => ({ sessions: 0, sets: 0, food: 0, attempts: 0, ...part });

  it('one of a kind is singular, in both languages', () => {
    const one = { sessions: 1, sets: 1, food: 1, attempts: 1 };
    expect(backupContents(de, one)).toEqual(['1 Training', '1 Satz', '1 Eintrag in Food', '1 Versuch in der Hall of Fame']);
    expect(backupContents(en, one)).toEqual(['1 workout', '1 set', '1 entry in Food', '1 attempt in the Hall of Fame']);
  });

  it('several are plural, and what is not in it is not counted out', () => {
    expect(backupContents(de, holds({ sessions: 12, sets: 140 }))).toEqual(['12 Trainings', '140 Sätze']);
    expect(backupContents(en, holds({ sessions: 1, sets: 6, attempts: 2 }))).toEqual(['1 workout', '6 sets', '2 attempts in the Hall of Fame']);
    expect(backupContents(de, holds({ food: 30 }))).toEqual(['30 Einträge in Food']);
    expect(de('backup.exported', { contents: backupContents(de, holds({ food: 30 })).join(', ') })).toBe('Gesichert: 30 Einträge in Food.');
  });

  it('an empty device says so', () => {
    expect(backupContents(de, holds({}))).toEqual(['noch keine Einträge']);
    expect(backupContents(en, holds({}))).toEqual(['no entries yet']);
  });

  it('workouts of one day name the day once', () => {
    expect(backupRange(de, 'de', '2026-11-19', '2026-11-19', '2026-11-19')).toBe('19. November');
    expect(backupRange(en, 'en', '2026-11-19', '2026-11-19', '2026-11-19')).toBe('19 November');
  });

  it('several days are the first to the last, each with its year where it is not the running one (D247)', () => {
    expect(backupRange(de, 'de', '2026-11-02', '2026-11-19', '2026-11-19')).toBe('2. November bis 19. November');
    expect(backupRange(de, 'de', '2026-12-28', '2027-01-05', '2027-01-05')).toBe('28. Dezember 2026 bis 5. Januar');
    expect(backupRange(en, 'en', '2026-11-02', '2026-11-19', '2026-11-19')).toBe('2 November to 19 November');
  });
});
