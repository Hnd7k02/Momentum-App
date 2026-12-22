import { MUSCLE_LABEL_KEYS, MUSCLE_STATE_KEYS } from '../../components/BodyRenderer';
import { identityToken } from '../body/tokens';
import type { MuscleGroup } from '../../core/model';
import { GYM_TREND } from '../../core/config/constants';
import { diffInDays, type DateKey } from '../../core/dates';
import type { Language } from '../../core/model';
import { formatShortDate } from '../../i18n/format';
import { useI18n, useT } from '../../i18n/I18nProvider';
import type { Translator } from '../../i18n';
import type { MuscleAnalyticsView } from './muscleAnalytics';
import { useMediaQuery } from '../../app/useMediaQuery';
import { SPARK_WIDTH, SPARK_WIDTH_NARROW, Sparkline } from './Sparkline';
import { shownChangeText } from './muscleState';
import './muscles.css';

/**
 * Muscle groups as rows (block 2b, contract §7, mockup 08): on Home the
 * four that changed most, in «Alle Muskelgruppen» all ten.
 *
 * Each row answers, in the order it is read: which muscle (the dot and the
 * name), when it was last trained, which way it has been going (the line)
 * and how far (the figure).
 *
 * **Two colour systems, never mixed** (contract §2.1). The dot and the line
 * carry the group's own colour, which says *which muscle this is* and never
 * changes with performance. The figure carries the state: green ink for a
 * rise, red ink for a fall, the text colour with «hält» beneath it for a
 * group that holds. A group that is overdue says in the same red how long,
 * with the word beneath; «neu» is a word and an untrained group a dash. The
 * state is also said in a word for whoever does not see the colour.
 *
 * The rows own no state: the chosen group comes from the screen and goes
 * back to it. A tap on a row opens the group's detail, which shows the
 * row's own figure and state — the row, the body, the detail and Home read
 * one value.
 */

/**
 * When this group was last worked: "Heute", "Gestern", "Vor N Tagen", or
 * nothing at all where it never was. Terse on purpose — it sits under the
 * muscle's name in a row that also carries a chart and a number, and a
 * sentence there would wrap on a phone.
 */
export function lastTrainedText(
  lastTrainedAt: DateKey | null,
  today: DateKey,
  t: Translator,
): string | null {
  if (lastTrainedAt === null) return null;
  // Both sides are already the local calendar day the set was logged under,
  // so this is a difference of two dates and never a conversion of a moment.
  const days = diffInDays(lastTrainedAt, today);
  if (days <= 0) return t('muscle.lastTrained.today');
  if (days === 1) return t('muscle.lastTrained.yesterday');
  return t('muscle.lastTrained.days', { count: days });
}

/**
 * The dot of a group, in its own colour (contract §2.4): 10px before its
 * name, 8px in a legend. Pale where the group is not trained. It never
 * stands alone — the name is beside it.
 */
export function MuscleDot({ id, pale = false, small = false }: { id: MuscleGroup; pale?: boolean; small?: boolean }) {
  const className = `muscle-dot${pale ? ' muscle-dot--pale' : ''}${small ? ' muscle-dot--small' : ''}`;
  return <span className={className} aria-hidden="true" style={{ background: `var(${identityToken(id)})` }} />;
}

/**
 * The distribution of an exercise as one bar (K2): a piece per group, as
 * wide as its share, in the group's own colour. Never alone — the groups
 * stand by name beside it.
 */
export function ShareBar({ shares }: { shares: readonly { muscle: MuscleGroup; share: number }[] }) {
  return (
    <span className="share-bar" aria-hidden="true">
      {shares.map((share) => (
        <i key={share.muscle} style={{ flexGrow: share.share, background: `var(${identityToken(share.muscle)})` }} />
      ))}
    </span>
  );
}

/**
 * What stands under a group's name (contract §7), in the parts it is made
 * of: when it was last trained, and the number of sessions while there are
 * fewer than four — or that it is not trained. An overdue group says the
 * days at the end of its row, and here the day.
 *
 * Parts, not one string: the row sets a dot between two that stand on one
 * line and none before one that begins a line (`.muscle-row__sub`), so a
 * narrow phone never shows a line that begins with a dot.
 */
export function rowSubParts(view: MuscleAnalyticsView, today: DateKey, t: Translator, language: Language): string[] {
  if (view.state === 'untrained') {
    return [t(view.lastTrainedAt === null ? 'muscle.sub.never' : 'muscle.sub.untrained')];
  }
  if (view.state === 'overdue' && view.lastTrainedAt !== null) {
    return [t('muscle.sub.last', { date: formatShortDate(language, view.lastTrainedAt, today) })];
  }
  const when = lastTrainedText(view.lastTrainedAt, today, t);
  const few = view.exerciseDays > 0 && view.exerciseDays < GYM_TREND.MIN_SESSIONS;
  const sessions = few
    ? t(view.exerciseDays === 1 ? 'muscle.sessions.shortOne' : 'muscle.sessions.short', { count: view.exerciseDays })
    : null;
  return [when, sessions].filter((part): part is string => part !== null);
}

export function MuscleRows({
  views,
  today,
  selected,
  onSelect,
  detail = false,
}: {
  views: readonly MuscleAnalyticsView[];
  today: DateKey;
  selected: MuscleGroup | null;
  onSelect: (muscle: MuscleGroup) => void;
  /** The line under each name: «Alle Muskelgruppen» has it, Home's card does not. */
  detail?: boolean;
}) {
  const t = useT();
  const { language } = useI18n();
  // On a narrow phone the chart is the narrow one: drawn at 64 units, not
  // the 84-unit chart squeezed (contract §6).
  const narrow = useMediaQuery('(max-width: 374px)');

  return (
    <ul className="muscle-rows">
      {views.map((view) => {
        const on = selected === view.id;
        // Sign, number and colour from the one figure the rule shows — or
        // the days, for a group that has waited too long for one.
        const overdue = view.state === 'overdue' && view.lastTrainedAt !== null;
        const figure = overdue
          ? t('muscle.overdueDays', { count: diffInDays(view.lastTrainedAt!, today) })
          : shownChangeText(view.delta, language);
        const word = view.sixPackDone ? t('six.done') + ' +' : t(MUSCLE_STATE_KEYS[view.state]);
        return (
          <li key={view.id} className="muscle-row">
            {/* The row opens its group's detail: a button that opens a
                dialog, not a toggle. It is marked while that sheet stands. */}
            <button
              type="button"
              className="muscle-row__button"
              aria-haspopup="dialog"
              data-muscle={view.id}
              data-state={view.state}
              data-faded={view.fade > 0 ? '' : undefined}
              data-open={on ? '' : undefined}
              onClick={() => onSelect(view.id)}
            >
              <MuscleDot id={view.id} pale={view.state === 'untrained'} />
              <span className="muscle-row__text">
                <span className="muscle-row__name">{t(MUSCLE_LABEL_KEYS[view.id])}</span>
                {detail ? (
                  <span className="muscle-row__sub">
                    {rowSubParts(view, today, t, language).map((part) => (
                      <span key={part} className="muscle-row__subPart">
                        {part}
                      </span>
                    ))}
                  </span>
                ) : null}
              </span>

              {/* No figure is no line: an untrained group and a new one
                  have nothing to draw, and a line there would state a
                  result they do not have. */}
              <span className="muscle-row__chart" aria-hidden="true">
                {view.line.length > 1 ? (
                  <Sparkline trend={view.line} muscle={view.id} width={narrow ? SPARK_WIDTH_NARROW : SPARK_WIDTH} />
                ) : null}
              </span>

              <span className={`muscle-row__value muscle-row__value--${view.state}${view.sixPackDone ? ' six-status' : ''}`}>
                {figure === null ? (
                  // «neu», or a dash for a group that is not trained — the
                  // dash is a picture of nothing, the word says it.
                  view.state === 'untrained' ? (
                    <>
                      <span aria-hidden="true">–</span>
                      <span className="visually-hidden">{word}</span>
                    </>
                  ) : (
                    word
                  )
                ) : (
                  <>
                    <span className="muscle-row__figure">{figure}</span>
                    {view.state === 'holding' || overdue ? (
                      <span className="muscle-row__word">{word}</span>
                    ) : (
                      <span className="visually-hidden">{word}</span>
                    )}
                  </>
                )}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
