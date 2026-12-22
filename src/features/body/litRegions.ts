// Made by `tools/render-body-lit.mjs` — never by hand. Run it again when the stills are made again.
import type { MuscleGroup } from '../../core/model';
import chestFrontUp from './assets/lit/chest-front-up.webp';
import chestFrontStrong from './assets/lit/chest-front-strong.webp';
import chestFrontHold from './assets/lit/chest-front-hold.webp';
import chestFrontDown from './assets/lit/chest-front-down.webp';
import shouldersFrontUp from './assets/lit/shoulders-front-up.webp';
import shouldersFrontStrong from './assets/lit/shoulders-front-strong.webp';
import shouldersFrontHold from './assets/lit/shoulders-front-hold.webp';
import shouldersFrontDown from './assets/lit/shoulders-front-down.webp';
import bicepsFrontUp from './assets/lit/biceps-front-up.webp';
import bicepsFrontStrong from './assets/lit/biceps-front-strong.webp';
import bicepsFrontHold from './assets/lit/biceps-front-hold.webp';
import bicepsFrontDown from './assets/lit/biceps-front-down.webp';
import coreFrontUp from './assets/lit/core-front-up.webp';
import coreFrontStrong from './assets/lit/core-front-strong.webp';
import coreFrontHold from './assets/lit/core-front-hold.webp';
import coreFrontDown from './assets/lit/core-front-down.webp';
import quadricepsFrontUp from './assets/lit/quadriceps-front-up.webp';
import quadricepsFrontStrong from './assets/lit/quadriceps-front-strong.webp';
import quadricepsFrontHold from './assets/lit/quadriceps-front-hold.webp';
import quadricepsFrontDown from './assets/lit/quadriceps-front-down.webp';
import calvesFrontUp from './assets/lit/calves-front-up.webp';
import calvesFrontStrong from './assets/lit/calves-front-strong.webp';
import calvesFrontHold from './assets/lit/calves-front-hold.webp';
import calvesFrontDown from './assets/lit/calves-front-down.webp';
import forearmsFrontUp from './assets/lit/forearms-front-up.webp';
import forearmsFrontStrong from './assets/lit/forearms-front-strong.webp';
import forearmsFrontHold from './assets/lit/forearms-front-hold.webp';
import forearmsFrontDown from './assets/lit/forearms-front-down.webp';
import backBackUp from './assets/lit/back-back-up.webp';
import backBackStrong from './assets/lit/back-back-strong.webp';
import backBackHold from './assets/lit/back-back-hold.webp';
import backBackDown from './assets/lit/back-back-down.webp';
import shouldersBackUp from './assets/lit/shoulders-back-up.webp';
import shouldersBackStrong from './assets/lit/shoulders-back-strong.webp';
import shouldersBackHold from './assets/lit/shoulders-back-hold.webp';
import shouldersBackDown from './assets/lit/shoulders-back-down.webp';
import tricepsBackUp from './assets/lit/triceps-back-up.webp';
import tricepsBackStrong from './assets/lit/triceps-back-strong.webp';
import tricepsBackHold from './assets/lit/triceps-back-hold.webp';
import tricepsBackDown from './assets/lit/triceps-back-down.webp';
import coreBackUp from './assets/lit/core-back-up.webp';
import coreBackStrong from './assets/lit/core-back-strong.webp';
import coreBackHold from './assets/lit/core-back-hold.webp';
import coreBackDown from './assets/lit/core-back-down.webp';
import quadricepsBackUp from './assets/lit/quadriceps-back-up.webp';
import quadricepsBackStrong from './assets/lit/quadriceps-back-strong.webp';
import quadricepsBackHold from './assets/lit/quadriceps-back-hold.webp';
import quadricepsBackDown from './assets/lit/quadriceps-back-down.webp';
import hamstringsGlutesBackUp from './assets/lit/hamstringsGlutes-back-up.webp';
import hamstringsGlutesBackStrong from './assets/lit/hamstringsGlutes-back-strong.webp';
import hamstringsGlutesBackHold from './assets/lit/hamstringsGlutes-back-hold.webp';
import hamstringsGlutesBackDown from './assets/lit/hamstringsGlutes-back-down.webp';
import calvesBackUp from './assets/lit/calves-back-up.webp';
import calvesBackStrong from './assets/lit/calves-back-strong.webp';
import calvesBackHold from './assets/lit/calves-back-hold.webp';
import calvesBackDown from './assets/lit/calves-back-down.webp';
import forearmsBackUp from './assets/lit/forearms-back-up.webp';
import forearmsBackStrong from './assets/lit/forearms-back-strong.webp';
import forearmsBackHold from './assets/lit/forearms-back-hold.webp';
import forearmsBackDown from './assets/lit/forearms-back-down.webp';

/** The tone a group is lit in: a rise at its full, «hält» and «neu», a fall as it begins and at its full. */
export type LitTone = 'up' | 'hold' | 'down' | 'strong';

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
  front: 424 / 1054,
  back: 416 / 1054,
};

export const LIT_REGIONS: Readonly<Record<'front' | 'back', Partial<Record<MuscleGroup, Partial<Record<LitTone, LitRegion>>>>>> = {
  front: {
    chest: {
      up: { src: chestFrontUp, x: 0.2783, y: 0.26945, width: 0.4434, height: 0.10816 },
      strong: { src: chestFrontStrong, x: 0.2783, y: 0.26945, width: 0.4434, height: 0.10816 },
      hold: { src: chestFrontHold, x: 0.2783, y: 0.26945, width: 0.4434, height: 0.10816 },
      down: { src: chestFrontDown, x: 0.2783, y: 0.26945, width: 0.4434, height: 0.10816 },
    },
    shoulders: {
      up: { src: shouldersFrontUp, x: 0.15802, y: 0.2685, width: 0.68396, height: 0.09013 },
      strong: { src: shouldersFrontStrong, x: 0.15802, y: 0.2685, width: 0.68396, height: 0.09013 },
      hold: { src: shouldersFrontHold, x: 0.15802, y: 0.2685, width: 0.68396, height: 0.09013 },
      down: { src: shouldersFrontDown, x: 0.15802, y: 0.2685, width: 0.68396, height: 0.09013 },
    },
    biceps: {
      up: { src: bicepsFrontUp, x: 0.12264, y: 0.33776, width: 0.75472, height: 0.08918 },
      strong: { src: bicepsFrontStrong, x: 0.12264, y: 0.33776, width: 0.75472, height: 0.08918 },
      hold: { src: bicepsFrontHold, x: 0.12264, y: 0.33776, width: 0.75472, height: 0.08918 },
      down: { src: bicepsFrontDown, x: 0.12264, y: 0.33776, width: 0.75472, height: 0.08918 },
    },
    core: {
      up: { src: coreFrontUp, x: 0.2783, y: 0.34061, width: 0.4434, height: 0.14991 },
      strong: { src: coreFrontStrong, x: 0.2783, y: 0.34061, width: 0.4434, height: 0.14991 },
      hold: { src: coreFrontHold, x: 0.2783, y: 0.34061, width: 0.4434, height: 0.14991 },
      down: { src: coreFrontDown, x: 0.2783, y: 0.34061, width: 0.4434, height: 0.14991 },
    },
    quadriceps: {
      up: { src: quadricepsFrontUp, x: 0.27594, y: 0.61195, width: 0.44811, height: 0.08539 },
      strong: { src: quadricepsFrontStrong, x: 0.27594, y: 0.61195, width: 0.44811, height: 0.08539 },
      hold: { src: quadricepsFrontHold, x: 0.27594, y: 0.61195, width: 0.44811, height: 0.08539 },
      down: { src: quadricepsFrontDown, x: 0.27594, y: 0.61195, width: 0.44811, height: 0.08539 },
    },
    calves: {
      up: { src: calvesFrontUp, x: 0.26651, y: 0.71347, width: 0.46698, height: 0.14991 },
      strong: { src: calvesFrontStrong, x: 0.26651, y: 0.71347, width: 0.46698, height: 0.14991 },
      hold: { src: calvesFrontHold, x: 0.26651, y: 0.71347, width: 0.46698, height: 0.14991 },
      down: { src: calvesFrontDown, x: 0.26651, y: 0.71347, width: 0.46698, height: 0.14991 },
    },
    forearms: {
      up: { src: forearmsFrontUp, x: 0.06368, y: 0.41366, width: 0.87264, height: 0.11006 },
      strong: { src: forearmsFrontStrong, x: 0.06368, y: 0.41366, width: 0.87264, height: 0.11006 },
      hold: { src: forearmsFrontHold, x: 0.06368, y: 0.41366, width: 0.87264, height: 0.11006 },
      down: { src: forearmsFrontDown, x: 0.06368, y: 0.41366, width: 0.87264, height: 0.11006 },
    },
  },
  back: {
    back: {
      up: { src: backBackUp, x: 0.26202, y: 0.25047, width: 0.47596, height: 0.23435 },
      strong: { src: backBackStrong, x: 0.26202, y: 0.25047, width: 0.47596, height: 0.23435 },
      hold: { src: backBackHold, x: 0.26202, y: 0.25047, width: 0.47596, height: 0.23435 },
      down: { src: backBackDown, x: 0.26202, y: 0.25047, width: 0.47596, height: 0.23435 },
    },
    shoulders: {
      up: { src: shouldersBackUp, x: 0.15144, y: 0.26755, width: 0.69471, height: 0.08824 },
      strong: { src: shouldersBackStrong, x: 0.15144, y: 0.26755, width: 0.69471, height: 0.08824 },
      hold: { src: shouldersBackHold, x: 0.15144, y: 0.26755, width: 0.69471, height: 0.08824 },
      down: { src: shouldersBackDown, x: 0.15144, y: 0.26755, width: 0.69471, height: 0.08824 },
    },
    triceps: {
      up: { src: tricepsBackUp, x: 0.12019, y: 0.33776, width: 0.76202, height: 0.08065 },
      strong: { src: tricepsBackStrong, x: 0.12019, y: 0.33776, width: 0.76202, height: 0.08065 },
      hold: { src: tricepsBackHold, x: 0.12019, y: 0.33776, width: 0.76202, height: 0.08065 },
      down: { src: tricepsBackDown, x: 0.12019, y: 0.33776, width: 0.76202, height: 0.08065 },
    },
    core: {
      up: { src: coreBackUp, x: 0.29567, y: 0.37097, width: 0.41106, height: 0.10436 },
      strong: { src: coreBackStrong, x: 0.29567, y: 0.37097, width: 0.41106, height: 0.10436 },
      hold: { src: coreBackHold, x: 0.29567, y: 0.37097, width: 0.41106, height: 0.10436 },
      down: { src: coreBackDown, x: 0.29567, y: 0.37097, width: 0.41106, height: 0.10436 },
    },
    quadriceps: {
      up: { src: quadricepsBackUp, x: 0.27404, y: 0.60626, width: 0.45192, height: 0.08634 },
      strong: { src: quadricepsBackStrong, x: 0.27404, y: 0.60626, width: 0.45192, height: 0.08634 },
      hold: { src: quadricepsBackHold, x: 0.27404, y: 0.60626, width: 0.45192, height: 0.08634 },
      down: { src: quadricepsBackDown, x: 0.27404, y: 0.60626, width: 0.45192, height: 0.08634 },
    },
    hamstringsGlutes: {
      up: { src: hamstringsGlutesBackUp, x: 0.29087, y: 0.61006, width: 0.41587, height: 0.07685 },
      strong: { src: hamstringsGlutesBackStrong, x: 0.29087, y: 0.61006, width: 0.41587, height: 0.07685 },
      hold: { src: hamstringsGlutesBackHold, x: 0.29087, y: 0.61006, width: 0.41587, height: 0.07685 },
      down: { src: hamstringsGlutesBackDown, x: 0.29087, y: 0.61006, width: 0.41587, height: 0.07685 },
    },
    calves: {
      up: { src: calvesBackUp, x: 0.26202, y: 0.71252, width: 0.47596, height: 0.15465 },
      strong: { src: calvesBackStrong, x: 0.26202, y: 0.71252, width: 0.47596, height: 0.15465 },
      hold: { src: calvesBackHold, x: 0.26202, y: 0.71252, width: 0.47596, height: 0.15465 },
      down: { src: calvesBackDown, x: 0.26202, y: 0.71252, width: 0.47596, height: 0.15465 },
    },
    forearms: {
      up: { src: forearmsBackUp, x: 0.0601, y: 0.40987, width: 0.87981, height: 0.10721 },
      strong: { src: forearmsBackStrong, x: 0.0601, y: 0.40987, width: 0.87981, height: 0.10721 },
      hold: { src: forearmsBackHold, x: 0.0601, y: 0.40987, width: 0.87981, height: 0.10721 },
      down: { src: forearmsBackDown, x: 0.0601, y: 0.40987, width: 0.87981, height: 0.10721 },
    },
  },
};
