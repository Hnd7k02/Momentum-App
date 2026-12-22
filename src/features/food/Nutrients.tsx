import { useState } from 'react';
import { ChevronDownIcon } from '../../components/Icons';
import { units, type Nutrient } from '../../core/model/v5';
import { sources } from '../../core/food/day';
import { labelsOf } from '../../core/food/names';
import { expand, reference, remainder, sum } from '../../core/food/nutrition';
import { percentText } from '../../i18n/typography';
import { useWords } from '../../i18n/v5';
import { useFlow } from './context';
import { MACROS, MacroDot, Meter, type Macro } from './macros';
import { useFigures } from './useFigures';
import './nutrients.css';

const vitamins = ['c', 'd', 'b12', 'folate', 'a', 'b6', 'e'] as const;
const minerals = ['magnesium', 'calcium', 'iron', 'zinc', 'potassium', 'iodine', 'selenium'] as const;
const parts: Record<Macro, readonly Nutrient[]> = {
  protein: [],
  carbs: ['sugar', 'starch', 'fibre'],
  fat: ['sat', 'mono', 'poly'],
};

export function Nutrients() {
  const { page, data } = useFlow(),
    { w } = useWords();
  const foods = new Map(data.rows.flatMap(expand).map(({ food }) => [food.id + food.version, food]));
  const macro = page.macro;
  return (
    <>
      {macro ? (
        <>
          {[macro, ...MACROS.filter((m) => m !== macro)].map((m) => (
            <MacroCard key={m} macro={m} />
          ))}
          <AtLeast of={MACROS.flatMap((m) => [m, ...parts[m]])} />
        </>
      ) : (
        <Micros />
      )}
      <details>
        <summary>
          {w('source')}
          <ChevronDownIcon size={18} className="opens-here" />
        </summary>
        <p>{w('sources')}</p>
        {[...foods].map(([key, food]) => (
          <p key={key}>
            {food.name} · {food.source} · {food.version}
          </p>
        ))}
      </details>
    </>
  );
}

/** What «≥» means, once and only where it stands. */
function AtLeast({ of }: { of: readonly Nutrient[] }) {
  const { data } = useFlow(),
    { w } = useWords();
  return of.some((nutrient) => sum(data.rows, nutrient).partial) ? <p>{w('atLeast')}</p> : null;
}

/** «139 / 110 mg» against a reference, and «8 von 9 Zutaten» only where one says nothing about it. */
function Coverage({ nutrient, limit }: { nutrient: Nutrient; limit?: number }) {
  const { data } = useFlow(),
    { w } = useWords(),
    { fine } = useFigures();
  const { value, known, partial, total } = sum(data.rows, nutrient);
  const words = [
    limit && `${fine(value)} / ${fine(limit)} ${units[nutrient]}`,
    partial && w('knownOf').replace('{known}', String(known)).replace('{all}', String(total)),
  ].filter(Boolean);
  return known && words.length ? <small>{words.join(' · ')}</small> : null;
}

/** One macro: how much of its goal, what it came from, and what it is made of. */
function MacroCard({ macro }: { macro: Macro }) {
  const {
      data: { rows, goal },
    } = useFlow(),
    { w, n } = useWords(),
    { fine, total } = useFigures(),
    [all, showAll] = useState(false);
  const limit = goal?.targets[macro],
    from = sources(rows, macro),
    labels = labelsOf(from.map(({ food }) => food)),
    // A list one longer than the cut is shown whole: its button would take the same row.
    shown = all || from.length <= 6 ? from : from.slice(0, 5),
    rest = macro === 'protein' ? null : remainder(rows, macro);
  const part = (k: Nutrient) => (
    <li key={k}>
      <span>
        {w(k)}
        <Coverage nutrient={k} />
      </span>
      <b>{sum(rows, k).known ? total(rows, k, fine) + ' ' + units[k] : '–'}</b>
    </li>
  );
  return (
    <section className="card macro-card">
      <h2>
        <MacroDot macro={macro} />
        {w(macro)}
        <span>
          <b>{total(rows, macro)}</b>
          {limit ? ` ${w('of')} ${n(limit, 0)}` : ''} g
        </span>
      </h2>
      {limit && <Meter value={sum(rows, macro).value / limit} macro={macro} />}
      <Coverage nutrient={macro} />
      {from.length > 0 && (
        <ul>
          {shown.map(({ food, value }, i) => (
            <li key={food.id}>
              <span className="macro-card__food">
                {labels[i]!.title}
                {labels[i]!.detail && <small>{labels[i]!.detail}</small>}
              </span>
              <b>{value === undefined ? '–' : fine(value) + ' g'}</b>
            </li>
          ))}
        </ul>
      )}
      {shown.length < from.length && (
        <button className="link" onClick={() => showAll(true)}>
          {w('allSources').replace('{count}', String(from.length))}
        </button>
      )}
      {macro !== 'protein' && rows.length > 0 && (
        <>
          <h3>{w('ofWhich')}</h3>
          <ul>
            {parts[macro].filter((k) => k !== 'fibre').map(part)}
            <li>
              <span>{w('other')}</span>
              <b>{rest === 'conflict' ? w('conflict') : rest === null ? '–' : fine(rest) + ' g'}</b>
            </li>
          </ul>
          {macro === 'carbs' && <ul className="macro-card__fibre">{part('fibre')}</ul>}
        </>
      )}
    </section>
  );
}

function Micros() {
  const {
      data: { goal },
      open,
    } = useFlow(),
    { w } = useWords(),
    [all, showAll] = useState(false);
  const lists = [
    ['vitamins', vitamins],
    ['minerals', minerals],
  ] as const;
  const shown = lists.flatMap(([, keys]) => (all ? keys : keys.slice(0, 4)));
  return (
    <>
      {lists.map(([name, keys]) => (
        <section key={name} className="card micro-card">
          <h2>{w(name)}</h2>
          {keys
            .filter((k) => shown.includes(k))
            .map((k) => (
              <Micro key={k} nutrient={k} />
            ))}
        </section>
      ))}
      <AtLeast of={shown} />
      {goal?.profile && <p>{w(goal.profile === 'f' ? 'needF' : 'needM')}</p>}
      <div className="micro-ways">
        {!all && (
          <button className="link" onClick={() => showAll(true)}>
            {w('all')}
          </button>
        )}
        <button className="link" onClick={() => open({ kind: 'goals' })}>
          {w(goal?.profile ? 'changeNeed' : 'compareNeed')}
        </button>
      </div>
    </>
  );
}

/** A vitamin or mineral against its reference; without one, its amount alone. */
function Micro({ nutrient }: { nutrient: Nutrient }) {
  const {
      data: { rows, goal },
    } = useFlow(),
    { w } = useWords(),
    { fine, total } = useFigures();
  const limit = reference(goal?.profile)[nutrient],
    { value, known } = sum(rows, nutrient);
  return (
    <div className="micro-row" data-unknown={!known || undefined}>
      <span>{w(nutrient)}</span>
      {limit ? <Meter value={value / limit} /> : <i />}
      <b>
        {!known
          ? '–'
          : limit
            ? total(rows, nutrient, (v) => percentText(Math.round((v / limit) * 100)))
            : total(rows, nutrient, fine) + ' ' + units[nutrient]}
      </b>
      <Coverage nutrient={nutrient} limit={limit} />
    </div>
  );
}
