import { useEffect, useRef, useState } from 'react';
import { PlusIcon } from '../../components/Icons';
import { useWords } from '../../i18n/v5';
import type { Food, Slot } from '../../core/model/v5';
import { now } from '../../core/clock';
import { sum } from '../../core/food/nutrition';
import { entry, remember } from '../../storage/services/foodService';
import { thumbnail } from '../../storage/services/products';
import { useFlow } from './context';
import { SymbolIcon } from './icons';
import { MacroRing } from './macros';

/** The meal the clock suggests, where nobody has chosen one. */
export function suggested(): Slot {
  const h = now().getHours();
  return h < 11 ? 'breakfast' : h < 15 ? 'lunch' : h < 18 ? 'snacks' : h < 22 ? 'dinner' : 'snacks';
}
export function Heart({ food }: { food: Food }) {
  const { data, write } = useFlow(),
    { w } = useWords();
  const favorite = !!data.library.find((r) => r.id === food.id)?.favorite;
  return (
    <button
      className="heart"
      aria-label={w('favorites') + ' · ' + food.name}
      aria-pressed={favorite}
      onClick={() => write(() => remember(food, true))}
    >
      <SymbolIcon name="heart" fill={favorite} />
    </button>
  );
}
function Thumb({ food, url }: { food: Food; url?: string }) {
  const ref = useRef<HTMLSpanElement>(null),
    [image, set] = useState('');
  useEffect(() => {
    if (!url) return;
    let src = '';
    const controller = new AbortController();
    const observer = new IntersectionObserver(([e]) => {
      if (!e?.isIntersecting) return;
      observer.disconnect();
      void thumbnail(url, controller.signal)
        .then((blob) => {
          if (!controller.signal.aborted) set((src = URL.createObjectURL(blob)));
        })
        .catch(() => {});
    });
    observer.observe(ref.current!);
    return () => {
      controller.abort();
      observer.disconnect();
      if (src) URL.revokeObjectURL(src);
    };
  }, [url]);
  return (
    <span className="thumb" ref={ref}>
      {image ? (
        <img src={image} alt="" width="40" height="40" onError={() => set('')} />
      ) : (
        <MacroRing items={[{ food, amount: 1 }]} size={32} />
      )}
    </span>
  );
}
export const standard = (food: Food) => (food.source === 'meal' ? 1 : (food.portion ?? food.base));
export function Result({ food, amount = standard(food), image }: { food: Food; amount?: number; image?: string }) {
  const { open, page, book, data } = useFlow(),
    { w, n } = useWords();
  function quick() {
    if (page.ingredient) {
      page.ingredient(food, amount);
      return;
    }
    book([entry({ date: data.day, slot: page.slot ?? suggested(), food, amount })]);
  }
  return (
    <div className="food-row result">
      <Thumb food={food} url={image} />
      <button className="stretch" onClick={() => open({ ...page, kind: 'product', food, amount })}>
        <b>{food.name}</b>
        <small>
          {food.source !== 'meal' && food.brand ? food.brand + ' · ' : ''}
          {n(amount, 2)} {food.unit === 'portion' ? w('portion') : food.unit} ·{' '}
          {n(sum([{ food, amount }], 'kcal').value, 0)} kcal
        </small>
      </button>
      <Heart food={food} />
      <button className="food-plus" aria-label={food.name + ' +'} onClick={quick}>
        <PlusIcon />
      </button>
    </div>
  );
}
