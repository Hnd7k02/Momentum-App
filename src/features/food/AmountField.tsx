import { MAX_FOOD_AMOUNT } from '../../core/model/v5';
import { useRef, useState } from 'react';
import { MinusIcon, PlusIcon } from '../../components/Icons';
import { onlyNumber } from '../../components/typedNumber';
import { useWords } from '../../i18n/v5';
import { numeric, shown } from './decimal';
import { keepInSight } from './keepInSight';
import './product.css';

export const validAmount = (amount: number) => amount > 0 && amount <= MAX_FOOD_AMOUNT;

/**
 * An amount with its unit directly beside it. A tap into it leaves the old
 * number standing grey: the first digit replaces it, and left empty it
 * stands again. Nothing is marked, and nothing nobody typed is read back
 * from its text. What cannot be an amount is handed on as no number, and
 * stays as it was typed.
 */
export function AmountField({
  amount,
  change,
  unit,
  label,
}: {
  amount: number;
  change: (amount: number) => void;
  unit: string;
  label: string;
}) {
  const { language } = useWords();
  const [typed, setTyped] = useState(''),
    [focused, setFocused] = useState(false);
  const before = useRef(amount);
  if (!focused && validAmount(amount)) before.current = amount;
  const grey = shown(before.current, language),
    text = focused || !validAmount(amount) ? typed : shown(amount, language);
  return (
    <label className="amount" data-missing={validAmount(amount) ? undefined : ''}>
      {/* As wide as the number, so the unit follows it. The field itself reaches to the left edge. */}
      <span className="amount__copy" aria-hidden="true">
        {text || grey}
      </span>
      <input
        type="text"
        inputMode="decimal"
        enterKeyHint="done"
        autoComplete="off"
        maxLength={9}
        aria-label={label}
        aria-invalid={!validAmount(amount)}
        value={text}
        placeholder={grey}
        onFocus={(event) => {
          keepInSight(event.currentTarget);
          setFocused(true);
          setTyped('');
          change(before.current);
        }}
        onChange={(event) => {
          const next = onlyNumber(event.target.value);
          setTyped(next);
          const value = next === '' ? before.current : numeric(next);
          change(validAmount(value) ? value : NaN);
        }}
        onBlur={() => setFocused(false)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') event.currentTarget.blur();
        }}
      />
      <span className="amount__unit">{unit}</span>
    </label>
  );
}

/** The amount between − and +. */
export function AmountStepper({
  amount,
  change,
  step,
  unit,
  label,
}: {
  amount: number;
  change: (amount: number) => void;
  step: (up: boolean) => void;
  unit: string;
  label: string;
}) {
  const { w } = useWords();
  const press = (up: boolean) => {
    // The number is chosen, not typed any more: the keyboard goes.
    if (document.activeElement instanceof HTMLInputElement) document.activeElement.blur();
    step(up);
  };
  return (
    <div className="stepper">
      <button aria-label={w('amountLess') + ' · ' + label} onClick={() => press(false)}>
        <MinusIcon size={20} />
      </button>
      <AmountField amount={amount} change={change} unit={unit} label={label} />
      <button aria-label={w('amountMore') + ' · ' + label} onClick={() => press(true)}>
        <PlusIcon size={20} />
      </button>
    </div>
  );
}
