import { useState } from 'react';
import { units, type Nutrient } from '../../core/model/v5';
import { expand, reference, remainder, sum } from '../../core/food/nutrition';
import { useWords } from '../../i18n/v5';
import { useFlow } from './context';
import { MACROS, Meter } from './macros';
import './nutrients.css';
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
  return (
    <>
      {macro ? (
        [macro, ...MACROS.filter((g) => g !== macro)].map((k) => {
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
