import { useEffect, useRef, useState } from 'react';
import { Button, LoadFailure, Sheet } from '../../components';
import { CheckIcon } from '../../components/Icons';
import { MainButton } from '../../components/MainButton';
import { keepDraft, takeDraft } from '../../components/sheetDraft';
import { useToast } from '../../components/Toast';
import { endsIn, WeightRuler } from '../../components/WeightRuler';
import type { DateKey } from '../../core/dates';
import type { WeightEntryRecord } from '../../core/model';
import { formatDayAndMonth, formatWeekdayDate } from '../../i18n/format';
import { useI18n, useT } from '../../i18n/I18nProvider';
import { NBSP } from '../../i18n/typography';
import { useDataVersion } from '../../app/useDataVersion';
import { useKeyboardFit } from '../../app/useKeyboardFit';
import { useLoadable } from '../../app/useLoadable';
import { useToday } from '../../app/useToday';
import { useWeights } from '../../app/useWeights';
import { loadBodyweight, removeBodyweight, restoreBodyweight, type BodyweightEntry } from '../../storage/services/bodyweightService';
import { recordBodyweight } from '../../storage/services/gymService';
import { BodyweightHistory } from './BodyweightHistory';
import './bodyweight.css';

/**
 * The bodyweight, with its history (addendum §4, block 5).
 *
 * Where the weight is entered: a ruler that rests, in grey, on the weight in
 * force, and nothing is stored before it was moved or a number was typed. An
 * entry is today's: one a day, and a second one on the same day replaces the
 * first (`recordBodyweight`). It is read back by a bodyweight set on the
 * set's own day and by the suggestion of a daily target, so an entry made
 * today changes no workout already logged.
 *
 * **It is the one place a weight is entered** (D235, answer 6; D241). The
 * card of a bodyweight exercise in the workout says the value and opens
 * this sheet — for the workout's own day (`day`), which is today's but for
 * a workout of a past day: the body that did those sets is the one that
 * counts for them, and the sheet says which day its entry is for. There it
 * closes once the weight is stored (`onSaved`).
 *
 * An entry of the days that may still be written opens from its row, to be
 * corrected or taken away — with «Rückgängig» here, because a sheet covers
 * the toast.
 */

/** What an entry can be: beyond it a slip is certain. In kilograms. */
const POSSIBLE = { min: 20, max: 400 };
/** The ruler reaches this far to both sides; a typed number goes further. */
const REACH = 15;
/** A share more or less than the entry before, and the weight is asked about once. */
const DOUBT = 0.1;

interface Draft {
  kg: number | null;
  editing: DateKey | null;
}

export function BodyweightSheet({ open, onClose, day, onSaved, silent = false }: {
  open: boolean;
  onClose(): void;
  /** The day the entry is for; today's where none is named. */
  day?: DateKey;
  /** The weight is stored: a host that opened the sheet for that one entry closes it. */
  onSaved?(): void;
  /** The screen beneath says the new weight itself: no toast over it. */
  silent?: boolean;
}) {
  const t = useT();
  const { language } = useI18n();
  const toast = useToast();
  const weights = useWeights();
  const today = useToday();
  const { state, reload } = useLoadable(() => loadBodyweight(today), [today], [useDataVersion()]);
  const entries = state.status === 'ready' ? state.value : null;
  const [{ kg, editing }, setDraft] = useState<Draft>({ kg: null, editing: null });
  const [asked, setAsked] = useState(false);
  const [doubted, setDoubted] = useState(false);
  const [failed, setFailed] = useState(false);
  const [done, setDone] = useState<{ text: string; removed?: WeightEntryRecord } | null>(null);
  const host = day ?? today;
  const entryDay = editing ?? host;
  const key = 'bodyweight:' + host;

  const set = (next: Draft) => {
    setDraft(next);
    setAsked(false);
    setFailed(false);
    setDone(null);
  };
  // What Back left in the field stands again; every other way out discarded it.
  useEffect(() => {
    if (open) set(takeDraft<Draft>(key) ?? { kg: null, editing: null });
  }, [open]);

  // An entry opened from its row stands in the field, above the list it was chosen in.
  const dayLine = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (!editing) return;
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    dayLine.current?.focus({ preventScroll: true });
    dayLine.current?.closest('.sheet__body')?.scrollTo?.({ top: 0, behavior: calm ? 'auto' : 'smooth' });
  }, [editing]);

  const inForce = entries && [...entries].reverse().find((entry) => entry.date <= entryDay);
  const near = inForce ?? entries?.[0];
  // What a new weight is held against: the entry before its day, or the first one after it.
  const before = entries && ([...entries].reverse().find((entry) => entry.date < entryDay) ?? entries.find((entry) => entry.date > entryDay));
  const rest = near?.kg ?? 75;
  const text = (value: number) => weights.formatBodyweight(value) + NBSP + weights.unitLabel;
  const possible = kg !== null && kg >= POSSIBLE.min && kg <= POSSIBLE.max;

  const run = (work: Promise<unknown>, then: () => void) => {
    setFailed(false);
    void work.then(() => {
      then();
      return reload();
    }, () => setFailed(true));
  };
  const store = () => {
    setDoubted(false);
    // The weight in force, set again as it is shown, stays exactly what it
    // was: reading its rounded pounds would record 80.014 kg for 80 kg. In
    // force on the day the entry is for — a workout of a past day reads the
    // latest entry on or before its own date, not today's.
    const same = inForce && kg === weights.parseBodyweight(weights.formatBodyweight(inForce.kg));
    run(recordBodyweight(same ? inForce.kg : kg!, entryDay), () => {
      set({ kg: null, editing: null });
      if (onSaved) {
        if (!silent) toast({ message: t('bodyweight.saved') });
        onSaved();
      } else setDone({ text: t('bodyweight.saved') });
    });
  };
  const save = () => {
    if (!possible) setAsked(true);
    else if (before && Math.abs(kg - before.kg) > before.kg * DOUBT) setDoubted(true);
    else store();
  };
  const remove = (entry: BodyweightEntry) => {
    let removed: WeightEntryRecord;
    run(removeBodyweight(entry.id, today).then((record) => { removed = record; }), () => {
      set({ kg: null, editing: null });
      setDone({ text: t('bodyweight.removed'), removed });
    });
  };
  const limits = endsIn(weights.unit, POSSIBLE);
  const say =
    asked && !possible
      ? kg === null
        ? t('bodyweight.how')
        : t('bodyweight.possible', { min: Math.ceil(limits.min), max: Math.floor(limits.max), unit: weights.unitLabel })
      : null;

  return (
    <>
      <Sheet
        open={open}
        title={t('settings.bodyweight')}
        onClose={onClose}
        onBack={() => keepDraft(key, { kg, editing })}
        footer={
          <MainButton waits={!possible} onClick={save}>
            {possible ? t('bodyweight.save', { weight: text(kg) }) : t('bodyweight.choose')}
          </MainButton>
        }
      >
        <OnKeyboard />
        <div className="bodyweight" data-entries={entries?.length ?? ''}>
          {state.status === 'failed' ? (
            <LoadFailure title={t('error.load.body')} onRetry={reload} />
          ) : (
            entries && (
              <>
                <form
                  className="card bodyweight__entry"
                  onSubmit={(event) => {
                    event.preventDefault();
                    save();
                  }}
                >
                  {(editing !== null || entryDay !== today) && (
                    <p className="bodyweight__day" data-entry-day={entryDay} tabIndex={-1} ref={dayLine}>
                      {t('bodyweight.forDay', { day: entryDay === today ? t('bodyweight.today') : formatWeekdayDate(language, entryDay) })}
                    </p>
                  )}
                  <div className="bodyweight__field">
                    <WeightRuler
                      // Another day, another scale: it stands where it belongs at once.
                      key={entryDay}
                      label={t('gym.bodyweight.label', { unitName: t(`unit.${weights.unit}.name`) })}
                      min={Math.max(POSSIBLE.min, Math.floor(near ? rest - REACH : 40))}
                      max={Math.min(POSSIBLE.max, Math.ceil(near ? rest + REACH : 150))}
                      rest={rest}
                      ghost={!!near}
                      value={kg}
                      onChange={(next) => set({ kg: next, editing })}
                      invalid={say !== null && kg !== null}
                      describedBy={say === null ? undefined : 'bodyweight-say'}
                    />
                  </div>
                  {say && (
                    <p className={kg === null ? 'bodyweight__say' : 'bodyweight__failed'} id="bodyweight-say" role="alert">
                      {say}
                    </p>
                  )}
                  {failed && (
                    <p className="bodyweight__failed" role="alert">
                      {t('bodyweight.failed')}
                    </p>
                  )}
                  {editing && inForce?.date === editing && (
                    <div className="bodyweight__edit">
                      <Button variant="quiet" onClick={() => remove(inForce)}>
                        {t('bodyweight.remove')}
                      </Button>
                      <Button variant="quiet" onClick={() => set({ kg: null, editing: null })}>
                        {t('common.cancel')}
                      </Button>
                    </div>
                  )}
                </form>
                {done && (
                  <div className="bodyweight__done" role="status">
                    <CheckIcon size={18} />
                    <span>{done.text}</span>
                    {done.removed && (
                      <button type="button" autoFocus onClick={() => run(restoreBodyweight(done.removed!, today), () => setDone(null))}>
                        {t('toast.undo')}
                      </button>
                    )}
                  </div>
                )}
                <BodyweightHistory entries={entries} today={today} edit={(entry) => set({ kg: null, editing: entry.date })} />
                <p className="bodyweight__hint">{t('bodyweight.hint')}</p>
              </>
            )
          )}
        </div>
      </Sheet>
      {/* After the sheet, so it lies on top of it. Every way out but one leaves the weight as it was typed. */}
      <Sheet
        open={open && doubted}
        title={t('workout.ask.title')}
        onClose={() => setDoubted(false)}
        footer={
          <>
            <MainButton onClick={() => setDoubted(false)}>{t('workout.ask.correct')}</MainButton>
            <Button variant="secondary" block onClick={store}>
              {t('workout.ask.keep', { load: possible ? text(kg) : '' })}
            </Button>
          </>
        }
      >
        {possible && before && (
          <div className="bodyweight-ask">
            <p className="bodyweight__figure">{text(kg)}</p>
            <p>
              {t(kg < before.kg ? 'bodyweight.ask.less' : 'bodyweight.ask.more', {
                by: text(Math.abs(kg - before.kg)),
                day: formatDayAndMonth(language, before.date, today),
              })}
            </p>
          </div>
        )}
      </Sheet>
    </>
  );
}

/** While a phone's keyboard is open the sheet stands on it, its button in reach. */
function OnKeyboard() {
  const scrim = useRef<HTMLElement | null>(null);
  useKeyboardFit(scrim);
  return <span hidden ref={(mark) => (scrim.current = mark?.closest<HTMLElement>('.sheet-scrim') ?? null)} />;
}
