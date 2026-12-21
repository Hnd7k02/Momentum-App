import { useState } from 'react';
import { Button, Sheet } from '../../components';
import { ChevronRightIcon } from '../../components/Icons';
import type { DateKey } from '../../core/dates';
import { useT } from '../../i18n/I18nProvider';
import { settingsRepository } from '../../storage/repositories';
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

export function SixPackSheet({ date, saved, onClose }: Props) {
  const t = useT();
  const [score, setScore] = useState(saved ?? 5);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);

  async function save(value: number | null) {
    if (saving) return;
    setSaving(true);
    try {
      await settingsRepository.rateSixPack(date, value);
      onClose();
    } catch {
      setError(true);
      setSaving(false);
    }
  }

  return (
    <Sheet open title={t('six.name')} onClose={() => { if (!saving) onClose(); }}>
      <div className="six-form">
        <label htmlFor="six-rating" className="six-question">
          {t('six.question')}
          <span className="six-value" aria-hidden="true"><b>{score}</b> / 10</span>
        </label>
        <div>
          <input id="six-rating" type="range" min={0} max={10} step={1} value={score}
            disabled={saving} aria-describedby="six-hint" onChange={event => setScore(event.currentTarget.valueAsNumber)} />
          <div className="six-ticks" aria-hidden="true">
            {Array.from({length: 11}, (_, i) => <span key={i} data-active={score === i}>{i}</span>)}
          </div>
        </div>
        <div className="six-result">
          <span className="six-symbol" aria-hidden="true">+</span>
          <span><b>{t('six.abs')}</b><small id="six-hint">{t('six.hint')}</small></span>
        </div>
        {error && <span role="alert">{t('error.action')}</span>}
        <div>
          <Button variant="primary" block disabled={saving} onClick={() => void save(score)}>
            {t('six.save')}
          </Button>
          {saved !== undefined && <Button block variant="quiet" disabled={saving} onClick={() => void save(null)}>
            {t('six.reset')}
          </Button>}
        </div>
      </div>
    </Sheet>
  );
}

export function SixPackChoice({ saved, onOpen, card = false }: {
  saved?: number;
  onOpen(): void;
  card?: boolean;
}) {
  const t = useT();
  return (
    <button className={card ? 'plan-card six-card' : 'plan-choice'} type="button" aria-haspopup="dialog" onClick={onOpen}>
      <span className={card ? 'plan-card__main' : 'plan-choice__text'}>
        <span className={card ? 'plan-card__name' : 'plan-choice__name'}>{t('six.name')}</span>
        <span className="plan-card__groups">
          <span className="plan-card__group"><MuscleDot id="core" small />{t('six.abs')}</span>
          <span className={saved !== undefined ? 'six-done' : undefined}>
            {t('plans.chooser.today')} · {saved === undefined ? t('six.none') : t('six.done') + ' · ' + saved + '/10'}
          </span>
        </span>
      </span>
      <span className="round-mark round-mark--tint" aria-hidden="true"><ChevronRightIcon size={18} /></span>
    </button>
  );
}
