import type { ReactNode } from 'react';
import { endsIn, WeightRuler } from '../../components/WeightRuler';
import { LockIcon } from '../../components/Icons';
import { NumberField } from '../../components/NumberField';
import { RulerField } from '../../components/RulerField';
import { useToday } from '../../app/useToday';
import { useWeights } from '../../app/useWeights';
import { diffInDays } from '../../core/dates';
import { goalRange, HEIGHT, pacesFor, PACES, suggest, type Gap, type Step } from '../../core/food/profile';
import type { BodyProfile } from '../../core/model/body';
import { formatShortDate } from '../../i18n/format';
import { useT } from '../../i18n/I18nProvider';
import { useWords } from '../../i18n/v5';
import type { OwnData } from '../../storage/services/goalsService';
import { shown } from './decimal';
import { Options } from './Options';

/** A weigh-in this long ago is asked about before anything is worked out from it. */
const LONG_AGO = 30;
/** Only one thing at a time is missing, and it is said in one place: under the control concerned. */
const SAY = 'goal-say';

interface Props {
  body: BodyProfile;
  weight: OwnData['weight'];
  change(answer: Partial<BodyProfile>): void;
  /** What this page still needs, once it may be said. */
  gap: Gap | null;
}

/** One theme of the page: its question, its control and, under it, what is missing. */
function Ask({ title, note, say, wrong, children }: { title: string; note?: string; say?: string | null; wrong?: boolean; children: ReactNode }) {
  return (
    <section className="card goal-ask">
      <h2>{title}</h2>
      {note && <p>{note}</p>}
      {children}
      <Say text={say} wrong={wrong} />
    </section>
  );
}
/** An answer that is missing is no mistake; a number that cannot be is one, and looks like it. */
function Say({ text, wrong }: { text?: string | null | undefined; wrong?: boolean | undefined }) {
  return text ? (
    <p className="goal-say" data-wrong={wrong ? '' : undefined} id={SAY} role="alert">
      {text}
    </p>
  ) : null;
}

/** The four questions, one page each. */
export function GoalQuestions({ step, ...props }: Props & { step: Step; weigh(): void }) {
  return step === 'aim' ? <Aim {...props} /> : step === 'about' ? <About {...props} /> : step === 'day' ? <Day {...props} /> : <Weight {...props} />;
}

const LINES = {
  lose: 'M4 7l6 6 3.5-3.5L20 16.5m0-5v5h-5',
  hold: 'M4 12h16m-4-4 4 4-4 4',
  gain: 'M4 17l6-6 3.5 3.5L20 7.5m0 5v-5h-5',
};
function Aim({ body, change, gap }: Props) {
  const { w } = useWords();
  const card = (value: keyof typeof LINES, title: string, note: string) => ({
    value,
    title,
    note,
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={LINES[value]} />
      </svg>
    ),
  });
  return (
    <>
      <Options
        look="cards"
        label={w('aimTitle')}
        options={[
          card('lose', w('aimLose'), w('aimLoseNote')),
          card('hold', w('aimHold'), w('aimHoldNote')),
          card('gain', w('aimGain'), w('aimGainNote')),
        ]}
        value={body.aim}
        // A goal weight and a step belong to the direction they were chosen for.
        change={(aim) => change({ aim, goalKg: undefined, pace: undefined })}
        describedBy={gap ? SAY : undefined}
      />
      <Say text={gap && w('aimOpen')} />
    </>
  );
}

function About({ body, change, gap }: Props) {
  const { w } = useWords();
  const at = gap?.at;
  return (
    <>
      <Ask title={w('sexTitle')} say={at === 'sex' ? w('sexOpen') : null}>
        <Options
          look="tiles"
          label={w('sexTitle')}
          options={[
            { value: 'm', title: w('male') },
            { value: 'f', title: w('female') },
          ]}
          value={body.sex}
          change={(sex) => change({ sex })}
          describedBy={at === 'sex' ? SAY : undefined}
        />
        <p>{w('sexNote')}</p>
      </Ask>
      <section className="card goal-ask">
        <label className="goal-line">
          <span>{w('birthYear')}</span>
          <NumberField
            label={w('birthYear')}
            digits={4}
            value={body.birthYear ?? null}
            onChange={(year) => change({ birthYear: year ?? undefined })}
            write={String}
            invalid={at === 'birthYear' && gap!.blocked}
            describedBy={at === 'birthYear' ? SAY : undefined}
          />
        </label>
        <Say text={at === 'birthYear' ? w(gap!.blocked ? 'birthYearLimit' : 'birthYearOpen') : null} wrong={gap?.blocked} />
      </section>
      <Ask title={w('height')} say={at === 'heightCm' ? w(gap!.blocked ? 'heightLimit' : 'heightOpen') : null} wrong={gap?.blocked}>
        <RulerField
          label={w('heightIn')}
          unit="cm"
          {...HEIGHT}
          step={1}
          major={10}
          rest={175}
          value={body.heightCm ?? null}
          onChange={(cm) => change({ heightCm: cm ?? undefined })}
          invalid={at === 'heightCm' && gap!.blocked}
          describedBy={at === 'heightCm' ? SAY : undefined}
        />
      </Ask>
      <p className="goal-private">
        <LockIcon size={16} />
        {w('aboutLocal')}
      </p>
    </>
  );
}

function Day({ body, change, gap }: Props) {
  const { w } = useWords();
  const at = gap?.at;
  const open = (is: Gap['at']) => (at === is ? w('dayLead') : null);
  return (
    <>
      <Ask title={w('activity')} note={w('dayWhat')} say={open('day')}>
        <Options
          look="rows"
          label={w('activity')}
          options={[
            { value: 0, title: w('desk'), note: w('daySeatedNote') },
            { value: 1, title: w('mixed'), note: w('dayMixedNote') },
            { value: 2, title: w('active'), note: w('dayActiveNote') },
          ]}
          value={body.day}
          change={(day) => change({ day })}
          describedBy={at === 'day' ? SAY : undefined}
        />
      </Ask>
      <Ask title={w('sport')} say={open('sport')}>
        <Options
          look="rows"
          label={w('sport')}
          options={[
            { value: 0, title: w('low'), note: w('sportLowNote') },
            { value: 1, title: w('high'), note: w('sportHighNote') },
          ]}
          value={body.sport}
          change={(sport) => change({ sport })}
          describedBy={at === 'sport' ? SAY : undefined}
        />
      </Ask>
    </>
  );
}

function Weight({ body, weight, change, gap, weigh }: Props & { weigh(): void }) {
  const { w, language } = useWords();
  const t = useT();
  const today = useToday();
  const { formatBodyweight, unitLabel, unit } = useWeights();
  const at = gap?.at;
  const { heightCm } = body;
  const aim = body.aim === 'hold' ? undefined : body.aim;
  const range = aim && heightCm && weight ? goalRange(heightCm, weight.kg, aim) : null;
  const ends = range && endsIn(unit, range);
  // The ruler begins at today's weight and goes the way the aim says.
  const start = range && (aim === 'lose' ? range.max : range.min);
  const inside = range && body.goalKg !== undefined && body.goalKg >= range.min && body.goalKg <= range.max;
  const outside = at === 'goalKg' && gap!.blocked;
  return (
    <>
      <section className="card goal-ask">
        <div className="goal-line">
          <div className="goal-now" role="status">
            <b>{w('weightNow')}</b>
            {weight && (
              <p>
                <strong>{formatBodyweight(weight.kg)}</strong> {unitLabel}
              </p>
            )}
            <small>{weight ? weighed(weight.date) : w('weightNone')}</small>
          </div>
          <button type="button" className="goal-tinted" onClick={weigh} aria-describedby={at === 'kg' ? SAY : undefined}>
            {w(weight ? 'weightChange' : 'weightEnter')}
          </button>
        </div>
        <Say text={at === 'kg' ? w(gap!.blocked ? 'weightLimit' : 'weightOpen') : at === 'aim' ? w('goalNoWeight') : null} />
      </section>
      {range && (
        <Ask title={w('target')} say={at === 'goalKg' && !outside ? w('goalWeightOpen') : null}>
          <WeightRuler
            label={w('goalWeightIn').replace('{unit}', t(`unit.${unit}.name`))}
            {...range}
            rest={start!}
            value={body.goalKg ?? null}
            onChange={(goalKg) => change({ goalKg: goalKg ?? undefined })}
            invalid={outside}
            describedBy={at === 'goalKg' && !outside ? SAY + ' goal-range' : 'goal-range'}
          />
          <p id="goal-range" className="goal-range goal-say" data-wrong={outside ? '' : undefined} role={outside ? 'alert' : undefined}>
            {w('goalWeightRange')
              .replace('{min}', shown(ends!.min, language))
              .replace('{max}', shown(ends!.max, language))
              .replace('{unit}', unitLabel)}
          </p>
        </Ask>
      )}
      {range && <Pace body={{ ...body, goalKg: inside ? body.goalKg : start! }} kg={weight!.kg} change={change} open={at === 'pace'} />}
    </>
  );
  function weighed(day: string) {
    const ago = diffInDays(day, today);
    if (ago === 0) return w('weighedToday');
    return w(ago > LONG_AGO ? 'weighedLong' : 'weighedOn').replace('{day}', formatShortDate(language, day, today));
  }
}

/** How far below or above the need: a step that leads to no target stands there with its reason. */
function Pace({ body, kg, change, open }: { body: BodyProfile; kg: number; change: Props['change']; open: boolean }) {
  const { w, n } = useWords();
  const year = Number(useToday().slice(0, 4));
  const at = (pace: 200 | 400) => suggest({ ...body, pace }, kg, year);
  // Down to a weight that is low for the height only the need is said, and nothing is taken off.
  const first = at(200);
  if (first?.kind === 'need' && first.why === 'underweight') return null;
  const possible = pacesFor(body, kg, year);
  const not = PACES.filter((pace) => !possible.includes(pace));
  const reason = not[0] && at(not[0]);
  const why = not.length === 2 ? w('paceNone') : not[0] && w(reason?.kind === 'need' && reason.why === 'high' ? 'paceHigh' : 'paceLow').replace('{n}', n(not[0], 0));
  return (
    <Ask title={w(body.aim === 'gain' ? 'paceMore' : 'paceLess')} say={open ? w('paceOpen') : null}>
      <Options
        look="tiles"
        label={w(body.aim === 'gain' ? 'paceMore' : 'paceLess')}
        options={PACES.map((pace) => ({
          value: pace,
          title: pace + ' kcal',
          note: w(pace === 200 ? 'paceSmall' : 'paceLarge'),
          off: not.includes(pace),
        }))}
        value={possible.find((pace) => pace === body.pace)}
        change={(pace) => change({ pace })}
        describedBy={[open && SAY, why && 'goal-why'].filter(Boolean).join(' ') || undefined}
      />
      {why && <p id="goal-why">{why}</p>}
    </Ask>
  );
}
