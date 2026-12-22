import { useEffect, useState, type CSSProperties } from 'react';
import { MUSCLE_LABEL_KEYS } from '../../components/BodyRenderer';
import { CheckIcon, GripIcon } from '../../components/Icons';
import { moved, useRowDrag, useRowSwipe } from '../../components/rowGestures';
import type { MuscleGroup } from '../../core/model';
import { useT } from '../../i18n/I18nProvider';
import { MuscleDot } from '../gym/MuscleRows';
import { RowMenuSheet } from '../plans/RowMenuSheet';

/** One of the workout's other exercises, as its row says it. */
export interface ListedExercise {
  id: string;
  name: string;
  groups: MuscleGroup[];
  /** Under the name, what comes: «3 Sätze · zuletzt 60 kg × 10»; on a row that is done, at its end, what was done: «3 Sätze». */
  meta: string;
}

/**
 * The workout's other exercises, each a row of its own (contract §10): a
 * tap makes one the exercise on the stage. Two lists by what is left to do
 * and not by place: «Als Nächstes», and «Erledigt» with a check before the
 * name (`done`).
 *
 * Where the list can be changed — «Als Nächstes», on a day that can still
 * be written — a row is sorted by its handle and taken away by a swipe to
 * the left, and both have a second way (contract §13): a tap on the handle
 * opens the row's actions, and the arrow keys move it. The list reports the
 * order of its own rows; where they stand in the workout is the screen's.
 *
 * A row dropped in a new place stays there until the workout has been read
 * again (`stamp`): the write takes its turn in the queue, and a row that
 * jumped back meanwhile would look like a refusal.
 */
export function ExerciseList({
  label,
  heading,
  rows,
  stamp,
  done = false,
  onChoose,
  onOrder,
  onSwap,
  onRemove,
}: {
  /** The list's name: «Als Nächstes», «Erledigt». */
  label: string;
  /** What stands over it, where that is more than its name. */
  heading?: string;
  rows: readonly ListedExercise[];
  /** Changes whenever the workout has been read again. */
  stamp: unknown;
  /** These exercises have all their sets. */
  done?: boolean;
  onChoose(id: string): void;
  /** The new order of this list's rows. Absent: the list is not sorted. */
  onOrder?(ids: string[]): void;
  /** Another exercise in the place of a row: offered in the row's menu. */
  onSwap?(id: string): void;
  /** Absent: nothing is taken away from here. */
  onRemove?(id: string, name: string): void;
}) {
  const t = useT();
  const [order, setOrder] = useState<string[] | null>(null);
  const [menu, setMenu] = useState<string | null>(null);
  useEffect(() => setOrder(null), [stamp]);

  const shown = order ? order.flatMap((id) => rows.find((row) => row.id === id) ?? []) : rows;
  const sortable = onOrder !== undefined && shown.length > 1;

  const move = (from: number, to: number) => {
    if (!onOrder) return;
    const next = moved(
      shown.map((row) => row.id),
      from,
      to,
    );
    setOrder(next);
    onOrder(next);
  };
  const remove = (index: number) => {
    const row = shown[index];
    if (row && onRemove) onRemove(row.id, row.name);
  };
  const drag = useRowDrag({
    count: shown.length,
    onMove: move,
    onMenu: (index) => setMenu(shown[index]?.id ?? null),
  });
  const swipe = useRowSwipe({ onRemove: remove });

  if (shown.length === 0) return null;
  const menuAt = menu === null ? -1 : shown.findIndex((row) => row.id === menu);
  const menuRow = menuAt === -1 ? null : shown[menuAt]!;

  return (
    <section className="workout-list" aria-label={label}>
      <h2 className="place__label">{heading ?? label}</h2>
      <ol
        className="sort-rows workout-list__rows"
        ref={(element) => {
          drag.listRef.current = element;
        }}
      >
        {shown.map((row, index) => {
          const offset = onRemove ? swipe.offset(index) : 0;
          const style: CSSProperties | undefined =
            offset !== 0 ? { transform: `translateX(${offset}px)` } : drag.rowStyle(index);
          return (
            <li
              key={row.id}
              className="sort-row workout-item"
              data-row
              data-lifted={drag.dragging === index ? '' : undefined}
              data-swiping={onRemove && swipe.swiping === index ? '' : undefined}
              style={style}
              {...(onRemove ? swipe.row(index) : {})}
            >
              {onOrder ? (
                <button
                  type="button"
                  className="sort-row__grip"
                  data-handle
                  aria-label={t('plans.editor.move', { exercise: row.name })}
                  {...drag.handle(index)}
                >
                  <GripIcon size={16} />
                </button>
              ) : null}
              {done ? (
                <span className="workout-item__done" aria-hidden="true">
                  <CheckIcon size={18} />
                </span>
              ) : null}
              <button type="button" className="workout-row" data-exercise={row.id} onClick={() => onChoose(row.id)}>
                <span className="workout-row__text">
                  <span className="workout-row__name">{row.name}</span>
                  {done ? null : <span className="workout-row__plan">{row.meta}</span>}
                </span>
                {done ? (
                  <span className="workout-row__plan">{row.meta}</span>
                ) : (
                  <span className="workout-row__dots">
                    {row.groups.map((muscle) => (
                      <MuscleDot key={muscle} id={muscle} small />
                    ))}
                  </span>
                )}
                {/* The groups in words, for whoever does not see their dots. */}
                <span className="visually-hidden">{row.groups.map((muscle) => t(MUSCLE_LABEL_KEYS[muscle])).join(', ')}</span>
              </button>
            </li>
          );
        })}
      </ol>
      {onOrder || onRemove ? (
        <RowMenuSheet
          open={menuRow !== null}
          title={menuRow?.name ?? ''}
          first={!sortable || menuAt <= 0}
          last={!sortable || menuAt === shown.length - 1}
          onClose={() => setMenu(null)}
          onUp={() => {
            setMenu(null);
            if (menuAt > 0) move(menuAt, menuAt - 1);
          }}
          onDown={() => {
            setMenu(null);
            if (menuAt !== -1) move(menuAt, menuAt + 1);
          }}
          onSwap={
            onSwap
              ? () => {
                  setMenu(null);
                  if (menuRow) onSwap(menuRow.id);
                }
              : undefined
          }
          onRemove={() => {
            setMenu(null);
            if (menuAt !== -1) remove(menuAt);
          }}
        />
      ) : null}
    </section>
  );
}
