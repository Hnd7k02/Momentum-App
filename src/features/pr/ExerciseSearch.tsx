import { useMemo, useState } from 'react';
import { useWeights } from '../../app/useWeights';
import { MUSCLE_LABEL_KEYS } from '../../components/BodyRenderer';
import { ChevronRightIcon, SearchIcon } from '../../components/Icons';
import { catalogueEntry, exerciseDisplayName } from '../../core/gym/catalogue';
import { searchableExercise, searchExercises } from '../../core/gym/search';
import type { Series } from '../../core/gym/singles';
import type { ExerciseRecord } from '../../core/model';
import { useT } from '../../i18n/I18nProvider';
import { useWords } from '../../i18n/v5';

export function ExerciseSearch({
  exercises,
  rows,
  recent,
  choose,
}: {
  exercises: ExerciseRecord[];
  rows: Series[];
  recent: string[];
  choose(id: string): void;
}) {
  const { language, w } = useWords();
  const t = useT();
  const { format, unit } = useWeights();
  const [query, setQuery] = useState('');
  const offered = useMemo(
    () =>
      exercises
        .filter((e) => !catalogueEntry(e.id)?.deprecated)
        .map((e) => searchableExercise(e, exerciseDisplayName(e.id, e.name, language), language)),
    [exercises, language],
  );
  const results = searchExercises(offered, query, language);
  const records = new Map(rows.map((row) => [row.id, row.best]));
  const quick = new Set(
    query.trim()
      ? []
      : [...new Set([...recent, ...rows.map((r) => r.id)])]
          .filter((id) => offered.some((e) => e.id === id))
          .slice(0, 4),
  );
  function row(entry: (typeof results)[number]) {
    const { id, name, equipment, primary } = entry;
    const best = records.get(id);
    const kind = equipment
      ? t(`gym.equipment.${equipment}` as const)
      : !catalogueEntry(id)
        ? t('plans.editor.ownExercise')
        : '';
    return (
      <button key={id} className="pr-row" data-exercise={id} onClick={() => choose(id)}>
        <span>
          {name}
          <small>{[kind, ...primary.map((m) => t(MUSCLE_LABEL_KEYS[m]))].filter(Boolean).join(' · ')}</small>
        </span>
        {best && (
          <strong>
            {format(best.weightGrams)} {unit}
          </strong>
        )}
        <ChevronRightIcon />
      </button>
    );
  }
  return (
    <>
      <div className="pr-query">
        <SearchIcon />
        <input
          type="search"
          autoFocus
          autoComplete="off"
          enterKeyHint="search"
          aria-label={w('exerciseSearch')}
          placeholder={w('searchHint')}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing && query.trim() && results[0]) {
              e.preventDefault();
              choose(results[0].id);
            }
          }}
        />
      </div>
      <p>{w('filter')}</p>
      {quick.size > 0 && (
        <>
          <h2>{t('gym.picker.recent')}</h2>
          {[...quick].map((id) => row(results.find((e) => e.id === id)!))}
        </>
      )}
      {!query.trim() && <h2>{t('gym.picker.all')}</h2>}
      {!results.length && <p role="status">{t('gym.picker.empty', { query })}</p>}
      {results.filter((entry) => !quick.has(entry.id)).map(row)}
    </>
  );
}
