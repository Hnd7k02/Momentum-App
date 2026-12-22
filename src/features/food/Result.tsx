import { useEffect, useRef, useState } from 'react';
import { CheckIcon, PlusIcon } from '../../components/Icons';
import { useWords } from '../../i18n/v5';
import type { Food, Slot } from '../../core/model/v5';
import { now } from '../../core/clock';
import { portionOf, type Amount } from '../../core/food/amount';
import { measureText } from '../../core/food/measures';
import { labelsOf, type Label } from '../../core/food/names';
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
        <img src={image} alt="" width="42" height="42" onError={() => set('')} />
      ) : (
        <MacroRing items={[{ food, amount: 1 }]} size={32} />
      )}
    </span>
  );
}
export const standard = (food: Food) => (food.source === 'meal' ? 1 : (food.portion ?? food.base));

/** How long the plus stays a check. */
const ADDED_MS = 1500;
/** The letters a phone's line holds beside its dots: preparation, «2 Eier», «110 g», «157 kcal». */
const ROOM = 27;
export interface ResultProps {
  food: Food;
  /** The last amount of it, where there is one. */
  amount?: number;
  /** The amount in the query: «2 Eier». */
  typed?: Amount;
  image?: string;
  /** The name in two lines, as the list writes it. */
  label?: Label;
  /** In the favourites the heart is a button; elsewhere a filled one only marks them. */
  heart?: 'button' | 'mark';
}
/** A food, and a plus that books exactly the amount the row says. */
export function Result({ food, amount: last, typed, image, label = labelsOf([food])[0]!, heart }: ResultProps) {
  const { open, page, book, data } = useFlow(),
    { w, n, language } = useWords();
  const [added, setAdded] = useState(false);
  useEffect(() => {
    if (!added) return;
    const timer = window.setTimeout(() => setAdded(false), ADDED_MS);
    return () => clearTimeout(timer);
  }, [added]);

  const portion = portionOf(food, typed, last);
  let measure = '',
    amount = '',
    energy = '';
  if (portion) {
    const { measure: named, count, about } = portion;
    // «1 Portion» of rice says nothing that its grams do not.
    if (named && named.name !== 'Portion') measure = measureText(named, count!, language, n(count!, 2));
    const served = w(portion.amount > 1 ? 'yield' : 'portion');
    const unit = food.unit !== 'portion' ? food.unit : language === 'en' ? served.toLowerCase() : served;
    amount = (about ? 'ca.\u00a0' : '') + n(portion.amount, 2) + '\u00a0' + unit;
    const { value, known } = sum([{ food, amount: portion.amount }], 'kcal');
    energy = (known ? n(value, 0) : '–') + '\u00a0kcal';
  }
  // Where a line is short, two eggs say more than 110 g.
  const short = measure && label.detail && (label.detail + measure + amount + energy).length > ROOM;

  const details = () => open({ ...page, kind: 'product', food, amount: portion?.amount ?? last });
  function quick() {
    // Nobody knows what «1 Dose» of this one holds: its page asks.
    if (!portion) return details();
    if (page.ingredient) return page.ingredient(food, portion.amount);
    // The check is no plus: a double tap adds a food once.
    if (added) return;
    setAdded(true);
    book(
      [entry({ date: data.day, slot: page.slot ?? suggested(), food, amount: portion.amount })],
      [],
      w('addedFood').replace('{q}', () => label.title + ' · ' + amount),
    );
  }
  return (
    <div className="food-row result">
      <Thumb food={food} url={image} />
      <button className="stretch" onClick={details}>
        <b>
          <span>{label.title}</span>
          {heart === 'mark' && <SymbolIcon name="heart" fill />}
        </b>
        <small>
          {label.detail && <span className="result__how">{label.detail}</span>}
          <span>
            {label.detail && <span className="result__dot">{'\u00a0· '}</span>}
            {measure && measure + ' · '}
            {portion && !short && <span className={measure && 'result__grams'}>{amount} · </span>}
            {portion ? energy : w('chooseAmount')}
          </span>
        </small>
      </button>
      {heart === 'button' && <Heart food={food} />}
      <button
        className="food-plus"
        data-added={added || undefined}
        aria-label={food.name + ' +'}
        // A press does not take the focus out of the field: the keyboard stays for the next food.
        onMouseDown={(event) => event.preventDefault()}
        onClick={quick}
      >
        {added ? <CheckIcon /> : <PlusIcon />}
      </button>
    </div>
  );
}
