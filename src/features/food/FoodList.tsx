import { useState } from 'react';
import type { SavedFood } from '../../core/model/v5';
import type { Amount } from '../../core/food/amount';
import { labelsOf } from '../../core/food/names';
import { Result } from './Result';

export interface FoodRow extends SavedFood {
  image?: string;
}
interface Props {
  title?: string;
  rows: FoodRow[];
  typed?: Amount;
  /** How many stand there at first, and what a tap on `more` adds to them. */
  first?: number;
  step?: number;
  more?: string;
  /** In the favourites a heart can be taken away; everywhere else it only marks one. */
  hearts?: boolean;
}
/** A card of foods, each with its plus, under what they have in common. */
export function FoodList({ title, rows, typed, first = rows.length, step = rows.length, more, hearts }: Props) {
  const [count, setCount] = useState(first);
  // Never a button for one or two more.
  const shown = rows.length <= count + 2 ? rows : rows.slice(0, count);
  // Of all of them, so that no name changes when more are shown.
  const labels = labelsOf(rows.map(({ food }) => food));
  if (!rows.length) return null;
  return (
    <section>
      {title && <h2 className="place__label">{title}</h2>}
      <div className="card">
        {shown.map(({ id, food, last, favorite, image }, i) => (
          <Result
            key={id}
            food={food}
            amount={last}
            typed={typed}
            image={image}
            label={labels[i]}
            heart={hearts ? 'button' : favorite ? 'mark' : undefined}
          />
        ))}
        {shown.length < rows.length && (
          <button className="link food-more" onClick={() => setCount(count + step)}>
            {more}
          </button>
        )}
      </div>
    </section>
  );
}
