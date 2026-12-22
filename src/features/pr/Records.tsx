import { useRef, useState } from 'react';
import { useDataVersion } from '../../app/useDataVersion';
import { useLoadable } from '../../app/useLoadable';
import { LoadFailure } from '../../components';
import { PlusIcon } from '../../components/Icons';
import { useToast, useToastLift } from '../../components/Toast';
import { nowIso } from '../../core/clock';
import { catalogueEntry } from '../../core/gym/catalogue';
import type { Series, Single } from '../../core/gym/singles';
import { createId } from '../../core/ids';
import { useT } from '../../i18n/I18nProvider';
import { formatShortDate } from '../../i18n/format';
import { useWords } from '../../i18n/v5';
import { ensureExerciseCatalogue } from '../../storage/services/gymService';
import { attempts, loadSingles, pins, saveAttempt } from '../../storage/services/singles';
import { useTrainingLauncher } from '../gym/useTrainingLauncher';
import { AttemptForm, type Draft } from './AttemptForm';
import { attemptOf, exhibited, suggestions, type Suggestion } from './exhibit';
import { ExerciseSearch } from './ExerciseSearch';
import { ExhibitPage, SetHint } from './ExhibitPage';
import { Gallery } from './Gallery';
import { GoodLift, type Won } from './GoodLift';
import { Materials } from './iron/materials';
import { Piece } from './Label';
import { Head, Port } from './Layer';
import { useRoom, type RoomData } from './room';
import './pr.css';

/** The bar at the foot of the room, which a message must clear. */
const FOOT = '84px';

/**
 * The PR room: every exercise with a record stands here as the iron it was
 * lifted with. What counts as a record is `core/gym/singles.ts` and nothing
 * here.
 */
export default function Records({ onBack }: { onBack(): void }) {
  const t = useT();
  const version = useDataVersion();
  const { state, reload } = useLoadable(
    async (): Promise<RoomData> => {
      const exercises = await ensureExerciseCatalogue();
      return {
        ...(await loadSingles()),
        exercises: exercises.filter((e) => (e.loadType ?? 'external') === 'external'),
      };
    },
    [],
    [version],
  );
  if (state.status === 'failed' || (state.status === 'ready' && state.refreshFailed))
    return <LoadFailure title={t('error.action')} onRetry={reload} />;
  if (state.status !== 'ready') return <div className="pr" aria-busy="true" />;
  return <Hall data={state.value} reload={reload} onBack={onBack} />;
}

function Hall({ data, reload, onBack }: { data: RoomData; reload(): Promise<void>; onBack(): void }) {
  const { rows, pin, latest, heaviest, recent, bodyOn } = data;
  const { w, language } = useWords();
  const t = useT();
  const toast = useToast();
  const room = useRoom(data);
  useToastLift(FOOT);
  const port = useRef<HTMLDivElement>(null);
  const busy = useRef(false);
  /** The exhibit in the light, by its exercise: the order changes under it. */
  const [front, setFront] = useState('');
  const [open, setOpen] = useState('');
  const [draft, setDraft] = useState<Draft | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [won, setWon] = useState<Won | null>(null);
  const [source, setSource] = useState<Single>();
  const launcher = useTrainingLauncher({
    date: source?.date ?? room.today,
    source,
    onClosed: () => void reload(),
  });

  const offered = data.exercises.filter((e) => !catalogueEntry(e.id)?.deprecated);
  const exhibits = rows.filter(exhibited);
  const at = Math.max(0, exhibits.findIndex((row) => row.id === front));
  const current = exhibits[at];
  const missed = rows.filter((row) => !row.best);
  // A small collection still has room for what could come next.
  const next = exhibits.length < 4 ? suggestions(heaviest, rows, (id) => offered.some((e) => e.id === id)) : [];
  const page = rows.find((row) => row.id === open);
  const entry = draft && rows.find((row) => row.id === draft.exerciseId);

  async function commit(action: () => Promise<unknown>, after: () => void) {
    if (busy.current) return;
    busy.current = true;
    try {
      await action();
      await reload();
      after();
    } catch {
      toast({ message: t('error.action') });
    } finally {
      busy.current = false;
    }
  }
  /** Says what happened, and takes it back with one tap. */
  const undoable = (message: string, undo: () => Promise<unknown>) =>
    toast({ message, action: { label: w('undo'), run: () => void commit(undo, () => undefined) } });

  const begin = (exerciseId: string) => setDraft({ exerciseId, raw: '', date: room.today });

  function save(weightGrams: number, success: boolean) {
    if (!draft) return;
    const { edit, exerciseId, date } = draft;
    const before = entry?.best;
    const attempt = attemptOf({
      id: edit?.id ?? createId('single'),
      exerciseId,
      date,
      weightGrams,
      success,
      createdAt: edit?.createdAt ?? nowIso(),
    });
    const said = room.said(weightGrams, room.unitOf(exerciseId));
    void commit(
      () => saveAttempt(attempt),
      () => {
        setDraft(null);
        setFront(exerciseId);
        if (open) setOpen(exerciseId);
        const undo = () => attempts.remove(attempt.id);
        if (edit) undoable(w('prCorrected'), () => attempts.put(attemptOf(edit)));
        else if (!success) undoable(`${said} ${w('prSavedMissed')}`, undo);
        else if (weightGrams > (before?.weightGrams ?? 0)) setWon({ single: { ...attempt, record: true }, before });
        else
          undoable(
            `${said} ${w('prSaved')}. ${
              weightGrams === before?.weightGrams
                ? w('prSame')
                : `${w('prStays')} ${room.said(before!.weightGrams, room.unitFor(before!))}`
            }.`,
            undo,
          );
      },
    );
  }

  function remove(edit: Single) {
    void commit(
      () => attempts.remove(edit.id),
      () => {
        setDraft(null);
        // With its last attempt the exercise leaves the room, and so does its page.
        if (rows.find((row) => row.id === edit.exerciseId)?.timeline.length === 1) setOpen('');
        undoable(w('prRemoved'), () => attempts.put(attemptOf(edit)));
      },
    );
  }

  function toFront(id: string) {
    const put = (exerciseId?: string) =>
      exerciseId ? pins.put({ id: 'pin', exerciseId }) : pins.remove('pin');
    const release = pin === id;
    void commit(
      () => put(release ? undefined : id),
      () => {
        setFront(id);
        undoable(release ? w('prNewestFront') : `${room.name(id)} ${w('prNowFront')}`, () => put(pin));
      },
    );
  }

  function correct(single: Single) {
    if (single.sessionId) {
      setSource(single);
      launcher.start(single.sessionId);
    } else setDraft({ exerciseId: single.exerciseId, raw: '', date: single.date, edit: single });
  }

  const offers = (list: Suggestion[], title: string) =>
    list.length > 0 && (
      <section className="pr-shortcuts">
        <h2>{title}</h2>
        <ul className="pr-rows">
          {list.map(({ id, set }) => (
            <li key={id}>
              <button className="pr-row" onClick={() => begin(id)}>
                <span>
                  {room.name(id)}
                  {set && (
                    <small>
                      {w('prHeaviestSet')} {room.set(set)}
                    </small>
                  )}
                </span>
                <PlusIcon size={20} />
              </button>
            </li>
          ))}
        </ul>
      </section>
    );

  const tile = (row: Series) =>
    exhibited(row) && (
      <li key={row.id}>
        <button
          className="pr-tile"
          aria-current={row === current || undefined}
          onClick={() => {
            setFront(row.id);
            const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
            port.current?.scrollTo?.({ top: 0, behavior: still ? 'instant' : 'smooth' });
          }}
        >
          <Piece exerciseId={row.id} grams={row.best.weightGrams} unit={room.unitFor(row.best)} />
          <span>{room.name(row.id)}</span>
          <b>{room.said(row.best.weightGrams, room.unitFor(row.best))}</b>
          <small>{formatShortDate(language, row.best.date, room.today)}</small>
        </button>
      </li>
    );

  return (
    <div className="pr place achievements-place">
      <Materials />
      <Port port={port}>
        <Head title={w('prRoom')} onBack={onBack} />
        {current ? (
          <Gallery
            rows={exhibits}
            at={at}
            room={room}
            bodyOn={bodyOn}
            onAt={(index) => setFront(exhibits[index]!.id)}
            onOpen={setOpen}
          />
        ) : (
          <>
            <span className="pr-piece">
              <Piece exerciseId="ex_bench_press" grams={0} unit={room.unitOf('')} />
            </span>
            <div className="pr-label pr-empty">
              <h2>{w('prEmpty')}</h2>
              <p>{w('prWhatCounts')}</p>
            </div>
          </>
        )}
        <div className="pr-page">
          {current && <SetHint row={current} latest={latest.get(current.id)} room={room} />}
          {exhibits.length > 1 && (
            <section className="pr-collection">
              <h2>{w('prCollection')}</h2>
              <ul>{exhibits.map(tile)}</ul>
            </section>
          )}
          {offers(next, w(current ? 'prStillOpen' : 'prStartWith'))}
          {missed.length > 0 && (
            <section>
              <h2>{w('prNotYet')}</h2>
              <ul className="pr-rows">
                {missed.map((row) => (
                  <li key={row.id}>
                    <button className="pr-row" onClick={() => setOpen(row.id)}>
                      <span>{room.name(row.id)}</span>
                      <span className="pr-row__weight">
                        {room.said(row.timeline[row.timeline.length - 1]!.weightGrams, room.unitOf(row.id))}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        <footer className="pr-foot">
          <button className="pr-primary" onClick={() => (current ? begin(current.id) : setChoosing(true))}>
            <PlusIcon size={20} />
            {w('prNew')}
          </button>
        </footer>
      </Port>
      {page && (
        <ExhibitPage
          key={page.id}
          row={page}
          room={room}
          latest={latest.get(page.id)}
          bodyOn={bodyOn}
          front={pin === page.id}
          onFront={() => toFront(page.id)}
          onNew={() => begin(page.id)}
          onEdit={correct}
          onBack={() => setOpen('')}
        />
      )}
      {draft && (
        <AttemptForm
          draft={draft}
          row={entry ?? undefined}
          heaviest={heaviest.get(draft.exerciseId)}
          room={room}
          change={(part) => setDraft((now) => now && { ...now, ...part })}
          onChoose={() => setChoosing(true)}
          onSave={save}
          onRemove={() => draft.edit && remove(draft.edit)}
          onClose={() => setDraft(null)}
        />
      )}
      {choosing && (
        <ExerciseSearch
          exercises={offered}
          rows={rows}
          recent={recent}
          room={room}
          onChoose={(id) => {
            if (!draft) begin(id);
            else if (id !== draft.exerciseId) setDraft({ ...draft, exerciseId: id, raw: draft.edit ? draft.raw : '' });
            setChoosing(false);
          }}
          onClose={() => setChoosing(false)}
        />
      )}
      {won && (
        <GoodLift
          won={won}
          room={room}
          onUndo={() => {
            setWon(null);
            void commit(
              () => attempts.remove(won.single.id),
              () => toast({ message: w('prRemoved') }),
            );
          }}
          onClose={() => setWon(null)}
        />
      )}
      {launcher.overlay}
    </div>
  );
}
