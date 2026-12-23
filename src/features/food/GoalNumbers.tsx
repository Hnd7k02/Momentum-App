import { useState } from 'react';
import { CheckIcon, ChevronRightIcon } from '../../components/Icons';
import { Sheet } from '../../components';
import { NumberField } from '../../components/NumberField';
import { StepField } from '../../components/RulerField';
import { useWeights } from '../../app/useWeights';
import { GoalSplit } from './GoalSplit';
import { carbsLeft } from '../../core/food/nutrition';
import { CLOSE, energyOf, percents } from '../../core/food/profile';
import type { BodyProfile } from '../../core/model/body';
import type { Goals } from '../../core/model/v5';
import { percentText } from '../../i18n/typography';
import { useWords } from '../../i18n/v5';
import { useOwnWords } from './GoalResult';
import { MACROS, MacroDot, type Macro } from './macros';

/** What stands in the fields; `null` where one was emptied. */
export type Numbers = { [K in keyof Goals['targets']]?: number | null };
const KCAL = { min: 50, max: 9950, step: 50 };

/** The four targets by hand: calories on their own, and what they are made of. */
export function GoalNumbers({ numbers, change, need, asked }: {
  numbers: Numbers;
  change(numbers: Numbers): void;
  /** The estimated need, where the answers for it are there. */
  need: number | null;
  asked: boolean;
}) {
  const { w, n } = useWords();
  const { kcal } = numbers;
  const grams = { protein: numbers.protein ?? 0, carbs: numbers.carbs ?? 0, fat: numbers.fat ?? 0 };
  const parts = percents(grams, kcal ?? 0);
  const [fixed, setFixed] = useState<Macro[]>([]);
  const whole = !!kcal || MACROS.every((macro) => numbers[macro]);
  const wrong = (value: number | null | undefined) => asked && value !== null && value !== undefined && !(value > 0 && value < 100000);
  const nothing = asked && !kcal && !MACROS.some((macro) => numbers[macro]);
  return (
    <>
      <section className="card goal-ask">
        <h2>{w('goalPerDay')}</h2>
        <StepField
          label={w('goalPerDay')}
          unit="kcal"
          {...KCAL}
          rest={need ? Math.round(need / KCAL.step) * KCAL.step : 2000}
          value={kcal ?? null}
          onChange={(value) => change({ ...numbers, kcal: value })}
          write={(value) => n(value)}
          invalid={wrong(kcal)}
          describedBy={nothing || wrong(kcal) ? 'goal-kcal-say' : undefined}
        />
        {(nothing || wrong(kcal)) && (
          <p className="goal-say" data-wrong={nothing ? undefined : ''} id="goal-kcal-say" role="alert">
            {w(nothing ? 'goalEmpty' : 'goalNumber')}
          </p>
        )}
        {need && <p>{w('goalNeedIs').replace('{n}', n(need, 0))}</p>}
      </section>
      <section className="card goal-ask goal-macros">
        <h2>{w('goalSplit')}</h2>
        <GoalSplit grams={grams} kcal={kcal ?? 0} fixed={fixed} change={next => change({ ...numbers, ...next })} />
        {MACROS.map((macro) => (
          <div className="goal-macro" key={macro}>
            <MacroDot macro={macro} />
            <span className="goal-macro__name">
              {fixed.includes(macro) ? (
                <button type="button" className="goal-unlock"
                  aria-label={w('goalUnlock').replace('{name}',w(macro))}
                  onClick={() => setFixed(old => old.filter(m => m !== macro))}>
                  {w(macro)} <small>{w('goalFixed')} ×</small>
                </button>
              ) : w(macro)}
              {whole && !!numbers[macro] && <small>{percentText(parts[macro])}</small>}
            </span>
            <NumberField
              label={w(macro) + ' (g)'}
              digits={6}
              decimal
              clears
              value={numbers[macro] ?? null}
              onChange={(value) => {
                setFixed(old => [...old.filter(m => m !== macro), ...(value ? [macro] : [])]);
                change({ ...numbers, [macro]: value });
              }}
              write={(value) => n(value)}
              invalid={wrong(numbers[macro])}
              describedBy={wrong(numbers[macro]) ? 'goal-macro-say' : undefined}
            />
            <i aria-hidden="true">g</i>
          </div>
        ))}
        {MACROS.some((macro) => wrong(numbers[macro])) && (
          <p className="goal-say" data-wrong="" id="goal-macro-say" role="alert">
            {w('goalNumber')}
          </p>
        )}
        <Balance numbers={numbers} fill={(carbs) => change({ ...numbers, carbs })} />
      </section>
    </>
  );
}

/** Whether the three make up the calories, and the one tap that lets the carbohydrates take the rest. */
function Balance({ numbers: { kcal, protein, carbs, fat }, fill }: { numbers: Numbers; fill(carbs: number): void }) {
  const { w, n } = useWords();
  if (!kcal) return null;
  if (!protein || !fat) {
    const excess = energyOf({protein: protein ?? 0, carbs: carbs ?? 0, fat: fat ?? 0}) - kcal;
    return excess > CLOSE ? <p role="alert" className="goal-balance">{w('goalTooMuch').replace('{a}',n(excess,0)).replace('{n}',n(kcal,0))}</p> : null;
  }
  const energy = energyOf({ protein, fat, carbs: carbs ?? 0 });
  const rest = Math.round(carbsLeft(kcal, protein, fat));
  const over = energy - kcal;
  if (Math.abs(over) <= CLOSE)
    return (
      <p className="goal-balance" data-fits="" role="status">
        <CheckIcon size={16} />
        {w('goalFits').replace('{n}', n(kcal, 0))}
      </p>
    );
  return (
    <div className="goal-balance">
      <p role="status">
        {w(over > 0 ? 'goalTooMuch' : 'goalSpread')
          .replace('{a}', n(over > 0 ? over : energy, 0))
          .replace('{n}', n(kcal, 0))}
      </p>
      {rest > 0 && (
        <button type="button" className="goal-tinted" onClick={() => fill(rest)}>
          {w('goalFill')}
        </button>
      )}
    </div>
  );
}

/** What the goal was worked out from, and the way to work it out again. */
export function OwnCard({ body, kg, moved, start }: { body: BodyProfile | undefined; kg: number | null; moved: number | null; start(): void }) {
  const { w } = useWords();
  const { formatBodyweight, unitLabel } = useWeights();
  const own = useOwnWords(body ?? {}, kg);
  const now = own.weight && w('ownNow').replace('{weight}', own.weight);
  // Three lines without a label each: the last one says that it is about the day.
  const day = w('ownDay').replace('{day}', own.day.charAt(0).toLowerCase() + own.day.slice(1));
  const lines = body ? [[own.aim, now].filter(Boolean).join(' · '), own.about, day] : [w('ownNone')];
  return (
    <section className="card goal-ask goal-own">
      <h2>{w('about')}</h2>
      <p>
        {lines.map((line) => (
          <span key={line}>{line}</span>
        ))}
      </p>
      {moved && (
        <p className="goal-moved">
          {w(moved < 0 ? 'ownLighter' : 'ownHeavier')
            .replace('{n}', formatBodyweight(Math.abs(moved)))
            .replace('{unit}', unitLabel)}
        </p>
      )}
      <button type="button" className="goal-tinted" onClick={start}>
        {w(body ? 'ownAgain' : 'ownStart')}
      </button>
    </section>
  );
}

/** Whose recommended amounts vitamins and minerals are compared with; stored with the tap. */
export function Compare({ profile, choose }: { profile: Goals['profile']; choose(profile: Goals['profile']): void }) {
  const { w } = useWords();
  const [open, setOpen] = useState(false);
  const names = { m: w('goalMen'), f: w('goalWomen'), none: w('goalNoCompare') };
  const chosen = profile ?? 'none';
  return (
    <section className="card goal-rows">
      <button type="button" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}>
        <span>{w('goalCompare')}</span>
        <b>{names[chosen]}</b>
        <ChevronRightIcon size={16} />
      </button>
      <Sheet open={open} title={w('goalCompare')} onClose={() => setOpen(false)}>
        <div className="card goal-choice" role="radiogroup" aria-label={w('goalCompare')}>
          {(['m', 'f', 'none'] as const).map((value) => (
            <button
              type="button"
              key={value}
              role="radio"
              aria-checked={value === chosen}
              onClick={() => {
                if (value !== chosen) choose(value === 'none' ? undefined : value);
                setOpen(false);
              }}
            >
              <span>{names[value]}</span>
              {value === chosen && <CheckIcon />}
            </button>
          ))}
        </div>
        <p className="goal-note">{w('goalCompareNote')}</p>
      </Sheet>
    </section>
  );
}
