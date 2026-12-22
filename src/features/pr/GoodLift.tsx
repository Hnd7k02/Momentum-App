import { useWords } from '../../i18n/v5';
import type { Exhibit } from './exhibit';
import { BigWeight, Piece } from './Label';
import { Layer } from './Layer';
import type { Room } from './room';

const THREE = [0, 1, 2];

/**
 * The moment of a new PR, as at a competition: three white lamps go on one
 * after another — a good lift. Each brings more light to the exhibit, and
 * then its weight stands there. Where less motion is asked for, all three
 * are on.
 */
export function GoodLift({
  row,
  added,
  first,
  room,
  onUndo,
  onClose,
}: {
  row: Exhibit;
  /** The exercise had no PR before: one entered later for an earlier day has nothing it is more than, and still is not the first. */
  added: boolean;
  /** The first exhibit of the room. */
  first: boolean;
  room: Room;
  onUndo(): void;
  onClose(): void;
}) {
  const { w } = useWords();
  const { id, best } = row;
  const unit = room.unitFor(best);
  const gain = room.gain(row);
  const title = w(first && added ? 'prFirstWon' : 'newPR');
  return (
    <Layer label={`${title}: ${room.name(id)} ${room.said(best.weightGrams, unit)}`} look="pr-won" onBack={onClose}>
      {THREE.map((lamp) => (
        <span key={lamp} className="pr-beam" />
      ))}
      <div className="pr-lamps" aria-hidden="true">
        {THREE.map((lamp) => (
          <i key={lamp} />
        ))}
      </div>
      <span className="pr-piece">
        <Piece exerciseId={id} grams={best.weightGrams} unit={unit} />
      </span>
      <div className="pr-label">
        <span className="pr-label__name">{room.name(id)}</span>
        <BigWeight room={room} grams={best.weightGrams} unit={unit} />
        <h1>{title}</h1>
        {gain ? (
          <p>
            <strong>{gain[0]}</strong> {gain[1]}
          </p>
        ) : (
          added && !first && <p>{w('prNewHere')}</p>
        )}
      </div>
      <footer className="pr-foot pr-foot--two">
        <button className="pr-second" onClick={onUndo}>
          {w('undo')}
        </button>
        <button className="pr-primary" onClick={onClose}>
          {w('prDone')}
        </button>
      </footer>
    </Layer>
  );
}
