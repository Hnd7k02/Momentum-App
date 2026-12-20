import { useState } from 'react';
import { units, type Goals, type Nutrient } from '../../core/model/v5';
import { carbsLeft, estimate, expand, reference, remainder, sum } from '../../core/food/nutrition';
import { saveGoal } from '../../storage/services/foodService';
import { useWords } from '../../i18n/v5';
import { useFlow } from './context';
import { Meter } from './FoodScreen';
export const numeric = (s: string) =>
  /^(?:\d+([.,]\d*)?|[.,]\d+)$/.test(s.trim()) ? Number(s.replace(',', '.')) : NaN;
export function Field({
  label,
  value,
  change,
  unit = '',
  text = false,
}: {
  label: string;
  value: string;
  change: (v: string) => void;
  unit?: string;
  text?: boolean;
}) {
  return (
    <label className="food-row">
      <span className="stretch">{label}</span>
      <input
        maxLength={text ? 120 : 13}
        inputMode={text ? 'text' : 'decimal'}
        value={value}
        onChange={(e) => change(e.target.value)}
      />
      {unit}
    </label>
  );
}
const keys = ['kcal', 'protein', 'fat', 'carbs'] as const;
export function GoalsPage() {
  const { w, n } = useWords(),
    {
      data: { goal, day, kg },
      write,
      home,
    } = useFlow();
  const [auto, setAuto] = useState(false),
    [rest, setRest] = useState(false),
    [err, setErr] = useState(''),
    [profile, setProfile] = useState(goal?.profile);
  const [raw, set] = useState<Record<string, string>>(() =>
    Object.fromEntries(Object.entries(goal?.targets ?? {}).map(([k, v]) => [k, String(v)])),
  );
  const [sex, setSex] = useState(''),
    [job, setJob] = useState(0),
    [sport, setSport] = useState(0),
    [pace, setPace] = useState(0),
    [maint, setMaint] = useState(0);
  const pal = Math.min(1.8, Number((1.4 + (job + sport) * 0.2).toFixed(1)));
  const val = (k: string) => numeric(raw[k] ?? '');
  const left = carbsLeft(val('kcal'), val('protein'), val('fat'));
  const field = (k: (typeof keys)[number] | 'age' | 'weight' | 'height' | 'target', unit: string) => (
    <Field key={k} label={w(k)} unit={unit} value={raw[k] ?? ''} change={(v) => set({ ...raw, [k]: v })} />
  );
  function calculate() {
    const result = estimate(val('age'), val('height'), val('weight'), val('target'), sex, pal, pace);
    if (!result) return setErr(w('unsafe'));
    set({ ...raw, ...Object.fromEntries(Object.entries(result.targets).map(([k, v]) => [k, String(v)])) });
    setMaint(result.maintenance);
    setErr('');
    setAuto(false);
    setRest(false);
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
  return (
    <>
      <div className="segments">
        {(['manual', 'calculate'] as const).map((k, i) => (
          <button
            key={k}
            aria-pressed={auto === !!i}
            onClick={() => {
              setAuto(!!i);
              setErr('');
            }}
          >
            {w(k)}
          </button>
        ))}
      </div>
      {auto ? (
        <>
          <section className="card">
            {field('age', '')}
            {field('height', 'cm')}
            {field('weight', 'kg')}
            {kg && (
              <button className="link" onClick={() => set({ ...raw, weight: String(kg) })}>
                {w('gym')} · {n(kg)} kg
              </button>
            )}
            {field('target', 'kg')}
            <label className="food-row">
              {w('sex')}
              <select value={sex} onChange={(e) => setSex(e.target.value)}>
                <option value="">–</option>
                <option value="m">{w('male')}</option>
                <option value="f">{w('female')}</option>
              </select>
            </label>
            <label className="food-row">
              {w('activity')}
              <select value={job} onChange={(e) => setJob(+e.target.value)}>
                {(['desk', 'mixed', 'active'] as const).map((k, i) => (
                  <option key={k} value={i}>
                    {w(k)}
                  </option>
                ))}
              </select>
            </label>
            <label className="food-row">
              {w('sport')}
              <select value={sport} onChange={(e) => setSport(+e.target.value)}>
                <option value="0">{w('low')}</option>
                <option value="1">{w('high')}</option>
              </select>
            </label>
            <label className="food-row">
              {w('pace')}
              <select value={pace} onChange={(e) => setPace(+e.target.value)}>
                {[0, 200, 400].map((v) => (
                  <option key={v} value={v}>
                    {v ? '±' : ''}
                    {v} kcal
                  </option>
                ))}
              </select>
            </label>
          </section>
          <p>
            {w('assume')} PAL {n(pal)}.
          </p>
        </>
      ) : (
        <>
          {maint > 0 && (
            <p>
              {w('estimate')} · {n(maint)} kcal · PAL {n(pal)}
              <br />
              {w('assume')}
            </p>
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
            <label className="food-row">
              {w('nutrients')}
              <select
                value={profile ?? ''}
                onChange={(e) =>
                  setProfile(e.target.value === 'm' ? 'm' : e.target.value === 'f' ? 'f' : undefined)
                }
              >
                <option value="">–</option>
                <option value="m">{w('male')}</option>
                <option value="f">{w('female')}</option>
              </select>
            </label>
            <p>{w('ref')}</p>
          </section>
        </>
      )}
      {err && <p role="alert">{err}</p>}
      <button className="primary" onClick={auto ? calculate : save}>
        {w(auto ? 'calculate' : 'saveGoals')}
      </button>
    </>
  );
}
export function Nutrients() {
  const { w, n } = useWords(),
    {
      page,
      data: { rows, goal },
      open,
    } = useFlow(),
    [all, set] = useState(false);
  const refs = reference(goal?.profile);
  function line(k: Nutrient) {
    const { value, known, partial, total } = sum(rows, k),
      ref = refs[k];
    return (
      <div key={k} className="nut-row">
        <div className="food-row">
          <span>{w(k)}</span>
          {ref && <Meter value={value / ref} />}
          <span>
            {known
              ? (partial ? '≥ ' : '') + (ref ? n((value / ref) * 100, 0) + ' %' : n(value, 2) + ' ' + units[k])
              : '–'}
          </span>
        </div>
        {known > 0 && (ref || partial) ? (
          <small>
            {partial ? w('min') + ' ' : ''}
            {n(value, 2)}
            {ref ? ' / ' + ref : ''} {units[k]} · {known} {w('of')} {total} {w('ingredients')}
          </small>
        ) : null}
      </div>
    );
  }
  const macro = page.macro;
  const groups = ['carbs', 'fat', 'protein'] as const;
  return (
    <>
      {macro ? (
        [macro, ...groups.filter((g) => g !== macro)].map((k) => {
          const rest = k === 'protein' ? null : remainder(rows, k);
          return (
            <section className="card" key={k}>
              <b>{line(k)}</b>
              {k === 'protein' ? (
                rows.flatMap(expand).map((i, j) => (
                  <div key={j} className="food-row">
                    {i.food.name}
                    <span>{i.food.values.protein === undefined ? '–' : n(sum([i], 'protein').value) + ' g'}</span>
                  </div>
                ))
              ) : (
                <>
                  {(k === 'fat' ? (['sat', 'mono', 'poly'] as const) : (['sugar', 'starch'] as const)).map(line)}
                  <div className="food-row">
                    {w('other')}
                    <span>
                      {rest === 'conflict' ? w('conflict') : rest === null || !rows.length ? '–' : n(rest) + ' g'}
                    </span>
                  </div>
                  {k === 'carbs' && line('fibre')}
                </>
              )}
            </section>
          );
        })
      ) : (
        <>
          <section className="card">
            <h2>{w('vitamins')}</h2>
            {(['c', 'd', 'b12', 'folate', 'a', 'b6', 'e'] as const).slice(0, all ? 7 : 4).map(line)}
          </section>
          <section className="card">
            <h2>{w('minerals')}</h2>
            {(['magnesium', 'calcium', 'iron', 'zinc', 'potassium', 'iodine', 'selenium'] as const)
              .slice(0, all ? 7 : 4)
              .map(line)}
          </section>
          {!all && (
            <button className="link" onClick={() => set(true)}>
              {w('all')} ›
            </button>
          )}
          <button className="link" onClick={() => open({ kind: 'goals' })}>
            {goal?.profile ? w(goal.profile === 'f' ? 'female' : 'male') + ' · ' + w('ref') : w('profile')}
          </button>
        </>
      )}
      <p>{w('coverage')}</p>
      <details>
        <summary>{w('source')}</summary>
        <p>{w('sources')}</p>
        {rows.flatMap(expand).map(({ food }, i) => (
          <p key={i}>
            {food.name} · {food.source} · {food.version}
          </p>
        ))}
      </details>
    </>
  );
}
