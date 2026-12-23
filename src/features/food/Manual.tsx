import { MAX_FOOD_AMOUNT } from '../../core/model/v5';
import { useEffect, useRef, useState } from 'react';
import { useWords } from '../../i18n/v5';
import type { Product, Values } from '../../core/model/v5';
import { createId } from '../../core/ids';
import { nowIso } from '../../core/clock';
import { measuresOf } from '../../core/food/measures';
import { remember } from '../../storage/services/foodService';
import { useFlow } from './context';
import { numeric, shown } from './decimal';
import { FormField, type Word } from './FormField';
import { MACROS } from './macros';
import { useDraft } from './useDraft';

const values = ['kcal', ...MACROS] as const;
const amounts = [...values, 'portion'] as const;
type Amount = (typeof amounts)[number];
type Key = 'name' | Amount;
type Form = { name: string; brand: string; unit: Product['unit'] } & Record<Amount, string>;
const empty: Record<Amount, string> = { kcal: '', protein: '', carbs: '', fat: '', portion: '' };

/** A food of one's own, or the values of a food as its label says them. */
export function Manual() {
  const { data, page, write, open } = useFlow(),
    { w, language } = useWords();
  const p = page.food?.source !== 'meal' ? page.food : undefined;
  // One form makes one food, however often it is stored.
  const [id] = useState(p?.id ?? (page.code ? 'own-' + page.code : createId('food')));
  // A household measure is not lost with a correction: it becomes the portion, to be seen and changed here.
  const known: Partial<Record<Amount, number>> = { ...p?.values, portion: p?.portion ?? (p && measuresOf(p)[0]?.grams) };
  const stored = Object.fromEntries(amounts.map((key) => [key, shown(known[key], language)])) as Record<Amount, string>;
  const { draft, change, settle } = useDraft<Form>(`food:${p?.id ?? page.code ?? ''}:${page.query ?? ''}`, () => ({
    // As it will stand in every list: «Protein-Shake», also where it was searched for in small letters.
    name: p?.name ?? (page.query ?? '').replace(/^\p{Ll}/u, (letter) => letter.toUpperCase()),
    brand: p?.brand ?? '',
    unit: p?.unit ?? 'g',
    ...stored,
  }));
  const [errors, setErrors] = useState<Partial<Record<Key, Word>>>({}),
    [attempt, setAttempt] = useState(0);
  const form = useRef<HTMLDivElement>(null);
  useEffect(() => {
    form.current?.querySelector<HTMLInputElement>('[aria-invalid="true"]')?.focus();
  }, [attempt]);
  const { unit } = draft;

  /** What a field holds: untouched, the number that is stored and not its rounded text. */
  const read = (key: Amount) =>
    p && unit === p.unit && draft[key] === stored[key] ? known[key]! : numeric(draft[key]);

  function save() {
    const wrong: typeof errors = {},
      entered: Values = {};
    if (!draft.name.trim()) wrong.name = 'nameMissing';
    for (const key of values) {
      if (!draft[key]) {
        if (key === 'kcal') wrong.kcal = 'kcalMissing';
        continue;
      }
      const value = read(key);
      if (value >= 0 && value <= MAX_FOOD_AMOUNT) entered[key] = value;
      else wrong[key] = 'numberWrong';
    }
    const portion = unit !== 'portion' && draft.portion ? read('portion') : undefined;
    if (portion !== undefined && !(portion > 0 && portion <= MAX_FOOD_AMOUNT)) wrong.portion = 'numberWrong';
    setErrors(wrong);
    if (Object.keys(wrong).length) return setAttempt(attempt + 1);
    // What stays empty is unknown; the nutrients this form does not show stay with their unit.
    const rest: Values = unit === p?.unit ? { ...p.values } : {};
    for (const key of values) delete rest[key];
    const food: Product = {
      id,
      name: draft.name.trim(),
      brand: draft.brand.trim(),
      unit,
      source: 'own',
      version: nowIso(),
      base: unit === 'portion' ? 1 : 100,
      values: { ...rest, ...entered },
      code: p?.code ?? page.code,
      portion,
    };
    const existing = data.library.find((x) => x.id === id);
    write(
      () => remember(food),
      () => {
        settle();
        open({ ...page, kind: 'product', food, amount: existing?.food.unit === unit ? existing.last : undefined });
      },
    );
  }
  const field = (key: Key) => ({
    value: draft[key],
    error: errors[key],
    change: (value: string) => {
      change((now) => ({ ...now, [key]: value }));
      setErrors(({ [key]: _, ...others }) => others);
    },
  });
  return (
    <div className="food-page" ref={form}>
      <section className="card form">
        <FormField label={w('name')} {...field('name')} />
        <div className="form-field">
          <span id="per">{w('valuesPer')}</span>
          <div className="choice-bar" role="group" aria-labelledby="per">
            {(['g', 'ml', 'portion'] as const).map((k) => (
              <button
                key={k}
                aria-pressed={unit === k}
                onClick={() => {
                  if (k === unit) return;
                  setErrors({});
                  // Stored numbers belong to their unit. Typed ones stay as they were typed.
                  change((now) => ({ ...now, unit: k, ...(p && (k === p.unit ? stored : empty)) }));
                }}
              >
                {k === 'portion' ? w(k) : '100 ' + k}
              </button>
            ))}
          </div>
        </div>
        <div className="form__rows">
          <FormField mode="decimal" label={w('kcal')} unit="kcal" {...field('kcal')} />
          {MACROS.map((macro) => (
            <FormField key={macro} mode="decimal" macro={macro} label={w(macro)} unit="g" {...field(macro)} />
          ))}
        </div>
        <p>{w('emptyUnknown')}</p>
      </section>
      <section className="card form">
        <FormField
          optional
          label={w('brand')}
          value={draft.brand}
          change={(brand) => change((now) => ({ ...now, brand }))}
        />
        {unit !== 'portion' && (
          <div className="form__rows">
            <FormField
              optional
              mode="decimal"
              label={w(unit === 'g' ? 'portionWeighs' : 'portionHolds')}
              unit={unit}
              {...field('portion')}
            />
          </div>
        )}
        {page.code && <p>{w('codeKept').replace('{code}', page.code)}</p>}
      </section>
      <div className="food-foot">
        <button className="primary" onClick={save}>
          {w('saveAndAmount')}
        </button>
      </div>
    </div>
  );
}
