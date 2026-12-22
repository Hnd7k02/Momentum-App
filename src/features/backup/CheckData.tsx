import { useState } from 'react';
import { useToday } from '../../app/useToday';
import { Button, Row, Sheet } from '../../components';
import { useToast } from '../../components/Toast';
import { ChevronRightIcon } from '../../components/Icons';
import { forgetDrafts } from '../../components/sheetDraft';
import { checkFile } from '../../core/backup/checkFile';
import type { Language } from '../../core/model';
import { useI18n } from '../../i18n/I18nProvider';
import { importBackup } from '../../storage/services/backupService';
import './backup.css';

/**
 * The row's own words — **here, and not in the catalogues** (D248): a
 * catalogue is packed into every build, and the live app is not to hold
 * a word of the check data. German is written first and English against
 * it, as everywhere; the two buttons of the question are the backup's own
 * and come from the catalogue.
 */
const WORDS: Record<Language, Record<'title' | 'hint' | 'confirmTitle' | 'confirmBody' | 'loaded' | 'failed' | 'start', string>> = {
  de: {
    title: 'Prüfdaten laden',
    hint: 'Nur in der Vorschau. Ersetzt alles auf diesem Gerät durch ein Beispiel mit Trainings, Bestversuchen und Mahlzeiten.',
    confirmTitle: 'Prüfdaten laden?',
    confirmBody:
      'Die Prüfdaten ersetzen alles, was auf diesem Gerät gespeichert ist: Trainings, Pläne, Bestversuche, Mahlzeiten, Gewicht und Einstellungen. Das lässt sich nicht rückgängig machen. Sichere vorher ein Backup, wenn du etwas behalten willst.',
    loaded: 'Prüfdaten geladen.',
    failed: 'Die Prüfdaten konnten nicht geladen werden. Es wurde nichts geändert.',
    start: 'Mit Beispieldaten ansehen',
  },
  en: {
    title: 'Load check data',
    hint: 'In the preview only. Replaces everything on this device with an example of workouts, heavy singles and meals.',
    confirmTitle: 'Load the check data?',
    confirmBody:
      'The check data replaces everything stored on this device: workouts, plans, singles, meals, weight and settings. This cannot be undone. Save a backup first if you want to keep anything.',
    loaded: 'Check data loaded.',
    failed: 'The check data could not be loaded. Nothing was changed.',
    start: 'Look around with example data',
  },
};

/**
 * «Prüfdaten laden» — **in a preview build only** (WP4 block 2b).
 *
 * The check profile (`core/backup/checkProfile.ts`) is one device, written
 * down, that shows everything the rule derives: the six states, a neglect
 * on its way to red, «uneinheitlich», a streak with a break. The owner loads it on his
 * iPhone to see the colours on the body without training for eight weeks
 * first.
 *
 * Two weeks of Food, half a year of heavy singles and the answers behind the
 * daily target come with it (`core/backup/checkFile.ts`), so that no part of
 * the app is an empty page beside a full one.
 *
 * It goes the way a backup goes and no other: the profile is made for
 * today, handed to `importBackup` as the file «Backup importieren» takes,
 * and replaces everything in one transaction — after the same question a
 * backup asks. Nothing of it is derived here, and nothing is written that
 * a backup could not have written.
 *
 * The live app has no such row and never will — **and its build holds
 * none of this file** (WP4 block 6, D248): `previewOnly.ts` is the one
 * place that names it, on the build's constant, and
 * `scripts/verify/release.mjs` reads the live build's files for it.
 */
export function CheckData({ onLoaded }: { onLoaded(): void }) {
  const { t, language } = useI18n();
  const words = WORDS[language];
  const today = useToday();
  const toast = useToast();
  const [asking, setAsking] = useState(false);

  const load = async () => {
    try {
      const result = await importBackup(JSON.stringify(checkFile(today)));
      toast({ message: result.ok ? words.loaded : words.failed });
      if (result.ok) {
        forgetDrafts();
        onLoaded();
      }
    } catch {
      // One transaction: a throw means nothing was replaced.
      toast({ message: words.failed });
    } finally {
      setAsking(false);
    }
  };

  return (
    <>
      <Row
        title={words.title}
        subtitle={words.hint}
        trailing={<ChevronRightIcon size={18} />}
        onClick={() => setAsking(true)}
      />
      <Sheet
        open={asking}
        title={words.confirmTitle}
        onClose={() => setAsking(false)}
        footer={
          <>
            <Button variant="destructive" block onClick={() => void load()}>
              {t('backup.confirmAction')}
            </Button>
            <Button variant="quiet" block onClick={() => setAsking(false)}>
              {t('common.cancel')}
            </Button>
          </>
        }
      >
        <p className="backup__confirmBody">{words.confirmBody}</p>
      </Sheet>
    </>
  );
}

/**
 * The same data in one tap, on the first page of the introduction — **on the
 * private page alone** (D258): whoever opens it wants to see the app, and an
 * empty one shows neither a colour on the body nor a day in Food. No question
 * is asked, because a device before its introduction holds nothing to lose.
 */
export function CheckStart({ onLoaded }: { onLoaded(): void }) {
  const { language } = useI18n();
  const words = WORDS[language];
  const today = useToday();
  const [state, setState] = useState<'waiting' | 'loading' | 'failed'>('waiting');

  const load = async () => {
    if (state === 'loading') return;
    setState('loading');
    try {
      const result = await importBackup(JSON.stringify(checkFile(today)));
      if (result.ok) return onLoaded();
    } catch {
      // One transaction: a throw means nothing was stored.
    }
    setState('failed');
  };

  return (
    <button type="button" className="onboarding__aside" aria-busy={state === 'loading' || undefined} onClick={() => void load()}>
      <span role="status">{state === 'failed' ? words.failed : words.start}</span>
    </button>
  );
}
