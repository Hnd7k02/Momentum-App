import { Suspense, useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { MuscleGroup } from '../../core/model';
import { BodyRenderer, type MuscleView } from '../../components/BodyRenderer';
import type { ShownMuscle } from './muscleState';
import { BodyBoundary, BodyViewer, toBodyVisuals, visualsByMuscle, type BodyStageState } from '../body';
import type { FocusStrip } from '../body/framing';

/**
 * The body in its box, as Muskelgruppen drew it (block 7B, 7C) and as
 * Home's stage now draws it (WP4 block 1a): the still until the first
 * picture, the 3D viewer behind its lazy boundary, the flat figure where no
 * 3D can be drawn — and, while a group's sheet stands, the group in the
 * strip of the box the sheet leaves free.
 *
 * Taken out of `MuscleModule` without a change to what it does, so that a
 * stage of another shape can hold it. The box is the caller's: its size and
 * place are set by the `className` it passes, and the still is the picture
 * of the whole frame at the camera's own framing for that box's height —
 * one framing for every stage (D182), so the still stands where the canvas
 * will draw the body.
 *
 * **Above a group's sheet the body shows the group** (block 7C). When the
 * sheet opens, the page is brought to where the box begins, and the strip
 * of the box that is left above the sheet is handed to the viewer, whose
 * camera moves the group into it and then stands: the box holds the viewer
 * from that moment, so no frame arises under the open sheet. When the
 * sheet goes, the hold ends first, the camera travels back to the whole
 * body, and the page returns to where the user had it. The page is the
 * nearest scroll port — `.areas__scroll` on the screens block 1b removes,
 * `[data-scroll-port]` on the places of WP4.
 */
export function BodyStage({
  muscles,
  views,
  selected,
  onSelect,
  still,
  className,
}: {
  /** The ten groups as the screen shows them; `null` while the history is on its way. */
  muscles: readonly ShownMuscle[] | null;
  /** The same groups in the SVG figure's shape, for the stand-in. */
  views: readonly MuscleView[];
  selected: MuscleGroup | null;
  /** A tap on a muscle: its sheet opens, and the body does not turn. */
  onSelect: (muscle: MuscleGroup) => void;
  /** The body's still for this box. */
  still: string;
  className: string;
}) {
  const visuals = useMemo(() => (muscles ? visualsByMuscle(toBodyVisuals(muscles)) : undefined), [muscles]);
  // What stands in the box: nothing yet, the body, nothing again while a
  // lost context is replaced, or the flat figure.
  const [stage, setStage] = useState<BodyStageState>('loading');
  const flat = useCallback(() => setStage('flat'), []);

  const stageRef = useRef<HTMLDivElement>(null);
  const [strip, setStrip] = useState<FocusStrip | null>(null);
  const scrolledFrom = useRef<number | null>(null);
  const open = selected !== null;
  useLayoutEffect(() => {
    const element = stageRef.current;
    const scroller = element?.closest<HTMLElement>('.areas__scroll, [data-scroll-port]') ?? null;
    const calm = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const behavior: ScrollBehavior = calm ? 'auto' : 'smooth';
    if (!open) {
      setStrip(null);
      if (scroller && scrolledFrom.current !== null) scroller.scrollTo({ top: scrolledFrom.current, behavior });
      scrolledFrom.current = null;
      return;
    }
    if (!element) return;
    const box = element.getBoundingClientRect();
    let top = box.top;
    let portTop = 0;
    if (scroller) {
      const port = scroller.getBoundingClientRect();
      portTop = port.top;
      // As far as the page can go: the box's top at the port's.
      const wanted = scroller.scrollTop + (box.top - port.top);
      const target = Math.max(0, Math.min(wanted, scroller.scrollHeight - scroller.clientHeight));
      scrolledFrom.current = scroller.scrollTop;
      top = box.top - (target - scroller.scrollTop);
      scroller.scrollTo({ top: target, behavior });
    }
    // Where the sheet's upper edge stands on its lower height.
    const share = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sheet-detent-lower')) || 2 / 3;
    const sheetTop = document.documentElement.clientHeight * (1 - share);
    const height = box.height || 1;
    const from = Math.max(0, Math.min(1, (Math.max(top, portTop) - top) / height));
    const to = Math.max(from, Math.min(1, (sheetTop - top) / height));
    setStrip({ top: from, bottom: to });
    // Only when the sheet opens or goes.
  }, [open]);

  // One figure, whichever way it is drawn: the SVG stands in for the canvas
  // rather than sitting beside it, and brings no second list with it.
  const figure = (
    <div className="muscle-module__figure">
      <BodyRenderer muscles={views} parts="figure" selected={selected} size={132} />
    </div>
  );

  return (
    <div className={className} data-stage={stage} data-focus={open ? '' : undefined} ref={stageRef}>
      {/* The body's still, where the body will stand: until its first
          picture, and whenever the canvas has none to show. */}
      {stage === 'loading' || stage === 'lost' ? (
        <img className="body-stage__still" src={still} alt="" aria-hidden="true" decoding="async" />
      ) : null}
      <BodyBoundary fallback={figure} onError={flat}>
        <Suspense fallback={null}>
          <BodyViewer
            visuals={visuals}
            // Before the history is there the body says nothing: one
            // figure in the neutral tone, like its still.
            tinted={muscles !== null}
            selectedMuscle={selected}
            onSelectMuscle={onSelect}
            onStateChange={setStage}
            // The group in the strip above its sheet — and held there: the
            // hold is asked for with the strip, so it takes hold when the
            // camera has arrived and not a frame before.
            focus={strip}
            paused={open && strip !== null}
            fallback={figure}
          />
        </Suspense>
      </BodyBoundary>
    </div>
  );
}
