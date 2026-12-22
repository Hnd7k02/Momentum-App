import { useRef, useState } from 'react';
import { CalendarCheckIcon, ChevronRightIcon, MinusIcon, PlusIcon } from '../../components/Icons';
import { useWeights } from '../../app/useWeights';
import type { DateKey } from '../../core/dates';
import type { Series, Single } from '../../core/gym/singles';
import type { WeightUnit } from '../../core/gym/weight';
import type { GymSetRecord } from '../../core/model';
import { useWords } from '../../i18n/v5';
import { JUMPS, jumped, startOf, STEP, stepped } from './exhibit';
import { implementOf, inUnit } from './iron/loading';
import { digitsOf, Piece } from './Label';
import { Head, Layer } from './Layer';
import type { Room } from './room';

/** What is being entered. `raw` is empty until something is typed or stepped. */
export interface Draft {
  exerciseId: string;
  raw: string;
  /** The unit that was chosen; without one it is the unit of what stands in grey. */
  unit?: WeightUnit;
  /** The day that was chosen; without one it is today. */
  date?: DateKey;
  edit?: Single;
}

/**
 * An attempt. The field starts empty with the record in grey — the same
 * convention as a set in the workout (D251) — and typing replaces it; minus,
 * plus and the quick steps count from it. The bar loads its plates as the
 * weight changes. A tap on the unit is for the gym whose plates are pounds:
 * a number that was typed stays, as it stands on the plates, and the weight
 * in grey is said in the other unit. Nothing is stored before «Geschafft»
 * or «Nicht geschafft».
 */
export function AttemptForm({
  draft,
  row,
  heaviest,
  room,
  change,
  onChoose,
  onSave,
  onRemove,
  onClose,
  keep,
}: {
  draft: Draft;
  row?: Series;
  heaviest?: GymSetRecord;
  room: Room;
  change(part: Partial<Draft>): void;
  onChoose(): void;
  onSave(grams: number, unit: WeightUnit, success: boolean): void;
  onRemove(): void;
  onClose(): void;
  /** Back closed it: the draft stands here again when it opens for the same thing. */
  keep(): void;
}) {
  const { w } = useWords();
  const { parse } = useWeights();
  const field = useRef<HTMLInputElement>(null);
  const [asked, ask] = useState(false);
  const { exerciseId, raw, edit } = draft;
  const date = draft.date ?? room.today;
  const best = row?.best;
  const tried = row?.timeline[row.timeline.length - 1];
  const unit = draft.unit ?? room.unitFor(edit ?? best ?? tried ?? { exerciseId });
  const other = unit === 'kg' ? 'lb' : 'kg';
  const kind = implementOf(exerciseId);

  const start = edit?.weightGrams ?? startOf(exerciseId, best, heaviest, unit);
  const startText = start ? room.weight(start, unit) : '';
  // What reads like the starting weight is that weight to the gram: pounds
  // are stored more exactly than they are shown.
  const typed = raw && raw !== startText;
  const grams = typed ? (/^[0-9]+([.,][0-9]{1,3})?$/.test(raw) ? parse(raw, unit) : null) : start;
  const valid = grams !== null && grams > 0 && grams <= 1e7;
  const drawn = valid ? grams : (start ?? 0);
  const plates = valid ? room.plates(kind, grams, unit) : '';

  /** What the weight on the bar is, said under it. */
  function status() {
    if (!valid) return (asked || raw) && <b>{w(raw ? 'prCheckWeight' : 'prTypeWeight')}</b>;
    if (edit) return `${room.dayNear(edit.date)} · ${w(edit.success ? 'prMade' : 'prMissed')}`;
    if (!best) return heaviest && `${w('prHeaviestSet')} ${room.set(heaviest)}`;
    if (!raw) return `${w('prRecordOf')} ${room.day(best.date)}`;
    const more = grams - best.weightGrams;
    if (more === 0) return w('prSame');
    if (more < 0) return `${room.said(-more, unit)} ${w('prLess')}`;
    return (
      <strong>
        {room.said(more, unit)} {w('prMore')}
      </strong>
    );
  }

  function set(weight: number) {
    ask(false);
    change({ raw: room.weight(parse(String(weight), unit) ?? 0, unit) });
  }
  const now = valid ? inUnit(grams, unit) : 0;
  function save(success: boolean) {
    if (valid) return onSave(grams, unit, success);
    ask(true);
    field.current?.focus();
  }
  const step = room.said(parse(String(STEP[unit]), unit) ?? 0, unit);
  /** The outcome that stands already is the light button; a new attempt offers the good one. */
  const made = edit?.success ?? true;
  const outcome = (success: boolean) => (
    <button className={success === made ? 'pr-primary' : 'pr-second'} onClick={() => save(success)}>
      {w(success ? 'prMade' : 'prMissed')}
    </button>
  );
  return (
    <Layer
      label={w(edit ? 'prFix' : 'prNew')}
      look={raw ? 'pr-attempt pr-attempt--live' : 'pr-attempt'}
      onBack={onClose}
      keep={keep}
    >
      <Head close title={w(edit ? 'prFix' : 'prNew')} detail={w('prOneRep')} onBack={onClose} />
      <span className="pr-piece">
        <Piece exerciseId={exerciseId} grams={drawn} unit={unit} />
      </span>
      <p className="pr-plates">{plates}</p>
      <div className="pr-form">
        <button className="pr-choice" aria-label={`${w('prSwitch')}: ${room.name(exerciseId)}`} onClick={onChoose}>
          {room.name(exerciseId)}
          <ChevronRightIcon size={18} />
        </button>
        <div className="pr-dial">
          <button aria-label={`${step} ${w('prStepDown')}`} onClick={() => set(stepped(now, -1, unit))}>
            <MinusIcon size={26} />
          </button>
          <div className="pr-figure" data-stored={edit && true} style={digitsOf(raw || startText || '0', 1)}>
            <input
              ref={field}
              aria-label={`${w('weight')} (${room.unitLabel(unit)})`}
              autoComplete="off"
              enterKeyHint="done"
              inputMode="decimal"
              maxLength={9}
              value={raw}
              placeholder={startText || '0'}
              onChange={(event) => {
                ask(false);
                change({ raw: event.target.value.trim() });
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.nativeEvent.isComposing) event.currentTarget.blur();
              }}
            />
            <button
              className="pr-unit"
              aria-label={`${w('prUnitTo')} ${room.unitLabel(other)}`}
              // The field keeps the focus, and a phone its keyboard.
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                ask(false);
                change({ unit: other });
              }}
            >
              <b>{room.unitLabel(unit)}</b>
              <small>{room.unitLabel(other)}</small>
            </button>
          </div>
          <button aria-label={`${step} ${w('prStepUp')}`} onClick={() => set(stepped(now, 1, unit))}>
            <PlusIcon size={26} />
          </button>
        </div>
        <p className="pr-feedback" role="status">
          {status()}
        </p>
        <div className="pr-jumps">
          {JUMPS[unit].map((jump) => (
            <button key={jump} onClick={() => set(jumped(now, jump, unit))}>
              {jump > 0 ? '+' : '−'}
              {Math.abs(jump)}
            </button>
          ))}
        </div>
        <div className="pr-extras">
          <label className="pr-date">
            <CalendarCheckIcon size={18} />
            {room.dayNear(date)}
            <input
              type="date"
              aria-label={w('date')}
              max={room.today}
              value={date}
              onClick={(event) => {
                // A finger opens the calendar by itself; a mouse on this field does not.
                try {
                  event.currentTarget.showPicker?.();
                } catch {
                  /* not allowed here: the field can still be typed into */
                }
              }}
              // Nothing was lifted tomorrow: a later day is today.
              onChange={({ target: { value } }) => value && change({ date: value < room.today ? value : undefined })}
            />
          </label>
          {edit && <button onClick={onRemove}>{w('remove')}</button>}
        </div>
      </div>
      <footer className="pr-foot pr-foot--two">
        {outcome(false)}
        {outcome(true)}
      </footer>
    </Layer>
  );
}
