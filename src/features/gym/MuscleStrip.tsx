import { MUSCLE_GROUPS } from '../../core/model';
import { MUSCLE_LABEL_KEYS, MUSCLE_STATE_KEYS } from '../../components/BodyRenderer';
import { useI18n, useT } from '../../i18n/I18nProvider';
import { shownChangeText, type ShownMuscle, type ShownPerformance } from './muscleState';

/**
 * The metrics strip above the body (block 7B, contract §4, mock-up 1).
 *
 * Three cells, parted by a fine line, the first wider (1.35 : 1 : 1) so
 * that "Leistungstrend" fits a 320px phone: the performance trend with its
 * state, how many of the ten groups are rated, and the group that rose
 * most. Each cell is a label in 11px, a value in the strip's figure step
 * and a line beneath it.
 *
 * **It counts and chooses nothing.** The trend, its state, the rated
 * groups and the strongest one are the core's (`core/gym/state.ts`) — what
 * the rows, the body and Home read.
 *
 * It takes the place of the tile that carried the trend alone. What that
 * tile's tap explained is still one tap away: the first cell is a button
 * and opens the same sheet.
 *
 * It is not shown with nothing rated — a row of three dashes says nothing
 * (contract §11). The screen says in a sentence what is missing instead.
 */

/**
 * «Stärkster» as the strip prints it: the group the core named
 * (`GymStatus.strongest` — the rising group with the highest value), with
 * its figure. `null` when none rises — "strongest" is not the name of the
 * least decline.
 */
export function strongestOf(shown: ShownPerformance): ShownMuscle | null {
  return shown.strongest === null ? null : (shown.muscles.find((entry) => entry.muscle === shown.strongest) ?? null);
}

export function MuscleStrip({
  shown,
  onExplain,
}: {
  /** The range as the screen shows it; the strip is rendered only with a rated group. */
  shown: ShownPerformance;
  /** Opens the sheet that says what the trend is and is not. */
  onExplain: () => void;
}) {
  const t = useT();
  const { language } = useI18n();
  const trend = shownChangeText(shown.change, language);
  const strongest = strongestOf(shown);
  const total = MUSCLE_GROUPS.length;

  return (
    <div className="muscle-strip" data-strip>
      {/* The trend, in the state the band gives it (contract §7): the figure
          and its word stand together, and only a rise or a fall is coloured. */}
      <button
        type="button"
        className="muscle-strip__cell muscle-strip__cell--open"
        data-metric="gym-overall"
        aria-haspopup="dialog"
        onClick={onExplain}
      >
        <span className="muscle-strip__label">{t('gym.progress.overall')}</span>
        <span className={`muscle-strip__value gym-progress__trend gym-progress__trend--${shown.trend ?? 'unchanged'}`}>
          {trend}
        </span>
        <span className="muscle-strip__sub">{shown.trend ? t(MUSCLE_STATE_KEYS[shown.trend]) : null}</span>
      </button>

      <div className="muscle-strip__cell" role="group" aria-label={t('gym.progress.groupsCounted', { count: shown.rated.length, total })}>
        <span className="muscle-strip__label" aria-hidden="true">{t('gym.strip.rated')}</span>
        <span className="muscle-strip__value" aria-hidden="true">
          {t('gym.strip.ratedValue', { count: shown.rated.length, total })}
        </span>
        <span className="muscle-strip__sub" aria-hidden="true">{t('gym.strip.ratedUnit')}</span>
      </div>

      {/* The change is the figure and the group stands beneath it: of the
          ten names only "Brust" fits this cell at the figure's size, and
          nothing in a cell is cut. */}
      <div className="muscle-strip__cell" data-strongest={strongest?.muscle ?? ''}>
        <span className="muscle-strip__label">{t('gym.strip.strongest')}</span>
        {strongest ? (
          <>
            <span className="muscle-strip__value gym-progress__trend gym-progress__trend--improved">
              {shownChangeText(strongest.change, language)}
            </span>
            <span className="muscle-strip__sub">{t(MUSCLE_LABEL_KEYS[strongest.muscle])}</span>
          </>
        ) : (
          <>
            <span className="muscle-strip__value" aria-hidden="true">–</span>
            <span className="muscle-strip__sub">{t('gym.strip.noneImproved')}</span>
          </>
        )}
      </div>
    </div>
  );
}
