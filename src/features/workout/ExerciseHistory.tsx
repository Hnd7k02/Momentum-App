import type { MuscleGroup } from '../../core/model';
import { exerciseHistory, type GymOverview } from '../../storage/services/gymService';
import { ExerciseDetail } from '../gym/ExerciseDetail';
import { OrderCorrected } from '../gym/TrainingOrder';
import { useExerciseNamer } from '../gym/exerciseNames';
import { exerciseChanges } from '../gym/muscleSheet';

/**
 * How the exercise on the stage has gone so far, over the workout: the very
 * detail the muscle sheet opens (D175), one tap from «Zuletzt». Back leads
 * to the row that was being filled in.
 */
export function ExerciseHistory({
  overview,
  exerciseId,
  name,
  muscle,
  onCorrected,
  onClose,
}: {
  overview: GymOverview;
  exerciseId: string;
  name: string;
  /** The group it trains most: its line takes that group's colour. */
  muscle: MuscleGroup | null;
  /** The order of a day was corrected here: the overview is to be read again. */
  onCorrected(): void;
  onClose(): void;
}) {
  const namer = useExerciseNamer();
  return (
    <OrderCorrected.Provider value={onCorrected}>
      <ExerciseDetail
        name={name}
        comparison={overview.comparisons?.get(exerciseId)}
        exerciseName={(id) => namer.name(id, overview.names.get(id) ?? id)}
        days={exerciseHistory(overview, exerciseId)}
        trend={overview.trends.find((trend) => trend.exerciseId === exerciseId)}
        change={exerciseChanges(overview).get(exerciseId) ?? null}
        unit={overview.units.get(exerciseId)}
        record={overview.records.get(exerciseId) ?? null}
        sets={overview.sets.filter((day) => day.exerciseId === exerciseId)}
        unitOf={(setId) => overview.setUnits.get(setId)}
        muscle={muscle ?? undefined}
        onClose={onClose}
      />
    </OrderCorrected.Provider>
  );
}
