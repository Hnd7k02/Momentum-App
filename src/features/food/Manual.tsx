import { useState } from 'react';
import { useWords } from '../../i18n/v5';
import type { Product, Values } from '../../core/model/v5';
import { createId } from '../../core/ids';
import { nowIso } from '../../core/clock';
import { remember } from '../../storage/services/foodService';
import { useFlow } from './context';
import { Field, numeric } from './GoalFields';
export function Manual() {
  const { data, page, write, open } = useFlow(),
    { w } = useWords();
  const p = page.food?.source !== 'meal' ? page.food : undefined;
  const [name, setName] = useState(p?.name ?? page.query ?? ''),
    [brand, setBrand] = useState(p?.brand ?? ''),
    [unit, setUnit] = useState<Product['unit']>(p?.unit ?? 'g'),
    [raw, setRaw] = useState<Record<string, string>>(() =>
      Object.fromEntries(Object.entries(p?.values ?? {}).map(([k, v]) => [k, String(v)])),
    );
  const [portion, setPortion] = useState(String(p?.portion ?? '')),
    [error, setError] = useState(false);
  function save() {
    const values: Values = {};
    for (const key of ['kcal', 'protein', 'carbs', 'fat'] as const) {
      if (key !== 'kcal' && !raw[key]) continue;
      const v = numeric(raw[key] ?? '');
      if (!(v >= 0 && v <= 1e7)) return setError(true);
      values[key] = v;
    }
    if (!name.trim() || (unit !== 'portion' && portion && !(numeric(portion) > 0 && numeric(portion) <= 1e7)))
      return setError(true);
    const code = p?.code ?? page.code;
    const id = p?.id ?? (code ? 'own-' + code : createId('food'));
    const food: Product = {
      id,
      name: name.trim(),
      brand,
      unit,
      source: 'own',
      version: nowIso(),
      base: unit === 'portion' ? 1 : 100,
      values: { ...(unit === p?.unit ? p.values : {}), ...values },
      code,
      portion: unit !== 'portion' && portion ? numeric(portion) : undefined,
    };
    for (const key of ['protein', 'carbs', 'fat'] as const) if (!raw[key]) delete food.values[key];
    const existing = data.library.find((x) => x.id === id);
    write(
      () => remember(food),
      () =>
        open({ ...page, kind: 'product', food, amount: existing?.food.unit === unit ? existing.last : undefined }),
    );
  }
  return (
    <>
      <section className="card">
        <Field text label={w('name')} value={name} change={setName} />
        <Field text label={w('brand')} value={brand} change={setBrand} />
        <div className="segments">
          {(['g', 'ml', 'portion'] as const).map((k) => (
            <button
              key={k}
              aria-pressed={unit === k}
              onClick={() => {
                if (k !== unit) {
                  setUnit(k);
                  setRaw({});
                  setPortion('');
                }
              }}
            >
              {k === 'portion' ? w(k) : '100 ' + k}
            </button>
          ))}
        </div>
        {(['kcal', 'protein', 'carbs', 'fat'] as const).map((k) => (
          <Field
            key={k}
            label={w(k)}
            value={raw[k] ?? ''}
            change={(v) => setRaw({ ...raw, [k]: v })}
            unit={k === 'kcal' ? k : 'g'}
          />
        ))}
        {unit !== 'portion' && <Field label={w('portion')} value={portion} change={setPortion} unit={unit} />}
        {page.code && (
          <p>
            {w('barcode')} · {page.code}
          </p>
        )}
      </section>
      {error && <p role="alert">{w('invalid')}</p>}
      <button className="primary" onClick={save}>
        {w('save')} ›
      </button>
    </>
  );
}
