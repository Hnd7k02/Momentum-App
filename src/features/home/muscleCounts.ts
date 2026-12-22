import { MUSCLE_STATE_KEYS } from '../../components/BodyRenderer';
import { MUSCLE_STATE_IDS } from '../../core/gym/state';
import type { Translator } from '../../i18n';
import { NBSP } from '../../i18n/typography';
import { toBodyVisuals } from '../body/bodyVisuals';
import type { MuscleState, ShownMuscle } from '../gym/muscleState';

/** How many states Home's stage has room to count. */
export const HOME_COUNTS = 3;

/** Which states are counted first where there are more: better, worse, waiting. A group that is not trained is not counted. */
const FIRST: readonly MuscleState[] = ['rising', 'falling', 'overdue', 'holding', 'new'];

/** Several groups «steigen»; «überfällig» and «neu» are the same word for one and for more. */
const SEVERAL = {
  rising: 'home.count.rising',
  holding: 'home.count.holding',
  falling: 'home.count.falling',
} as const;

export interface MuscleCount {
  state: MuscleState;
  count: number;
  /** 0–1: how far the body's amber has gone to red in the group that is furthest along. */
  heat: number;
}

/**
 * How many of the ten groups are in which state: the key to the colours of
 * the body beside it. A state no group is in is left out, and the rest
 * stand in the order of every legend. It decides no state and no colour —
 * it counts what the body shows.
 */
export function muscleCounts(muscles: readonly ShownMuscle[], most: number = HOME_COUNTS): MuscleCount[] {
  const drawn = toBodyVisuals(muscles);
  const groups = (state: MuscleState) => drawn.filter((visual) => visual.state === state);
  const said = FIRST.filter((state) => groups(state).length > 0).slice(0, most);
  return MUSCLE_STATE_IDS.filter((state) => said.includes(state)).map((state) => ({
    state,
    count: groups(state).length,
    heat: Math.max(...groups(state).map((visual) => visual.heat)),
  }));
}

/** "1 steigt", "4 steigen", "2 überfällig". */
export function muscleCountText({ state, count }: Pick<MuscleCount, 'state' | 'count'>, t: Translator): string {
  const key = count > 1 && state in SEVERAL ? SEVERAL[state as keyof typeof SEVERAL] : MUSCLE_STATE_KEYS[state];
  return `${count}${NBSP}${t(key)}`;
}
