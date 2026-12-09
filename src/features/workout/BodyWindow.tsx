import type { MuscleGroup } from '../../core/model';
import { WINDOW_STRIP } from '../body/framing';
import { stillTransform, stillWindow } from '../body/stillWindow';
import { BodyPicture } from '../body/BodyPicture';

/**
 * The window on the body in the workout's stage (block 3a, contract §10):
 * the group the exercise trains most, in close-up.
 *
 * It is **the body's still, seen through the window a camera would show the
 * group in** — the same box of the group from the model, the same
 * projection and the same rule as the close-up of a group's detail
 * (`stillWindow`), with the whole box as its strip and a closer limit to
 * the zoom, because the window is small (`WINDOW_STRIP`). From the front,
 * or from the back for a group that faces away.
 *
 * It is a picture: it takes no touch and asks for no frame — so the body
 * of the screen beneath stays held under the workout. What it shows is said
 * in words beside it.
 *
 * **After a record the muscle is lit** (contract §10, §11, D235, D238):
 * the group in the green of a rise at its full, a picture laid over the
 * still (`BodyPicture`). It lights up once when the record falls (`flash`)
 * and stands while the exercise on the stage holds a record of today; under
 * reduced motion it stands without lighting up. Never a second living body.
 */
export function BodyWindow({
  muscle,
  label,
  lit = false,
  flash = 0,
}: {
  muscle: MuscleGroup;
  label: string;
  /** The exercise on the stage set a record today. */
  lit?: boolean;
  /** Counts the records that fell while the screen was open: each lights the muscle up once. */
  flash?: number;
}) {
  const window = stillWindow(muscle, WINDOW_STRIP, 1);
  return (
    <div className="workout-window" role="img" aria-label={label} data-window={muscle} data-lit={lit ? '' : undefined}>
      {window ? (
        <div className="workout-window__picture" style={{ transform: stillTransform(window) }}>
          <BodyPicture
            side={window.azimuth === 180 ? 'back' : 'front'}
            lit={lit ? [{ muscle, tone: 'up' }] : []}
            flash={flash}
          />
        </div>
      ) : null}
    </div>
  );
}
