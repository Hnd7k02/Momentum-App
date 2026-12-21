import { useState } from 'react';
import { useWords } from '../../i18n/v5';
import { slots, type Slot } from '../../core/model/v5';
import { expand, sum } from '../../core/food/nutrition';
import { entry } from '../../storage/services/foodService';
import { useFlow } from './context';
import { numeric } from './GoalFields';
import { Heart, standard, suggested } from './Result';
import './product.css';
export function ProductPage() {
  const { page, data, open, book } = useFlow(),
    { n, w } = useWords();
  const food = page.food!,
    row = page.row,
    initial = page.amount ?? row?.amount ?? standard(food);
  const [raw, setRaw] = useState(String(initial)),
    [slot, setSlot] = useState(row?.slot ?? page.slot ?? suggested());
  const amount = numeric(raw),
    valid = amount > 0 && amount <= 1e7,
    items = valid ? [{ food, amount }] : [];
  const unit = food.unit === 'portion' ? w('portion') : food.unit;
  const step = food.unit === 'portion' ? 0.5 : 10;
  function save() {
    if (!valid) return;
    if (page.ingredient) return page.ingredient(food, amount);
    book([row ? { ...row, slot, amount } : entry({ date: data.day, food, slot, amount })], row ? [row] : []);
  }
  return (
    <>
      <section className="card">
        <div className="food-row">
          <h2 className="stretch">{food.name}</h2>
          <Heart food={food} />
        </div>
        <p>
          {food.source === 'meal'
            ? w('mine')
            : (food.brand ? food.brand + ' · ' : '') +
              (food.source === 'OFF' ? 'Open Food Facts · ODbL' : food.source === 'own' ? w('own') : 'BLV 7.1') +
              ' · ' +
              food.base +
              ' ' +
              unit +
              (food.code ? ' · ' + food.code : '')}
        </p>
        {!page.ingredient && (
          <label className="food-row">
            {w('move')}
            <select value={slot} onChange={(e) => setSlot(e.target.value as Slot)}>
              {slots.map((k) => (
                <option key={k} value={k}>
                  {w(k)}
                </option>
              ))}
            </select>
          </label>
        )}
        <div className="food-row quantity">
          <button onClick={() => setRaw(String(Math.max(step, (amount || 0) - step)))}>−</button>
          <input
            inputMode="decimal"
            aria-label={w('amount')}
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
          />
          {unit}
          <button onClick={() => setRaw(String((amount || 0) + step))}>+</button>
        </div>
        {food.source !== 'meal' && food.portion && (
          <div className="segments">
            {[0.5, 1].map((v) => (
              <button
                key={v}
                aria-pressed={amount === food.portion! * v}
                onClick={() => setRaw(String(food.portion! * v))}
              >
                {v === 1 ? '1' : '½'} {w('portion')}
              </button>
            ))}
          </div>
        )}
        {food.source === 'meal' &&
          items.flatMap(expand).map(({ food: f, amount: a }, i) => (
            <p key={i}>
              {f.name} · {n(a, 2)} {f.unit === 'portion' ? w('portion') : f.unit}
            </p>
          ))}
        <div className="food-stats">
          {(['protein', 'carbs', 'fat'] as const).map((k) => {
            const s = sum(items, k);
            return (
              <span key={k}>
                <b>{s.known ? (s.partial ? '≥ ' : '') + n(s.value) + ' g' : '–'}</b>
                {w(k)}
              </span>
            );
          })}
        </div>
      </section>
      <button className="primary" disabled={!valid} onClick={save}>
        {valid ? n(sum(items, 'kcal').value, 0) + ' kcal · ' + w(row ? 'save' : 'add') : w('invalid')}
      </button>
      {row ? (
        <button className="link" onClick={() => book([], [row])}>
          {w('remove')}
        </button>
      ) : (
        food.source !== 'meal' && (
          <button className="link" onClick={() => open({ ...page, kind: 'manual' })}>
            {w('edit')}
          </button>
        )
      )}
    </>
  );
}
