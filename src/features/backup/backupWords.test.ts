import { describe, expect, it } from 'vitest';
import { createTranslator } from '../../i18n';
import { backupCounts, backupRange } from './backupWords';

/**
 * What a backup says it holds (WP4 block 6): one workout is one workout,
 * and one day is named once.
 */
describe('the words of a backup', () => {
  const de = createTranslator('de');
  const en = createTranslator('en');

  it('one workout and one set are singular, in both languages', () => {
    expect(de('backup.confirmDetail', backupCounts(de, { sessions: 1, sets: 1 }))).toBe('1 Training · 1 Satz');
    expect(en('backup.confirmDetail', backupCounts(en, { sessions: 1, sets: 1 }))).toBe('1 workout · 1 set');
    expect(de('backup.exported', backupCounts(de, { sessions: 1, sets: 6 }))).toBe('Gesichert: 1 Training, 6 Sätze.');
    expect(en('backup.exported', backupCounts(en, { sessions: 1, sets: 6 }))).toBe('Saved: 1 workout, 6 sets.');
  });

  it('none and several are plural', () => {
    expect(de('backup.confirmDetail', backupCounts(de, { sessions: 0, sets: 0 }))).toBe('0 Trainings · 0 Sätze');
    expect(de('backup.confirmDetail', backupCounts(de, { sessions: 12, sets: 140 }))).toBe('12 Trainings · 140 Sätze');
    expect(en('backup.exported', backupCounts(en, { sessions: 12, sets: 140 }))).toBe('Saved: 12 workouts, 140 sets.');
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
