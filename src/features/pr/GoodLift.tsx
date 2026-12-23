import { useWords } from '../../i18n/v5';
import type { Exhibit } from './exhibit';
import { BigWeight } from './Label';
import { Layer } from './Layer';
import type { Room } from './room';

/** A new single in the portal. Undo removes this attempt alone. */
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
