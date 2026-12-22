import { useMemo, useState } from 'react';
import { MUSCLE_LABEL_KEYS } from '../../components/BodyRenderer';
import { SearchIcon } from '../../components/Icons';
import { catalogueEntry } from '../../core/gym/catalogue';
import { findExercises, otherName, searchableExercise } from '../../core/gym/search';
import type { ExerciseRecord } from '../../core/model';
import { useT } from '../../i18n/I18nProvider';
import { useWords } from '../../i18n/v5';
import { Head, Layer } from './Layer';
import type { Room, RoomData } from './room';

/**
 * Which exercise it is for: the ones used last on top, so the usual choice
 * is one tap — which is why the keyboard waits until the field is touched.
 */
export function ExerciseSearch({
  exercises,
  rows,
  recent,
  room,
  onChoose,
  onClose,
}: Pick<RoomData, 'rows' | 'recent'> & {
  exercises: ExerciseRecord[];
  room: Room;
  onChoose(id: string): void;
  onClose(): void;
}) {
  const { language, w } = useWords();
  const t = useT();
  const [query, setQuery] = useState('');
  const offered = useMemo(
    () => exercises.map((e) => searchableExercise(e, room.name(e.id), language)),
    [exercises, room, language],
  );
  const records = new Map(rows.map((row) => [row.id, row.best]));
  /** The ones used last, then the ones with a record. */
  const used = useMemo(() => [...new Set([...recent, ...rows.map((row) => row.id)])], [recent, rows]);
  const { hits: results, similar, read } = useMemo(
    () => findExercises(offered, query, language, used),
    [offered, query, language, used],
  );
  const quick = query.trim()
    ? []
    : used.flatMap((id) => offered.find((e) => e.id === id) ?? []).slice(0, 5);
  const list = (entries: typeof results) => (
    <ul className="pr-rows">
      {entries.map((entry) => {
        const { id, name, equipment, primary } = entry;
        const best = records.get(id);
        const kind = equipment
          ? t(`gym.equipment.${equipment}` as const)
          : catalogueEntry(id)
            ? ''
            : t('plans.editor.ownExercise');
        return (
          <li key={id}>
            <button className="pr-row" data-exercise={id} onClick={() => onChoose(id)}>
              <span>
                {name}
                <small>
                  {[otherName(entry, read, language), kind, ...primary.map((m) => t(MUSCLE_LABEL_KEYS[m]))]
                    .filter(Boolean)
                    .join(' · ')}
                </small>
              </span>
              {best && <span className="pr-row__weight">{room.said(best.weightGrams, room.unitFor(best))}</span>}
            </button>
          </li>
        );
      })}
    </ul>
  );
  return (
    <Layer label={w('prChoose')} look="pr-picker" onBack={onClose}>
      <Head close title={w('prChoose')} onBack={onClose} />
      <label className="pr-query">
        <SearchIcon />
        <input
          type="search"
          autoComplete="off"
          enterKeyHint="search"
          aria-label={w('prSearch')}
          placeholder={w('prSearchHint')}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.nativeEvent.isComposing && query.trim() && results[0] && !similar) {
              event.preventDefault();
              onChoose(results[0].id);
            }
          }}
        />
      </label>
      <div className="pr-page">
        {quick.length > 0 && (
          <section>
            <h2>{t('gym.picker.recent')}</h2>
            {list(quick)}
          </section>
        )}
        <section>
          {(!query.trim() || similar) && <h2>{t(similar ? 'gym.picker.similar' : 'gym.picker.all')}</h2>}
          {results.length ? (
            list(results.filter((entry) => !quick.includes(entry)))
          ) : (
            <p className="pr-rule" role="status">
              {t('gym.picker.empty', { query })} {w('prNotHere')}
            </p>
          )}
        </section>
      </div>
    </Layer>
  );
}
