// Made by `tools/render-body-lit.mjs` — never by hand. Run it again when the stills are made again.
import type { MuscleGroup } from '../../core/model';
import chestFrontHold from './assets/lit/chest-front-hold.webp';
import chestFrontUp from './assets/lit/chest-front-up.webp';
import chestFrontDown from './assets/lit/chest-front-down.webp';
import shouldersFrontHold from './assets/lit/shoulders-front-hold.webp';
import shouldersFrontUp from './assets/lit/shoulders-front-up.webp';
import shouldersFrontDown from './assets/lit/shoulders-front-down.webp';
import bicepsFrontHold from './assets/lit/biceps-front-hold.webp';
import bicepsFrontUp from './assets/lit/biceps-front-up.webp';
import bicepsFrontDown from './assets/lit/biceps-front-down.webp';
import coreFrontHold from './assets/lit/core-front-hold.webp';
import coreFrontUp from './assets/lit/core-front-up.webp';
import coreFrontDown from './assets/lit/core-front-down.webp';
import quadricepsFrontHold from './assets/lit/quadriceps-front-hold.webp';
import quadricepsFrontUp from './assets/lit/quadriceps-front-up.webp';
import quadricepsFrontDown from './assets/lit/quadriceps-front-down.webp';
import calvesFrontHold from './assets/lit/calves-front-hold.webp';
import calvesFrontUp from './assets/lit/calves-front-up.webp';
import calvesFrontDown from './assets/lit/calves-front-down.webp';
import forearmsFrontHold from './assets/lit/forearms-front-hold.webp';
import forearmsFrontUp from './assets/lit/forearms-front-up.webp';
import forearmsFrontDown from './assets/lit/forearms-front-down.webp';
import backBackHold from './assets/lit/back-back-hold.webp';
import backBackUp from './assets/lit/back-back-up.webp';
import backBackDown from './assets/lit/back-back-down.webp';
import shouldersBackHold from './assets/lit/shoulders-back-hold.webp';
import shouldersBackUp from './assets/lit/shoulders-back-up.webp';
import shouldersBackDown from './assets/lit/shoulders-back-down.webp';
import bicepsBackHold from './assets/lit/biceps-back-hold.webp';
import bicepsBackUp from './assets/lit/biceps-back-up.webp';
import bicepsBackDown from './assets/lit/biceps-back-down.webp';
import tricepsBackHold from './assets/lit/triceps-back-hold.webp';
import tricepsBackUp from './assets/lit/triceps-back-up.webp';
import tricepsBackDown from './assets/lit/triceps-back-down.webp';
import quadricepsBackHold from './assets/lit/quadriceps-back-hold.webp';
import quadricepsBackUp from './assets/lit/quadriceps-back-up.webp';
import quadricepsBackDown from './assets/lit/quadriceps-back-down.webp';
import hamstringsGlutesBackHold from './assets/lit/hamstringsGlutes-back-hold.webp';
import hamstringsGlutesBackUp from './assets/lit/hamstringsGlutes-back-up.webp';
import hamstringsGlutesBackDown from './assets/lit/hamstringsGlutes-back-down.webp';
import calvesBackHold from './assets/lit/calves-back-hold.webp';
import calvesBackUp from './assets/lit/calves-back-up.webp';
import calvesBackDown from './assets/lit/calves-back-down.webp';
import forearmsBackHold from './assets/lit/forearms-back-hold.webp';
import forearmsBackUp from './assets/lit/forearms-back-up.webp';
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
  back: 410 / 1054,
};

export const LIT_REGIONS: Readonly<Record<'front' | 'back', Partial<Record<MuscleGroup, Partial<Record<LitTone, LitRegion>>>>>> = {
  front: {
    chest: {
      hold: { src: chestFrontHold, x: 0.27536, y: 0.26755, width: 0.44928, height: 0.10436 },
      up: { src: chestFrontUp, x: 0.25121, y: 0.22296, width: 0.49517, height: 0.14896 },
      down: { src: chestFrontDown, x: 0.27295, y: 0.26755, width: 0.45411, height: 0.10436 },
    },
    shoulders: {
      hold: { src: shouldersFrontHold, x: 0.16184, y: 0.26281, width: 0.67633, height: 0.09108 },
      up: { src: shouldersFrontUp, x: 0.10145, y: 0.2334, width: 0.7971, height: 0.14991 },
      down: { src: shouldersFrontDown, x: 0.16184, y: 0.26281, width: 0.67633, height: 0.09108 },
    },
    biceps: {
      hold: { src: bicepsFrontHold, x: 0.11836, y: 0.33302, width: 0.76087, height: 0.09013 },
      up: { src: bicepsFrontUp, x: 0.05797, y: 0.3093, width: 0.88406, height: 0.14326 },
      down: { src: bicepsFrontDown, x: 0.11836, y: 0.33302, width: 0.76087, height: 0.09013 },
    },
    core: {
      hold: { src: coreFrontHold, x: 0.33333, y: 0.37002, width: 0.33333, height: 0.16034 },
      up: { src: coreFrontUp, x: 0.22464, y: 0.36433, width: 0.55072, height: 0.16603 },
      down: { src: coreFrontDown, x: 0.33333, y: 0.37002, width: 0.33333, height: 0.16034 },
    },
    quadriceps: {
      hold: { src: quadricepsFrontHold, x: 0.27053, y: 0.48102, width: 0.45652, height: 0.22106 },
      up: { src: quadricepsFrontUp, x: 0.20773, y: 0.48102, width: 0.58454, height: 0.24763 },
      down: { src: quadricepsFrontDown, x: 0.26812, y: 0.48102, width: 0.45894, height: 0.22106 },
    },
    calves: {
      hold: { src: calvesFrontHold, x: 0.25845, y: 0.69545, width: 0.48309, height: 0.1907 },
      up: { src: calvesFrontUp, x: 0.20048, y: 0.67457, width: 0.59903, height: 0.2334 },
      down: { src: calvesFrontDown, x: 0.25845, y: 0.69545, width: 0.48309, height: 0.1907 },
    },
    forearms: {
      hold: { src: forearmsFrontHold, x: 0.04589, y: 0.41461, width: 0.90821, height: 0.11385 },
      up: { src: forearmsFrontUp, x: -0.01208, y: 0.37951, width: 1.02415, height: 0.17173 },
      down: { src: forearmsFrontDown, x: 0.04589, y: 0.41461, width: 0.90821, height: 0.11385 },
    },
  },
  back: {
    back: {
      hold: { src: backBackHold, x: 0.27805, y: 0.2666, width: 0.4439, height: 0.22486 },
      up: { src: backBackUp, x: 0.22439, y: 0.22106, width: 0.54878, height: 0.2704 },
      down: { src: backBackDown, x: 0.27805, y: 0.2666, width: 0.4439, height: 0.22486 },
    },
    shoulders: {
      hold: { src: shouldersBackHold, x: 0.1561, y: 0.26471, width: 0.6878, height: 0.09298 },
      up: { src: shouldersBackUp, x: 0.09756, y: 0.2334, width: 0.80488, height: 0.14991 },
      down: { src: shouldersBackDown, x: 0.1561, y: 0.26471, width: 0.6878, height: 0.09298 },
    },
    biceps: {
      hold: { src: bicepsBackHold, x: 0.11463, y: 0.35104, width: 0.76829, height: 0.07211 },
      up: { src: bicepsBackUp, x: 0.05366, y: 0.30835, width: 0.89024, height: 0.14326 },
      down: { src: bicepsBackDown, x: 0.11463, y: 0.34915, width: 0.76829, height: 0.074 },
    },
    triceps: {
      hold: { src: tricepsBackHold, x: 0.13415, y: 0.32638, width: 0.73171, height: 0.09677 },
      up: { src: tricepsBackUp, x: 0.06585, y: 0.31404, width: 0.86829, height: 0.13757 },
      down: { src: tricepsBackDown, x: 0.13415, y: 0.32638, width: 0.73171, height: 0.09677 },
    },
    quadriceps: {
      hold: { src: quadricepsBackHold, x: 0.26829, y: 0.50095, width: 0.45854, height: 0.19545 },
      up: { src: quadricepsBackUp, x: 0.20976, y: 0.47723, width: 0.58049, height: 0.24194 },
      down: { src: quadricepsBackDown, x: 0.26585, y: 0.49051, width: 0.46098, height: 0.20588 },
    },
    hamstringsGlutes: {
      hold: { src: hamstringsGlutesBackHold, x: 0.29024, y: 0.48672, width: 0.4122, height: 0.21252 },
      up: { src: hamstringsGlutesBackUp, x: 0.22683, y: 0.48672, width: 0.54878, height: 0.23909 },
      down: { src: hamstringsGlutesBackDown, x: 0.29024, y: 0.48672, width: 0.4122, height: 0.21252 },
    },
    calves: {
      hold: { src: calvesBackHold, x: 0.2561, y: 0.6945, width: 0.4878, height: 0.1926 },
      up: { src: calvesBackUp, x: 0.19756, y: 0.67457, width: 0.60488, height: 0.2334 },
      down: { src: calvesBackDown, x: 0.2561, y: 0.6945, width: 0.4878, height: 0.1926 },
    },
    forearms: {
      hold: { src: forearmsBackHold, x: 0.0439, y: 0.41461, width: 0.90976, height: 0.10911 },
      up: { src: forearmsBackUp, x: -0.01463, y: 0.37761, width: 1.02927, height: 0.17268 },
      down: { src: forearmsBackDown, x: 0.0439, y: 0.41461, width: 0.9122, height: 0.10911 },
    },
  },
};
