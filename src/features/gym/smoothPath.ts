/**
 * The one curve of Gym's charts: smooth, through every point, and never
 * above the higher or below the lower of two neighbours — a bend that shows
 * a value nobody had would be a wrong picture (contract §6).
 *
 * A monotone cubic after Fritsch and Butland: at a turn the curve is level,
 * between two steps in the same direction it takes a slope of its own
 * between theirs. Until D268 it was level at *every* point, and a steady
 * rise looked like a flight of stairs.
 *
 * The points stand from left to right.
 */
export function smoothPath(points: readonly { x: number; y: number }[], digits = 2, softenTurns = false): string {
  const at = (value: number) => value.toFixed(digits);
  const width = points.slice(1).map((point, index) => Math.max(1e-9, point.x - points[index]!.x));
  const slope = points.slice(1).map((point, index) => (point.y - points[index]!.y) / width[index]!);
  const tangent = points.map((_, index) => {
    const before = slope[index - 1] ?? slope[index] ?? 0;
    const after = slope[index] ?? before;
    if (before * after <= 0) return 0;
    const left = width[index - 1] ?? width[index]!;
    const right = width[index] ?? left;
    return (3 * (left + right)) / ((2 * right + left) / before + (right + 2 * left) / after);
  });
  return points
    .map((point, index) => {
      if (index === 0) return `M${at(point.x)} ${at(point.y)}`;
      const from = points[index - 1]!;
      const third = width[index - 1]! / 3;
      // Longer horizontal handles round the turns without moving a measurement.
      const reach = (i: number) => softenTurns && tangent[i] === 0 ? third * 1.4 : third;
      return `C${at(from.x + reach(index - 1))} ${at(from.y + tangent[index - 1]! * third)} ${at(point.x - reach(index))} ${at(point.y - tangent[index]! * third)} ${at(point.x)} ${at(point.y)}`;
    })
    .join(' ');
}
