import { Suspense, useEffect, useMemo, useState } from 'react';
import { I18nProvider } from '../../i18n/I18nProvider';
import { signedPercentText } from '../../i18n/typography';
import type { Language } from '../../i18n';
import { MUSCLE_GROUPS, type MuscleGroup } from '../../core/model';
import { BodyViewer, type BodyView, type MuscleVisual } from './index';
import { BodyReadout, bodyMeasure, isMeasuring } from '../measure';
// The size of the stage in Muskelgruppen, for `?world=`: the body is judged in the box the app gives it.
import '../gym/muscles.css';
import { shownTrendOfChange } from '../gym/muscleState';
import { IDENTITY_COLOR, bodyTone, type MuscleState } from './tokens';

/**
 * The isolation harness for the 3D body — development only.
 *
 * Reached at `#/dev/body` on the dev server and nowhere else: `main.tsx`
 * mounts this instead of the app only when `import.meta.env.DEV` holds, so
 * the production bundle carries neither the route nor this file. It reads
 * and writes no Momentum data; every state below is a fixture chosen to show
 * one of the six states on each region, the way demo.js does for the
 * standalone package. It exists so the viewer can be reviewed and driven by
 * `scripts/verify/body.mjs` without the Gym screen — it is not a design.
 */

/**
 * A group's state, its change in percent, how far a rise has faded (0–1),
 * how many days an overdue group has waited, and whether a rise rests on
 * first sessions alone.
 */
type Fixture = { state: MuscleState; delta: number; fade?: number; idleDays?: number; early?: boolean };

/** Every state at least once, and two magnitudes of improvement. */
const MIXED: Record<MuscleGroup, Fixture> = {
  chest: { state: 'rising', delta: 12 },
  back: { state: 'rising', delta: 3 },
  shoulders: { state: 'holding', delta: 0 },
  biceps: { state: 'falling', delta: -6 },
  triceps: { state: 'new', delta: 0 },
  core: { state: 'rising', delta: 7 },
  quadriceps: { state: 'falling', delta: -3 },
  hamstringsGlutes: { state: 'overdue', delta: 0, idleDays: 28 },
  calves: { state: 'untrained', delta: 0 },
  // Rising, so that the picture shows where the forearm ends and the hand
  // — the neutral zone, the figure's own surface — begins (`body.mjs`).
  forearms: { state: 'rising', delta: 6 },
};

const all = (fixture: Fixture): Record<MuscleGroup, Fixture> =>
  Object.fromEntries(MUSCLE_GROUPS.map((id) => [id, fixture])) as Record<MuscleGroup, Fixture>;

/**
 * `?fixture=` picks the bodies the colour rules are judged on (contract §7,
 * §8): nothing trained, everything held, the smallest rise and a fall
 * beside held groups, the strengths of a rise, of a fall and of a neglect,
 * and one rise fading.
 */
const FIXTURES: Record<string, Record<MuscleGroup, Fixture>> = {
  mixed: MIXED,
  study: {
    ...all({ state: 'untrained', delta: 0 }),
    chest: { state: 'rising', delta: 8 },
    shoulders: { state: 'falling', delta: -5 },
    biceps: { state: 'rising', delta: 8 },
  },
  empty: all({ state: 'untrained', delta: 0 }),
  held: all({ state: 'holding', delta: 1 }),
  edge: {
    ...all({ state: 'holding', delta: 0 }),
    chest: { state: 'rising', delta: 1.8 },
    back: { state: 'rising', delta: 1.8 },
    quadriceps: { state: 'falling', delta: -2.1 },
    hamstringsGlutes: { state: 'falling', delta: -2.1 },
  },
  // The weakest green beside the strongest: chest and thighs at +1,8 %,
  // trunk and shoulders at +6 %; the forearms at +6 % on first sessions
  // alone; the upper arms held.
  greens: {
    ...all({ state: 'holding', delta: 0 }),
    chest: { state: 'rising', delta: 1.8 },
    quadriceps: { state: 'rising', delta: 1.8 },
    core: { state: 'rising', delta: 6 },
    shoulders: { state: 'rising', delta: 6 },
    forearms: { state: 'rising', delta: 6, early: true },
  },
  // From amber to red: chest and thighs at −2,1 %, the back at −5 %, trunk
  // and shoulders at −8 %, the arms held.
  ambers: {
    ...all({ state: 'holding', delta: 0 }),
    chest: { state: 'falling', delta: -2.1 },
    quadriceps: { state: 'falling', delta: -2.1 },
    back: { state: 'falling', delta: -5 },
    core: { state: 'falling', delta: -8 },
    shoulders: { state: 'falling', delta: -8 },
  },
  // The same way by days without training: the chest on the first of them,
  // the thighs a week later, trunk and shoulders at the full red.
  overdue: {
    ...all({ state: 'holding', delta: 0 }),
    chest: { state: 'overdue', delta: 0, idleDays: 15 },
    quadriceps: { state: 'overdue', delta: 0, idleDays: 21 },
    core: { state: 'overdue', delta: 0, idleDays: 28 },
    shoulders: { state: 'overdue', delta: 0, idleDays: 60 },
  },
  // One rise fading: the chest fresh, the thighs a quarter gone, the
  // shoulders three quarters, the trunk all the way.
  fading: {
    ...all({ state: 'untrained', delta: 0 }),
    chest: { state: 'rising', delta: 6 },
    quadriceps: { state: 'rising', delta: 6, fade: 0.25 },
    shoulders: { state: 'rising', delta: 6, fade: 0.75 },
    core: { state: 'rising', delta: 6, fade: 1 },
  },
};

function visualsOf(fixture: Record<MuscleGroup, Fixture>): Partial<Record<MuscleGroup, MuscleVisual>> {
  const out: Partial<Record<MuscleGroup, MuscleVisual>> = {};
  for (const id of MUSCLE_GROUPS) {
    const { state, delta, fade, idleDays, early } = fixture[id];
    out[id] = bodyTone(state, Math.round(delta * 10), fade, { idleDays, early });
  }
  return out;
}

/**
 * `?deltas=chest:2.7,back:-3.1,…` is a fixture written in the address: each
 * named group at that change, in the state the app gives the change
 * (`shownTrendOfChange`, the band of contract §7), every other group held.
 */
function fixtureOf(deltas: string): Record<MuscleGroup, Fixture> {
  const out = all({ state: 'holding', delta: 0 });
  for (const part of deltas.split(',')) {
    const [id, value] = part.split(':');
    const delta = Number(value);
    if (!MUSCLE_GROUPS.includes(id as MuscleGroup) || !Number.isFinite(delta)) continue;
    out[id as MuscleGroup] = { state: shownTrendOfChange(delta) ?? 'holding', delta };
  }
  return out;
}

/**
 * `?lang=en` and `?model=missing` drive the two cases a fixture cannot.
 * `?model=<path>` loads another file the dev server can reach — a build of
 * the body pipeline, `tools/body/out/<name>.glb` — which is a path that
 * exists here and nowhere in the app. `?world=stage|light` shows the body on
 * the stage of that world, sized as the card in Muskelgruppen sizes it.
 */
const params = new URLSearchParams(window.location.search);
const DELTAS = params.get('deltas');
/**
 * `?lit=chest` draws one group in the tone of a state and every other as
 * what holds — the figure's own surface; `?lit=none` draws them all so.
 * `?tone=` says which state: a rise at its full (the default), `hold`, a
 * fall as it begins (`down`) or at its full (`strong`). The pictures a
 * group lights up in are made from these (`tools/render-body-lit.mjs`).
 */
const LIT = params.get('lit');
const LIT_TONES: Record<string, Fixture> = {
  up: { state: 'rising', delta: 8 },
  hold: { state: 'holding', delta: 0 },
  down: { state: 'falling', delta: -2.1 },
  strong: { state: 'falling', delta: -8 },
};
const litFixture = (group: string, tone = params.get('tone') ?? 'up'): Record<MuscleGroup, Fixture> => ({
  ...all({ state: 'holding', delta: 0 }),
  ...(MUSCLE_GROUPS.includes(group as MuscleGroup)
    ? { [group]: LIT_TONES[tone] ?? LIT_TONES.up! }
    : {}),
});
const FIXTURE =
  LIT !== null ? litFixture(LIT)
  : DELTAS !== null ? fixtureOf(DELTAS)
  : FIXTURES[params.get('fixture') ?? 'mixed'] ?? MIXED;
const LANG: Language = params.get('lang') === 'en' ? 'en' : 'de';
const MODEL = params.get('model');
const MODEL_URL =
  MODEL === 'missing' ? `${import.meta.env.BASE_URL}models/does-not-exist.glb`
  : MODEL ? `${import.meta.env.BASE_URL}${MODEL}`
  : undefined;
/**
 * The grounds a body is measured on: the app's stage — the icon's violet,
 * as `--stage-gradient` has it — and the light ground.
 */
const WORLDS = {
  stage: { page: '#f4f4f8', stage: 'linear-gradient(160deg, #6858e5 0%, #5e4fe0 38%, #4539c8 72%, #2c2591 100%)', ink: '#16161d' },
  light: { page: '#f4f4f8', stage: '#f1f1f5', ink: '#16161d' },
} as const;
const WORLD = WORLDS[params.get('world') as keyof typeof WORLDS] ?? null;
/**
 * `?stage=430x513` gives the viewer the stage of Muskelgruppen at exactly
 * that size (block 7B) — the box the body's still is rendered in
 * (`tools/render-body-preview.mjs`). `?world=` alone gives it the stage as
 * the app sizes it: 55 % of the window's height.
 */
const STAGE_SIZE = /^(\d+)x(\d+)$/.exec(params.get('stage') ?? '');
const STAGE_BOX = STAGE_SIZE ? { width: Number(STAGE_SIZE[1]), height: Number(STAGE_SIZE[2]) } : null;
// The measuring display counts from the moment its screen opens; here that
// is the harness itself.
if (isMeasuring()) bodyMeasure.opened(performance.now());

export function BodyDevPage() {
  const [selected, setSelected] = useState<MuscleGroup | null>(null);
  const [mounted, setMounted] = useState(true);
  const [generation, setGeneration] = useState(0);
  const [tinted, setTinted] = useState(true);
  const [view, setView] = useState<BodyView>('front');
  // The host's pause (block 7B): held, the viewer draws nothing by itself.
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false);
  const [stage, setStage] = useState('loading');
  const [angle, setAngle] = useState(0);
  // Renders the page again with nothing changed: a viewer that draws a
  // frame for that draws one for every render of its host.
  const [, setRenders] = useState(0);
  const [fixture, setFixture] = useState(FIXTURE);
  // Batch the stills on a single held canvas per side. All colour changes
  // go through the same path as new workout data.
  useEffect(() => {
    if (LIT === null) return;
    const show = (event: Event) => {
      const { id, tone } = (event as CustomEvent<{ id: string; tone: string }>).detail;
      setFixture(litFixture(id, tone));
    };
    window.addEventListener('momentum:light', show);
    return () => window.removeEventListener('momentum:light', show);
  }, []);
  const visuals = useMemo(() => visualsOf(fixture), [fixture]);

  return (
    <I18nProvider language={LANG} setLanguage={() => undefined}>
      {/* A white page, not the app's ground (WP3 Stage 6): the host clips the
          canvas with rounded corners, and `body.mjs` holds the canvas's top
          and bottom bands at zero non-white pixels — the ground's lilac wash
          showing through a corner would count as the body touching the frame. */}
      <main style={{ maxWidth: 430, margin: '0 auto', padding: 16, fontFamily: 'system-ui', background: WORLD?.page ?? '#fff', color: WORLD?.ink, minHeight: '100%' }}>
        <h1 style={{ fontSize: 17 }}>Body viewer — dev harness</h1>
        <p data-readout style={{ fontSize: 13, fontVariantNumeric: 'tabular-nums' }}>
          <span data-angle>{angle}</span>° · <span data-view-readout>{view}</span> ·{' '}
          <span data-selected-readout>{selected ?? '–'}</span> · <span data-stage-readout>{stage}</span>
          {held ? <span data-held-readout> · held</span> : null}
        </p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
          <button type="button" data-action="toggle-mount" onClick={() => setMounted((m) => !m)}>
            {mounted ? 'unmount' : 'mount'}
          </button>
          <button type="button" data-action="remount" onClick={() => setGeneration((g) => g + 1)}>
            remount
          </button>
          <button type="button" data-action="toggle-tint" onClick={() => setTinted((v) => !v)}>
            tint {tinted ? 'off' : 'on'}
          </button>
          <button type="button" data-action="clear" onClick={() => setSelected(null)}>
            clear selection
          </button>
          <button type="button" data-action="toggle-pause" onClick={() => setPaused((value) => !value)}>
            {paused ? 'resume' : 'pause'}
          </button>
          <button type="button" data-action="rerender" onClick={() => setRenders((count) => count + 1)}>
            render again
          </button>
        </div>

        <div
          data-host
          className={WORLD || STAGE_BOX ? 'body-stage' : undefined}
          style={{
            background: WORLD?.stage ?? '#fff',
            borderRadius: WORLD || STAGE_BOX ? 0 : 20,
            overflow: 'hidden',
            // The stage bleeds to the screen's edge in the app; here it is a box.
            ...(WORLD || STAGE_BOX ? { marginLeft: 0, marginRight: 0 } : {}),
            ...(STAGE_BOX ?? {}),
          }}
        >
          {mounted ? (
            <Suspense fallback={<div data-loading style={{ aspectRatio: '1 / 0.97' }} />}>
              <BodyViewer
                key={generation}
                modelUrl={MODEL_URL}
                visuals={visuals}
                selectedMuscle={selected}
                onSelectMuscle={setSelected}
                tinted={tinted}
                onViewChange={setView}
                onRotate={setAngle}
                paused={paused}
                onHeld={setHeld}
                onStateChange={setStage}
                fallback={<p data-fallback>WebGL not available</p>}
              />
            </Suspense>
          ) : null}
        </div>

        <BodyReadout />

        <ul style={{ listStyle: 'none', padding: 0, margin: '12px 0 0' }}>
          {MUSCLE_GROUPS.map((id) => {
            const { state, delta } = fixture[id];
            return (
              <li key={id}>
                <button
                  type="button"
                  data-muscle={id}
                  aria-pressed={selected === id}
                  onClick={() => setSelected(id)}
                  style={{ display: 'flex', gap: 10, alignItems: 'center', width: '100%', padding: '8px 0', background: 'none', border: 0, font: 'inherit', textAlign: 'left' }}
                >
                  <span
                    aria-hidden="true"
                    style={{ width: 10, height: 10, borderRadius: 5, background: IDENTITY_COLOR[id] }}
                  />
                  <span style={{ flex: 1 }}>{id}</span>
                  <span>{delta === 0 ? state : signedPercentText(delta)}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </main>
    </I18nProvider>
  );
}
