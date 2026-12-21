import { useWords } from '../../i18n/v5';
import { sum } from '../../core/food/nutrition';
import { entry } from '../../storage/services/foodService';
import { useFlow } from './context';

/** One meal of the day, and what was eaten in it. */
export function SlotPage() {
  const { page, open, data, book } = useFlow(),
    { w, n } = useWords();
  const slot = page.slot!,
    items = data.rows.filter((r) => r.slot === slot),
    previous = data.yesterday.filter((r) => r.slot === slot);
  return (
    <>
      {items.length ? (
        <section className="card">
          {items.map((row) => (
            <button
              key={row.id}
              className="food-row"
              onClick={() => open({ kind: 'product', food: row.food, row })}
            >
              <b className="stretch">{row.food.name}</b>
              {n(row.amount, 2)} {row.food.unit === 'portion' ? w('portion') : row.food.unit} ›
            </button>
          ))}
        </section>
      ) : (
        <p>{w('empty')}</p>
      )}
      <button className="primary" onClick={() => open({ kind: 'search', slot })}>
        + {w('food')}
      </button>
      {items.length > 0 && (
        <button className="link" onClick={() => open({ kind: 'recipe', slot })}>
          {w('asMeal')}
        </button>
      )}
      {previous.length > 0 && (
        <button className="link" onClick={() => book(previous.map((r) => entry({ ...r, date: data.day })))}>
          {w('copy')} · {n(sum(previous, 'kcal').value, 0)} kcal
        </button>
      )}
    </>
  );
}
