import { MOTION } from './motion';

/**
 * Where the body stands in its stage, and what a zoom shows of it
 * (block 7B, contract §8).
 *
 * **One framing for every stage.** The camera's angle of view is fixed, so
 * the body takes the same share of the stage's height on every phone and
 * its still picture can stand in the same place while it loads. (Until this
 * block the angle followed the height of a card, 27° at 400px; the stage is
 * as tall as 55 % of the screen, and what it needs is the opposite — a body
 * that grows with it.)
 *
 * **A zoom is a window on the picture.** The camera does not come closer
 * and its perspective does not change: the stage shows a part of the
 * unzoomed picture, 1/zoom of its width and height, and the window's place
 * is all there is to decide. Three rules place it, in this order:
 *
 * 1. It never leaves the picture: no zoom shows the empty ground beside the
 *    body's frame, and at 1.0 it is the whole picture again.
 * 2. A chosen group stays inside it. Whatever the fingers do, the group
 *    that is selected does not fall out of the stage; where the fingers ask
 *    for a window that would lose it, the window stops at its edge.
 * 3. Otherwise it follows the fingers: what was under the two fingers when
 *    they came down stays under them.
 *
 * Everything here is arithmetic on numbers between 0 and 1 — the picture's
 * own coordinates, x to the right and y down — so it is tested without a
 * camera (`framing.test.ts`).
 *
 * **Above a sheet the window is not the fingers' but the group's** (block
 * 7C, contract §9). The group's sheet covers the lower two thirds of the
 * screen, and what is left of the stage above it is a strip. `focusOn()`
 * says which window of the picture puts the chosen group in the middle of
 * that strip, as large as it fits: a window chosen for one group, which may
 * be smaller than a pinch reaches and may run past the picture's edge —
 * under the sheet nobody sees the empty ground beside the frame.
 */

export const STAGE = {
  /**
   * The camera's vertical angle of view, in degrees: seen level, the body
   * takes 82 % of the stage's height. The room above its head is the row
   * of buttons — 44px, a ninth of the stage on the smallest phone — and
   * the room under its feet is the ground it stands on.
   */
  fov: 13,
  /** How far the camera stands from the point it turns about. */
  distance: 1.75 / (1.64 * Math.tan(6.5 * Math.PI / 180)),
  /** That point: on the body's axis, above its middle, so the body stands low in its stage. */
  target: [0, 0.945, 0] as const,
  /** The room a chosen group keeps to the window's edge, as a share of the picture. */
  keepMargin: 0.02,
} as const;

/** A point or a size in the picture: 0–1, x to the right, y down. */
export interface Point {
  x: number;
  y: number;
}

/** A rectangle in the picture. */
export interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

const clamp = (value: number, low: number, high: number) => (value < low ? low : value > high ? high : value);

/** The zoom, held to its range. */
export function clampZoom(zoom: number): number {
  return clamp(zoom, MOTION.zoomMin, MOTION.zoomMax);
}

function keepOnAxis(centre: number, half: number, from: number | null, to: number | null): number {
  let value = centre;
  if (from !== null && to !== null) {
    // The window [value − half, value + half] must hold [from, to] and its margin.
    const low = to + STAGE.keepMargin - half;
    const high = from - STAGE.keepMargin + half;
    // A group wider than the window cannot be held whole: its middle is.
    value = low > high ? (from + to) / 2 : clamp(value, low, high);
  }
  // Rule 1 last, so it always holds: the window stays inside the picture.
  return clamp(value, half, 1 - half);
}

/**
 * The window's centre, moved as little as the rules ask. `keep` is the
 * chosen group's box in the picture, or `null` with nothing chosen.
 */
export function clampWindow(centre: Point, zoom: number, keep: Box | null): Point {
  const half = 0.5 / Math.max(zoom, 1);
  return {
    x: keepOnAxis(centre.x, half, keep ? keep.x0 : null, keep ? keep.x1 : null),
    y: keepOnAxis(centre.y, half, keep ? keep.y0 : null, keep ? keep.y1 : null),
  };
}

/** The point of the picture that a point of the stage shows. */
export function pictureAt(stage: Point, centre: Point, zoom: number): Point {
  return { x: centre.x + (stage.x - 0.5) / zoom, y: centre.y + (stage.y - 0.5) / zoom };
}

/**
 * The window after two fingers moved (rule 3): the zoom they ask for, held
 * to its range, and the centre that keeps `held` — the point of the picture
 * that was under their middle when they came down — under their middle
 * now. The caller clamps the result.
 */
export function pinchWindow(
  held: Point,
  /** The fingers' middle now, on the stage. */
  middle: Point,
  startZoom: number,
  /** How far apart the fingers are now, over how far apart they were. */
  spread: number,
): { zoom: number; centre: Point } {
  const zoom = clampZoom(startZoom * spread);
  return {
    zoom,
    centre: { x: held.x - (middle.x - 0.5) / zoom, y: held.y - (middle.y - 0.5) / zoom },
  };
}

/** The camera's view offset for a window: the part of the picture to draw, as shares of it. */
export function windowRect(centre: Point, zoom: number): { x: number; y: number; width: number; height: number } {
  const size = 1 / zoom;
  return { x: centre.x - size / 2, y: centre.y - size / 2, width: size, height: size };
}

/**
 * The box in the picture that holds a set of points given in the camera's
 * own space (x right, y up, the camera looking down −z). Points behind the
 * camera are left out; with none in front there is no box.
 */
export function pictureBox(points: readonly (readonly [number, number, number])[], aspect: number): Box | null {
  const slope = Math.tan((STAGE.fov * Math.PI) / 360);
  let box: Box | null = null;
  for (const [x, y, z] of points) {
    if (z >= -1e-6) continue;
    const px = 0.5 + x / (-z * slope * aspect) / 2;
    const py = 0.5 - y / (-z * slope) / 2;
    if (!box) box = { x0: px, y0: py, x1: px, y1: py };
    else {
      if (px < box.x0) box.x0 = px;
      if (px > box.x1) box.x1 = px;
      if (py < box.y0) box.y0 = py;
      if (py > box.y1) box.y1 = py;
    }
  }
  return box;
}

/** The largest zoom at which a box still fits the window, with its margin — never above the range. */
export function fitZoom(box: Box): number {
  const width = box.x1 - box.x0 + 2 * STAGE.keepMargin;
  const height = box.y1 - box.y0 + 2 * STAGE.keepMargin;
  return clampZoom(1 / Math.max(width, height, 1e-6));
}

/**
 * The strip of the stage that is free above a sheet: its upper and its
 * lower edge as shares of the stage's height, from the top.
 */
export interface FocusStrip {
  top: number;
  bottom: number;
  /**
   * The largest zoom the group is shown at in this strip, where it is not
   * the stage's (`FOCUS.zoomMax`): a small window — the one of the workout
   * — shows the group at a larger zoom and still at a smaller size.
   */
  zoomMax?: number;
}

/** How a group is shown above its sheet. */
export const FOCUS = {
  /**
   * The largest zoom a group is shown at. Beyond it the borders between
   * the regions — a line of triangles of the mesh — become the picture; the
   * mock-up shows the chest at about this size.
   */
  zoomMax: 2.6,
  /** The room the group keeps to the strip's edges and to the stage's sides, as a share of each. */
  margin: 0.08,
  /**
   * The largest zoom in the workout's window (block 3a, contract §8): the
   * window is 84px, so at this zoom the body is a third of the size it has
   * above a sheet at 2.6 — the borders between the regions stay fine lines.
   */
  windowZoomMax: 5,
} as const;

/** The whole of a small window as the strip a group is shown in. */
export const WINDOW_STRIP: FocusStrip = Object.freeze({ top: 0, bottom: 1, zoomMax: FOCUS.windowZoomMax });

/**
 * The zoom and the window's centre that show a box of the picture in the
 * middle of a strip of the stage, as large as it fits with its margin.
 *
 * A group taller than the strip at zoom 1 is not made smaller: its middle
 * stands in the strip's middle, and the body keeps its size.
 */
export function focusOn(box: Box, strip: FocusStrip): { zoom: number; centre: Point } {
  const width = Math.max(box.x1 - box.x0, 1e-6);
  const height = Math.max(box.y1 - box.y0, 1e-6);
  const room = 1 - 2 * FOCUS.margin;
  const stripHeight = Math.max(strip.bottom - strip.top, 0);
  const zoom = clamp(Math.min(room / width, (stripHeight * room) / height), 1, strip.zoomMax ?? FOCUS.zoomMax);
  // Where on the stage the middle of the group belongs.
  const at = { x: 0.5, y: (strip.top + strip.bottom) / 2 };
  return {
    zoom,
    centre: {
      x: (box.x0 + box.x1) / 2 - (at.x - 0.5) / zoom,
      y: (box.y0 + box.y1) / 2 - (at.y - 0.5) / zoom,
    },
  };
}
