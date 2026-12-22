import { useId } from 'react';
import type { MuscleStateId } from '../../core/gym/state';
import type { MuscleGroup } from '../../core/model';
import type { TranslationKey } from '../../i18n';
import './bodyRenderer.css';

/**
 * The body as a flat figure: what stands on the stage where no 3D can be
 * drawn (contract §8).
 *
 * **It calculates nothing.** Every state it draws arrives from the one rule
 * (`core/gym/state.ts`); this file decides only where a shape sits and
 * which of the body's tones it takes — the same the 3D body has: its own
 * colour, the light neutral, green, the amber of a fall and the red of a
 * neglect.
 *
 * The drawing is deliberately a *diagram* rather than an illustration.
 * Rounded blocks laid out on a torso read at 120px on a phone, stay legible
 * with ten of them lit at once, and are maintainable by anyone who can read a
 * rectangle.
 *
 * Front and back are one figure each, side by side, because eight of the ten
 * groups are unambiguous from one side. It is a picture and no control: the
 * rows beneath the stage are the way to a group, for a finger and for a
 * screen reader alike. Until block 2b it could also draw a list of the ten
 * groups with their states; nothing asked for that half any more.
 */

/** The six states, under the core's names. */
export type MuscleState = MuscleStateId;

export interface MuscleView {
  muscle: MuscleGroup;
  state: MuscleState;
}

export const MUSCLE_LABEL_KEYS: Record<MuscleGroup, TranslationKey> = {
  chest: 'muscle.chest',
  back: 'muscle.back',
  shoulders: 'muscle.shoulders',
  biceps: 'muscle.biceps',
  triceps: 'muscle.triceps',
  core: 'muscle.core',
  quadriceps: 'muscle.quadriceps',
  hamstringsGlutes: 'muscle.hamstringsGlutes',
  calves: 'muscle.calves',
  forearms: 'muscle.forearms',
};

/** The word of each state (contract §7): steigt, hält, fällt, überfällig, neu, nicht trainiert. */
export const MUSCLE_STATE_KEYS: Record<MuscleState, TranslationKey> = {
  rising: 'muscle.state.rising',
  holding: 'muscle.state.holding',
  falling: 'muscle.state.falling',
  overdue: 'muscle.state.overdue',
  new: 'muscle.state.new',
  untrained: 'muscle.state.untrained',
};

/**
 * Where each group sits, and on which figure.
 *
 * Coordinates are in a 100 × 200 box per figure. A group may appear on both
 * figures — shoulders and forearms do — and both shapes carry the same state,
 * because they are one muscle group drawn twice rather than two.
 */
interface Shape {
  muscle: MuscleGroup;
  view: 'front' | 'back';
  d: string;
}

const SHAPES: Shape[] = [
  // ── Front ──────────────────────────────────────────────────────────────
  { muscle: 'shoulders', view: 'front', d: 'M22 52 q-8 4 -9 15 q9 4 15 -2 q2 -9 -6 -13 Z' },
  { muscle: 'shoulders', view: 'front', d: 'M78 52 q8 4 9 15 q-9 4 -15 -2 q-2 -9 6 -13 Z' },
  { muscle: 'chest', view: 'front', d: 'M31 54 q19 -6 38 0 l-2 20 q-17 6 -34 0 Z' },
  { muscle: 'biceps', view: 'front', d: 'M18 70 q-6 12 -4 24 q8 2 11 -6 q2 -11 -1 -18 Z' },
  { muscle: 'biceps', view: 'front', d: 'M82 70 q6 12 4 24 q-8 2 -11 -6 q-2 -11 1 -18 Z' },
  { muscle: 'core', view: 'front', d: 'M35 76 h30 l-2 32 q-13 4 -26 0 Z' },
  { muscle: 'forearms', view: 'front', d: 'M14 96 q-4 14 -1 26 q8 1 10 -7 q1 -12 -2 -19 Z' },
  { muscle: 'forearms', view: 'front', d: 'M86 96 q4 14 1 26 q-8 1 -10 -7 q-1 -12 2 -19 Z' },
  { muscle: 'quadriceps', view: 'front', d: 'M34 112 q13 4 25 0 l-3 44 q-9 3 -18 0 Z' },
  { muscle: 'calves', view: 'front', d: 'M38 160 q9 3 17 0 l-3 30 q-6 2 -11 0 Z' },

  // ── Back ───────────────────────────────────────────────────────────────
  { muscle: 'shoulders', view: 'back', d: 'M22 52 q-8 4 -9 15 q9 4 15 -2 q2 -9 -6 -13 Z' },
  { muscle: 'shoulders', view: 'back', d: 'M78 52 q8 4 9 15 q-9 4 -15 -2 q-2 -9 6 -13 Z' },
  { muscle: 'back', view: 'back', d: 'M31 54 q19 -6 38 0 l-4 40 q-15 5 -30 0 Z' },
  { muscle: 'triceps', view: 'back', d: 'M18 70 q-6 12 -4 24 q8 2 11 -6 q2 -11 -1 -18 Z' },
  { muscle: 'triceps', view: 'back', d: 'M82 70 q6 12 4 24 q-8 2 -11 -6 q-2 -11 1 -18 Z' },
  { muscle: 'forearms', view: 'back', d: 'M14 96 q-4 14 -1 26 q8 1 10 -7 q1 -12 -2 -19 Z' },
  { muscle: 'forearms', view: 'back', d: 'M86 96 q4 14 1 26 q-8 1 -10 -7 q-1 -12 2 -19 Z' },
  { muscle: 'hamstringsGlutes', view: 'back', d: 'M34 100 q13 5 25 0 l-3 56 q-9 3 -18 0 Z' },
  { muscle: 'calves', view: 'back', d: 'M38 160 q9 3 17 0 l-3 30 q-6 2 -11 0 Z' },
];

/** The body outline the muscle shapes sit on. Decorative, never selectable. */
const SILHOUETTE =
  'M50 8 q10 0 10 11 q0 8 -5 12 q14 3 22 12 q7 8 8 24 q1 14 -2 26 q-2 12 -6 22 ' +
  'q3 20 1 38 q-1 20 -4 38 q-1 8 -8 8 q-6 0 -7 -8 q-2 -18 -4 -34 q-2 -12 -5 -12 ' +
  'q-3 0 -5 12 q-2 16 -4 34 q-1 8 -7 8 q-7 0 -8 -8 q-3 -18 -4 -38 q-2 -18 1 -38 ' +
  'q-4 -10 -6 -22 q-3 -12 -2 -26 q1 -16 8 -24 q8 -9 22 -12 q-5 -4 -5 -12 q0 -11 10 -11 Z';

export function BodyRenderer({
  muscles,
  selected = null,
  size = 132,
}: {
  muscles: readonly MuscleView[];
  selected?: MuscleGroup | null;
  size?: number;
}) {
  const uid = useId().replace(/:/g, '');
  const byMuscle = new Map(muscles.map((entry) => [entry.muscle, entry]));
  const stateOf = (muscle: MuscleGroup): MuscleState => byMuscle.get(muscle)?.state ?? 'untrained';

  const figure = (view: 'front' | 'back') => (
    <svg
      width={size}
      height={size * 2}
      viewBox="0 0 100 200"
      fill="none"
      /* The figure is a picture of the rows beneath the stage. Announcing
         ten paths twice would say the same thing at twice the length. */
      aria-hidden="true"
      className="body-renderer__figure"
    >
      <path d={SILHOUETTE} className="body-renderer__silhouette" />
      {SHAPES.filter((shape) => shape.view === view).map((shape, index) => {
        const state = stateOf(shape.muscle);
        // Beside a chosen group the rest steps back, as on the 3D body.
        const role = selected === null ? '' : selected === shape.muscle ? 'body-renderer__muscle--chosen' : 'body-renderer__muscle--rest';
        return (
          <path
            key={`${uid}-${view}-${index}`}
            d={shape.d}
            className={`body-renderer__muscle body-renderer__muscle--${state} ${role}`.trim()}
          />
        );
      })}
    </svg>
  );

  return (
    <div className="body-renderer">
      <div className="body-renderer__figures">
        {figure('front')}
        {figure('back')}
      </div>
    </div>
  );
}
