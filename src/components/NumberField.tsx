import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { onlyDigits, onlyNumber } from './typedNumber';

const read = (text: string) => (/^(?:\d+([.,]\d*)?|[.,]\d+)$/.test(text) ? Number(text.replace(',', '.')) : null);

/**
 * A field for one number that nothing has to be deleted from: with the focus
 * the number turns grey, and the first digit replaces it. Left empty it
 * stands again — or, where a field may be empty (`clears`), what was typed
 * and deleted again is gone. Nothing is ever selected or filled in.
 *
 * The box is as wide as its text, so a unit can stand right behind it.
 */
export function NumberField({ label, value, onChange, write, rest = '–', decimal = false, digits, clears = false, invalid, describedBy, onKey }: {
  label: string;
  value: number | null;
  /** What was typed, or `null` where it is no number. */
  onChange(value: number | null): void;
  /** The number as it stands in the field. */
  write(value: number): string;
  /** What stands grey while there is no number. */
  rest?: string;
  decimal?: boolean;
  digits: number;
  clears?: boolean;
  invalid?: boolean;
  describedBy?: string | undefined;
  onKey?(event: KeyboardEvent<HTMLInputElement>): void;
}) {
  // What was typed since the field took the focus; `null` where the number itself stands in it.
  const [typed, setTyped] = useState<string | null>(null);
  const before = useRef(value);
  const typing = useRef(false);
  // The number was set some other way meanwhile, by a button or a ruler: it stands again.
  useEffect(() => {
    if (!typing.current) setTyped(null);
  }, [value]);
  useEffect(() => {
    typing.current = false;
  });

  const text = typed ?? (value === null ? '' : write(value));
  const grey = value === null ? rest : write(value);
  return (
    <span className="number-field" data-text={text || grey} data-invalid={invalid ? '' : undefined}>
      <input
        size={1}
        maxLength={digits}
        inputMode={decimal ? 'decimal' : 'numeric'}
        autoComplete="off"
        enterKeyHint="done"
        aria-label={label}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        placeholder={grey}
        value={text}
        onFocus={() => {
          before.current = value;
          setTyped('');
        }}
        onBlur={() => setTyped(null)}
        onChange={(event) => {
          const next = (decimal ? onlyNumber : onlyDigits)(event.target.value);
          typing.current = true;
          setTyped(next);
          onChange(next !== '' ? read(next) : clears ? null : before.current);
        }}
        onKeyDown={(event) => {
          onKey?.(event);
          if (clears && event.key === 'Backspace' && typed === '') onChange(null);
          if (event.key === 'Enter' && !event.currentTarget.form) event.currentTarget.blur();
        }}
      />
    </span>
  );
}
