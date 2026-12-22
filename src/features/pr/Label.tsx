import type { CSSProperties } from 'react';
import { useWeights } from '../../app/useWeights';
import type { WeightUnit } from '../../core/gym/weight';
import { tenthsText } from '../../i18n/typography';
import { useWords } from '../../i18n/v5';
import { timesBody, type Exhibit } from './exhibit';
import { Implement } from './iron/Implement';
import { implementOf } from './iron/loading';
import type { Room, RoomData } from './room';

/** The thing itself, loaded as it was lifted. */
export function Piece({ exerciseId, grams, unit }: { exerciseId: string; grams: number; unit: WeightUnit }) {
  const { format } = useWeights();
  return <Implement kind={implementOf(exerciseId)} grams={grams} unit={unit} number={format(grams, unit)} />;
}

/** How many digits wide a weight is: its size on the screen follows from it, so the longest still fits. */
export const digitsOf = (text: string, least = 3): CSSProperties =>
  ({ '--digits': Math.max(least, text.length - (/[.,]/.test(text) ? 0.5 : 0)) }) as CSSProperties;

/** The number that everything else on a screen of this room is smaller than. */
export function BigWeight({ room, grams, unit }: { room: Room; grams: number; unit: WeightUnit }) {
  const number = room.weight(grams, unit);
  return (
    <span className="pr-weight" style={digitsOf(number)}>
      <b>{number}</b>
      <small> {room.unitLabel(unit)}</small>
    </span>
  );
}

/** What the label of a record says beneath its weight; `gain` is the improvement. */
export interface Facts {
  said: string[];
  gain: string | null;
}

export function useFacts(room: Room, bodyOn: RoomData['bodyOn']) {
  const { w, language } = useWords();
  return (row: Exhibit, material?: string): Facts => {
    const { best } = row;
    // A dumbbell's number is one hand's: against the bodyweight it says nothing.
    const times =
      implementOf(row.id) === 'dumbbell' ? null : timesBody(best.weightGrams, bodyOn(best.date));
    return {
      said: [
        `${w('prOneRep')}${best.sessionId ? ` ${w('prInWorkout')}` : ''} · ${room.day(best.date)}`,
        ...(material ? [material] : []),
        ...(times ? [`${tenthsText(times, language)} ${w('prTimesBody')}`] : []),
      ],
      gain: room.gain(row)?.join(' ').trim() ?? null,
    };
  };
}

/** The label under an exhibit, as in a museum: what it is, and the weight above all. */
export function Label({ row, room, facts, place }: { row: Exhibit; room: Room; facts: Facts; place?: string }) {
  return (
    <span className="pr-label">
      <span className="pr-label__name">
        {room.name(row.id)}
        {place && <small>{place}</small>}
      </span>
      <BigWeight room={room} grams={row.best.weightGrams} unit={room.unitFor(row.best)} />
      {facts.said.map((fact) => (
        <span key={fact}>{fact}</span>
      ))}
      {facts.gain && <strong>{facts.gain}</strong>}
    </span>
  );
}
