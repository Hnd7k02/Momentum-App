import { useCallback, useEffect, useState } from 'react';
import type { Amount } from '../../core/food/amount';
import { validCode } from '../../core/food/gtin';
import { alternateQuery } from '../../core/food/search';
import { useWords } from '../../i18n/v5';
import { autoSearchEnabled, saveAutoSearch } from '../../storage/services/foodSearchPreference';
import { lookup, type Hit } from '../../storage/services/products';
import { useFlow } from './context';
import { FoodList } from './FoodList';
import { SymbolIcon } from './icons';

type State = 'loading' | 'offline' | 'limited' | 'nothing' | 'found';
interface Asked {
  text: string;
  state: State;
  hits: Hit[];
}
/** Something Open Food Facts could know: three letters or digits with a word in them, or a barcode. */
const searchable = (text: string) =>
  validCode(text) || (/\p{L}/u.test(text) && text.replace(/[^\p{L}\p{N}]/gu, '').length >= 3);

/** Asks Open Food Facts for this text: on a tap, or by itself where the user has switched that on. */
export function useOnline(text: string, active: boolean, missing: boolean) {
  const { language } = useWords();
  const [asked, setAsked] = useState<Asked>(),
    [automatic, setAutomatic] = useState(autoSearchEnabled);
  // An answer belongs to the text it was asked for.
  const answer = asked?.text === text ? asked : undefined;
  const ask = useCallback(async () => {
    setAsked({ text, state: 'loading', hits: [] });
    const say = (state: State, hits: Hit[] = []) =>
      setAsked((latest) => (latest?.text === text ? { text, state, hits } : latest));
    try {
      let hits = await lookup(validCode(text) ? 'code' : 'search', text, language);
      const other = !hits.length && !validCode(text) && alternateQuery(text);
      if (other) hits = await lookup('search', other, language);
      say(hits.length ? 'found' : 'nothing', hits);
    } catch (error) {
      say(error instanceof Error && error.message === 'limited' ? 'limited' : 'offline');
    }
  }, [text, language]);
  const possible = searchable(text);
  useEffect(() => {
    if (!active || !automatic || !missing || !possible || answer) return;
    const timer = window.setTimeout(() => {
      if (!document.hidden) void ask();
    }, 750);
    return () => window.clearTimeout(timer);
  }, [active, automatic, missing, possible, answer, ask]);
  return {
    state: answer?.state,
    hits: answer?.hits ?? [],
    ask,
    text,
    possible,
    automatic,
    setAutomatic: (enabled: boolean) => {
      saveAutoSearch(enabled);
      setAutomatic(enabled);
    },
  };
}
type OnlineSearch = ReturnType<typeof useOnline>;

/** Says what is sent before it is, and in its place what came of it. */
export function OnlineRow({ online: { state, ask, text } }: { online: OnlineSearch }) {
  const { w } = useWords();
  return (
    <button className="food-row food-way" disabled={state === 'loading'} onClick={ask}>
      <span className="thumb">
        <SymbolIcon name="globe" />
      </span>
      <span className="stretch">
        <b>{w('searchOnline').replace('{q}', () => text)}</b>
        <small role="status">{w(state && state !== 'found' ? `online_${state}` : 'onlineSends')}</small>
      </span>
    </button>
  );
}
export function OnlineHits({ online: { hits }, typed }: { online: OnlineSearch; typed?: Amount }) {
  const { data } = useFlow(),
    { w } = useWords();
  return (
    <FoodList
      title={w('fromOnline')}
      typed={typed}
      rows={hits.map(({ food, image }) => {
        const own = data.library.find((row) => row.food.source !== 'meal' && row.food.code === food.code);
        return { ...(own ?? { id: food.id, food, favorite: false }), image };
      })}
      first={6}
      step={20}
      more={w('showMore')}
    />
  );
}
export function AutomaticRow({ online: { automatic, setAutomatic } }: { online: OnlineSearch }) {
  const { w } = useWords();
  return (
    <label className="food-row food-auto">
      <span className="stretch">
        {w('autoOnline')}
        <small>{w('autoOnlineSends')}</small>
      </span>
      <input type="checkbox" checked={automatic} onChange={(event) => setAutomatic(event.currentTarget.checked)} />
    </label>
  );
}
