import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PlusIcon, PencilIcon, TrashIcon } from '../../components/Icons';
import { useWords } from '../../i18n/v5';
import {
  slots,
  type Food,
  type Ingredient,
  type Product,
  type Recipe,
  type Slot,
  type Values,
} from '../../core/model/v5';
import { createId } from '../../core/ids';
import { nowIso, now } from '../../core/clock';
import { expand, sum } from '../../core/food/nutrition';
import { local, searchFoods } from '../../core/food/catalogue';
import { alternateQuery, relevance, termsFor } from '../../core/food/search';
import { autoSearchEnabled, saveAutoSearch } from '../../storage/services/foodSearchPreference';
import { entry, remember, removeFood } from '../../storage/services/foodService';
import { lookup, thumbnail, type Hit } from '../../storage/services/products';
import { useFlow } from './context';
import { Field, numeric } from './Goals';
import { SymbolIcon } from './icons';
function suggested(): Slot {
  const h = now().getHours();
  return h < 11 ? 'breakfast' : h < 15 ? 'lunch' : h < 18 ? 'snacks' : h < 22 ? 'dinner' : 'snacks';
}
function Heart({ food }: { food: Food }) {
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
function Thumb({ url }: { url?: string }) {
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
        <SymbolIcon name="meals" />
      )}
    </span>
  );
}
const standard = (food: Food) => (food.source === 'meal' ? 1 : (food.portion ?? food.base));
function Result({ food, amount = standard(food), image }: { food: Food; amount?: number; image?: string }) {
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
      <Thumb url={image} />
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
export function Library({ active }: { active: boolean }) {
  const { open, page, data } = useFlow(),
    { w, language } = useWords();
  const [q, setQ] = useState(''),
    [hits, setHits] = useState<Hit[]>([]),
    [message, setMessage] = useState<'' | 'loading' | 'offline' | 'limited' | 'nothing'>(''),
    [automatic, setAutomatic] = useState(autoSearchEnabled),
    [limit, setLimit] = useState(20);
  const ticket = useRef(0);
  const favorites = page.kind === 'favorites';
  const query = q.trim();
  const saved = favorites ? data.library.filter((row) => row.favorite) : data.library;
  // Leave the unfiltered library in its original sections. While typing,
  // the strongest match across all local sources should come first.
  const results = useMemo(() => {
    if (query) return searchFoods(query, language, data.library, favorites);
    if (favorites) return [];
    const ids = new Set(data.library.map((row) => row.id));
    return local('', language)
      .filter((food) => !ids.has(food.id))
      .map((food) => ({
        food,
        id: food.id,
        favorite: false,
        last: undefined,
      }));
  }, [query, language, data.library, favorites]);
  const missing = !!query && !results.length;
  const eligible =
    missing && !favorites && /\p{L}/u.test(query) && query.replace(/[^\p{L}\p{N}]/gu, '').length >= 3;

  useEffect(() => {
    if (!active) setMessage((previous) => (previous === 'loading' ? '' : previous));
    return () => {
      ticket.current++;
    };
  }, [active]);

  const online = useCallback(async () => {
    const id = ++ticket.current;
    setMessage('loading');
    setHits([]);
    try {
      let found = await lookup('search', query, language);
      if (id !== ticket.current) return;
      const alternate = !found.length && alternateQuery(query);
      if (alternate) found = await lookup('search', alternate, language);
      if (id !== ticket.current) return;
      const score = relevance(query);
      const ranked = found
        .map((hit) => ({ hit, rank: score(termsFor(hit.food)) }))
        .sort((a, b) => b.rank - a.rank)
        .map((result) => result.hit);
      setMessage(ranked.length ? '' : 'nothing');
      setHits(ranked);
    } catch (e) {
      if (id === ticket.current)
        setMessage(e instanceof Error && e.message === 'limited' ? 'limited' : 'offline');
    }
  }, [query, language]);

  useEffect(() => {
    if (!active || !automatic || !eligible || message || hits.length) return;
    const current = ticket.current;
    const timer = window.setTimeout(() => {
      if (ticket.current !== current) return;
      if (!document.hidden && navigator.onLine) void online();
      else if (!navigator.onLine) setMessage('offline');
    }, 750);
    return () => window.clearTimeout(timer);
  }, [active, automatic, eligible, online, message, hits.length]);

  return (
    <>
      <input
        className="food-query"
        type="search"
        placeholder={w('search')}
        aria-label={w('search')}
        value={q}
        onChange={(e) => {
          ticket.current++;
          setQ(e.target.value);
          setMessage('');
          setHits([]);
          setLimit(20);
        }}
      />
      {!favorites && (
        <div className="segments">
          <button onClick={() => open({ ...page, kind: 'manual', query })}>{w('manual')}</button>
          <button aria-pressed onClick={() => open({ ...page, kind: 'scan' })}>
            {w('scan')}
          </button>
        </div>
      )}
      {query && !favorites && (
        <>
          <details className="food-online" open={eligible && !automatic && !hits.length}>
            <summary>
              {eligible && !automatic && !hits.length ? w('noLocal') : w('online') + ' «' + query + '»'}
            </summary>
            <p>{w('searchPrivacy')}</p>
            <button className="link" disabled={message === 'loading'} onClick={online}>
              {w('online')} ›
            </button>
            <label className="food-row">
              {w('autoLookup')}
              <input
                type="checkbox"
                checked={automatic}
                onChange={(event) => {
                  const enabled = event.currentTarget.checked;
                  saveAutoSearch(enabled);
                  setAutomatic(enabled);
                  if (!enabled && message === 'loading') {
                    ticket.current++;
                    setMessage('');
                  }
                }}
              />
            </label>
          </details>
          {message && <p role="status">{w(message)}</p>}
          {!!hits.length && (
            <section className="card">
              <h2>Open Food Facts</h2>
              {hits.map(({ food, image }) => {
                const own = data.library.find((r) => r.food.source !== 'meal' && r.food.code === food.code);
                return <Result key={food.id} food={own?.food ?? food} image={image} amount={own?.last} />;
              })}
            </section>
          )}
        </>
      )}
      {!query &&
        (['recent', 'mine', 'own', 'savedProducts'] as const).map((k) => {
          const group = saved.filter((s) =>
            k === 'mine'
              ? s.food.source === 'meal'
              : s.food.source !== 'meal' &&
                (k === 'recent' ? !!s.used : !s.used && (s.food.source === 'own') === (k === 'own')),
          );
          return group.length ? (
            <section key={k} className="card">
              <h2>{w(k)}</h2>
              {group.map((s) => (
                <Result key={s.id} food={s.food} amount={s.last} />
              ))}
            </section>
          ) : null;
        })}
      {favorites && (query ? missing : !saved.length) && <p>{w(query ? 'nothing' : 'empty')}</p>}
      {!!results.length && (
        <section className="card">
          <h2>{results.every((row) => row.food.source === 'BLV') ? 'BLV · 7.1' : w('matches')}</h2>
          {results.slice(0, limit).map(({ food, last }) => (
            <Result key={food.id} food={food} amount={last} />
          ))}
          {results.length > limit && (
            <button className="link" onClick={() => setLimit(limit + 30)}>
              {w('next')}
            </button>
          )}
        </section>
      )}
      <p>{w('sources')}</p>
    </>
  );
}
export function ProductPage() {
  const { page, data, open, book } = useFlow(),
    { n, w } = useWords();
  const food = page.food!,
    row = page.row,
    initial = page.amount ?? row?.amount ?? standard(food);
  const [raw, setRaw] = useState(String(initial)),
    [slot, setSlot] = useState(row?.slot ?? page.slot ?? suggested());
  const amount = numeric(raw),
    valid = amount > 0 && amount <= 1e7,
    items = valid ? [{ food, amount }] : [];
  const unit = food.unit === 'portion' ? w('portion') : food.unit;
  const step = food.unit === 'portion' ? 0.5 : 10;
  function save() {
    if (!valid) return;
    if (page.ingredient) return page.ingredient(food, amount);
    book([row ? { ...row, slot, amount } : entry({ date: data.day, food, slot, amount })], row ? [row] : []);
  }
  return (
    <>
      <section className="card">
        <div className="food-row">
          <h2 className="stretch">{food.name}</h2>
          <Heart food={food} />
        </div>
        <p>
          {food.source === 'meal'
            ? w('mine')
            : (food.brand ? food.brand + ' · ' : '') +
              (food.source === 'OFF' ? 'Open Food Facts · ODbL' : food.source === 'own' ? w('own') : 'BLV 7.1') +
              ' · ' +
              food.base +
              ' ' +
              unit +
              (food.code ? ' · ' + food.code : '')}
        </p>
        {!page.ingredient && (
          <label className="food-row">
            {w('move')}
            <select value={slot} onChange={(e) => setSlot(e.target.value as Slot)}>
              {slots.map((k) => (
                <option key={k} value={k}>
                  {w(k)}
                </option>
              ))}
            </select>
          </label>
        )}
        <div className="food-row quantity">
          <button onClick={() => setRaw(String(Math.max(step, (amount || 0) - step)))}>−</button>
          <input
            inputMode="decimal"
            aria-label={w('amount')}
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
          />
          {unit}
          <button onClick={() => setRaw(String((amount || 0) + step))}>+</button>
        </div>
        {food.source !== 'meal' && food.portion && (
          <div className="segments">
            {[0.5, 1].map((v) => (
              <button
                key={v}
                aria-pressed={amount === food.portion! * v}
                onClick={() => setRaw(String(food.portion! * v))}
              >
                {v === 1 ? '1' : '½'} {w('portion')}
              </button>
            ))}
          </div>
        )}
        {food.source === 'meal' &&
          items.flatMap(expand).map(({ food: f, amount: a }, i) => (
            <p key={i}>
              {f.name} · {n(a, 2)} {f.unit === 'portion' ? w('portion') : f.unit}
            </p>
          ))}
        <div className="food-stats">
          {(['protein', 'carbs', 'fat'] as const).map((k) => {
            const s = sum(items, k);
            return (
              <span key={k}>
                <b>{s.known ? (s.partial ? '≥ ' : '') + n(s.value) + ' g' : '–'}</b>
                {w(k)}
              </span>
            );
          })}
        </div>
      </section>
      <button className="primary" disabled={!valid} onClick={save}>
        {valid ? n(sum(items, 'kcal').value, 0) + ' kcal · ' + w(row ? 'save' : 'add') : w('invalid')}
      </button>
      {row ? (
        <button className="link" onClick={() => book([], [row])}>
          {w('remove')}
        </button>
      ) : (
        food.source !== 'meal' && (
          <button className="link" onClick={() => open({ ...page, kind: 'manual' })}>
            {w('edit')}
          </button>
        )
      )}
    </>
  );
}
export function Manual() {
  const { data, page, write, open } = useFlow(),
    { w } = useWords();
  const p = page.food?.source !== 'meal' ? page.food : undefined;
  const [name, setName] = useState(p?.name ?? page.query ?? ''),
    [brand, setBrand] = useState(p?.brand ?? ''),
    [unit, setUnit] = useState<Product['unit']>(p?.unit ?? 'g'),
    [raw, setRaw] = useState<Record<string, string>>(() =>
      Object.fromEntries(Object.entries(p?.values ?? {}).map(([k, v]) => [k, String(v)])),
    );
  const [portion, setPortion] = useState(String(p?.portion ?? '')),
    [error, setError] = useState(false);
  function save() {
    const values: Values = {};
    for (const key of ['kcal', 'protein', 'carbs', 'fat'] as const) {
      if (key !== 'kcal' && !raw[key]) continue;
      const v = numeric(raw[key] ?? '');
      if (!(v >= 0 && v <= 1e7)) return setError(true);
      values[key] = v;
    }
    if (!name.trim() || (unit !== 'portion' && portion && !(numeric(portion) > 0 && numeric(portion) <= 1e7)))
      return setError(true);
    const code = p?.code ?? page.code;
    const id = p?.id ?? (code ? 'own-' + code : createId('food'));
    const food: Product = {
      id,
      name: name.trim(),
      brand,
      unit,
      source: 'own',
      version: nowIso(),
      base: unit === 'portion' ? 1 : 100,
      values: { ...(unit === p?.unit ? p.values : {}), ...values },
      code,
      portion: unit !== 'portion' && portion ? numeric(portion) : undefined,
    };
    for (const key of ['protein', 'carbs', 'fat'] as const) if (!raw[key]) delete food.values[key];
    const existing = data.library.find((x) => x.id === id);
    write(
      () => remember(food),
      () =>
        open({ ...page, kind: 'product', food, amount: existing?.food.unit === unit ? existing.last : undefined }),
    );
  }
  return (
    <>
      <section className="card">
        <Field text label={w('name')} value={name} change={setName} />
        <Field text label={w('brand')} value={brand} change={setBrand} />
        <div className="segments">
          {(['g', 'ml', 'portion'] as const).map((k) => (
            <button
              key={k}
              aria-pressed={unit === k}
              onClick={() => {
                if (k !== unit) {
                  setUnit(k);
                  setRaw({});
                  setPortion('');
                }
              }}
            >
              {k === 'portion' ? w(k) : '100 ' + k}
            </button>
          ))}
        </div>
        {(['kcal', 'protein', 'carbs', 'fat'] as const).map((k) => (
          <Field
            key={k}
            label={w(k)}
            value={raw[k] ?? ''}
            change={(v) => setRaw({ ...raw, [k]: v })}
            unit={k === 'kcal' ? k : 'g'}
          />
        ))}
        {unit !== 'portion' && <Field label={w('portion')} value={portion} change={setPortion} unit={unit} />}
        {page.code && (
          <p>
            {w('barcode')} · {page.code}
          </p>
        )}
      </section>
      {error && <p role="alert">{w('invalid')}</p>}
      <button className="primary" onClick={save}>
        {w('save')} ›
      </button>
    </>
  );
}
export function MealList() {
  const { page, open, data, book, write } = useFlow(),
    { w, n } = useWords();
  const slot = page.slot,
    items = data.rows.filter((r) => r.slot === slot),
    previous = data.yesterday.filter((r) => r.slot === slot);
  const meals = data.library.filter((s) => s.food.source === 'meal');
  if (!slot)
    return (
      <>
        <button className="primary" onClick={() => open({ kind: 'recipe' })}>
          + {w('new')}
        </button>
        {meals.map(
          ({ food }) =>
            food.source === 'meal' && (
              <section className="card" key={food.id}>
                <Result food={food} />
                <div className="food-row">
                  <button className="link" onClick={() => open({ kind: 'recipe', meal: food })}>
                    <PencilIcon /> {w('edit')}
                  </button>
                  <button
                    onClick={() => {
                      if (window.confirm(w('remove') + ' · ' + food.name + '?')) write(() => removeFood(food.id));
                    }}
                  >
                    {w('remove')}
                  </button>
                </div>
              </section>
            ),
        )}
      </>
    );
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
export function RecipePage() {
  const { page, open, data, write, back, backToRecipe } = useFlow(),
    { w, n } = useWords(),
    meal = page.meal;
  const [draft, setDraft] = useState(() =>
    (meal?.ingredients ?? data.rows.filter((r) => r.slot === page.slot).flatMap(expand)).map((i) => ({
      ...i,
      amount: String(i.amount),
    })),
  );
  const items: Ingredient[] = draft.map(({ food, amount }) => ({ food, amount: numeric(amount) }));
  const [name, setName] = useState(meal?.name ?? ''),
    [raw, setRaw] = useState(String(meal?.yield ?? 1));
  const count = numeric(raw),
    valid =
      !!name.trim() &&
      items.length > 0 &&
      count > 0 &&
      count <= 1e7 &&
      items.every((i) => i.amount > 0 && i.amount <= 1e7);
  function save() {
    const food: Recipe = {
      id: meal?.id ?? createId('meal'),
      name: name.trim(),
      source: 'meal',
      ingredients: items,
      yield: count,
      unit: 'portion',
      version: nowIso(),
    };
    write(() => remember(food), back);
  }
  return (
    <>
      <section className="card">
        <Field text label={w('name')} value={name} change={setName} />
        {draft.map(({ food, amount }, i) => (
          <div className="food-row" key={i}>
            <Field
              label={food.name}
              value={amount}
              unit={food.unit === 'portion' ? w('portion') : food.unit}
              change={(v) => setDraft(draft.map((x, j) => (j === i ? { food, amount: v } : x)))}
            />
            <button
              aria-label={w('remove') + ' ' + food.name}
              onClick={() => setDraft(draft.filter((_, j) => i !== j))}
            >
              <TrashIcon />
            </button>
          </div>
        ))}
        <button
          className="link"
          onClick={() =>
            open({
              kind: 'search',
              ingredient: (food, amount) => {
                setDraft([...draft, ...expand({ food, amount }).map((i) => ({ ...i, amount: String(i.amount) }))]);
                backToRecipe();
              },
            })
          }
        >
          + {w('ingredient')}
        </button>
      </section>
      <section className="card">
        <Field label={w('yield')} value={raw} change={setRaw} />
        <div className="food-row">
          {w('portion')}
          <b>{valid ? n(sum(items, 'kcal').value / count, 0) : '–'} kcal</b>
        </div>
      </section>
      <button className="primary" disabled={!valid} onClick={save}>
        {w('save')}
      </button>
    </>
  );
}
