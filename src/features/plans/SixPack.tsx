import { useState, type PointerEvent } from 'react';
import { Button, Sheet } from '../../components';
import { ChevronRightIcon } from '../../components/Icons';
import { useToday } from '../../app/useToday';
import type { DateKey } from '../../core/dates';
import { formatWeekdayDate } from '../../i18n/format';
import { useI18n, useT } from '../../i18n/I18nProvider';
import { rateSixPack } from '../../storage/services/sixPackService';
import { MuscleDot } from '../gym/MuscleRows';
import './sixPack.css';

interface Props {
  date: DateKey;
  saved?: number;
  onClose(): void;
}

export function SixPackResult({ score }: { score: number }) {
  const t = useT();
  return (
    <div className="six-result">
      <span className="six-symbol" aria-hidden="true">+</span>
      <span><b>{t('six.done')} · {score}/10</b><small>{t('six.name')}</small></span>
    </div>
  );
}

/** The thumb's width: its middle runs from half of it to half before the end (`sixPack.css`). */
const THUMB = 28;

/**
 * How the Sixpack workout went, 0 to 10.
 *
 * **Nothing is chosen for the user** (D197): until the first tap there is no
 * number, no thumb and a pale scale, and the button says what it waits for.
 * The slider's box holds the numbers too, so a tap on the 7 is the 7. It
 * reads the finger's place itself: Safari on an iPhone moves a slider only
 * by its thumb — which is not there yet — and a tap where the hidden one
 * rests would change nothing. A key changes it as on every slider.
 */
export function SixPackSheet({ date, saved, onClose }: Props) {
  const t = useT();
  const { language } = useI18n();
  const today = useToday();
  const [score, setScore] = useState(saved ?? null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);

  async function save(value: number | null) {
    if (saving) return;
    setSaving(true);
    try {
      await rateSixPack(date, value);
      onClose();
    } catch {
      setError(true);
      setSaving(false);
    }
  }

  const follow = (event: PointerEvent<HTMLInputElement>) => {
    if (event.buttons !== 1) return;
    const box = event.currentTarget.getBoundingClientRect();
    const share = (event.clientX - box.left - THUMB / 2) / (box.width - THUMB);
    setScore(Math.round(Math.min(1, Math.max(0, share)) * 10));
  };

  return (
    <Sheet
      open
      title={t('six.name')}
      onClose={() => { if (!saving) onClose(); }}
      footer={
        <>
          <Button variant="primary" block disabled={saving || score === null} onClick={() => void save(score)}>
            {score === null ? t('six.choose') : t('six.save', { score })}
          </Button>
          {saved !== undefined && <Button block variant="quiet" disabled={saving} onClick={() => void save(null)}>
            {t('six.reset')}
          </Button>}
        </>
      }
    >
      <div className="six-form">
        {date === today ? null : <p className="six-day">{t('bodyweight.forDay', { day: formatWeekdayDate(language, date) })}</p>}
        <label htmlFor="six-rating" className="six-question">
          {t('six.question')}
          <span className="six-value" data-unset={score === null ? '' : undefined} aria-hidden="true"><b>{score ?? '–'}</b>/10</span>
        </label>
        <div className="six-scale" data-unset={score === null ? '' : undefined}>
          <input id="six-rating" type="range" min={0} max={10} step={1} value={score ?? 5}
            aria-valuetext={score === null ? t('six.unset') : undefined}
            disabled={saving} aria-describedby="six-hint"
            onPointerDown={follow} onPointerMove={follow}
            onChange={event => setScore(event.currentTarget.valueAsNumber)} />
          <div className="six-ticks" aria-hidden="true">
            {Array.from({length: 11}, (_, i) => <span key={i} data-active={score === i ? '' : undefined}>{i}</span>)}
          </div>
        </div>
        <p id="six-hint" className="six-hint">{t('six.hint')}</p>
        {error && <p role="alert">{t('error.action')}</p>}
      </div>
    </Sheet>
  );
}

export function SixPackChoice({ saved, onOpen, card = false, day = 'today' }: {
  saved?: number;
  onOpen(): void;
  card?: boolean;
  /** Whether the row names its day: today's does, one under a day's own heading need not. */
  day?: 'today' | 'said';
}) {
  const t = useT();
  const done = saved === undefined ? t('six.none') : `${t('six.done')} · ${saved}/10`;
  return (
    <button className={card ? 'plan-card six-card' : 'plan-choice'} type="button" aria-haspopup="dialog" onClick={onOpen}>
      {/* Built like the plans it stands under: the name, a line about it, its muscle. */}
      <span className={card ? 'plan-card__main' : 'plan-choice__text'}>
        <span className={card ? 'plan-card__name' : 'plan-choice__name'}>{t('six.name')}</span>
        <span className={(card ? 'plan-card__meta' : 'plan-choice__meta') + (saved === undefined ? '' : ' six-done')}>
          {day === 'today' ? `${t('plans.chooser.today')} · ${done}` : done}
        </span>
        {card && (
          <span className="plan-card__groups">
            <span className="plan-card__group"><MuscleDot id="core" small />{t('six.abs')}</span>
          </span>
        )}
      </span>
      {!card && <span className="plan-choice__dots" aria-hidden="true"><MuscleDot id="core" small /></span>}
      <span className="round-mark round-mark--tint" aria-hidden="true"><ChevronRightIcon size={18} /></span>
    </button>
  );
}
