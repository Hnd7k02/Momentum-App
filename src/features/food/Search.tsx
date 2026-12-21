import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useWords } from '../../i18n/v5';
import { local, searchFoods } from '../../core/food/catalogue';
import { alternateQuery, relevance, termsFor } from '../../core/food/search';
import { autoSearchEnabled, saveAutoSearch } from '../../storage/services/foodSearchPreference';
import { lookup, type Hit } from '../../storage/services/products';
import { useFlow } from './context';
import { Result } from './Result';
import './search.css';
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
