import { describe, expect, it } from 'vitest';
import { GYM_TREND } from '../../core/config/constants';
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
 * scored, only tried and too long ago, and nothing to compare yet.
 */

const ago = (days: number) => addDays(TODAY, -days);

const text = (gap: NonNullable<ReturnType<typeof muscleGap>>) =>
  muscleGapText(gap, { t: createTranslator('de'), language: 'de', today: TODAY });

describe('nothing with a value', () => {
  it('says "never" only when no workout was ever logged', () => {
    const gap = muscleGap(overviewFrom([]), null, TODAY);
    expect(gap).toEqual({ kind: 'never' });
    expect(text(gap!)).toEqual({ title: de['gymHub.muscles.none'], hint: de['gymHub.muscles.onceHint'] });
  });

  it('never says it after a Sixpack-Workout, which is a training without a set', () => {
    const overview = overviewFrom([]);
    const gapWith = (state: 'new' | 'untrained', lastTrained: string) => {
      const muscles = overview.status.muscles.map((entry) => (entry.muscle === 'core' ? { ...entry, state, lastTrained } : entry));
      return muscleGap({ ...overview, status: { ...overview.status, muscles } }, null, TODAY);
    };
    const gap = gapWith('new', addDays(TODAY, -1));
    expect(gap).toEqual({ kind: 'tooFewSessions', most: 0 });
    expect(text(gap!)).toEqual({ title: de['muscle.sessions.none'], hint: de['gymHub.muscles.onceHint'] });
    // Once too long ago, it says since when, and still not «never».
    expect(gapWith('untrained', addDays(TODAY, -15))).toEqual({ kind: 'longAgo', lastSession: addDays(TODAY, -15), daysAgo: 15 });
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
  it('waits for an exercise done a second time, however many workouts there were', () => {
    // Push, Pull, Beine: three workouts in the first week, and no exercise
    // twice. «1 Einheit» was false to somebody who had trained three times.
    const split = overviewFrom([
      { date: ago(4), exerciseId: 'ex_bench_press', sets: [[8, 60]] },
      { date: ago(2), exerciseId: 'ex_lat_pulldown', sets: [[8, 50]] },
      { date: TODAY, exerciseId: 'ex_squat', sets: [[8, 80]] },
    ]);
    const gap = muscleGap(split, TODAY, TODAY);
    expect(gap).toEqual({ kind: 'tooFewSessions', most: 1 });
    expect(text(gap!)).toEqual({
      title: 'Noch nichts zu vergleichen',
      hint: 'Sobald du eine Übung zum zweiten Mal machst, siehst du hier, ob du stärker wirst.',
    });
  });

  it('asks for a clear step once an exercise was done twice: one repetition more has no colour yet', () => {
    // One repetition more in one set of three: a record at the closing, and
    // not yet a rise (D259). The words must not promise that it is one.
    const sets = (first: number): [number, number][] => [[first, 40], [10, 40], [10, 40]];
    const overview = overviewFrom([
      { date: ago(7), exerciseId: 'ex_bench_press', sets: sets(10) },
      { date: TODAY, exerciseId: 'ex_bench_press', sets: sets(11) },
    ]);
    const gap = muscleGap(overview, TODAY, TODAY);
    expect(gap).toEqual({ kind: 'tooFewSessions', most: 2 });
    expect(text(gap!)).toEqual({
      title: 'Noch kein klarer Unterschied',
      hint: 'Sobald du in einer Übung deutlich stärker wirst, bekommt der Muskel Farbe.',
    });
  });

  it('counts the sessions of one exercise, never those of a group added up', () => {
    // Two exercises of the chest on three days each are six training days
    // of the chest and still no fourth session of anything.
    const overview = overviewFrom([...weekly('ex_chest_fly', [20, 20, 20]), ...weekly('ex_pec_deck', [40, 40, 40], 1)]);
    expect(muscleGap(overview, TODAY, TODAY)).toEqual({ kind: 'tooFewSessions', most: 3 });
  });

  it('says of someone who only tried it that it is too long ago, and names the last day', () => {
    const overview = overviewFrom(weekly('ex_squat', [100, 100], 40));
    const gap = muscleGap(overview, ago(40), TODAY);
    expect(gap).toEqual({ kind: 'longAgo', lastSession: ago(40), daysAgo: 40 });
    const said = text(gap!);
    expect(said.title).toBe('Seit über 14 Tagen kein Training');
    expect(said.hint).toBe('Letztes Training: Freitag, 30. Oktober, vor 40 Tagen.');
    // Never the first-time text for someone who has logged a workout.
    expect(said.title).not.toBe(de['gymHub.muscles.none']);
  });

  it('has nothing to explain where groups are overdue: their rows say it', () => {
    const overview = overviewFrom(weekly('ex_squat', [100, 100, 100, 105, 105, 105], 40));
    expect(overview.status.rated).toEqual([]);
    expect(muscleGap(overview, ago(40), TODAY)).toBeNull();
  });

  it('reads "too long ago" from the states, so a pause keeps a group trained', () => {
    const logs = weekly('ex_squat', [100, 100], 20);
    expect(muscleGap(overviewFrom(logs), ago(20), TODAY)?.kind).toBe('longAgo');
    // Fourteen of the twenty days a pause: six count, and the group is still «neu».
    const paused = overviewFrom(logs, { pauses: [pause(ago(18), ago(5))] });
    expect(muscleGap(paused, ago(20), TODAY)).toEqual({ kind: 'tooFewSessions', most: 2 });
  });

  it('has nothing to explain once a group states a trend', () => {
    const overview = overviewFrom([...weekly('ex_squat', [100, 100, 105, 105]), ...weekly('ex_bench_press', [60])]);
    expect(overview.status.rated).toEqual(['quadriceps', 'hamstringsGlutes']);
    expect(muscleGap(overview, TODAY, TODAY)).toBeNull();
  });
});

describe('what a group that is new is missing', () => {
  const said = (sessions: number) => sessionsText(sessions, { t: createTranslator('de') });

  it('names its sessions, and when something will be said', () => {
    // «Ab der zweiten Einheit» is the rule's own number.
    expect(GYM_TREND.RISE_FROM_SESSIONS).toBe(2);
    expect(said(0)).toBe('Noch nichts zu vergleichen. Ab der zweiten Einheit siehst du hier, ob du stärker wirst.');
    expect(said(1)).toBe('1 Einheit. Ab der zweiten Einheit siehst du hier, ob du stärker wirst.');
    expect(said(3)).toBe('3 Einheiten. Sobald du deutlich stärker wirst, siehst du es hier.');
  });

  it('says the same in English', () => {
    const en = createTranslator('en');
    expect(sessionsText(1, { t: en })).toBe('1 session. From your second session on, this shows whether you are getting stronger.');
    expect(sessionsText(2, { t: en })).toBe('2 sessions. As soon as you get clearly stronger, it shows here.');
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
