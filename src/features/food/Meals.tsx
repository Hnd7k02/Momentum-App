import { useState } from 'react';
import { PencilIcon, TrashIcon } from '../../components/Icons';
import { useWords } from '../../i18n/v5';
import type { Ingredient, Recipe } from '../../core/model/v5';
import { createId } from '../../core/ids';
import { nowIso } from '../../core/clock';
import { expand, sum } from '../../core/food/nutrition';
import { remember, removeFood } from '../../storage/services/foodService';
import { useFlow } from './context';
import { Field, numeric } from './GoalFields';
import { Result } from './Result';

/** The user's own meals. */
export function OwnMeals() {
  const { open, data, write } = useFlow(),
    { w } = useWords();
  const meals = data.library.filter((s) => s.food.source === 'meal');
  return (
    <>
      <button className="primary" onClick={() => open({ kind: 'recipe' })}>
        + {w('new')}
      </button>
      {meals.map(
        ({ food }) =>
          food.source === 'meal' && (
            <section className="card" key={food.id}>
              <Result food={food} />
              <div className="food-row">
                <button className="link" onClick={() => open({ kind: 'recipe', meal: food })}>
                  <PencilIcon /> {w('edit')}
                </button>
                <button
                  onClick={() => {
                    if (window.confirm(w('remove') + ' · ' + food.name + '?')) write(() => removeFood(food.id));
                  }}
                >
                  {w('remove')}
                </button>
              </div>
            </section>
          ),
      )}
    </>
  );
}
export function RecipePage() {
  const { page, open, data, write, back, backToRecipe } = useFlow(),
    { w, n } = useWords(),
    meal = page.meal;
  const [draft, setDraft] = useState(() =>
    (meal?.ingredients ?? data.rows.filter((r) => r.slot === page.slot).flatMap(expand)).map((i) => ({
      ...i,
      amount: String(i.amount),
    })),
  );
  const items: Ingredient[] = draft.map(({ food, amount }) => ({ food, amount: numeric(amount) }));
  const [name, setName] = useState(meal?.name ?? ''),
    [raw, setRaw] = useState(String(meal?.yield ?? 1));
  const count = numeric(raw),
    valid =
      !!name.trim() &&
      items.length > 0 &&
      count > 0 &&
      count <= 1e7 &&
      items.every((i) => i.amount > 0 && i.amount <= 1e7);
  function save() {
    const food: Recipe = {
      id: meal?.id ?? createId('meal'),
      name: name.trim(),
      source: 'meal',
      ingredients: items,
      yield: count,
      unit: 'portion',
      version: nowIso(),
    };
    write(() => remember(food), back);
  }
  return (
    <>
      <section className="card">
        <Field text label={w('name')} value={name} change={setName} />
        {draft.map(({ food, amount }, i) => (
          <div className="food-row" key={i}>
            <Field
              label={food.name}
              value={amount}
              unit={food.unit === 'portion' ? w('portion') : food.unit}
              change={(v) => setDraft(draft.map((x, j) => (j === i ? { food, amount: v } : x)))}
            />
            <button
              aria-label={w('remove') + ' ' + food.name}
              onClick={() => setDraft(draft.filter((_, j) => i !== j))}
            >
              <TrashIcon />
            </button>
          </div>
        ))}
        <button
          className="link"
          onClick={() =>
            open({
              kind: 'search',
              ingredient: (food, amount) => {
                setDraft([...draft, ...expand({ food, amount }).map((i) => ({ ...i, amount: String(i.amount) }))]);
                backToRecipe();
              },
            })
          }
        >
          + {w('ingredient')}
        </button>
      </section>
      <section className="card">
        <Field label={w('yield')} value={raw} change={setRaw} />
        <div className="food-row">
          {w('portion')}
          <b>{valid ? n(sum(items, 'kcal').value / count, 0) : '–'} kcal</b>
        </div>
      </section>
      <button className="primary" disabled={!valid} onClick={save}>
        {w('save')}
      </button>
    </>
  );
}
