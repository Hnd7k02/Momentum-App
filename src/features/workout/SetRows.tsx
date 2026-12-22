import { useEffect, useRef, useState, type FocusEvent, type KeyboardEvent, type ReactNode } from 'react';
import type { ExerciseLoadType, GymSetRecord } from '../../core/model';
import type { MarkBy, SetMark } from '../../core/gym/marks';
import type { WeightUnit } from '../../core/gym/weight';
import { CheckIcon } from '../../components/Icons';
import { pressOrigin } from '../../components/pressOrigin';
import { onlyDigits, onlyNumber } from '../../components/typedNumber';
import { useT } from '../../i18n/I18nProvider';
import { useWeights } from '../../app/useWeights';
import { loadSign } from '../gym/setText';
import type { RowProblem } from './nextSet';

/**
 * The rows of an exercise in the workout (block 3a, contract §10): a set
 * that is done, and the one row a set is confirmed in.
 *
 * Both write a set as it is spoken — the load first, «80 kg × 8 Wdh.»
 * (question 20) — and both are typed into where a value stands: a tap on a
 * number opens its keypad, with the caret after the number (D251). What
 * differs is what a tap on the right does. On the open row it **confirms**
 * the set as it was typed — its fields start empty, with last time in grey
 * (D251). On a done row it takes the set away again, and the screen offers
 * to put it back.
 *
 * The three kinds of exercise (K8): a weight, «80 kg × 8 Wdh.»; the body
 * with what is added to it, the addition always with its sign,
 * «+5 kg × 5 Wdh.» — an assisted exercise with the machine's help as a
 * minus; and a hold, «60 Sekunden», which has no weight and no unit.
 */

const LOAD_KIND_KEYS = {
  external: 'workout.field.kind.external',
  bodyweight: 'workout.field.kind.bodyweight',
  assisted: 'workout.field.kind.assisted',
  timed: 'workout.field.kind.timed',
} as const satisfies Record<ExerciseLoadType, string>;


/** The events that end a tap; the one after a focus is the end of the tap that gave it. */
const TAP_ENDS = ['pointerup', 'mouseup', 'touchend'] as const;
/** How long after a focus the tap that gave it may still end. */
const TAP_ENDS_WITHIN_MS = 600;

/** The caret after the number, nothing marked — where the field still has the focus. */
const caretToEnd = (input: HTMLInputElement): void => {
  if (document.activeElement !== input) return;
  const end = input.value.length;
  if (input.selectionStart === end && input.selectionEnd === end) return;
  input.setSelectionRange(end, end);
};

/**
 * A field took the focus: the caret goes after its number (D251), now and
 * once more when the tap that focused it ends — Safari places its own caret
 * where the finger lifts, after the focus — and, should no tap end, a frame
 * later. Nothing calls `select()`.
 */
function caretAtEnd(input: HTMLInputElement): void {
  caretToEnd(input);
  const settle = () => {
    stop();
    caretToEnd(input);
    // After the browser's own answer to the release, once more.
    window.requestAnimationFrame(() => caretToEnd(input));
  };
  const stop = () => {
    for (const name of TAP_ENDS) document.removeEventListener(name, settle, true);
    window.clearTimeout(timer);
  };
  for (const name of TAP_ENDS) document.addEventListener(name, settle, true);
  const timer = window.setTimeout(stop, TAP_ENDS_WITHIN_MS);
  window.requestAnimationFrame(() => caretToEnd(input));
}

/**
 * One number of a row with its unit, typed into where it stands.
 *
 * **The field is the whole cell** — the number and the unit after it — so
 * a single digit is a target of 44px to a finger and «80 kg × 8 Wdh.»
 * still reads as one line of text. The cell is sized by a copy of what
 * stands in it: the number, unseen, and the unit. On a done row the field
 * lies over both. On the open one it is a box around the number, seen for
 * as long as it is empty or typed into, with the placeholder in grey where
 * it has one; the unit stands beside it and, as the box's label, still
 * leads into it. The sign of an added weight or an assistance belongs to
 * the number and stands with it, in the box; it is never typed.
 *
 * **Nothing is marked** (D251): taking the focus puts the caret after the
 * number, so it is corrected with delete — on focus, and once more when the
 * tap that focused the field ends, since Safari places its own caret then.
 */
function ValueField({
  value,
  placeholder = '',
  label,
  unit,
  sign = '',
  decimal = false,
  disabled = false,
  onFocus,
  onChange,
  onBlur,
}: {
  value: string;
  /** What stands grey in an empty field: shown, and never read (D251). */
  placeholder?: string;
  label: string;
  /** What stands after the number: «kg», «Wdh.», «Sekunden». */
  unit: string;
  /** What stands before it: «+», «−», or nothing. */
  sign?: string;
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
    <label
      className="workout-set__cell"
      data-signed={sign === '' ? undefined : ''}
      // A press on the unit takes the focus from no field: from one number
      // to the other is not leaving the row.
      onMouseDown={(event) => {
        if (!(event.target instanceof HTMLInputElement)) event.preventDefault();
      }}
    >
      <input
        className="workout-set__value"
        // A text field: one whose caret can be placed (a number field has none).
        type="text"
        value={value}
        placeholder={placeholder === '' ? undefined : placeholder}
        aria-label={label}
        inputMode={decimal ? 'decimal' : 'numeric'}
        enterKeyHint="done"
        autoComplete="off"
        disabled={disabled}
        onFocus={(event) => {
          onFocus?.();
          caretAtEnd(event.currentTarget);
        }}
        onChange={(event) => onChange(decimal ? onlyNumber(event.target.value) : onlyDigits(event.target.value))}
        onBlur={onBlur}
        onKeyDown={onKeyDown}
      />
      <span className="workout-set__copy" aria-hidden="true">
        <span className="workout-set__space" data-empty={value === '' ? '' : undefined}>
          {sign === '' ? null : <span className="workout-set__sign">{sign}</span>}
          {value === '' ? placeholder || '00' : value}
        </span>
        <span className="workout-set__unit">{unit}</span>
      </span>
    </label>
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
  return (
    <span className="workout-set__fields" data-long={long ? '' : undefined}>
      {load}
      <span className="workout-set__times" aria-hidden="true">
        ×
      </span>
      {reps}
    </span>
  );
}

/**
 * The step a mark names, as it was typed (contract §10): «+1 Wdh.»,
 * «+2,5 kg», «+15 Sek.» — the load in the unit of the set it stands beside.
 */
export function useStepText(): (by: MarkBy, unit: WeightUnit) => string {
  const t = useT();
  const weights = useWeights();
  return (by, unit) =>
    by.what === 'reps'
      ? t(by.reps === 1 ? 'workout.step.repsOne' : 'workout.step.reps', { count: by.reps })
      : by.what === 'seconds'
        ? t('workout.step.seconds', { count: by.seconds })
        : t('workout.step.load', { load: weights.format(by.grams, unit), unit: weights.label(unit) });
}

/**
 * Whether a note stands beside a row's numbers, from 390px: «57,5 kg × 7 Wdh.»
 * and «+1 Wdh.» do, «52,5 kg × 11 Wdh.» and «+1 Wdh.» no longer. A digit of the
 * row is one and a half times as wide as a character of the note; a decimal
 * mark is next to nothing.
 */
const noteFits = (numbers: string, note: string): boolean => numbers.replace(/[.,]/g, '').length * 1.5 + note.length <= 13;

/** Whether a weight's text, its sign included, is long enough to need the row step on a narrow phone. */
const isLong = (text: string): boolean => text.length >= 5;

/**
 * A set that is done.
 *
 * Its values are corrected where they stand and saved when the field is
 * left — only what changed, and never an emptied field as a zero (D130).
 * The set's number marks it as a warm-up (D151, contract §10): marked, it
 * shows «A», and says «Aufwärmsatz» to whoever cannot see it.
 *
 * **A record is the row's third state** (contract §10): green, with the
 * word «Rekord» and what the best set so far was beaten by — the word is
 * what says it, the colour only repeats it. A record that fell while the
 * screen was open pulses once (`fresh`), and never under reduced motion. A
 * set that is better than the same set last time carries what it is more in
 * a green pill, and its row stays as it is.
 */
export function DoneSetRow({
  set,
  number,
  exerciseName,
  loadType,
  unit,
  editable,
  mark,
  fresh = false,
  onPulsed,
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
  /** What the set says beside itself: a record, or better than the same set last time. */
  mark?: SetMark | undefined;
  /** The record fell just now: its frame pulses once. */
  fresh?: boolean;
  /** The pulse is over. */
  onPulsed?(): void;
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
  const stepText = useStepText();
  const record = mark?.kind === 'record';
  const note =
    mark === undefined
      ? null
      : mark.kind === 'better'
        ? stepText(mark.by, unit)
        : mark.by === null
          ? t('workout.mark.record')
          : t('workout.mark.recordBy', { step: stepText(mark.by, unit) });

  const numbers = loadType === 'timed' ? seconds : `${loadSign(loadType)}${load}${reps}`;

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
    <div
      className="workout-set workout-set--done" data-set-id={set.id}
      data-warm-up={warmUp ? '' : undefined}
      data-record={record ? '' : undefined}
      data-fresh={record && fresh ? '' : undefined}
      onAnimationEnd={record && fresh ? onPulsed : undefined}
    >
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
        long={isLong(loadSign(loadType) + load)}
        load={
          <ValueField
            value={load}
            decimal
            sign={loadSign(loadType)}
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

      {/* The record's word, or what a set was more than last time's. A long
          one stands on the row's edge, so that the load and the repetitions
          keep their place. */}
      {note !== null ? (
        <span
          className={record ? 'workout-set__note workout-set__note--record' : 'workout-set__note'}
          data-long={noteFits(numbers, note) ? undefined : ''}
        >
          {record ? null : <span className="visually-hidden">{t('workout.mark.better')} </span>}
          {note}
        </span>
      ) : null}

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

/** Which of a row's fields what is missing is typed into. A row that a pill can fill stays without a keyboard. */
const MISSING_FIELD: Partial<Record<RowProblem | 'asked', number>> = { load: 0, loadAndReps: 0, seconds: 0, reps: 1 };

/**
 * The row a set is confirmed in. It is no set: what stands in it is on the
 * screen and nowhere else until its button is tapped (D128). Its fields
 * start empty, and last time stands grey in them (D251) — a placeholder,
 * which nothing reads. A field with nothing in it is an empty box, never a
 * nought — «+0 kg» is a set.
 *
 * The button is never switched off. A row with something missing — nothing
 * typed, or not all of it — says what (the screen prints the sentence) and
 * writes nothing. **What is missing takes the caret**: the sentence stands
 * beneath the row, where a phone's keyboard covers it from the third set on.
 *
 * **The row says when it is left** (D237): the focus has gone out of its
 * fields and not to something of its own. From one field to the other is
 * not leaving, and neither is a finger on the row's check or on the unit
 * of the row (`data-of-row`) — each of those acts by itself. Whether a row
 * that was left is confirmed is the screen's to say; a row that was closed
 * with the focus still in it was not left. **Where the screen answers that
 * the tap must go no further** — a question to answer, or something
 * missing in a row left half-typed (D251) — the click of that tap stops
 * here, whether the click or the blur before it left the row. What is
 * missing holds one tap and no more: the screen lets the next leave go
 * through until something is typed again.
 */
export function OpenSetRow({
  number,
  exerciseName,
  loadType,
  unit,
  load,
  reps,
  seconds,
  placeholder,
  onType,
  onConfirm,
  onLeave,
}: {
  number: number;
  exerciseName: string;
  loadType: ExerciseLoadType;
  unit: WeightUnit;
  /** What stands in the fields: what was typed, and nothing else. */
  load: string;
  reps: string;
  seconds: string;
  /** What stands grey in the empty fields: last time's set, or the set before (D251). */
  placeholder: { load: string; reps: string; seconds: string };
  onType(field: 'load' | 'reps' | 'seconds', text: string): void;
  /** The check was tapped: what is missing, or the question it raised — `null` where the set is stored. */
  onConfirm(): RowProblem | 'asked' | null;
  /**
   * The row was left. `true` where the tap that left it must not go on: a
   * question the user has to answer first (K6), or what is missing in a row
   * left half-typed (D251) — the first time it is left so, not again until
   * something is typed.
   */
  onLeave(): boolean | void;
}) {
  const t = useT();
  const weights = useWeights();
  const names = { exercise: exerciseName, number };
  const leave = useRef(onLeave);
  leave.current = onLeave;
  const rowRef = useRef<HTMLDivElement>(null);
  /** The row's check and the unit of the row act by themselves: a finger on one is not leaving. */
  const ownOf = (row: Element, element: Element): boolean =>
    (row.contains(element) && element.closest('button') !== null) || element.closest('[data-of-row]') !== null;

  /**
   * The focus left the fields for something of the row's own — its unit —
   * and no field has had it since: the row is still being worked on, though
   * no field will say that it was left.
   */
  const heldByOwn = useRef(false);
  /**
   * A press under way left the row, and the screen said its tap must go no
   * further: the click that ends that press stops here. A new press forgets
   * it, and so does a click that no press led to.
   */
  const holdPress = useRef(false);

  /*
   * A click outside a row that is being worked on leaves it (D241).
   *
   * A browser may send a click and leave the focus where it was: a screen
   * reader's double tap does, and a tap on something that is no control
   * can. And the focus may have left the field before, without the row
   * being left: a tap on the unit of the row is the row's own, and after
   * it the focus is on that button or nowhere. In both cases no field says
   * it was left, and what was typed would wait while the tap already acts
   * — «Beenden» would close a workout with a set still in its row. So a
   * click outside the row leaves it, on its way down, before the click
   * reaches what was tapped: the set stands in the queue first (D131).
   *
   * Only a row that is being worked on: the focus in one of its fields, or
   * gone from them to the row's own unit. A row that merely shows what was
   * typed before — the workout opened again after Back — waits for its
   * check, and the screen's own back button keeps nothing of it (D233).
   * Where its check finds something missing, it says what (D251).
   *
   * **Where leaving raised the question** (K6), the click goes no further:
   * the answer comes first, and «Beenden» must not close the workout over
   * it.
   */
  useEffect(() => {
    const onPress = () => {
      holdPress.current = false;
    };
    const onClick = (event: MouseEvent) => {
      const row = rowRef.current;
      if (!row) return;
      const target = event.target;
      const outside = target instanceof Element && !row.contains(target) && !ownOf(row, target);
      // The click of the press whose blur left the row: what is missing,
      // or the question, comes first (D251, K6).
      if (holdPress.current) {
        holdPress.current = false;
        if (outside && pressOrigin() !== null) {
          event.preventDefault();
          event.stopPropagation();
          return;
        }
      }
      const focused = document.activeElement;
      const inField = focused instanceof HTMLInputElement && row.contains(focused);
      if (!inField && !heldByOwn.current) return;
      if (!outside) return;
      heldByOwn.current = false;
      if (leave.current() === true) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    document.addEventListener('pointerdown', onPress, true);
    document.addEventListener('click', onClick, true);
    return () => {
      document.removeEventListener('pointerdown', onPress, true);
      document.removeEventListener('click', onClick, true);
    };
  }, []);

  /*
   * A row comes into sight as it opens, with its pills and clear of the bar:
   * after the set above it, the check stands where the thumb is.
   */
  useEffect(() => {
    rowRef.current?.scrollIntoView?.({ block: 'nearest' });
  }, []);

  /** Within the tap itself, or a phone would not open its keyboard. */
  const onCheck = () => {
    const at = MISSING_FIELD[onConfirm() ?? 'asked'];
    if (at !== undefined) rowRef.current?.querySelectorAll('input')[at]?.focus();
  };

  /** The row is left by the press under way: where the screen says so, its click goes no further. */
  const leftByPress = () => {
    if (leave.current() === true && pressOrigin() !== null) holdPress.current = true;
  };
  const onBlur = (event: FocusEvent<HTMLDivElement>) => {
    const row = event.currentTarget;
    const own = (element: Element): boolean => ownOf(row, element);
    const next = event.relatedTarget;
    // Safari hands the focus of a tapped button to the nearest thing around it
    // that takes one, the workout itself. That names nothing: the finger does.
    if (next instanceof Element && !next.contains(row)) {
      // From one field to the other, or to something of the row's own.
      if (row.contains(next) || own(next)) {
        heldByOwn.current = !row.contains(next);
        return;
      }
      leftByPress();
      return;
    }
    // The focus went to nothing: Safari gives a tapped button none. What
    // the finger is on says what took it — and the row is left **now**, so
    // that the set is in the queue before whatever that tap does (D131).
    const press = pressOrigin();
    if (press instanceof Element) {
      if (own(press)) {
        heldByOwn.current = !row.contains(press);
        return;
      }
      if (!row.contains(press)) {
        leftByPress();
        return;
      }
    }
    // «Fertig» on the keyboard, or the window itself: asked a moment later —
    // a window that lost the focus has taken none out of the field.
    window.setTimeout(() => {
      if (row.isConnected && !row.contains(document.activeElement)) leave.current();
    }, 0);
  };
  return (
    <div
      className="workout-set workout-set--open"
      ref={rowRef}
      onBlur={onBlur}
      onFocus={() => {
        heldByOwn.current = false;
      }}
    >
      <span className="workout-set__number" aria-hidden="true">
        <span className="workout-set__numberText">{number}</span>
      </span>

      <RowFields
        loadType={loadType}
        // A long grey number takes the row step as a typed one does.
        long={isLong(loadSign(loadType) + (load || placeholder.load))}
        load={
          <ValueField
            value={load}
            placeholder={placeholder.load}
            decimal
            sign={loadSign(loadType)}
            unit={weights.label(unit)}
            label={t('workout.field.load', { kind: t(LOAD_KIND_KEYS[loadType]), unitName: t(`unit.${unit}.name`), ...names })}
            onChange={(text) => onType('load', text)}
          />
        }
        reps={
          <ValueField
            value={reps}
            placeholder={placeholder.reps}
            unit={t('gym.reps')}
            label={t('gym.repsFor', names)}
            onChange={(text) => onType('reps', text)}
          />
        }
        seconds={
          <ValueField
            value={seconds}
            placeholder={placeholder.seconds}
            unit={t('workout.seconds')}
            label={t('workout.field.seconds', names)}
            onChange={(text) => onType('seconds', text)}
          />
        }
      />

      <button type="button" className="workout-set__confirm" aria-label={t('workout.confirm', names)} onClick={onCheck}>
        <CheckIcon size={20} />
      </button>
    </div>
  );
}
