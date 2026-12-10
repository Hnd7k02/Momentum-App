import type { Milestone } from '../../core/gym/milestones';
import type { Translator } from '../../i18n';

/**
 * A milestone's mark in words — «100 kg», «10 Wdh.», «1,5× Körpergewicht»,
 * «12 Wochen», and «der erste» for the first muscle-up (K5, mockup 06).
 *
 * One place, read by «Erfolge» and by the workout's closing screen, so a
 * mark is never written two ways.
 */
/** A number of repetitions in words: «1 Wdh.», "1 rep", "3 reps" — a mark, what is missing, a best. */
export function repsText(count: number, t: Translator): string {
  return t(count === 1 ? 'milestones.mark.repOne' : 'milestones.mark.reps', { count });
}

export function milestoneMarkText(
  milestone: Pick<Milestone, 'kind' | 'mark' | 'series'>,
  t: Translator,
  mark: ',' | '.',
): string {
  if (milestone.kind === 'load') return t('milestones.mark.load', { kg: milestone.mark });
  if (milestone.kind === 'relative') {
    // A relative mark is kept in tenths: 10 is the bodyweight once, 15 one and a half times.
    const factor =
      milestone.mark % 10 === 0
        ? String(milestone.mark / 10)
        : `${Math.floor(milestone.mark / 10)}${mark}${milestone.mark % 10}`;
    return t('milestones.mark.relative', { factor });
  }
  if (milestone.kind === 'reps') {
    return milestone.series === 'muscleUp' && milestone.mark === 1
      ? t('milestones.mark.first')
      : repsText(milestone.mark, t);
  }
  return t(milestone.mark === 1 ? 'milestones.mark.weekOne' : 'milestones.mark.weeks', { count: milestone.mark });
}

/** The row a milestone belongs to, in words: the exercise's name, «Streak» or «Volle Wochen». */
export function milestoneSeriesText(
  row: Pick<Milestone, 'kind' | 'exerciseId'>,
  t: Translator,
  nameOf: (exerciseId: string) => string,
): string {
  if (row.kind === 'streak') return t('milestones.series.streak');
  if (row.kind === 'fullWeeks') return t('milestones.series.fullWeeks');
  return nameOf(row.exerciseId ?? '');
}
