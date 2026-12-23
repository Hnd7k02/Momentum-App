import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { CloseIcon, PencilIcon, SearchIcon } from '../../components/Icons';
import { find, prepare, type Note } from '../../core/food/catalogue';
import type { SavedFood } from '../../core/model/v5';
import { useWords } from '../../i18n/v5';
import { useFlow } from './context';
import { FoodList } from './FoodList';
import { SymbolIcon } from './icons';
import { AutomaticRow, OnlineHits, OnlineRow, useOnline } from './SearchOnline';
import { Start, useHabits } from './SearchStart';
import { Together } from './Together';
import './search.css';

/** Too low for the header and four foods beneath it: a small phone with its keyboard open. */
const SHORT = 440;
/** A second tap on a plus that has just gone must not add what came under the finger. */
const SETTLE_MS = 400;

/** The search and the favourites: a list to add from, for as long as one likes. */
export function Library({ active }: { active: boolean }) {
  const { page, data, open } = useFlow(),
    { w, language } = useWords();
  const favorites = page.kind === 'favorites';
  const [typed, setTyped] = useState((page.kind === 'search' && page.query) || ''),
    // Adding something changes when it was last used. No list is sorted anew while it is open.
    [opened] = useState(data.library);
  const field = useRef<HTMLInputElement>(null),
    root = useRef<HTMLDivElement>(null),
    settled = useRef(0),
    whole = useRef(false),
    library = useRef(data.library);
  library.current = data.library;
  const often = useHabits();
  // One of one's own that was just made is there; what was merely eaten again sorts nothing.
  const made = data.library.filter(({ food }) => food.source !== 'BLV').length;
  const { rows, note, groups, amount, text, oneByOne } = useMemo(
    () => find(typed, language, library.current, favorites),
    [typed, language, favorites, made],
  );
  const current = useMemo(() => new Map(data.library.map((row) => [row.id, row])), [data.library]);
  const now = (row: SavedFood) => current.get(row.id) ?? row;
  const found = groups.reduce((sum, group) => sum + group.rows.length, rows.length),
    missing = !!text && !rows.length && !groups.length;
  const online = useOnline(text, active && !favorites, missing);

  // The first letter would otherwise wait for the tables of the search.
  useEffect(() => {
    const timer = window.setTimeout(() => prepare(language), 250);
    return () => window.clearTimeout(timer);
  }, [language]);
  // A new list begins at its top, right under the field, and on a small phone the header makes room for it.
  useLayoutEffect(() => {
    const port = root.current!.closest('.place__scroll')!,
      top = root.current!.offsetTop - parseFloat(getComputedStyle(field.current!.closest('.food-find')!).top);
    if (port.scrollTop > top || (typed && port.clientHeight < SHORT)) port.scrollTop = top;
  }, [typed]);
  // Added: on to the next food. Of «Zopf mit Butter» the second half is still to come, unless both went in at once.
  useEffect(() => {
    if (!page.added || !typed || (groups.length && !whole.current)) return;
    whole.current = false;
    settled.current = performance.now() + SETTLE_MS;
    setTyped('');
  }, [page.added]);

  const say = ({ kind, word }: Note) => w(`note_${kind}`).replace('{q}', () => word);
  const own = (query?: string) => (
    <button className="food-row food-way" onClick={() => open({ ...page, kind: 'manual', query })}>
      <span className="thumb">
        <PencilIcon />
      </span>
      <b className="stretch">{query ? w('enterOwn').replace('{q}', () => query) : w('ownFood')}</b>
    </button>
  );
  const hits = online.state === 'found' && <OnlineHits online={online} typed={amount} />,
    ask = online.possible && !hits && <OnlineRow online={online} />,
    // Not what was typed: the way to the thing itself comes first. A misspelt word still is what was typed.
    other = !!note && note.kind !== 'meant';
  return (
    <div
      className="food-search"
      ref={root}
      onClickCapture={(event) => {
        if (performance.now() < settled.current) event.stopPropagation();
      }}
    >
      <div className="food-find">
        <div className="food-find__field">
          <SearchIcon size={18} />
          <input
            ref={field}
            className="food-query"
            type="search"
            placeholder={w(favorites ? 'searchFavorites' : 'foodHint')}
            aria-label={w('search')}
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            enterKeyHint="search"
            onKeyDown={(event) => {
              // «Suchen» on a phone's keyboard: the list is the answer already, so the key shows it.
              if (event.key === 'Enter' && window.matchMedia?.('(pointer: coarse)').matches) event.currentTarget.blur();
            }}
          />
          {typed ? (
            <button
              aria-label={w('clearSearch')}
              onClick={() => {
                setTyped('');
                field.current?.focus();
              }}
            >
              <CloseIcon size={18} />
            </button>
          ) : (
            !favorites && (
              <button aria-label={w('scan')} onClick={() => open({ ...page, kind: 'scan' })}>
                <SymbolIcon name="scan" />
              </button>
            )
          )}
        </div>
      </div>
      <p className="visually-hidden" role="status">
        {missing ? w('nothing') : note ? say(note) : text && found ? w(found === 1 ? 'oneHit' : 'hits').replace('{n}', String(found)) : ''}
      </p>
      {favorites ? (
        text ? (
          <>
            <FoodList rows={rows.map(now)} typed={amount} hearts />
            {missing && (
              <>
                <h2 className="food-note">{w('nothing')}</h2>
                <section className="card">
                  <button className="food-row food-way" onClick={() => open({ ...page, kind: 'search', query: typed.trim() })}>
                    <span className="thumb">
                      <SearchIcon size={18} />
                    </span>
                    <b className="stretch">{w('searchAll')}</b>
                  </button>
                </section>
              </>
            )}
          </>
        ) : (
          <Favorites library={opened} now={now} />
        )
      ) : text ? (
        <>
          {other && (hits || (ask && <section className="card">{ask}</section>))}
          {missing && /\b(?:whey|protein|proteine|proteinpulver|proteinshake|eiweisspulver|eiweißpulver)\b/i.test(typed) ? (
            <button className="food-row food-way card" onClick={() => open({ ...page, kind: 'scan' })}>
              <SymbolIcon name="scan" /><b>{w('powderHelp')}</b>
            </button>
          ) : (note || (missing && !hits)) && <h2 className="food-note">{note ? say(note) : w('nothing')}</h2>}
          <FoodList key={typed} rows={rows.map(now)} typed={amount} first={6} step={20} more={w('showMore')} />
          {groups.length > 1 && !oneByOne && <Together key={typed + '+'} groups={groups} onAdd={() => (whole.current = true)} />}
          {groups.map((group) => (
            <FoodList
              key={group.word}
              title={group.note ? say(group.note) : group.word.charAt(0).toUpperCase() + group.word.slice(1)}
              rows={group.rows.map(now)}
              typed={group.amount}
            />
          ))}
          {!other && hits}
          <section className="card">
            {!other && ask}
            {own(text)}
            {(online.state || online.automatic) && <AutomaticRow online={online} />}
          </section>
        </>
      ) : (
        often && (
          <>
            <Start library={opened} often={often} now={now} />
            <section className="card">{own()}</section>
          </>
        )
      )}
      <p>{w('sources')}</p>
    </div>
  );
}

function Favorites({ library, now }: { library: SavedFood[]; now: (row: SavedFood) => SavedFood }) {
  const { open, page } = useFlow(),
    { w } = useWords();
  const [rows] = useState(() => library.filter(({ favorite }) => favorite));
  if (rows.length) return <FoodList rows={rows.map(now)} hearts />;
  return (
    <div className="place-empty">
      <p className="place-empty__title">{w('noFavorites')}</p>
      <p className="place-empty__body">{w('noFavoritesHow')}</p>
      <button className="link" onClick={() => open({ ...page, kind: 'search' })}>
        {w('findFood')}
      </button>
    </div>
  );
}
