/**
 * What the exhibits are made of: matte rubber, brushed steel, a light from
 * above. The gradients stand once in the room and every drawing refers to
 * them; their colours are tokens (`--iron-*`).
 */

type Stops = readonly (readonly [offset: number, token: string, opacity?: number])[];

/** From the top of a thing to its foot. */
const DOWN: Record<string, Stops> = {
  tread: [[0, 'rubber-5'], [0.05, 'rubber-4'], [0.2, 'rubber-3'], [0.55, 'rubber-2'], [0.94, 'rubber-1'], [1, 'rubber-3']],
  face: [[0, 'rubber-4'], [0.4, 'rubber-3'], [1, 'rubber-2']],
  recess: [[0, 'rubber-1'], [0.3, 'rubber-2'], [1, 'rubber-3']],
  edge: [[0, 'light', 0.8], [0.28, 'light', 0.22], [1, 'light', 0.04]],
  steel: [[0, 'steel-2'], [0.13, 'steel-4'], [0.21, 'light'], [0.32, 'steel-4'], [0.52, 'steel-3'], [0.78, 'steel-1'], [1, 'steel-2']],
  cap: [[0, 'steel-4'], [0.5, 'steel-3'], [1, 'steel-2']],
  stone: [[0, 'stone-3'], [1, 'stone-2']],
  stoneSide: [[0, 'stone-2'], [1, 'stone-1']],
};

/** From the left edge to the right one: round things that stand upright. */
const ACROSS: Record<string, Stops> = {
  rail: [[0, 'steel-1'], [0.3, 'steel-3'], [0.42, 'steel-4'], [0.62, 'steel-2'], [1, 'steel-1']],
  post: [[0, 'rubber-3'], [0.35, 'rubber-4'], [1, 'rubber-2']],
  sheen: [[0, 'light', 0], [0.4, 'light', 0.13], [1, 'light', 0]],
  cast: [[0, 'rubber-1'], [0.2, 'rubber-3'], [0.42, 'rubber-5'], [0.6, 'rubber-4'], [0.85, 'rubber-2'], [1, 'rubber-1']],
};

const stops = (list: Stops) =>
  list.map(([offset, token, opacity]) => (
    <stop key={offset} offset={offset} style={{ stopColor: `var(--iron-${token})`, stopOpacity: opacity }} />
  ));

export type Material =
  | 'tread'
  | 'face'
  | 'recess'
  | 'edge'
  | 'steel'
  | 'cap'
  | 'stone'
  | 'stoneSide'
  | 'rail'
  | 'post'
  | 'sheen'
  | 'cast'
  | 'bell'
  | 'ball'
  | 'shadow';

export const made = (of: Material): string => `url(#iron-${of})`;

export function Materials() {
  return (
    <svg className="iron-materials" aria-hidden="true" width="0" height="0">
      <defs>
        {Object.entries(DOWN).map(([name, list]) => (
          <linearGradient key={name} id={`iron-${name}`} x1="0" y1="0" x2="0" y2="1">
            {stops(list)}
          </linearGradient>
        ))}
        {Object.entries(ACROSS).map(([name, list]) => (
          <linearGradient key={name} id={`iron-${name}`}>{stops(list)}</linearGradient>
        ))}
        <radialGradient id="iron-bell" cx=".42" cy=".2" r=".85">
          {stops([[0, 'rubber-5'], [0.28, 'rubber-4'], [0.62, 'rubber-2'], [1, 'rubber-1']])}
        </radialGradient>
        <radialGradient id="iron-ball" cx=".38" cy=".3" r=".75">
          {stops([[0, 'light'], [0.35, 'steel-4'], [1, 'steel-2']])}
        </radialGradient>
        <radialGradient id="iron-shadow">{stops([[0, 'shadow', 0.9], [0.5, 'shadow', 0.5], [1, 'shadow', 0]])}</radialGradient>
      </defs>
    </svg>
  );
}
