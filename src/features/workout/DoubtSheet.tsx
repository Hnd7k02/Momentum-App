import type { ExerciseLoadType } from '../../core/model';
import { doubtFactor, type Doubt } from '../../core/gym/plausibility';
import type { WeightUnit } from '../../core/gym/weight';
import { Button, Sheet } from '../../components';
import { useT } from '../../i18n/I18nProvider';
import { NBSP } from '../../i18n/typography';
import { useWeights } from '../../app/useWeights';
import { enteredLoadText, enteredSetText } from '../gym/setText';
import type { RowValues } from './nextSet';

/**
 * «Stimmt das?» — the question before a set far above anything the
 * exercise has seen is stored (K6, O3, contract §5; `11-training-frage`).
 *
 * The set stands as it was typed, with what it is held against: the highest
 * load so far and how many times of it this would be. **Nothing is stored
 * until it is answered** (O3d). «Korrigieren» is the first answer — a slip
 * is the likelier case — and leads back to the row, where the number still
 * stands as it was typed, to be corrected; so does every other way out of
 * the sheet. «… stimmt»
 * stores the set as it stands.
 *
 * Whether a set is asked about is the core's to say
 * (`core/gym/plausibility.ts`); this sheet only says it.
 */

/** A set that waits for its answer. */
export interface Asked {
  /** The row it was typed in: an exercise and the number of its sets. */
  row: string;
  exerciseId: string;
  loadType: ExerciseLoadType;
  unit: WeightUnit;
  values: RowValues;
  doubt: Doubt;
  /** The stored set it would change, where it is a correction of one; absent for a new set. */
  setId?: string;
}

/** «anderthalbmal», «neunmal», «12-mal»: how many times, in words up to ten. */
const TIMES_KEYS = {
  2: 'workout.ask.times.2',
  3: 'workout.ask.times.3',
  4: 'workout.ask.times.4',
  5: 'workout.ask.times.5',
  6: 'workout.ask.times.6',
  7: 'workout.ask.times.7',
  8: 'workout.ask.times.8',
  9: 'workout.ask.times.9',
  10: 'workout.ask.times.10',
} as const;

export function DoubtSheet({
  asked,
  onCorrect,
  onKeep,
}: {
  asked: Asked | null;
  /** Back to the row: nothing is stored. */
  onCorrect(): void;
  /** The set is right: store it. */
  onKeep(): void;
}) {
  const t = useT();
  const weights = useWeights();
  const words = { t, weights };

  let figure = '';
  let sentence = '';
  let keep = '';
  if (asked) {
    const { doubt, loadType, unit, values } = asked;
    figure = enteredSetText({ loadType, ...values, unit }, words);
    const factor = doubtFactor(doubt);
    const times =
      factor === null
        ? ''
        : factor.times === 1.5
          ? t('workout.ask.times.half')
          : factor.times in TIMES_KEYS
            ? t(TIMES_KEYS[factor.times as keyof typeof TIMES_KEYS])
            : t('workout.ask.times.many', { count: factor.times });
    if (doubt.about === 'seconds') {
      sentence = t(factor?.more === false ? 'workout.ask.seconds.exact' : 'workout.ask.seconds', {
        longest: doubt.longestSeconds,
        times,
      });
      keep = t('workout.ask.keepSeconds', { seconds: doubt.seconds });
    } else {
      const typed = `${enteredLoadText({ loadType, weightGrams: values.weightGrams, unit }, weights)}${NBSP}${weights.label(unit)}`;
      keep = t('workout.ask.keep', { load: typed });
      if (doubt.highestGrams === null) {
        sentence = t('workout.ask.first', { load: `${weights.format(doubt.grams, unit)}${NBSP}${weights.label(unit)}` });
      } else {
        const highest = `${weights.format(doubt.highestGrams, unit)}${NBSP}${weights.label(unit)}`;
        const key =
          loadType === 'external'
            ? factor?.more === false
              ? 'workout.ask.load.exact'
              : 'workout.ask.load'
            : factor?.more === false
              ? 'workout.ask.body.exact'
              : 'workout.ask.body';
        sentence = t(key, { highest, times });
      }
    }
  }

  return (
    <Sheet
      open={asked !== null}
      title={t('workout.ask.title')}
      onClose={onCorrect}
      footer={
        <>
          <Button variant="primary" block onClick={onCorrect}>
            {t('workout.ask.correct')}
          </Button>
          <Button variant="secondary" block onClick={onKeep}>
            {keep}
          </Button>
        </>
      }
    >
      <p className="workout-ask__figure">{figure}</p>
      <p className="workout-ask__text">{sentence}</p>
    </Sheet>
  );
}
