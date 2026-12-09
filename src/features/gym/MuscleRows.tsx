import { MUSCLE_LABEL_KEYS, MUSCLE_STATE_KEYS } from '../../components/BodyRenderer';
import { IDENTITY_COLOR, IDENTITY_UNTRAINED_ALPHA, mutedIdentity } from '../body';
import type { MuscleGroup } from '../../core/model';
import { diffInDays, type DateKey } from '../../core/dates';
import { useI18n, useT } from '../../i18n/I18nProvider';
import type { Translator } from '../../i18n';
import type { MuscleAnalyticsView } from './muscleAnalytics';
import { useMediaQuery } from '../../app/useMediaQuery';
import { SPARK_WIDTH, SPARK_WIDTH_NARROW, Sparkline } from './Sparkline';
import { shownChangeText } from './muscleState';

/**
 * The ten muscle groups as one analytical list.
 *
 * Each row answers three questions in the order they are asked: which muscle
 * (the identity dot and the name), when it was last worked and by what, which
 * way it is going (the mini chart), and how far (the number and its state).
 *
 * **Two colour systems, never mixed** (D154). The dot carries the group's
 * identity colour, which says *which muscle this is* and never changes with
 * performance — and the dot is the only place it appears. The number, the
 * badge and the end point of the chart carry the state colour, which says
 * *how it is going*; the chart's line is the neutral data ink. A chosen row
 * is marked by the accent, like every selection.
 *
 * The rows own no state: the selected group comes from the Gym screen and
 * goes back to it. A tap on a row opens the group's sheet (block 7C), which
 * shows the row's own figure and state — the row, the body and the sheet
 * read one value.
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
 * The dot of a group: the one place its identity colour is drawn (D154) —
 * before its name in its row, and before the same name at the head of its
 * sheet (contract §9). Pale where the group was not trained in the range.
 */
export function MuscleDot({ id, untrained = false }: { id: MuscleGroup; untrained?: boolean }) {
  const identity = mutedIdentity(IDENTITY_COLOR[id], untrained ? IDENTITY_UNTRAINED_ALPHA : 1);
  return <span className="muscle-row__dot" aria-hidden="true" style={{ background: identity }} />;
}

export function MuscleRows({
  views,
  today,
  selected,
  onSelect,
}: {
  views: readonly MuscleAnalyticsView[];
  today: DateKey;
  selected: MuscleGroup | null;
  onSelect: (muscle: MuscleGroup) => void;
}) {
  const t = useT();
  const { language } = useI18n();
  // Where the row wraps (`muscleModule.css`), the chart is the narrow one:
  // drawn at 64 units, not the 80-unit chart squeezed (contract §6).
  const narrow = useMediaQuery('(max-width: 360px)');

  return (
    <ul className="muscle-rows">
      {views.map((view) => {
        const on = selected === view.id;
        /*
         * One supporting line, and it is when — the approved row carries the
         * recency and nothing else. Which exercise produced the latest day is
         * derived and available on the view, but it belongs where it can be
         * read against the others: the group's sheet answers "what did I
         * do for this muscle", with every exercise and its figure.
         */
        const sub = lastTrainedText(view.lastTrainedAt, today, t);
        // A group that is «neu» also says how much there is, on a line of
        // its own: "2 Einheiten" (contract §7). Set after the
        // recency with a dot it broke as "Vor 9 Tagen ·" on a 393px phone,
        // where the chip leaves the words little room. The full sentence
        // stands in the group's sheet.
        const days =
          view.state === 'awaitingBaseline'
            ? t(view.exerciseDays === 1 ? 'muscle.sessions.shortOne' : 'muscle.sessions.short', { count: view.exerciseDays })
            : null;
        // Sign, number and colour from the one rounded figure (B6).
        const delta = shownChangeText(view.delta, language);

        return (
          <li key={view.id} className="muscle-row">
            {/* The row opens its group's sheet (block 7C): a button that
                opens a dialog, not a toggle. It is marked while that sheet
                stands — for the eye, and for whoever looks for it. */}
            <button
              type="button"
              className="muscle-row__button"
              aria-haspopup="dialog"
              data-muscle={view.id}
              data-open={on ? '' : undefined}
              onClick={() => onSelect(view.id)}
            >
              <MuscleDot id={view.id} untrained={view.dataState === 'no-history'} />
              <span className="muscle-row__text">
                <span className="muscle-row__name">{t(MUSCLE_LABEL_KEYS[view.id])}</span>
                {sub ? <span className="muscle-row__sub">{sub}</span> : null}
                {days ? <span className="muscle-row__sub muscle-row__days">{days}</span> : null}
              </span>

              {/* No trend is no chart: an untrained group and one with too
                  little to compare have nothing to draw, and drawing a line
                  there would state a result they do not have. */}
              <span className="muscle-row__chart" aria-hidden="true">
                {view.line.length > 0 ? (
                  <Sparkline
                    trend={view.line}
                    state={view.state}
                    width={narrow ? SPARK_WIDTH_NARROW : SPARK_WIDTH}
                  />
                ) : null}
              </span>

              {/*
                The number with its state in words beneath it where there is
                one, the state as a chip where there is not. A rise or a fall
                is read in its status colour, a held figure in the text
                colour (contract §7), and the number is never left to carry
                the meaning alone (contract §12): the word says it again.
              */}
              <span className={`muscle-row__right muscle-row__right--${view.state}`}>
                {delta === null ? (
                  <span className="muscle-row__badge">{t(MUSCLE_STATE_KEYS[view.state])}</span>
                ) : (
                  <>
                    <span className="muscle-row__delta">{delta}</span>
                    <span className="muscle-row__state">{t(MUSCLE_STATE_KEYS[view.state])}</span>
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
