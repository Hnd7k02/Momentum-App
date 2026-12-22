import { useRef } from 'react';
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
 * **After a set that was better than last time the muscle is lit**
 * (contract §10, §11, D235, D238): the group in the green of a rise at its
 * full, a picture laid over the still (`BodyPicture`), for a repetition more
 * as for a record — the body has one green. It stands while the exercise on
 * the stage holds such a set of today. The picture lies there from the start
 * and is let through when a set asks for it, so nothing has to arrive first.
 * When a record falls it lights up once (`flash`), and not under reduced
 * motion. Never a second living body.
 */
export function BodyWindow({
  muscle,
  label,
  lit = false,
  flash = 0,
}: {
  muscle: MuscleGroup;
  label: string;
  /** The exercise on the stage has a set of today that went beyond last time. */
  lit?: boolean;
  /** Counts the records that fell while the screen was open: each lights the muscle up once. */
  flash?: number;
}) {
  const window = stillWindow(muscle, WINDOW_STRIP, 1);
  // Once a flash is over its picture stays the one that stands: a new one put
  // in its place would come out of nothing a second time.
  const flashed = useRef(flash);
  if (flash > 0) flashed.current = flash;
  return (
    <div className="workout-window" role="img" aria-label={label} data-window={muscle} data-lit={lit ? '' : undefined}>
      {window ? (
        <div className="workout-window__picture" style={{ transform: stillTransform(window) }}>
          <BodyPicture
            side={window.azimuth === 180 ? 'back' : 'front'}
            lit={[{ muscle, tone: 'up' }]}
            flash={flashed.current}
          />
        </div>
      ) : null}
    </div>
  );
}
