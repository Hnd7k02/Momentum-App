import type { MuscleGroup } from '../../core/model';
import { WINDOW_STRIP } from '../body/framing';
import { stillTransform, stillWindow } from '../body/stillWindow';
import stillFront from '../body/assets/body-still-front.webp';
import stillBack from '../body/assets/body-still-back.webp';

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
 * It is a picture: nothing in it moves, it takes no touch, and it asks for
 * no frame — so the body of the screen beneath stays held under the
 * workout. What it shows is said in words beside it.
 */
export function BodyWindow({ muscle, label }: { muscle: MuscleGroup; label: string }) {
  const window = stillWindow(muscle, WINDOW_STRIP, 1);
  return (
    <div className="workout-window" role="img" aria-label={label} data-window={muscle}>
      {window ? (
        <div className="workout-window__picture" style={{ transform: stillTransform(window) }}>
          <img
            className="workout-window__still"
            src={window.azimuth === 180 ? stillBack : stillFront}
            alt=""
            aria-hidden="true"
            decoding="async"
          />
        </div>
      ) : null}
    </div>
  );
}
