// Made by `tools/render-body-lit.mjs` — never by hand. Run it again when the stills are made again.
import type { MuscleGroup } from '../../core/model';
import chestFrontUp from './assets/lit/chest-front-up.webp';
import chestFrontHold from './assets/lit/chest-front-hold.webp';
import chestFrontDown from './assets/lit/chest-front-down.webp';
import backFrontUp from './assets/lit/back-front-up.webp';
import backFrontHold from './assets/lit/back-front-hold.webp';
import backFrontDown from './assets/lit/back-front-down.webp';
import shouldersFrontUp from './assets/lit/shoulders-front-up.webp';
import shouldersFrontHold from './assets/lit/shoulders-front-hold.webp';
import shouldersFrontDown from './assets/lit/shoulders-front-down.webp';
import bicepsFrontUp from './assets/lit/biceps-front-up.webp';
import bicepsFrontHold from './assets/lit/biceps-front-hold.webp';
import bicepsFrontDown from './assets/lit/biceps-front-down.webp';
import tricepsFrontUp from './assets/lit/triceps-front-up.webp';
import coreFrontUp from './assets/lit/core-front-up.webp';
import coreFrontHold from './assets/lit/core-front-hold.webp';
import coreFrontDown from './assets/lit/core-front-down.webp';
import quadricepsFrontUp from './assets/lit/quadriceps-front-up.webp';
import quadricepsFrontHold from './assets/lit/quadriceps-front-hold.webp';
import quadricepsFrontDown from './assets/lit/quadriceps-front-down.webp';
import hamstringsGlutesFrontUp from './assets/lit/hamstringsGlutes-front-up.webp';
import calvesFrontUp from './assets/lit/calves-front-up.webp';
import calvesFrontHold from './assets/lit/calves-front-hold.webp';
import calvesFrontDown from './assets/lit/calves-front-down.webp';
import forearmsFrontUp from './assets/lit/forearms-front-up.webp';
import forearmsFrontHold from './assets/lit/forearms-front-hold.webp';
import forearmsFrontDown from './assets/lit/forearms-front-down.webp';
import chestBackUp from './assets/lit/chest-back-up.webp';
import backBackUp from './assets/lit/back-back-up.webp';
import backBackHold from './assets/lit/back-back-hold.webp';
import backBackDown from './assets/lit/back-back-down.webp';
import shouldersBackUp from './assets/lit/shoulders-back-up.webp';
import shouldersBackHold from './assets/lit/shoulders-back-hold.webp';
import shouldersBackDown from './assets/lit/shoulders-back-down.webp';
import bicepsBackUp from './assets/lit/biceps-back-up.webp';
import tricepsBackUp from './assets/lit/triceps-back-up.webp';
import tricepsBackHold from './assets/lit/triceps-back-hold.webp';
import tricepsBackDown from './assets/lit/triceps-back-down.webp';
import coreBackUp from './assets/lit/core-back-up.webp';
import quadricepsBackUp from './assets/lit/quadriceps-back-up.webp';
import quadricepsBackHold from './assets/lit/quadriceps-back-hold.webp';
import quadricepsBackDown from './assets/lit/quadriceps-back-down.webp';
import hamstringsGlutesBackUp from './assets/lit/hamstringsGlutes-back-up.webp';
import hamstringsGlutesBackHold from './assets/lit/hamstringsGlutes-back-hold.webp';
import hamstringsGlutesBackDown from './assets/lit/hamstringsGlutes-back-down.webp';
import calvesBackUp from './assets/lit/calves-back-up.webp';
import calvesBackHold from './assets/lit/calves-back-hold.webp';
import calvesBackDown from './assets/lit/calves-back-down.webp';
import forearmsBackUp from './assets/lit/forearms-back-up.webp';
import forearmsBackHold from './assets/lit/forearms-back-hold.webp';
import forearmsBackDown from './assets/lit/forearms-back-down.webp';

/** The tone a group is lit in: a rise at its full, «hält» and «neu», a fall. */
export type LitTone = 'up' | 'hold' | 'down';

/** A group as it lights up, laid over the still of one side: the picture, and where it lies in shares of the still. */
export interface LitRegion {
  src: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The shape of each side's still, its width over its height: the two are cut around their own body. */
export const STILL_ASPECT: Readonly<Record<'front' | 'back', number>> = {
  front: 414 / 1054,
  back: 382 / 1054,
};

export const LIT_REGIONS: Readonly<Record<'front' | 'back', Partial<Record<MuscleGroup, Partial<Record<LitTone, LitRegion>>>>>> = {
  front: {
    chest: {
      up: { src: chestFrontUp, x: 0.2343, y: 0.21632, width: 0.5314, height: 0.15085 },
      hold: { src: chestFrontHold, x: 0.2657, y: 0.24004, width: 0.4686, height: 0.12334 },
      down: { src: chestFrontDown, x: 0.2657, y: 0.24004, width: 0.4686, height: 0.12334 },
    },
    back: {
      up: { src: backFrontUp, x: 0.22947, y: 0.21727, width: 0.54106, height: 0.25996 },
      hold: { src: backFrontHold, x: 0.28261, y: 0.24004, width: 0.43478, height: 0.23719 },
      down: { src: backFrontDown, x: 0.28019, y: 0.24004, width: 0.43961, height: 0.23719 },
    },
    shoulders: {
      up: { src: shouldersFrontUp, x: 0.10145, y: 0.22676, width: 0.7971, height: 0.14231 },
      hold: { src: shouldersFrontHold, x: 0.16184, y: 0.25427, width: 0.67633, height: 0.08824 },
      down: { src: shouldersFrontDown, x: 0.16184, y: 0.25427, width: 0.67633, height: 0.08824 },
    },
    biceps: {
      up: { src: bicepsFrontUp, x: 0.05556, y: 0.29886, width: 0.88889, height: 0.14042 },
      hold: { src: bicepsFrontHold, x: 0.11594, y: 0.32258, width: 0.7657, height: 0.09298 },
      down: { src: bicepsFrontDown, x: 0.11594, y: 0.32258, width: 0.7657, height: 0.09298 },
    },
    triceps: {
      up: { src: tricepsFrontUp, x: 0.06522, y: 0.30266, width: 0.86957, height: 0.13283 },
    },
    core: {
      up: { src: coreFrontUp, x: 0.22222, y: 0.3444, width: 0.55556, height: 0.2277 },
      hold: { src: coreFrontHold, x: 0.28261, y: 0.3444, width: 0.43478, height: 0.19639 },
      down: { src: coreFrontDown, x: 0.28261, y: 0.3444, width: 0.43478, height: 0.19639 },
    },
    quadriceps: {
      up: { src: quadricepsFrontUp, x: 0.21498, y: 0.46395, width: 0.57005, height: 0.26471 },
      hold: { src: quadricepsFrontHold, x: 0.27536, y: 0.48008, width: 0.44928, height: 0.22106 },
      down: { src: quadricepsFrontDown, x: 0.27536, y: 0.48008, width: 0.44928, height: 0.22106 },
    },
    hamstringsGlutes: {
      up: { src: hamstringsGlutesFrontUp, x: 0.22222, y: 0.48387, width: 0.55556, height: 0.23435 },
    },
    calves: {
      up: { src: calvesFrontUp, x: 0.19565, y: 0.67078, width: 0.6087, height: 0.23245 },
      hold: { src: calvesFrontHold, x: 0.25362, y: 0.6926, width: 0.49275, height: 0.1926 },
      down: { src: calvesFrontDown, x: 0.25362, y: 0.6926, width: 0.49275, height: 0.1926 },
    },
    forearms: {
      up: { src: forearmsFrontUp, x: -0.00725, y: 0.37002, width: 1.01449, height: 0.18501 },
      hold: { src: forearmsFrontHold, x: 0.05072, y: 0.39753, width: 0.89855, height: 0.12903 },
      down: { src: forearmsFrontDown, x: 0.05072, y: 0.39753, width: 0.89855, height: 0.12903 },
    },
  },
  back: {
    chest: {
      up: { src: chestBackUp, x: 0.22251, y: 0.21727, width: 0.55497, height: 0.13947 },
    },
    back: {
      up: { src: backBackUp, x: 0.20419, y: 0.21727, width: 0.59162, height: 0.27514 },
      hold: { src: backBackHold, x: 0.25654, y: 0.23814, width: 0.48691, height: 0.25427 },
      down: { src: backBackDown, x: 0.25654, y: 0.23814, width: 0.48691, height: 0.25427 },
    },
    shoulders: {
      up: { src: shouldersBackUp, x: 0.07068, y: 0.22676, width: 0.85864, height: 0.14137 },
      hold: { src: shouldersBackHold, x: 0.13613, y: 0.25427, width: 0.72775, height: 0.08729 },
      down: { src: shouldersBackDown, x: 0.13613, y: 0.25427, width: 0.72775, height: 0.08729 },
    },
    biceps: {
      up: { src: bicepsBackUp, x: 0.0288, y: 0.29791, width: 0.94241, height: 0.13662 },
    },
    triceps: {
      up: { src: tricepsBackUp, x: 0.02618, y: 0.30266, width: 0.94764, height: 0.13378 },
      hold: { src: tricepsBackHold, x: 0.09424, y: 0.32543, width: 0.81152, height: 0.08634 },
      down: { src: tricepsBackDown, x: 0.09424, y: 0.32543, width: 0.81152, height: 0.08634 },
    },
    core: {
      up: { src: coreBackUp, x: 0.20942, y: 0.35958, width: 0.58115, height: 0.20019 },
    },
    quadriceps: {
      up: { src: quadricepsBackUp, x: 0.19895, y: 0.45825, width: 0.60209, height: 0.25712 },
      hold: { src: quadricepsBackHold, x: 0.26178, y: 0.47533, width: 0.47644, height: 0.21537 },
      down: { src: quadricepsBackDown, x: 0.26178, y: 0.47533, width: 0.47644, height: 0.21537 },
    },
    hamstringsGlutes: {
      up: { src: hamstringsGlutesBackUp, x: 0.19634, y: 0.47723, width: 0.60733, height: 0.24763 },
      hold: { src: hamstringsGlutesBackHold, x: 0.2644, y: 0.47723, width: 0.47382, height: 0.22011 },
      down: { src: hamstringsGlutesBackDown, x: 0.2644, y: 0.47723, width: 0.47382, height: 0.22011 },
    },
    calves: {
      up: { src: calvesBackUp, x: 0.17277, y: 0.66983, width: 0.65445, height: 0.2296 },
      hold: { src: calvesBackHold, x: 0.23298, y: 0.6888, width: 0.53403, height: 0.1907 },
      down: { src: calvesBackDown, x: 0.23298, y: 0.6888, width: 0.53403, height: 0.1907 },
    },
    forearms: {
      up: { src: forearmsBackUp, x: -0.0288, y: 0.36528, width: 1.05759, height: 0.17837 },
      hold: { src: forearmsBackHold, x: 0.03927, y: 0.39658, width: 0.92147, height: 0.11765 },
      down: { src: forearmsBackDown, x: 0.03927, y: 0.39658, width: 0.92147, height: 0.11765 },
    },
  },
};
