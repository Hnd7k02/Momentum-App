import { useRef, useState } from 'react';
import { units, type Goals } from '../../core/model/v5';
import { bmiLimits, carbsLeft, manualDeficit, reviewEstimate } from '../../core/food/nutrition';
import { saveGoal } from '../../storage/services/foodService';
import { useWords } from '../../i18n/v5';
import { useFlow } from './context';
import { numeric, Field, Choices } from './GoalFields';
import { adaptiveLab } from '../../core/food/adaptive';
import { useToday } from '../../app/useToday';
import { AdaptivePanel } from './Adaptive';
import './goals.css';
const keys = ['kcal', 'protein', 'fat', 'carbs'] as const;
export function GoalsPage() {
  const { w, n, language } = useWords(),
    {
      page,
      data: { goal, day, kg },
      write,
      home,
    } = useFlow();
  const current = useToday() === day;
  const [reviewOpen, setReview] = useState(!!page.adaptive);
  const adaptive = adaptiveLab && current && reviewOpen;
  const [auto, setAuto] = useState(false),
    [rest, setRest] = useState(false),
    [err, setErr] = useState(''),
    [profile, setProfile] = useState(goal?.profile);
  const [raw, set] = useState<Record<string, string>>(() =>
    Object.fromEntries(Object.entries(goal?.targets ?? {}).map(([k, v]) => [k, String(v)])),
  );
  const [sex, setSex] = useState<string>(''),
    [job, setJob] = useState(0),
    [sport, setSport] = useState(0),
    [pace, setPace] = useState(0),
    [maint, setMaint] = useState(0);
  const heading = useRef<HTMLDivElement>(null);
  // An unedited preview is not a manual choice. If the next calculation
  // offers maintenance only, restore the earlier draft instead.
  const beforePreview = useRef<{ fields: Record<string, string>; rest: boolean } | null>(null);
  const pal = Math.min(1.8, Number((1.4 + (job + sport) * 0.2).toFixed(1)));
  const val = (k: string) => numeric(raw[k] ?? '');
  const left = carbsLeft(val('kcal'), val('protein'), val('fat'));
  const field = (k: (typeof keys)[number] | 'age' | 'weight' | 'height' | 'target', unit: string) => (
    <Field key={k} label={w(k)} unit={unit} value={raw[k] ?? ''} change={(v) => set({ ...raw, [k]: v })} />
  );
  const delta = val('target') - val('weight');
  const changing = Number.isFinite(delta) && delta !== 0;
  const askForPace = changing && !manualDeficit(val('height'), val('weight'), val('target'));
  const review = reviewEstimate(
    val('age'), val('height'), val('weight'), val('target'), sex, pal, askForPace ? pace : 0,
  );
  const result = typeof review === 'string' ? null : review;
  const manualOnly = result?.targets === null;
  const sign = delta < 0 ? '−' : '+';
  const sexes = [
    ['m', w('male')],
    ['f', w('female')],
  ] as const;
  function calculate() {
    if (typeof review === 'string') {
      if (review === 'checkCurrentBMI' || review === 'checkGoalBMI') {
        const { currentMin, currentMax, goalMin, goalMax } = bmiLimits;
        const [min, max] = review === 'checkCurrentBMI' ? [currentMin, currentMax] : [goalMin, goalMax];
        return setErr(w(review).replace('{min}', n(min, 2)).replace('{max}', n(max, 2)));
      }
      return setErr(w(review));
    }
    if (review.targets) {
      beforePreview.current ??= { fields: Object.fromEntries(keys.map(k => [k, raw[k] ?? ''])), rest };
      set({ ...raw, ...Object.fromEntries(Object.entries(review.targets).map(([k, v]) => [k, String(v)])) });
      setRest(false);
    } else if (beforePreview.current) {
      set({ ...raw, ...beforePreview.current.fields });
      setRest(beforePreview.current.rest);
      beforePreview.current = null;
    }
    setMaint(review.maintenance);
    setErr('');
    setAuto(false);
    heading.current?.closest('.place__scroll')?.scrollTo({ top: 0 });
    heading.current?.focus({ preventScroll: true });
  }
  function save() {
    const targets: Goals['targets'] = {};
    for (const k of keys) {
      if (k === 'carbs' && rest) {
        if (!(left >= 0)) return setErr(w('negative'));
        targets.carbs = left;
      } else if (raw[k]) {
        if (!(val(k) > 0 && val(k) < 100000)) return setErr(w('invalid'));
        targets[k] = val(k);
      }
    }
    write(() => saveGoal({ id: day, targets, ...(profile ? { profile } : {}) }), home);
  }
  const tabs = (
    <div className="segments goal-tabs" tabIndex={-1} ref={heading}>
      {(['manual', 'calculate'] as const).map((k, i) => (
        <button
          key={k}
          aria-pressed={!adaptive && auto === !!i}
          onClick={() => {
            setReview(false);
            setAuto(!!i);
            if (i) setMaint(0);
            setErr('');
          }}
        >
          {w(k)}
        </button>
      ))}
      {adaptiveLab && current && (
        <button aria-pressed={adaptive} onClick={() => setReview(true)}>
          {language === 'de' ? 'Adaptiv' : 'Adaptive'}
        </button>
      )}
    </div>
  );
  if (adaptive) return <>{tabs}<AdaptivePanel /></>;
  return (
    <>
      {tabs}
      {auto ? (
        <div className="goal-panel" key="calculate" onInput={() => setErr('')} onClick={() => setErr('')}>
          <section className="card">
            <h2>{w('about')}</h2>
            <div className="goal-numbers">
              {field('age', w('years'))}
              {field('height', 'cm')}
              {field('weight', 'kg')}
              {field('target', 'kg')}
            </div>
            {kg && (
              <button className="link" onClick={() => set({ ...raw, weight: String(kg) })}>
                {w('gym')} · {n(kg)} kg
              </button>
            )}
            <Choices<string> label={w('sex')} options={sexes} value={sex} change={setSex} />
          </section>
          <section className="card">
            <Choices<number>
              label={w('activity')}
              options={[
                [0, w('desk')],
                [1, w('mixed')],
                [2, w('active')],
              ]}
              value={job}
              change={setJob}
            />
            <Choices<number>
              label={w('sport')}
              options={[
                [0, w('low')],
                [1, w('high')],
              ]}
              value={sport}
              change={setSport}
            />
            {manualOnly ? (
              <p>{w('manualEnergy')}</p>
            ) : askForPace ? (
              <Choices<number>
                label={w('planPace')}
                options={[
                  [200, sign + '200 kcal'],
                  [400, sign + '400 kcal'],
                ]}
                value={pace}
                change={setPace}
              />
            ) : (
              delta === 0 && (
                <div className="food-row">
                  <span>{w('maintain')}</span>
                  <b>±0 kcal</b>
                </div>
              )
            )}
          </section>
          <div aria-live="polite">
            {result && (
              <div className="goal-result">
                {result.targets && (
                  <div>
                    {w('dailyEnergy')}
                    <b>{n(result.targets.kcal, 0)} kcal</b>
                  </div>
                )}
                <div>
                  {w('estimate')}
                  <b>{n(result.maintenance, 0)} kcal</b>
                </div>
                {manualOnly && <div>PAL<b>{n(pal)}</b></div>}
              </div>
            )}
          </div>
          <p>
            {w('assume')} {manualOnly ? null : w('allocation') + ' PAL ' + n(pal) + '.'}
          </p>
        </div>
      ) : (
        <div className="goal-panel" key="manual" onInput={() => {
          beforePreview.current = null;
          setErr('');
        }}>
          {maint > 0 && (
            <div className="goal-result" role="status">
              <div>
                {w('estimate')}
                <b>{n(maint, 0)} kcal</b>
              </div>
              <div>
                PAL<b>{n(pal)}</b>
              </div>
            </div>
          )}
          <section className="card">
            {keys.map((k) =>
              k === 'carbs' && rest ? (
                <div key={k} className="food-row">
                  {w(k)}
                  <b>{left >= 0 ? n(left) : '–'} g</b>
                </div>
              ) : (
                field(k, units[k])
              ),
            )}
            <label className="food-row">
              {w('rest')}
              <input type="checkbox" checked={rest} onChange={() => setRest(!rest)} />
            </label>
          </section>
          <section className="card">
            <Choices<string>
              label={w('referenceGroup')}
              options={[['', w('noProfile')], ...sexes]}
              value={profile ?? ''}
              change={(v) => setProfile(v === 'm' || v === 'f' ? v : undefined)}
            />
            <p>{w('ref')}</p>
          </section>
        </div>
      )}
      {err && <p role="alert">{err}</p>}
      <button className="primary" onClick={auto ? calculate : save}>
        {w(auto ? (manualOnly ? 'enterTargets' : 'reviewGoals') : 'saveGoals')}
      </button>
    </>
  );
}
