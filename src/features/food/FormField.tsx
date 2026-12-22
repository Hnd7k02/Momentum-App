import { useId } from 'react';
import { onlyDigits, onlyNumber } from '../../components/typedNumber';
import { useWords } from '../../i18n/v5';
import { keepInSight } from './keepInSight';
import { MacroDot, type Macro } from './macros';
import './product.css';

export type Word = Parameters<ReturnType<typeof useWords>['w']>[0];
const modes = {
  text: { max: 120, read: (typed: string) => typed },
  decimal: { max: 9, read: onlyNumber },
  numeric: { max: 20, read: onlyDigits },
};

/**
 * A field with its name above it, or before it in `.form__rows`. What is
 * wrong with it stands beneath it, in one sentence.
 */
export function FormField({
  label,
  value,
  change,
  unit,
  mode = 'text',
  optional = false,
  macro,
  error,
  placeholder,
  autoFocus,
}: {
  label: string;
  value: string;
  change: (value: string) => void;
  /** What stands in the field behind the number. */
  unit?: string;
  /** What is typed: words, a number, or nothing but digits. */
  mode?: keyof typeof modes;
  optional?: boolean;
  macro?: Macro;
  error?: Word;
  placeholder?: string;
  autoFocus?: boolean;
}) {
  const { w } = useWords(),
    id = useId();
  return (
    <div className="form-field">
      <label htmlFor={id}>
        {macro && <MacroDot macro={macro} />}
        {label}
        {optional && <small>{w('optional')}</small>}
      </label>
      <span className="form-field__box">
        <input
          id={id}
          type="text"
          inputMode={mode}
          autoComplete="off"
          enterKeyHint="done"
          maxLength={modes[mode].max}
          value={value}
          placeholder={placeholder}
          autoFocus={autoFocus}
          aria-invalid={!!error}
          aria-describedby={error ? id + 'e' : undefined}
          onFocus={(event) => keepInSight(event.currentTarget)}
          onChange={(event) => change(modes[mode].read(event.target.value))}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.currentTarget.blur();
          }}
        />
        {unit && <span aria-hidden="true">{unit}</span>}
      </span>
      {error && (
        <p className="form-field__error" id={id + 'e'} role="alert">
          {w(error)}
        </p>
      )}
    </div>
  );
}
