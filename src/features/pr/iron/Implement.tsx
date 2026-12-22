import { memo, type ReactNode } from 'react';
import type { WeightUnit } from '../../../core/gym/weight';
import { inUnit, loadBar, loadStack, STACK_SLABS, type ImplementKind, type Plate } from './loading';
import { made, type Material } from './materials';
import './iron.css';

/**
 * The exhibit: the thing that was lifted, loaded as it was lifted. Pure —
 * kind and weight in, a drawing out. Every drawing has the same frame and
 * stands on the same floor, at y = 0, so the room draws one floor for all.
 */

/** Seen from the front and a little from the right: lengths shorten, a round face is an ellipse. */
const ALONG = 0.9;
const ACROSS = 0.436;
/** Units of the frame per millimetre of a barbell. */
const SCALE = 0.27;

function Cylinder({ from, to, r, side, face }: { from: number; to: number; r: number; side: Material; face: Material }) {
  return (
    <>
      <path fill={made(side)} d={`M${from * ALONG} ${-r}A${r * ACROSS} ${r} 0 0 0 ${from * ALONG} ${r}H${to * ALONG}V${-r}Z`} />
      <ellipse fill={made(face)} cx={to * ALONG} rx={r * ACROSS} ry={r} />
    </>
  );
}

const Steel = (at: { from: number; to: number; r: number }) => <Cylinder {...at} side="steel" face="cap" />;

/** A disc on a round face, or — without a material — a line around it. */
const Disc = ({ at, r, fill, className, ring }: { at: number; r: number; fill?: Material; className?: string; ring?: number }) => (
  <ellipse className={className} data-ring={ring} fill={fill ? made(fill) : 'none'} cx={at * ALONG} rx={r * ACROSS} ry={r} />
);

/** The fine light on an edge. */
const Edge = ({ at, r }: { at: number; r: number }) => (
  <ellipse className="iron-edge" fill="none" stroke={made('edge')} cx={at * ALONG} rx={r * ACROSS} ry={r} />
);

/** Characters on a round face, turned with it. */
const Cast = ({ at, y, size, dark, children }: { at: number; y: number; size: number; dark?: boolean; children: ReactNode }) => (
  <text className={dark ? 'iron-text iron-text--dark' : 'iron-text'} transform={`matrix(${(ACROSS * size) / 11} 0 0 ${size / 11} ${at * ALONG} ${y})`}>
    {children}
  </text>
);

const Shadow = ({ x = 0, y = 0.5, rx, ry }: { x?: number; y?: number; rx: number; ry: number }) => (
  <ellipse fill={made('shadow')} cx={x} cy={y} rx={rx} ry={ry} />
);

function PlateDisc({ plate, from, to, named }: { plate: Plate; from: number; to: number; named: boolean }) {
  const r = (plate.diameter / 2) * SCALE;
  const middle = ((from + to) / 2) * ALONG;
  return (
    <g data-plate={plate.weight}>
      <Cylinder from={from} to={to} r={r} side="tread" face="face" />
      <path className="iron-stripe" data-ring={plate.ring} d={`M${middle} ${1 - r}A${r * ACROSS} ${r} 0 0 0 ${middle} ${r - 1}`} />
      <Edge at={to} r={r - 0.4} />
      <Disc at={to} r={r * (plate.ring ? 0.88 : 0.8)} className="iron-ring" ring={plate.ring} />
      {plate.ring ? <Disc at={to} r={r * 0.78} fill="recess" /> : null}
      <Disc at={to} r={r * (plate.ring ? 0.38 : 0.56)} fill="face" />
      <Edge at={to} r={r * (plate.ring ? 0.38 : 0.56)} />
      {named && plate.ring ? <Cast at={to} y={-r * 0.49} size={r * 0.25}>{plate.weight}</Cast> : null}
    </g>
  );
}

function Barbell({ plates, kind }: { plates: readonly Plate[]; kind: 'barbell' | 'smith' | 'ezBar' }) {
  const inner = kind === 'ezBar' ? 50 : 57;
  const start = inner + 6;
  const end = start + 66;
  const lock = plates.length ? 7 : 0;
  const width = plates.reduce((sum, plate) => sum + plate.width * SCALE, 0);
  const squeeze = Math.min(1, (end - start - lock - 5) / Math.max(width, 1));
  const biggest = ((plates[0]?.diameter ?? 0) / 2) * SCALE;
  // Big plates stand on the floor; with small ones, or none, the bar lies on two stands.
  const stands = biggest < 40;
  const axis = stands ? 78 : biggest;
  let at = start;
  const side = plates.map((plate) => {
    const from = at;
    at += plate.width * SCALE * squeeze;
    return { plate, from, to: at };
  });
  const last = side.length - 1;
  return (
    <>
      <Shadow y={2} rx={132} ry={9} />
      {[-1, 1].map((s) =>
        stands ? (
          <g key={s} transform={`translate(${s * 38} 0)`}>
            <Shadow y={1} rx={19} ry={3} />
            <rect fill={made('rail')} x={-1.7} y={6 - axis} width={3.4} height={axis - 8} />
            <path className="iron-foot" d="M-13 0v-1.5l3-1.5h20l3 1.5V0z" />
            <path className="iron-fork" d={`M-5.5 ${-axis - 4}v4a5.5 5.5 0 0 0 11 0v-4`} />
          </g>
        ) : (
          <Shadow key={s} x={(s * ALONG * (start + at)) / 2} rx={(at - start) / 2 + biggest * 0.52} ry={5.5} />
        ),
      )}
      {kind === 'smith'
        ? [-1, 1].map((s) => <rect key={s} fill={made('rail')} x={s * (inner - 10) * ALONG - 3} y={-190} width={6} height={190} />)
        : null}
      <g transform={`translate(0 ${-axis})`}>
        <Steel from={-end} to={-start} r={6.4} />
        <g className="iron-left">
          {side.map(({ plate, from, to }, i) => <PlateDisc key={`${i}-${plate.weight}`} plate={plate} from={-to} to={-from} named={i === 0} />).reverse()}
        </g>
        <Steel from={-start} to={-inner} r={9.4} />
        {kind === 'ezBar' ? (
          ['shade', 'body', 'light'].map((look) => (
            <path key={look} className={`iron-bend iron-bend--${look}`} d={`M${-inner * ALONG} 0H-31L-20 8L-9 -5H9L20 8L31 0H${inner * ALONG}`} />
          ))
        ) : (
          <>
            <Steel from={-inner} to={inner} r={3.8} />
            <path className="iron-knurl" d="M-42 0h28M14 0h28" />
          </>
        )}
        <Steel from={inner} to={start} r={9.4} />
        <Steel from={start} to={at} r={6.4} />
        <g className="iron-right">
          {side.map(({ plate, from, to }, i) => <PlateDisc key={`${i}-${plate.weight}`} plate={plate} from={from} to={to} named={i === last} />)}
        </g>
        {lock ? (
          <>
            <Cylinder from={at} to={at + lock} r={9.2} side="tread" face="face" />
            <Edge at={at + lock} r={9} />
          </>
        ) : null}
        <Steel from={at + lock} to={end} r={6.4} />
        <Disc at={end} r={2.6} className="iron-bore" />
      </g>
    </>
  );
}

const PLINTH = 30;

/** What the smaller pieces stand on. */
const Plinth = ({ half }: { half: number }) => (
  <>
    <Shadow x={2} rx={half + 26} ry={6} />
    <rect fill={made('stone')} x={-half} y={-PLINTH} width={half * 2 - 14} height={PLINTH} />
    <rect fill={made('stoneSide')} x={half - 14} y={-PLINTH} width={14} height={PLINTH} />
    <path className="iron-lit" d={`M${-half} ${0.5 - PLINTH}H${half}`} />
  </>
);

/** Eight times the weight is twice the size. */
const sizeOf = (grams: number) => Math.min(1.3, Math.max(0.6, Math.cbrt(grams / 30_000)));

function Dumbbell({ size, number }: { size: number; number: string }) {
  const r = 42 * size;
  const letters = r * (number.length > 2 ? 0.44 : 0.6);
  const length = 50 * size;
  const grip = 34;
  const head = (from: number) => (
    <>
      <Cylinder from={from} to={from + 3} r={r * 0.92} side="tread" face="face" />
      <Cylinder from={from + 3} to={from + length - 3} r={r} side="tread" face="face" />
      <Edge at={from + length - 3} r={r - 0.4} />
      <Cylinder from={from + length - 3} to={from + length} r={r * 0.9} side="tread" face="face" />
      <Edge at={from + length} r={r * 0.9 - 0.4} />
    </>
  );
  return (
    <>
      <Plinth half={(grip + length) * ALONG + r * ACROSS} />
      <Shadow y={-PLINTH} rx={(grip + length) * ALONG + 6} ry={2.6} />
      <g transform={`translate(0 ${-PLINTH - r})`}>
        {head(-grip - length)}
        <Steel from={-grip} to={5 - grip} r={11} />
        <Steel from={5 - grip} to={grip} r={7.4} />
        <path className="iron-knurl iron-knurl--grip" d="M-23 0h40" />
        {head(grip)}
        <Disc at={grip + length} r={r * 0.68} fill="cap" />
        <Cast at={grip + length} y={letters * 0.36} size={letters} dark>{number}</Cast>
      </g>
    </>
  );
}

function Kettlebell({ size, number }: { size: number; number: string }) {
  return (
    <>
      <Plinth half={74} />
      <Shadow y={-PLINTH} rx={34 * size} ry={2.6} />
      <g transform={`translate(0 ${-PLINTH}) scale(${size})`}>
        <path className="iron-handle" stroke={made('tread')} d="M-26 -52C-38 -86 -31 -102 -13 -102H13C31 -102 38 -86 26 -52" />
        <path fill={made('bell')} d="M-23 0H23C37 -8 45 -20 45 -37C45 -61 25 -75 0 -75S-45 -61 -45 -37C-45 -20 -37 -8 -23 0Z" />
        <text className="iron-text" transform={`matrix(${number.length > 2 ? 1.7 : 2.3} 0 0 2.3 0 -28)`}>{number}</text>
      </g>
    </>
  );
}

/** The height of the frame a weight stack hangs in. */
const FRAME = 150;

function Stack({ weight }: { weight: number }) {
  const { step, slabs, extra } = loadStack(weight);
  const left = -58;
  const width = 98;
  const depth = 18;
  const slab = 9;
  /** The pinned part hangs a little above the rest: this is the lift. */
  const top = (i: number) => -6 - (STACK_SLABS - i) * slab - (i < slabs ? 12 : 0);
  const pin = top(slabs - 1) + slab / 2;
  const block = (y: number, inset = 0) => (
    <>
      <rect className="iron-slab" x={left + inset} y={y} width={width - 2 * inset} height={slab} />
      <rect className="iron-slabSide" x={left + width - inset} y={y} width={depth} height={slab} />
      <path className="iron-lit" d={`M${left + inset} ${y + 0.4}h${width + depth - 2 * inset}`} />
      <path className="iron-seam" d={`M${left + inset} ${y + slab - 0.4}h${width + depth - 2 * inset}`} />
    </>
  );
  return (
    <>
      <Shadow x={2} rx={108} ry={6} />
      {[-40, 18].map((x) => (
        <rect key={x} fill={made('rail')} x={x} y={-FRAME} width={4.4} height={FRAME} />
      ))}
      <rect fill={made('rail')} x={-10.3} y={-FRAME} width={2.6} height={FRAME} />
      {[-88, 70].map((x) => (
        <g key={x}>
          <rect fill={made('post')} x={x} y={-FRAME} width={12} height={FRAME} />
          <rect className="iron-slabSide" x={x + 12} y={-FRAME} width={5} height={FRAME} />
        </g>
      ))}
      {[-FRAME, -6].map((y) => (
        <g key={y}>
          <rect fill={made('stone')} x={-88} y={y} width={170} height={y < -6 ? 9 : 6} />
          <path className="iron-lit" d={`M-88 ${y + 0.4}h175`} />
        </g>
      ))}
      {extra ? <g data-lifted>{block(top(0) - slab, 24)}</g> : null}
      {Array.from({ length: STACK_SLABS }, (_, i) => (
        <g key={i} data-lifted={i < slabs || undefined}>
          {block(top(i))}
          <circle className="iron-hole" cx={-9} cy={top(i) + slab / 2} r={1.5} />
          <text className="iron-count" transform={`matrix(.56 0 0 .56 ${left + 12} ${top(i) + 6.7})`}>
            {Math.round(step * (i + 1))}
          </text>
        </g>
      ))}
      <path fill={made('sheen')} d={`M${left} ${top(0)}h${width}v${slabs * slab}h${-width}z`} />
      <path className="iron-pin" d={`M-9 ${pin}h-12`} />
      <circle fill={made('ball')} cx={-23} cy={pin} r={5.6} />
    </>
  );
}

const Weight = ({ size, number, unit }: { size: number; number: string; unit: string }) => (
  <>
    <Shadow rx={58 * size} ry={6} />
    <g transform={`scale(${size})`}>
      <path fill={made('cast')} d="M-13 -97C-13 -91 -9 -89 -8 -84H8C9 -89 13 -91 13 -97C13 -103 7 -106 0 -106S-13 -103 -13 -97Z" />
      <path fill={made('cast')} d="M-41 0H41C43 0 44 -1 44 -3V-68C44 -78 38 -83 28 -83H-28C-38 -83 -44 -78 -44 -68V-3C-44 -1 -43 0 -41 0Z" />
      <path className="iron-lit" fill="none" d="M-41 -71C-40 -78 -35 -82 -28 -82H28C35 -82 40 -78 41 -71" />
      <text className="iron-text" transform={`matrix(${number.length > 3 ? 2 : 2.7} 0 0 2.7 0 -31)`}>{number}</text>
      <text className="iron-text" transform="matrix(1.2 0 0 1.2 0 -14)">{unit}</text>
    </g>
  </>
);

export interface ImplementProps {
  kind: ImplementKind;
  grams: number;
  unit: WeightUnit;
  /** The weight as the language writes it: what is cast into a dumbbell. */
  number: string;
}

export const Implement = memo(function Implement({ kind, grams, unit, number }: ImplementProps) {
  const weight = inUnit(grams, unit);
  const size = sizeOf(grams);
  return (
    <svg className="iron" data-kind={kind} viewBox="-128 -152 256 176" aria-hidden="true" focusable="false">
      {kind === 'dumbbell' ? (
        <Dumbbell size={size} number={number} />
      ) : kind === 'kettlebell' ? (
        <Kettlebell size={size} number={number} />
      ) : kind === 'stack' ? (
        <Stack weight={weight} />
      ) : kind === 'weight' ? (
        <Weight size={size} number={number} unit={unit} />
      ) : (
        <Barbell kind={kind} plates={loadBar(weight, unit, kind === 'ezBar' ? 'ezBar' : 'barbell').plates} />
      )}
    </svg>
  );
});
