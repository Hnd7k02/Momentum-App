import { describe, expect, it } from 'vitest';
import { addDays } from '../../core/dates';
import { createTranslator } from '../../i18n';
import { de } from '../../i18n/de';
import { TODAY, overviewFrom, weekly, pause } from './fixtures/overview';
import { muscleGap, muscleGapText, sessionsText } from './muscleGap';
import { latestSessionDay } from './useGymHistory';

/**
 * Why Muskelgruppen has no trend to show (block 2a).
 *
 * A state is today's reading of the whole history (K3), so no absence
 * depends on a range any more. These hold the four that remain apart, and
 * that each says what is missing: never trained, nothing that can be
 * scored, everything too long ago, and too few sessions for a trend.
 */

const ago = (days: number) => addDays(TODAY, -days);

const text = (gap: NonNullable<ReturnType<typeof muscleGap>>) =>
  muscleGapText(gap, { t: createTranslator('de'), language: 'de', today: TODAY });

describe('nothing with a value', () => {
  it('says "never" only when no workout was ever logged', () => {
    const gap = muscleGap(overviewFrom([]), null, TODAY);
    expect(gap).toEqual({ kind: 'never' });
    expect(text(gap!)).toEqual({ title: de['gymHub.muscles.none'], hint: de['gymHub.muscles.noneHint'] });
  });

  it('says that nothing can be scored when a workout exists but no set counts', () => {
    const overview = overviewFrom([{ date: ago(1), exerciseId: 'ex_squat', sets: [[0, 100]] }]);
    const gap = muscleGap(overview, ago(1), TODAY);
    expect(gap).toEqual({ kind: 'unscored', bodyweightMissing: false });
    expect(text(gap!)).toEqual({ title: de['gymHub.muscles.unscored'], hint: de['gymHub.muscles.unscoredHint'] });
    // Never the first-time text for someone who has logged a workout.
    expect(text(gap!).title).not.toBe(de['gymHub.muscles.none']);
  });

  it('names the missing bodyweight when that is what keeps the sets from counting', () => {
    const gap = muscleGap(overviewFrom([], { awaitingBodyweight: ['ex_pull_up'] }), ago(1), TODAY);
    expect(gap).toEqual({ kind: 'unscored', bodyweightMissing: true });
    expect(text(gap!).hint).toBe(de['gym.bodyweight.needed']);
  });

  it('says so when the sets are warm-up sets and nothing else (D151)', () => {
    const overview = overviewFrom([{ date: ago(1), exerciseId: 'ex_squat', sets: [[5, 60, true]] }]);
    expect(overview.warmUpOnly).toEqual(['ex_squat']);
    const gap = muscleGap(overview, ago(1), TODAY);
    expect(gap).toEqual({ kind: 'unscored', bodyweightMissing: false, warmUpOnly: true });
    expect(text(gap!).hint).toBe(de['gymHub.muscles.warmUpOnlyHint']);
  });
});

describe('trained, and no trend', () => {
  it('explains too few sessions: the most any one exercise has, and from when a trend appears', () => {
    const overview = overviewFrom([...weekly('ex_squat', [100, 100, 100]), ...weekly('ex_bench_press', [60])]);
    const gap = muscleGap(overview, TODAY, TODAY);
    expect(gap).toEqual({ kind: 'tooFewSessions', most: 3 });
    expect(text(gap!)).toEqual({
      title: 'Noch kein Trend',
      hint: '3 Einheiten. Für einen Trend braucht es mindestens vier Einheiten einer Übung.',
    });
  });

  it('counts the sessions of one exercise, never those of a group added up', () => {
    // Two exercises of the chest on three days each are six training days
    // of the chest and still no fourth session of anything.
    const overview = overviewFrom([...weekly('ex_chest_fly', [20, 20, 20]), ...weekly('ex_pec_deck', [40, 40, 40], 1)]);
    expect(muscleGap(overview, TODAY, TODAY)).toEqual({ kind: 'tooFewSessions', most: 3 });
  });

  it('says that everything is too long ago when every group has gone untrained, and names the last day', () => {
    const overview = overviewFrom(weekly('ex_squat', [100, 100, 100, 105, 105, 105], 40));
    const gap = muscleGap(overview, ago(40), TODAY);
    expect(gap).toEqual({ kind: 'longAgo', lastSession: ago(40), daysAgo: 40 });
    const said = text(gap!);
    expect(said.title).toBe('Seit über 21 Tagen kein Training');
    expect(said.hint).toContain('Freitag, 30. Oktober');
    expect(said.hint).toContain('40');
    // Never the first-time text for someone with months of workouts.
    expect(said.hint).not.toBe(de['gymHub.muscles.noneHint']);
    expect(said.title).not.toBe(de['gymHub.muscles.none']);
  });

  it('reads "too long ago" from the states, so a pause keeps a group trained', () => {
    const logs = weekly('ex_squat', [100, 100, 100, 105, 105, 105], 30);
    expect(muscleGap(overviewFrom(logs), ago(30), TODAY)?.kind).toBe('longAgo');
    // Fourteen of the thirty days a pause: sixteen count, and the group still states its trend.
    const paused = overviewFrom(logs, { pauses: [pause(ago(20), ago(7))] });
    expect(muscleGap(paused, ago(30), TODAY)).toBeNull();
  });

  it('has nothing to explain once a group states a trend', () => {
    const overview = overviewFrom([...weekly('ex_squat', [100, 100, 105, 105]), ...weekly('ex_bench_press', [60])]);
    expect(overview.status.rated).toEqual(['quadriceps', 'hamstringsGlutes']);
    expect(muscleGap(overview, TODAY, TODAY)).toBeNull();
  });
});

describe('what a group that is new is missing', () => {
  const said = (sessions: number) => sessionsText(sessions, { t: createTranslator('de') });

  it('names its sessions and from when a trend appears', () => {
    expect(said(1)).toBe('1 Einheit. Für einen Trend braucht es mindestens vier Einheiten einer Übung.');
    expect(said(3)).toBe('3 Einheiten. Für einen Trend braucht es mindestens vier Einheiten einer Übung.');
  });

  it('says the same in English', () => {
    const en = createTranslator('en');
    expect(sessionsText(2, { t: en })).toBe('2 sessions. A trend needs at least four sessions of one exercise.');
    expect(sessionsText(1, { t: en })).toBe('1 session. A trend needs at least four sessions of one exercise.');
  });
});

describe('the latest session is the latest day', () => {
  it('takes the newest date, whatever order the sessions were entered in', () => {
    // Yesterday's session entered after today's: stored last, not latest.
    expect(latestSessionDay([{ date: TODAY }, { date: ago(1) }], TODAY)).toBe(TODAY);
    expect(latestSessionDay([{ date: '2026-10-02' }, { date: '2026-09-28' }, { date: '2026-09-30' }], TODAY)).toBe('2026-10-02');
  });

  it('is null before the first session, and ignores a day after today', () => {
    expect(latestSessionDay([], TODAY)).toBeNull();
    expect(latestSessionDay([{ date: addDays(TODAY, 1) }], TODAY)).toBeNull();
    expect(latestSessionDay([{ date: addDays(TODAY, 1) }, { date: '2026-10-02' }], TODAY)).toBe('2026-10-02');
  });
});
