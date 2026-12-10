import { useState } from 'react';
import { useToday } from '../../app/useToday';
import { Button, Row, Sheet } from '../../components';
import { useToast } from '../../components/Toast';
import { ChevronRightIcon } from '../../components/Icons';
import { forgetDrafts } from '../../components/sheetDraft';
import { checkProfileFile } from '../../core/backup/checkProfile';
import { useT } from '../../i18n/I18nProvider';
import { importBackup } from '../../storage/services/backupService';
import './backup.css';

/**
 * «Prüfdaten laden» — **in a preview build only** (WP4 block 2b).
 *
 * The check profile (`core/backup/checkProfile.ts`) is one device, written
 * down, that shows everything the rule derives: the five states, the
 * fading, «uneinheitlich», a streak with a break. The owner loads it on his
 * iPhone to see the colours on the body without training for eight weeks
 * first.
 *
 * It goes the way a backup goes and no other: the profile is made for
 * today, handed to `importBackup` as the file «Backup importieren» takes,
 * and replaces everything in one transaction — after the same question a
 * backup asks. Nothing of it is derived here, and nothing is written that
 * a backup could not have written.
 *
 * The live app has no such row and never will: `SettingsScreen` shows it
 * only where the build says it is the preview (`app/preview.ts`), which
 * `scripts/verify/muscles.mjs` holds on the live build.
 */
export function CheckData({ onLoaded }: { onLoaded(): void }) {
  const t = useT();
  const today = useToday();
  const toast = useToast();
  const [asking, setAsking] = useState(false);

  const load = async () => {
    try {
      const result = await importBackup(JSON.stringify(checkProfileFile(today)));
      toast({ message: t(result.ok ? 'checkData.loaded' : 'checkData.failed') });
      if (result.ok) {
        forgetDrafts();
        onLoaded();
      }
    } catch {
      // One transaction: a throw means nothing was replaced.
      toast({ message: t('checkData.failed') });
    } finally {
      setAsking(false);
    }
  };

  return (
    <>
      <Row
        title={t('checkData.title')}
        subtitle={t('checkData.hint')}
        trailing={<ChevronRightIcon size={18} />}
        onClick={() => setAsking(true)}
      />
      <Sheet
        open={asking}
        title={t('checkData.confirmTitle')}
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
        <p className="backup__confirmBody">{t('checkData.confirmBody')}</p>
      </Sheet>
    </>
  );
}
