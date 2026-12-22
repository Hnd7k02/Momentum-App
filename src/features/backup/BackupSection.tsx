import { useEffect, useRef, useState } from 'react';
import type { BackupSummary } from '../../core/backup/format';
import { Button, Card, Row, Section, Sheet } from '../../components';
import { ChevronRightIcon } from '../../components/Icons';
import { forgetDrafts } from '../../components/sheetDraft';
import { formatDayAndMonth } from '../../i18n/format';
import { useI18n, useT } from '../../i18n/I18nProvider';
import type { TranslationKey } from '../../i18n';
import { isPreviewBuild, PRIVATE_PAGE } from '../../app/preview';
import { useToday } from '../../app/useToday';
import {
  exportLegacyData,
  findLegacyData,
  legacyDatabaseName,
  type LegacyDataState,
} from '../../storage/legacyData';
import { toDateKey } from '../../core/dates';
import { exportBackupFile, importBackup, inspectBackup, recordBackup, type ExportedFile } from '../../storage/services/backupService';
import { backupCounts, backupRange } from './backupWords';
import './backup.css';

/**
 * Backup and restore, in the settings — something a user does twice a
 * year, not a part of the product they navigate to. Since block 5 its rows
 * are the group «Daten» (mockup 09): one row to export, one to import.
 *
 * The copy never mentions how any of it is stored. What the user needs to
 * know is that the file holds their Momentum data from this device, and that
 * restoring one replaces what is here.
 *
 * **A device that still holds the data of the app before WP4** gets one
 * more row: «Daten der früheren Version sichern» (D214). It writes the file
 * the earlier build would have written and changes nothing — the old data
 * stays where it is, and this app never reads the file back. On a device
 * without such data the row is not there at all.
 */

/** Said on the private page alone (`PRIVATE_PAGE`), so it is in no catalogue. */
const NO_FILES = {
  de: 'Diese Vorschau kann keine Dateien speichern',
  en: 'This preview cannot save files',
};

/** Hands a file to the browser's download. */
export function download(fileName: string, contents: string): void {
  const url = URL.createObjectURL(new Blob([contents], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Revoking immediately can cancel the download in some browsers.
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/**
 * Writes the backup as a file and records that it was (question 37, D246):
 * the record follows the hand-over, so a file that could not be made says
 * nothing. Whether the browser kept the file the app cannot know.
 */
export async function saveBackupFile(): Promise<ExportedFile> {
  const file = await exportBackupFile();
  download(file.fileName, file.contents);
  await recordBackup(file.exportedAt);
  return file;
}

export function BackupSection({
  lastBackupAt,
  onSaved,
  onRestored,
}: {
  /** When this data was last saved as a file; absent where it never was. */
  lastBackupAt?: string | undefined;
  /** A backup was written: the settings say so now. */
  onSaved(): void;
  onRestored(): void;
}) {
  const t = useT();
  const { language } = useI18n();
  const today = useToday();
  const fileInput = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);
  const [pending, setPending] = useState<{ text: string; summary: BackupSummary } | null>(null);

  // What stands here from the app before WP4: asked of the browser's list
  // of databases, so nothing is opened and nothing created to find out.
  const legacyName = legacyDatabaseName(isPreviewBuild());
  const [legacy, setLegacy] = useState<LegacyDataState>('unknown');
  useEffect(() => {
    let live = true;
    void findLegacyData(legacyName).then((state) => {
      if (live) setLegacy(state);
    });
    return () => {
      live = false;
    };
  }, [legacyName]);

  const exportNow = async () => {
    try {
      const file = await saveBackupFile();
      setStatus({
        tone: 'ok',
        text: t('backup.exported', backupCounts(t, file.summary)),
      });
      onSaved();
    } catch {
      setStatus({ tone: 'error', text: t('backup.failedRead') });
    }
  };

  const exportLegacy = async () => {
    try {
      const file = await exportLegacyData(legacyName);
      download(file.fileName, file.contents);
      setStatus({ tone: 'ok', text: t('legacy.exported') });
    } catch {
      setStatus({ tone: 'error', text: t('legacy.failed') });
    }
  };

  const problemKey = (problem: string): TranslationKey => {
    if (problem === 'notJson') return 'backup.failedRead';
    if (problem === 'notABackup') return 'backup.failedInvalid';
    if (problem === 'olderFormat') return 'backup.failedOlder';
    if (problem === 'newerFormat' || problem === 'newerSchema') return 'backup.failedNewer';
    return 'backup.failedBroken';
  };

  const choose = async (file: File | undefined) => {
    if (!file) return;
    setStatus(null);
    const text = await file.text().catch(() => null);
    if (text === null) {
      setStatus({ tone: 'error', text: t('backup.failedRead') });
      return;
    }
    // Checked in full before anything is replaced, so the confirmation the
    // user sees is about a file already known to be sound.
    const result = inspectBackup(text);
    if (!result.ok) {
      setStatus({ tone: 'error', text: t(problemKey(result.problem)) });
      return;
    }
    setPending({ text, summary: result.summary });
  };

  const replace = async () => {
    if (!pending) return;
    try {
      const result = await importBackup(pending.text);
      if (result.ok) {
        // What was typed for the data before is a draft of nothing now.
        forgetDrafts();
        setStatus({ tone: 'ok', text: t('backup.imported') });
        onRestored();
      } else {
        setStatus({ tone: 'error', text: t(problemKey(result.problem)) });
      }
    } catch {
      // The replace is one transaction, so a throw here means nothing was
      // changed. Without this the confirmation stayed on screen for good,
      // with no message and no way back.
      setStatus({ tone: 'error', text: t('backup.failedBroken') });
    } finally {
      setPending(null);
    }
  };

  return (
    <Section label={t('settings.data')}>
      <Card rows className="settings-card">
        {PRIVATE_PAGE ? (
          <Row title={t('backup.export')} subtitle={NO_FILES[language]} muted />
        ) : (
          <Row
            title={t('backup.export')}
            subtitle={
              lastBackupAt === undefined
                ? t('backup.neverSaved')
                : t('backup.lastSaved', { date: formatDayAndMonth(language, toDateKey(new Date(lastBackupAt)), today) })
            }
            trailing={<ChevronRightIcon size={18} />}
            onClick={() => void exportNow()}
          />
        )}
        <Row
          title={t('backup.import')}
          subtitle={t('backup.importHint')}
          trailing={<ChevronRightIcon size={18} />}
          onClick={() => fileInput.current?.click()}
        />
        {legacy === 'readable' ? (
          <Row
            title={t('legacy.export')}
            subtitle={t('legacy.exportHint')}
            trailing={<ChevronRightIcon size={18} />}
            onClick={() => void exportLegacy()}
          />
        ) : null}
        {legacy === 'unreadable' ? <p className="backup__explain">{t('legacy.unreadable')}</p> : null}
        {status ? (
          <p className={`backup__status backup__status--${status.tone}`} role="status">
            {status.text}
          </p>
        ) : null}
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          className="visually-hidden"
          onChange={(event) => {
            void choose(event.target.files?.[0]);
            event.target.value = '';
          }}
        />
      </Card>

      <Sheet
        open={pending !== null}
        title={t('backup.confirmTitle')}
        onClose={() => setPending(null)}
        footer={
          <>
            <Button variant="destructive" block onClick={() => void replace()}>
              {t('backup.confirmAction')}
            </Button>
            <Button variant="quiet" block onClick={() => setPending(null)}>
              {t('common.cancel')}
            </Button>
          </>
        }
      >
        <p className="backup__confirmBody">{t('backup.confirmBody')}</p>
        {pending ? (
          <div className="backup__confirmDetail">
            <p>
              {t('backup.confirmDetail', backupCounts(t, pending.summary))}
            </p>
            {pending.summary.firstDay && pending.summary.lastDay ? (
              <p className="backup__confirmRange">
                {backupRange(t, language, pending.summary.firstDay, pending.summary.lastDay, today)}
              </p>
            ) : null}
          </div>
        ) : null}
      </Sheet>
    </Section>
  );
}
