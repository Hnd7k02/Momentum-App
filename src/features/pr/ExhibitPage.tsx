import { CheckIcon, ChevronRightIcon, PlusIcon } from '../../components/Icons';
import type { Series, Single } from '../../core/gym/singles';
import type { GymSetRecord } from '../../core/model';
import { useWords } from '../../i18n/v5';
import { exhibited } from './exhibit';
import { implementOf } from './iron/loading';
import { Label, Piece, useFacts } from './Label';
import { Head, Layer } from './Layer';
import type { Room, RoomData } from './room';
import { StepLine } from './StepLine';

/**
 * What stands under a record whose exercise was last trained with more, but
 * for several repetitions: the owner missed such a set in the room, and it
 * is said here why it is not the record.
 */
export function SetHint({ row, latest, room }: { row: Series; latest?: GymSetRecord; room: Room }) {
  const { w } = useWords();
  if (!latest || latest.reps < 2 || !row.best || latest.weightGrams <= row.best.weightGrams) return null;
  return (
    <p className="pr-rule">
      {w('prLastSet')} {room.set(latest)}. {w('prOnlyOne')}
    </p>
  );
}

/** One exhibit by itself: how its record grew, and every attempt at it. */
export function ExhibitPage({
  row,
  room,
  latest,
  bodyOn,
  front,
  onFront,
  onNew,
  onEdit,
  onBack,
}: {
  row: Series;
  room: Room;
  latest?: GymSetRecord;
  bodyOn: RoomData['bodyOn'];
  /** Whether the user has put it in front of all others. */
  front: boolean;
  onFront(): void;
  onNew(): void;
  onEdit(single: Single): void;
  onBack(): void;
}) {
  const { w } = useWords();
  const facts = useFacts(room, bodyOn);
  const tried = row.timeline[row.timeline.length - 1]!;
  const shown = row.best ?? tried;
  /** Records of one day alone are no line over time: the rows say them. */
  const grew = row.curve[0]?.date !== row.best?.date;
  return (
    <Layer label={room.name(row.id)} look="pr-history" onBack={onBack}>
      <Head onBack={onBack}>
        {row.best && (
          <button className="pr-front" aria-pressed={front} onClick={onFront}>
            {front && <CheckIcon size={18} />}
            {w(front ? 'prAtFront' : 'prToFront')}
          </button>
        )}
      </Head>
      <span className="pr-piece" data-unlit={!row.best || undefined}>
        <Piece exerciseId={row.id} grams={shown.weightGrams} unit={room.unitFor(shown)} />
      </span>
      {exhibited(row) ? (
        <Label
          row={row}
          room={room}
          facts={facts(row, room.plates(implementOf(row.id), row.best.weightGrams, room.unitFor(row.best)))}
        />
      ) : (
        <span className="pr-label">
          <span className="pr-label__name">{room.name(row.id)}</span>
          <span>{w('prNotYet')}</span>
        </span>
      )}
      <div className="pr-page">
        <SetHint row={row} latest={latest} room={room} />
        {grew && (
          <section>
            <h2>{w('prProgress')}</h2>
            <StepLine curve={row.curve} room={room} />
          </section>
        )}
        <section>
          <h2>
            {w('prAttempts')}
            <small>{w('prTapToFix')}</small>
          </h2>
          <ul className="pr-rows">
            {[...row.timeline].reverse().map((single) => {
              const unit = room.unitFor(single);
              const more = single.record && single.previous ? `+${room.said(single.weightGrams - single.previous, unit)}` : null;
              return (
                <li key={single.id}>
                  <button className="pr-row" data-made={single.success || undefined} onClick={() => onEdit(single)}>
                    <i aria-hidden="true" />
                    <span>
                      {room.day(single.date)}
                      <small>
                        {w(single.success ? 'prMade' : 'prMissed')}
                        {single.sessionId && ` ${w('prInWorkout')}`}
                      </small>
                    </span>
                    <span className="pr-row__weight">
                      {room.said(single.weightGrams, unit)}
                      {single.record && <small>{more ?? w('prFirst')}</small>}
                    </span>
                    <ChevronRightIcon size={18} />
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
      <footer className="pr-foot">
        <button className="pr-primary" onClick={onNew}>
          <PlusIcon size={20} />
          {w('prNew')}
        </button>
      </footer>
    </Layer>
  );
}
