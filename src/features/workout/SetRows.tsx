import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import type { ExerciseLoadType, GymSetRecord } from '../../core/model';
import type { WeightUnit } from '../../core/gym/weight';
import { CheckIcon } from '../../components/Icons';
import { useT } from '../../i18n/I18nProvider';
import { useWeights } from '../../app/useWeights';
import { loadSign } from '../gym/setText';

/**
 * The rows of an exercise in the workout (block 3a, contract §10): a set
 * that is done, and the one row a set is confirmed in.
 *
 * Both write a set as it is spoken — the load first, «80 kg × 8 Wdh.»
 * (question 20) — and both are typed into where a value stands: a tap on a
 * number opens its keypad. What differs is what a tap on the right does. On
 * the open row it **confirms** the set as it stands, prefilled or typed —
 * the one tap of K6. On a done row it takes the set away again, and the
 * screen offers to put it back.
 *
 * The three kinds of exercise (K8): a weight, «80 kg × 8 Wdh.»; the body
 * with what is added to it, the addition always with its sign,
 * «+5 kg × 5 Wdh.» — an assisted exercise with the machine's help as a
 * minus; and a hold, «60 Sekunden», which has no weight and no unit.
 */

const LOAD_KIND_KEYS = {
  external: 'gym.load.external',
  bodyweight: 'gym.load.bodyweight',
  assisted: 'gym.load.assisted',
  timed: 'gym.load.timed',
} as const satisfies Record<ExerciseLoadType, string>;

const onlyDigits = (text: string): string => text.replace(/[^0-9]/g, '');
const onlyNumber = (text: string): string => text.replace(/[^0-9.,]/g, '');

/**
 * One number of a row with its unit, typed into where it stands.
 *
 * **The field is the whole cell** — the number and the unit after it — so
 * a single digit is a target of 44px to a finger and «80 kg × 8 Wdh.»
 * still reads as one line of text. The cell is sized by a copy of what
 * stands in it: the number, unseen, and the unit; the field lies over
 * both and shows the number where the copy has it. Taking the focus
 * selects the number: it is replaced by what is typed, as a keypad on a
 * prefilled field should. A field with nothing in it shows an empty box.
 */
function ValueField({
  value,
  label,
  unit,
  decimal = false,
  disabled = false,
  onFocus,
  onChange,
  onBlur,
}: {
  value: string;
  label: string;
  /** What stands after the number: «kg», «Wdh.», «Sekunden». */
  unit: string;
  /** A weight: a decimal keypad, and a mark is let through. */
  decimal?: boolean;
  disabled?: boolean;
  onFocus?(): void;
  onChange(text: string): void;
  onBlur?(): void;
}) {
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') event.currentTarget.blur();
  };
  return (
    <span className="workout-set__cell">
      <input
        className="workout-set__value"
        value={value}
        aria-label={label}
        inputMode={decimal ? 'decimal' : 'numeric'}
        enterKeyHint="done"
        autoComplete="off"
        disabled={disabled}
        onFocus={(event) => {
          onFocus?.();
          event.currentTarget.select();
        }}
        onChange={(event) => onChange(decimal ? onlyNumber(event.target.value) : onlyDigits(event.target.value))}
        onBlur={onBlur}
        onKeyDown={onKeyDown}
      />
      <span className="workout-set__copy" aria-hidden="true">
        <span className="workout-set__space" data-empty={value === '' ? '' : undefined}>
          {value === '' ? '00' : value}
        </span>
        <span className="workout-set__unit">{unit}</span>
      </span>
    </span>
  );
}

/** What stands between the number and the button of a row: the set, in the three kinds. */
function RowFields({
  loadType,
  long,
  load,
  reps,
  seconds,
}: {
  loadType: ExerciseLoadType;
  /** A long weight: on a narrow phone the row's numbers take the row step. */
  long: boolean;
  load: ReactNode;
  reps: ReactNode;
  seconds: ReactNode;
}) {
  if (loadType === 'timed') return <span className="workout-set__fields">{seconds}</span>;
  const sign = loadSign(loadType);
  return (
    <span className="workout-set__fields" data-long={long ? '' : undefined}>
      {sign ? (
        <span className="workout-set__sign" aria-hidden="true">
          {sign}
        </span>
      ) : null}
      {load}
      <span className="workout-set__times" aria-hidden="true">
        ×
      </span>
      {reps}
    </span>
  );
}

/** Whether a weight's text is long enough to need the row step on a narrow phone. */
const isLong = (text: string): boolean => text.length >= 5;

/**
 * A set that is done.
 *
 * Its values are corrected where they stand and saved when the field is
 * left — only what changed, and never an emptied field as a zero (D130).
 * The set's number marks it as a warm-up (D151, contract §10): marked, it
 * shows «A», and says «Aufwärmsatz» to whoever cannot see it.
 */
export function DoneSetRow({
  set,
  number,
  exerciseName,
  loadType,
  unit,
  editable,
  onChange,
  onToggleWarmUp,
  onRemove,
}: {
  set: GymSetRecord;
  number: number;
  exerciseName: string;
  loadType: ExerciseLoadType;
  /** The unit the set was typed in. */
  unit: WeightUnit;
  editable: boolean;
  onChange(patch: { reps?: number; weightGrams?: number; seconds?: number }): void;
  onToggleWarmUp(): void;
  onRemove(): void;
}) {
  const t = useT();
  const weights = useWeights();
  const loadOf = (grams: number): string => weights.format(grams, unit);
  const [reps, setReps] = useState(String(set.reps));
  const [load, setLoad] = useState(loadOf(set.weightGrams));
  const [seconds, setSeconds] = useState(String(set.seconds ?? ''));
  const editing = useRef({ reps: false, load: false, seconds: false });
  /*
   * What each field last stored or sent, as text. A blur writes when the
   * text differs from this — not from the props, which lag behind a write
   * still in the queue: typing 10, leaving, and typing the stored 8 back
   * before the 10 had come back would otherwise compare 8 with 8, write
   * nothing, and let the 10 land.
   */
  const sent = useRef({ reps: String(set.reps), load: loadOf(set.weightGrams), seconds: String(set.seconds ?? '') });

  /*
   * A reload after a write brings the stored values back, and each field
   * follows its own value — never the other's, and never while it is being
   * typed into (WP3, Stage 2).
   */
  useEffect(() => {
    sent.current.reps = String(set.reps);
    if (!editing.current.reps) setReps(String(set.reps));
  }, [set.id, set.reps]);
  useEffect(() => {
    const text = weights.format(set.weightGrams, unit);
    sent.current.load = text;
    if (!editing.current.load) setLoad(text);
  }, [set.id, set.weightGrams, unit, weights]);
  useEffect(() => {
    const text = String(set.seconds ?? '');
    sent.current.seconds = text;
    if (!editing.current.seconds) setSeconds(text);
  }, [set.id, set.seconds]);

  const warmUp = set.warmUp === true;
  const names = { exercise: exerciseName, number };

  const wholeBlur = (field: 'reps' | 'seconds', text: string, put: (text: string) => void) => {
    editing.current[field] = false;
    // Only what was changed is written: leaving a field untouched is not an
    // edit, and neither is leaving it empty — that is retyping abandoned,
    // not zero. A hold of no seconds is no hold.
    const value = text === '' ? null : Number(text);
    if (value === null || value === Number(sent.current[field]) || (field === 'seconds' && value < 1)) {
      put(sent.current[field]);
      return;
    }
    sent.current[field] = String(value);
    put(String(value));
    onChange(field === 'reps' ? { reps: value } : { seconds: value });
  };

  return (
    <div className="workout-set workout-set--done" data-warm-up={warmUp ? '' : undefined}>
      <button
        type="button"
        className="workout-set__number workout-set__mark"
        aria-pressed={warmUp}
        aria-label={t('gym.warmUp.for', names)}
        disabled={!editable}
        onClick={onToggleWarmUp}
      >
        <span className="workout-set__numberText">{warmUp ? t('workout.warmUp.mark') : number}</span>
      </button>

      <RowFields
        loadType={loadType}
        long={isLong(load)}
        load={
          <ValueField
            value={load}
            decimal
            unit={weights.label(unit)}
            label={t('workout.field.load', { kind: t(LOAD_KIND_KEYS[loadType]), unitName: t(`unit.${unit}.name`), ...names })}
            disabled={!editable}
            onFocus={() => {
              editing.current.load = true;
            }}
            onChange={setLoad}
            onBlur={() => {
              editing.current.load = false;
              // Only a changed weight is written (D130): in pounds the text
              // is rounded, so parsing an untouched field again would move
              // the stored grams. "Changed" is the value, not the text:
              // 132,28 is 132.28. An emptied field is retyping abandoned —
              // only on a bodyweight exercise is it nothing added.
              const grams = weights.parse(load, unit);
              const next = grams ?? (loadType === 'bodyweight' && load.trim() === '' ? 0 : null);
              if (next === null || next === weights.parse(sent.current.load, unit)) {
                setLoad(sent.current.load);
                return;
              }
              sent.current.load = weights.format(next, unit);
              setLoad(sent.current.load);
              onChange({ weightGrams: next });
            }}
          />
        }
        reps={
          <ValueField
            value={reps}
            unit={t('gym.reps')}
            label={t('gym.repsFor', names)}
            disabled={!editable}
            onFocus={() => {
              editing.current.reps = true;
            }}
            onChange={setReps}
            onBlur={() => wholeBlur('reps', reps, setReps)}
          />
        }
        seconds={
          <ValueField
            value={seconds}
            unit={t('workout.seconds')}
            label={t('workout.field.seconds', names)}
            disabled={!editable}
            onFocus={() => {
              editing.current.seconds = true;
            }}
            onChange={setSeconds}
            onBlur={() => wholeBlur('seconds', seconds, setSeconds)}
          />
        }
      />

      {/* Done, and a tap takes it away again — the screen offers to put it
          back. Its own box is the 44px target; the 40px circle is drawn in it. */}
      <button
        type="button"
        className="workout-set__check"
        aria-label={t('gym.removeSet', names)}
        disabled={!editable}
        onClick={onRemove}
      >
        <span className="workout-set__checkMark">
          <CheckIcon size={18} />
        </span>
      </button>
    </div>
  );
}

/**
 * The row a set is confirmed in. It is no set: what stands in it is on the
 * screen and nowhere else until its button is tapped (D128). A field with
 * nothing in it is an empty box, never a nought — «+0 kg» is a set.
 *
 * The button is never switched off. A row with something missing says what
 * — the screen prints the sentence — and writes nothing.
 */
export function OpenSetRow({
  number,
  exerciseName,
  loadType,
  unit,
  load,
  reps,
  seconds,
  onType,
  onConfirm,
}: {
  number: number;
  exerciseName: string;
  loadType: ExerciseLoadType;
  unit: WeightUnit;
  /** What stands in the fields: what was typed, or what the row started from. */
  load: string;
  reps: string;
  seconds: string;
  onType(field: 'load' | 'reps' | 'seconds', text: string): void;
  onConfirm(): void;
}) {
  const t = useT();
  const weights = useWeights();
  const names = { exercise: exerciseName, number };
  return (
    <div className="workout-set workout-set--open">
      <span className="workout-set__number" aria-hidden="true">
        <span className="workout-set__numberText">{number}</span>
      </span>

      <RowFields
        loadType={loadType}
        long={isLong(load)}
        load={
          <ValueField
            value={load}
            decimal
            unit={weights.label(unit)}
            label={t('workout.field.load', { kind: t(LOAD_KIND_KEYS[loadType]), unitName: t(`unit.${unit}.name`), ...names })}
            onChange={(text) => onType('load', text)}
          />
        }
        reps={
          <ValueField value={reps} unit={t('gym.reps')} label={t('gym.repsFor', names)} onChange={(text) => onType('reps', text)} />
        }
        seconds={
          <ValueField
            value={seconds}
            unit={t('workout.seconds')}
            label={t('workout.field.seconds', names)}
            onChange={(text) => onType('seconds', text)}
          />
        }
      />

      <button type="button" className="workout-set__confirm" aria-label={t('workout.confirm', names)} onClick={onConfirm}>
        <CheckIcon size={20} />
      </button>
    </div>
  );
}
