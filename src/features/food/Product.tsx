import { useRef, useState } from 'react';
import { useWords } from '../../i18n/v5';
import { slots } from '../../core/model/v5';
import { expand, sum } from '../../core/food/nutrition';
import { choicesOf, countedIn, countsOf, countText, measureText, measureWord, stepped } from '../../core/food/measures';
import { entry } from '../../storage/services/foodService';
import { AmountStepper, validAmount } from './AmountField';
import { slotWords, useAmountText } from './amountText';
import { useFlow } from './context';
import { Facts } from './Facts';
import { Heart, standard, suggested } from './Result';
import './product.css';

/** One food and how much of it: every amount is entered here. */
export function ProductPage() {
  const { page, data, open, book } = useFlow(),
    { w, n, language } = useWords(),
    amounts = useAmountText();
  const food = page.food!,
    row = page.row,
    // The amount of last time comes with the page; without one it is the usual piece.
    start = page.amount ?? row?.amount ?? countsOf(food)[0]?.grams ?? standard(food);
  const choices = choicesOf(food),
    choiceOf = (amount: number) => choices.find((choice) => Math.abs(choice.amount - amount) < 0.01);
  /** What − and + count in: the unit of the amount that is chosen, a banana or a decilitre. */
  const [measure, setMeasure] = useState(() => (choiceOf(start) ?? { measure: countedIn(food, start) }).measure),
    [amount, setAmount] = useState(start),
    [slot, setSlot] = useState(row?.slot ?? page.slot ?? suggested());
  const card = useRef<HTMLElement>(null);
  const valid = validAmount(amount),
    items = valid ? [{ food, amount }] : [],
    chosen = choiceOf(amount),
    count = measure && amount / measure.grams;

  function save() {
    if (!valid) return card.current?.querySelector('input')?.focus();
    if (page.ingredient) return page.ingredient(food, amount);
    book(
      [row ? { ...row, slot, amount } : entry({ date: data.day, food, slot, amount })],
      row ? [row] : [],
      row ? undefined : `${food.name} · ${amounts.text(food, amount)} ${w(slotWords[slot].said)}`,
    );
  }
  const kcal = n(sum(items, 'kcal').value, 0) + ' kcal';
  return (
    <div className="food-page">
      <section className="card product" ref={card}>
        <div className="product__head">
          <h2>{food.name}</h2>
          <Heart food={food} />
        </div>
        <p className="product__source">
          {(food.source === 'meal'
            ? [w('ownMeal')]
            : [
                food.source === 'BLV' ? w('blvSource') : food.brand || (food.source === 'own' && w('ownProduct')),
                food.source === 'OFF' && 'Open Food Facts',
                // The number a package prints, to compare with.
                food.values.kcal !== undefined &&
                  `${n(food.values.kcal, 0)} kcal ${w('perBase')} ${food.unit === 'portion' ? w('portion') : food.base + ' ' + food.unit}`,
              ]
          ).flatMap((part) => (part ? [<span key={part}>{part}</span>, ' '] : []))}
        </p>
        <AmountStepper
          amount={amount}
          change={(next) => {
            setAmount(next);
            // Typed grams are grams, unless they are one of the amounts below.
            if (next !== amount) setMeasure(choiceOf(next)?.measure ?? null);
          }}
          step={(up) => setAmount(stepped(food, valid ? amount : start, up, measure))}
          unit={amounts.unit(food, amount)}
          label={w('amount')}
        />
        {food.unit !== 'portion' && countsOf(food).length > 0 && (
          <p className="product__count">
            {valid && measure && count
              ? (food.source === 'BLV' ? w('circa') + '\u00a0' : '') + measureText(measure, count, language, n(count, 2))
              : '\u00a0'}
          </p>
        )}
        <div
          className="amount-choices"
          role="group"
          aria-label={w('amount')}
          data-plain={choices.some((choice) => choice.measure) ? undefined : ''}
        >
          {choices.map((choice) => (
            <button
              key={choice.amount}
              aria-pressed={choice === chosen}
              onClick={() => {
                if (document.activeElement instanceof HTMLInputElement) document.activeElement.blur();
                setAmount(choice.amount);
                setMeasure(choice.measure);
              }}
            >
              <b>{countText(choice.count, n(choice.count))}</b>{' '}
              <span>{choice.measure ? measureWord(choice.measure, choice.count, language) : food.unit}</span>
            </button>
          ))}
        </div>
        <Facts items={items} />
        {food.source === 'meal' && (
          <ul className="product__parts" aria-label={w('ingredients')}>
            {expand({ food, amount: valid ? amount : start }).map((part, i) => (
              <li key={i}>
                <span>{part.food.name}</span>
                {amounts.about(part.food, part.amount)}
              </li>
            ))}
          </ul>
        )}
      </section>
      {!page.ingredient && (
        <div className="choice-bar" role="group" aria-label={w('move')}>
          {slots.map((k) => (
            <button key={k} aria-pressed={slot === k} aria-label={w(k)} onClick={() => setSlot(k)}>
              {w(slotWords[k].short)}
            </button>
          ))}
        </div>
      )}
      {row ? (
        <button className="food-quiet" onClick={() => book([], [row])}>
          {w('remove')}
        </button>
      ) : (
        food.source !== 'meal' && (
          <button className="link" onClick={() => open({ ...page, kind: 'manual' })}>
            {w('adjustValues')}
          </button>
        )
      )}
      <div className="food-foot">
        <button className="primary" aria-disabled={!valid} onClick={save}>
          {valid
            ? w(page.ingredient ? 'toMeal' : row ? 'save' : slotWords[slot].to) + ' · ' + kcal
            : w('amountMissing')}
        </button>
      </div>
    </div>
  );
}
