import { useId, type ReactNode } from 'react';
import { CheckIcon } from '../../components/Icons';
import './options.css';

export interface Option<T> {
  value: T;
  title: string;
  note?: string;
  icon?: ReactNode;
  /** Not possible: it stands there and cannot be chosen. The reason stands beneath the group. */
  off?: boolean;
}

/**
 * One answer out of a few, each a surface of its own that explains itself:
 * large cards, rows of one card, or tiles side by side. They are the
 * browser's own radio buttons, as large as what one sees of them, so the
 * arrow keys and a screen reader know them.
 */
export function Options<T extends string | number>({ look, label, options, value, change, describedBy }: {
  look: 'cards' | 'rows' | 'tiles';
  label: string;
  options: readonly Option<T>[];
  value: T | undefined;
  change(value: T): void;
  describedBy?: string | undefined;
}) {
  const name = useId();
  return (
    <div className={'options options--' + look} role="radiogroup" aria-label={label} aria-describedby={describedBy}>
      {options.map((option) => (
        <label className="option" key={option.value} data-off={option.off ? '' : undefined}>
          <input
            type="radio"
            name={name}
            checked={value === option.value}
            disabled={option.off}
            onChange={() => change(option.value)}
          />
          {option.icon && <span className="option__icon">{option.icon}</span>}
          <span className="option__text">
            <b>{option.title}</b>
            {option.note && <small>{option.note}</small>}
          </span>
          <span className="option__mark" aria-hidden="true">
            <CheckIcon size={16} />
          </span>
        </label>
      ))}
    </div>
  );
}
