import type { Single } from '../../core/gym/singles';
import { useWords } from '../../i18n/v5';
import { BigWeight, Piece } from './Label';
import { Layer } from './Layer';
import type { Room } from './room';

/** A record that has just been set, and the one it broke. */
export interface Won {
  single: Single;
  before?: Single;
}

const THREE = [0, 1, 2];

/**
 * The moment of a new PR, as at a competition: three white lamps go on one
 * after another — a good lift. Each brings more light to the exhibit, and
 * then its weight stands there. Where less motion is asked for, all three
 * are on.
 */
export function GoodLift({ won: { single, before }, room, onUndo, onClose }: { won: Won; room: Room; onUndo(): void; onClose(): void }) {
  const { w } = useWords();
  const unit = room.unitFor(single);
  const title = w(before ? 'newPR' : 'prFirstWon');
  return (
    <Layer label={`${title}: ${room.name(single.exerciseId)} ${room.said(single.weightGrams, unit)}`} look="pr-won" onBack={onClose}>
      {THREE.map((lamp) => (
        <span key={lamp} className="pr-beam" />
      ))}
      <div className="pr-lamps" aria-hidden="true">
        {THREE.map((lamp) => (
          <i key={lamp} />
        ))}
      </div>
      <span className="pr-piece">
        <Piece exerciseId={single.exerciseId} grams={single.weightGrams} unit={unit} />
      </span>
      <div className="pr-label">
        <span className="pr-label__name">{room.name(single.exerciseId)}</span>
        <BigWeight room={room} grams={single.weightGrams} unit={unit} />
        <h1>{title}</h1>
        {before && (
          <p>
            <strong>+{room.said(single.weightGrams - before.weightGrams, unit)}</strong> {w('prSince')} {room.day(before.date)}
          </p>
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
