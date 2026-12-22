import { useEffect, useRef, useState } from 'react';
import { PencilIcon, PlusIcon, TrashIcon } from '../../components/Icons';
import { useToast } from '../../components/Toast';
import { useWords } from '../../i18n/v5';
import type { Ingredient, Recipe } from '../../core/model/v5';
import { createId } from '../../core/ids';
import { nowIso } from '../../core/clock';
import { expand, sum, type Portion } from '../../core/food/nutrition';
import { entry, remember, removeFood, restoreFood } from '../../storage/services/foodService';
import { AmountField, AmountStepper, validAmount } from './AmountField';
import { slotWords, useAmountText } from './amountText';
import { useFlow } from './context';
import { Facts } from './Facts';
import { FormField } from './FormField';
import { SymbolIcon } from './icons';
import { MacroRing } from './macros';
import { Plus } from './Plus';
import { suggested } from './Result';
import { useDraft } from './useDraft';
import './product.css';

/** The user's own meals: a tap on the name chooses how much, the plus enters what the row says. */
export function OwnMeals() {
  const { page, open, data, book } = useFlow(),
    { w, n } = useWords(),
    amounts = useAmountText();
  const meals = data.library.flatMap(({ food, last }) => (food.source === 'meal' ? [{ food, amount: last ?? 1 }] : []));
  if (!meals.length)
    return (
      <section className="card meals-empty">
        <SymbolIcon name="meals" />
        <h2>{w('mealsEmpty')}</h2>
        <p>{w('mealsWhy')}</p>
        <button className="primary" onClick={() => open({ kind: 'recipe' })}>
          {w('firstMeal')}
        </button>
      </section>
    );
  return (
    <>
      <ul className="meal-cards">
        {meals.map(({ food, amount }) => {
          const items = [{ food, amount }];
          return (
            <li key={food.id} className="meal-card">
              <MacroRing items={items} size={36} />
              <button className="meal-card__main" onClick={() => open({ kind: 'product', slot: page.slot, food, amount })}>
                <b>{food.name}</b>
                <small>
                  {amounts.text(food, amount)} · {n(sum(items, 'kcal').value, 0)}
                  {'\u00a0'}kcal
                </small>
              </button>
              <button
                className="round round--plain"
                aria-label={food.name + ' · ' + w('edit')}
                onClick={() => open({ kind: 'recipe', meal: food })}
              >
                <PencilIcon size={18} />
              </button>
              <Plus
                round
                name={food.name}
                add={() => {
                  const slot = page.slot ?? suggested();
                  book(
                    [entry({ date: data.day, slot, food, amount })],
                    [],
                    amounts.entered(food, amount, slotWords[slot].said),
                  );
                }}
              />
            </li>
          );
        })}
      </ul>
      <button className="food-outline" onClick={() => open({ kind: 'recipe' })}>
        <PlusIcon size={18} />
        {w('newMeal')}
      </button>
    </>
  );
}

type Line = Ingredient & { key: string };
type Draft = { name: string; lines: Line[]; portions: number };
const linesOf = (items: Ingredient[]): Line[] => items.map((item) => ({ ...item, key: createId('line') }));

/** A meal being put together: its name, what is in it, and how many portions that makes. */
export function RecipePage() {
  const { page, open, above, data, write, back } = useFlow(),
    { w, n } = useWords(),
    amounts = useAmountText(),
    toast = useToast(),
    meal = page.meal;
  const eaten = page.slot ? data.rows.filter((row) => row.slot === page.slot) : [];
  const { draft, change, settle } = useDraft<Draft>(
    'meal:' + (meal ? meal.id + meal.version : eaten.map((row) => row.id + row.amount).join()),
    () => ({
      name: meal?.name ?? '',
      lines: linesOf(meal?.ingredients ?? eaten.flatMap(expand)),
      portions: meal?.yield ?? 1,
    }),
  );
  // One page makes one meal, however often it is stored.
  const [id] = useState(meal?.id ?? createId('meal'));
  const [asked, setAsked] = useState(0);
  const here = useRef<HTMLDivElement>(null),
    alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const { name, lines, portions } = draft;
  const wrong = lines.some((line) => !validAmount(line.amount)) || !validAmount(portions);
  const missing = !name.trim() ? 'nameMissing' : !lines.length ? 'ingredientMissing' : wrong ? 'numberWrong' : null;
  // One portion, whatever still has to be corrected.
  const known = lines.filter((line) => validAmount(line.amount)),
    one = validAmount(portions) ? known.map(({ food, amount }) => ({ food, amount: amount / portions })) : [];
  const kcal = n(sum(one, 'kcal').value, 0) + '\u00a0kcal';
  useEffect(() => {
    if (asked) here.current?.querySelector<HTMLInputElement>('[aria-invalid="true"]')?.focus();
  }, [asked]);

  const basket = ({ name, lines }: Draft) => ({ name: name.trim() || w('newMeal'), items: lines });
  const without = (keys: string[]) =>
    change((now) => ({ ...now, lines: now.lines.filter((line) => !keys.includes(line.key)) }));

  function add() {
    let times = 0;
    open({
      kind: 'search',
      basket: basket(draft),
      ingredient(items) {
        const added = linesOf(items.flatMap(expand)),
          [{ food, amount }] = items as [Portion];
        const next = change((now) => ({ ...now, lines: [...now.lines, ...added] }));
        above({ basket: basket(next), added: ++times }, true);
        toast({
          message:
            items.length > 1
              ? `${items.length} ${w('ingredientCounts')} ${w('forMeal')}`
              : amounts.entered(food, amount, 'forMeal'),
          action: {
            label: w('undo'),
            run: () => above({ basket: basket(without(added.map((line) => line.key))) }),
          },
        });
      },
    });
  }
  function take(line: Line, at: number) {
    without([line.key]);
    toast({
      message: `${line.food.name} ${w('taken')}`,
      action: {
        label: w('undo'),
        run: () => change((now) => ({ ...now, lines: [...now.lines.slice(0, at), line, ...now.lines.slice(at)] })),
      },
    });
  }
  /** The page goes once it is stored, unless Back was quicker. */
  const leave = (message: string, undo?: () => void) => {
    settle();
    if (alive.current) back();
    toast({ message, ...(undo ? { action: { label: w('undo'), run: undo } } : {}) });
  };
  function save() {
    if (missing) return setAsked(asked + 1);
    const food: Recipe = {
      id,
      name: name.trim(),
      source: 'meal',
      ingredients: lines.map(({ food, amount }) => ({ food, amount })),
      yield: portions,
      unit: 'portion',
      version: nowIso(),
    };
    write(() => remember(food), () => leave(`${food.name} ${w('stored')}`));
  }
  function remove() {
    const saved = data.library.find((row) => row.id === meal!.id);
    if (!saved) return;
    write(
      () => removeFood(saved.id),
      () => leave(`${saved.food.name} ${w('taken')}`, () => write(() => restoreFood(saved), undefined, true)),
    );
  }
  return (
    <div className="food-page" ref={here}>
      <section className="card form">
        <FormField
          label={w('name')}
          placeholder={w('mealExample')}
          value={name}
          change={(name) => change((now) => ({ ...now, name }))}
          error={asked && !name.trim() ? 'nameMissing' : undefined}
        />
      </section>
      <section className="meal-lines">
        <h2>{w('ingredients')}</h2>
        {lines.length > 0 ? (
          <ul>
            {lines.map((line, at) => (
              <li key={line.key} className="meal-line">
                <span className="meal-line__text">
                  <b>{line.food.name}</b>
                  <small>
                    {validAmount(line.amount) ? n(sum([line], 'kcal').value, 0) : '–'}
                    {'\u00a0'}kcal
                  </small>
                </span>
                <AmountField
                  amount={line.amount}
                  change={(amount) =>
                    change((now) => ({
                      ...now,
                      lines: now.lines.map((other) => (other.key === line.key ? { ...other, amount } : other)),
                    }))
                  }
                  unit={amounts.unit(line.food, line.amount)}
                  label={line.food.name + ' · ' + w('amount')}
                />
                <button aria-label={w('remove') + ' · ' + line.food.name} onClick={() => take(line, at)}>
                  <TrashIcon size={18} />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p role={asked ? 'alert' : undefined} data-missing={asked ? '' : undefined}>
            {w(asked ? 'ingredientMissing' : 'noIngredients')}
          </p>
        )}
        <button className="food-outline" onClick={add}>
          <PlusIcon size={18} />
          {w('ingredient')}
        </button>
      </section>
      <section className="card product">
        <h2>{w('yield')}</h2>
        <AmountStepper
          amount={portions}
          change={(portions) => change((now) => ({ ...now, portions }))}
          step={(up) =>
            change((now) => {
              const count = validAmount(now.portions) ? now.portions : 1;
              return { ...now, portions: Math.max(1, up ? Math.floor(count) + 1 : Math.ceil(count) - 1) };
            })
          }
          unit={amounts.unit({ unit: 'portion' }, portions)}
          label={w('yield')}
        />
        {validAmount(portions) && known.length > 0 && (
          <p className="product__count">
            {w('makes').replace('{portions}', amounts.text({ unit: 'portion' }, portions)).replace('{kcal}', kcal)}
          </p>
        )}
        <Facts items={one} />
      </section>
      {meal && (
        <button className="food-quiet" onClick={remove}>
          {w('removeMeal')}
        </button>
      )}
      <div className="food-foot">
        <button className="primary" aria-disabled={!!asked && !!missing} onClick={save}>
          {w(asked && missing ? missing : 'save')}
        </button>
      </div>
    </div>
  );
}
