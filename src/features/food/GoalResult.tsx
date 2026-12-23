import type { ReactNode } from 'react';
import { ChevronDownIcon, ChevronRightIcon } from '../../components/Icons';
import { useToday } from '../../app/useToday';
import { useWeights } from '../../app/useWeights';
import { activityFactor, percents, resting, type Step, type Suggestion } from '../../core/food/profile';
import type { BodyProfile } from '../../core/model/body';
import { NBSP, percentText, withMinus } from '../../i18n/typography';
import { formatShortDate } from '../../i18n/format';
import { useWords } from '../../i18n/v5';
import { MACROS, MacroDot, MacroSplit } from './macros';

/** The number of the suggestion, on the stage: what it is made of, and how it stands to the need. */
export function ResultNumbers({ suggestion }: { suggestion: Suggestion | null }) {
  const { w, n } = useWords();
  if (!suggestion) return <p className="goal-sum__line">{w('resultOpen')}</p>;
  const { need } = suggestion;
  if (suggestion.kind === 'need')
    return (
      <div className="goal-sum">
        <p>{w('resultNeed')}</p>
        <Kcal value={need} />
      </div>
    );
  const { kcal, ...grams } = suggestion.targets;
  const by = kcal - need;
  const parts = percents(grams);
  return (
    <div className="goal-sum">
      <p>{w('dailyEnergy')}</p>
      <Kcal value={kcal} />
      <p className="goal-sum__line">
        {w(by ? (by < 0 ? 'resultBelow' : 'resultAbove') : 'resultSame')
          .replace('{n}', n(Math.abs(by), 0))
          .replace('{m}', n(need, 0))}
      </p>
      <MacroSplit grams={grams} />
      <dl>
        {MACROS.map((macro) => (
          <div key={macro}>
            <dt>
              <MacroDot macro={macro} />
              {w(macro)}
            </dt>
            <dd>
              <b>{n(grams[macro], 0)}</b> g
            </dd>
            <dd>
              <small>{percentText(parts[macro])}</small>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
function Kcal({ value }: { value: number }) {
  const { n } = useWords();
  return (
    <p className="goal-sum__figure">
      <strong>{n(value, 0)}</strong> kcal
    </p>
  );
}

/** What a target is worked out from, in the words it was asked in. */
export function useOwnWords(body: BodyProfile, kg: number | null) {
  const { w, language } = useWords();
  const { formatBodyweight, unitLabel } = useWeights();
  const today = useToday();
  const weight = (value: number) => formatBodyweight(value) + NBSP + unitLabel;
  const { aim, goalKg, sex, birthYear, heightCm, day, sport } = body;
  const goal = aim && w(({ lose: 'aimLose', hold: 'aimHold', gain: 'aimGain' } as const)[aim]);
  const list = (...parts: (string | number | false | undefined)[]) => parts.filter(Boolean).join(' · ');
  return {
    aim: goal && aim !== 'hold' && goalKg ? w('ownTo').replace('{aim}', goal).replace('{weight}', weight(goalKg)) + (body.goalDate ? ' · ' + formatShortDate(language, body.goalDate, today) : '') : (goal ?? ''),
    about: list(sex && w(sex === 'm' ? 'male' : 'female'), birthYear && w('ownBorn').replace('{year}', String(birthYear)), heightCm && heightCm + NBSP + 'cm'),
    // For a row, which already says what it is about.
    brief: list(sex && w(sex === 'm' ? 'male' : 'female'), birthYear, heightCm && heightCm + NBSP + 'cm'),
    day: [day !== undefined && w((['desk', 'mixed', 'active'] as const)[day]), sport !== undefined && w(sport ? 'ownSport' : 'ownNoSport')].filter(Boolean).join(', '),
    weight: kg ? weight(kg) : '',
  };
}

/** The answers under the number, each a tap away from its page; then how it was worked out. */
export function ResultDetails({ body, kg, suggestion, compares, open }: {
  body: BodyProfile;
  kg: number | null;
  suggestion: Suggestion | null;
  /** The amounts vitamins are compared with from now on, where this suggestion sets them. */
  compares: 'm' | 'f' | undefined;
  open(step: Step): void;
}) {
  const { w, language } = useWords();
  const own = useOwnWords(body, kg);
  const today = useToday();
  const why = suggestion?.kind === 'need' ? suggestion.why : null;
  const rows: [Step, string, string][] = [
    ['aim', w('ownAim'), own.aim],
    ['about', w('aboutTitle'), own.brief],
    ['day', w('activity'), own.day],
    ['weight', w('weight'), own.weight],
  ];
  return (
    <>
      {suggestion?.kind === 'targets' && suggestion.estimatedDate && (
        <p className="card goal-why">{w('goalKept').replace('{date}', formatShortDate(language, suggestion.estimatedDate, today))}</p>
      )}
      {why && <p className="card goal-why">{w(({ underweight: 'manualEnergy', low: 'resultLow', high: 'resultHigh', weight: 'resultWeight' } as const)[why])}</p>}
      <section className="card goal-rows">
        <h2>{w('about')}</h2>
        {rows.map(([step, name, value]) => (
          <button type="button" key={step} onClick={() => open(step)}>
            <span>{name}</span>
            <b>{value}</b>
            <ChevronRightIcon size={16} />
          </button>
        ))}
      </section>
      {suggestion && kg && <Receipt body={body} kg={kg} suggestion={suggestion} />}
      {compares && <p className="goal-note">{w(compares === 'm' ? 'resultMen' : 'resultWomen')}</p>}
      <p className="goal-note">{w('resultHonest')}</p>
    </>
  );
}

function Receipt({ body, kg, suggestion }: { body: BodyProfile; kg: number; suggestion: Suggestion }) {
  const { w, n } = useWords();
  const year = Number(useToday().slice(0, 4));
  const kcal = suggestion.kind === 'targets' ? suggestion.targets.kcal : null;
  const step = kcal === null ? 0 : kcal - suggestion.need;
  const row = (name: string, value: ReactNode, sum = false) => (
    <div className="goal-receipt__row" data-sum={sum ? '' : undefined}>
      <dt>{name}</dt>
      <dd>{value}</dd>
    </div>
  );
  return (
    <details className="card goal-receipt">
      <summary>
        {w('resultHow')}
        <ChevronDownIcon size={18} className="opens-here" />
      </summary>
      <dl>
        {row(w('howRest'), n(resting(body, kg, year), 0) + NBSP + 'kcal')}
        {row(w('howActivity'), '× ' + n(activityFactor(body.day!, body.sport!)))}
        {row(w('howNeed'), n(suggestion.need, 0) + NBSP + 'kcal', true)}
        {step !== 0 && row(w('howStep'), (step > 0 ? '+' + step : withMinus(step)) + NBSP + 'kcal')}
        {step !== 0 && row(w('dailyEnergy'), n(kcal!, 0) + NBSP + 'kcal', true)}
      </dl>
      <p>{w('howNote')}</p>
    </details>
  );
}
