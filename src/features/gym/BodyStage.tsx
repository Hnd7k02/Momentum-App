import { Suspense, useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { MuscleGroup } from '../../core/model';
import { BodyRenderer, type MuscleView } from '../../components/BodyRenderer';
import type { ShownMuscle } from './muscleState';
import { BodyBoundary, BodyViewer, toBodyVisuals, visualsByMuscle, type BodyStageState } from '../body';
import { BodyPicture, litStill } from '../body/BodyPicture';
import type { FocusStrip } from '../body/framing';
import { stillTransform, stillWindow } from '../body/stillWindow';
import './muscles.css';

/**
 * The body in its box (block 7B, 7C; WP4 blocks 1a and 2b): the still until
 * the first picture, the 3D viewer behind its lazy boundary, the flat
 * figure where no 3D can be drawn — and, while a group's detail stands, the
 * group in the strip of the box the sheet leaves free.
 *
 * The box is the caller's: its size and place are set by the `className`
 * it passes. The still is the picture of the whole frame at the camera's
 * own framing — one framing for every stage (D182) — as tall as the box
 * and in its middle, so it stands where the canvas will draw the body —
 * and in the colours it will have there, as soon as the history is known.
 *
 * **Above a group's sheet the body shows the group** (block 7C). When the
 * sheet opens, the page is brought to where the stage begins, and the
 * strip of the box that is left above the sheet is handed to the viewer,
 * whose camera moves the group into it and then stands: the box holds the
 * viewer from that moment, so no frame arises under the open sheet. When
 * the sheet goes, the hold ends first, the camera travels back to the
 * whole body, and the page returns to where the user had it. The page is
 * the nearest scroll port, `[data-scroll-port]`.
 *
 * **Without a picture yet, the still shows the group** (block 2b, contract
 * §9): a detail opened from the list has no body beneath it, and its stage
 * is mounted with the group chosen. Until the viewer has drawn, the still
 * of the whole body stands in the window the camera will show the group
 * in (`stillWindow`) — from the front, or from the back for a group that
 * faces away — in the tone a body takes beside a chosen group, the group
 * itself in its own. The viewer then begins at the group: before its first
 * picture it travels nowhere.
 */
export function BodyStage({
  muscles,
  views,
  selected,
  onSelect,
  className,
  risesInCloseUp = false,
}: {
  /** The ten groups as the screen shows them; `null` while the history is on its way. */
  muscles: readonly ShownMuscle[] | null;
  /** The same groups in the SVG figure's shape, for the stand-in. */
  views: readonly MuscleView[];
  selected: MuscleGroup | null;
  /** A tap on a muscle: its detail opens, and the body does not turn. */
  onSelect: (muscle: MuscleGroup) => void;
  className: string;
  /**
   * In close-up the box rises to the top of its stage (`.muscle-stage__body`,
   * `final-muskel`): the strip is then measured in the box as it will stand,
   * not as it stands while its move begins.
   */
  risesInCloseUp?: boolean;
}) {
  const shown = useMemo(() => (muscles ? toBodyVisuals(muscles) : null), [muscles]);
  const visuals = useMemo(() => (shown ? visualsByMuscle(shown) : undefined), [shown]);
  // What stands in the box: nothing yet, the body, nothing again while a
  // lost context is replaced, or the flat figure.
  const [stage, setStage] = useState<BodyStageState>('loading');
  const flat = useCallback(() => setStage('flat'), []);

  const stageRef = useRef<HTMLDivElement>(null);
  /** The strip above the sheet, with the box's shape it was measured in. */
  const [strip, setStrip] = useState<(FocusStrip & { aspect: number }) | null>(null);
  const scrolledFrom = useRef<number | null>(null);
  const open = selected !== null;
  useLayoutEffect(() => {
    const element = stageRef.current;
    const scroller = element?.closest<HTMLElement>('[data-scroll-port]') ?? null;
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
    // The top of the stage the box stands in — the box itself may begin
    // under a status bar.
    let stageTop = (element.closest<HTMLElement>('[data-body-stage]') ?? element).getBoundingClientRect().top;
    let top = box.top;
    let portTop = 0;
    if (scroller) {
      const port = scroller.getBoundingClientRect();
      portTop = port.top;
      // As far as the page can go: the top of the stage at the port's.
      const wanted = scroller.scrollTop + (stageTop - port.top);
      const target = Math.max(0, Math.min(wanted, scroller.scrollHeight - scroller.clientHeight));
      scrolledFrom.current = scroller.scrollTop;
      const moved = target - scroller.scrollTop;
      top = box.top - moved;
      stageTop -= moved;
      scroller.scrollTo({ top: target, behavior });
    }
    // Risen, the box begins where its stage does.
    if (risesInCloseUp) top = stageTop;
    // Where the sheet's upper edge stands on its lower height.
    const share = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sheet-detent-lower')) || 2 / 3;
    const sheetTop = document.documentElement.clientHeight * (1 - share);
    const height = box.height || 1;
    const from = Math.max(0, Math.min(1, (Math.max(top, portTop) - top) / height));
    const to = Math.max(from, Math.min(1, (sheetTop - top) / height));
    setStrip({ top: from, bottom: to, aspect: (box.width || 1) / height });
    // Only when the sheet opens or goes.
  }, [open, risesInCloseUp]);

  const focus = useMemo(() => (strip ? { top: strip.top, bottom: strip.bottom } : null), [strip]);
  // The still stands in for a body that cannot be seen; in close-up, where
  // the body will be seen in close-up.
  const standsIn = stage === 'loading' || stage === 'lost';
  const close = standsIn && selected !== null && strip !== null ? stillWindow(selected, strip, strip.aspect) : null;
  // The history came after the still: its colours come softly. Otherwise they stand from the first moment.
  const late = useRef(shown === null);
  if (!standsIn) late.current = false;

  // One figure, whichever way it is drawn: the SVG stands in for the canvas
  // rather than sitting beside it, and brings no second list with it.
  const figure = (
    <div className="body-stage__figure">
      <BodyRenderer muscles={views} selected={selected} size={132} />
    </div>
  );

  return (
    <div className={className} data-stage={stage} data-focus={open ? '' : undefined} ref={stageRef}>
      {/* The body's still, where the body will stand: until its first
          picture, and whenever the canvas has none to show. */}
      {standsIn ? (
        <div
          className="body-stage__window"
          data-late={late.current ? '' : undefined}
          style={close ? { transform: stillTransform(close) } : undefined}
        >
          <BodyPicture
            side={close?.azimuth === 180 ? 'back' : 'front'}
            lit={shown ? litStill(shown, close ? selected : null) : []}
            rest={close !== null}
          />
        </div>
      ) : null}
      <BodyBoundary fallback={figure} onError={flat}>
        <Suspense fallback={null}>
          <BodyViewer
            visuals={visuals}
            // Before the history is there the body says nothing: one
            // figure in the body's own colour, like its still.
            tinted={muscles !== null}
            selectedMuscle={selected}
            onSelectMuscle={onSelect}
            onStateChange={setStage}
            // The group in the strip above its sheet — and held there: the
            // hold is asked for with the strip, so it takes hold when the
            // camera has arrived and not a frame before.
            focus={focus}
            paused={open && strip !== null}
            fallback={figure}
          />
        </Suspense>
      </BodyBoundary>
    </div>
  );
}
