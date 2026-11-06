import { useId, useState } from 'react';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { useStorage } from '../../app/providers/storage-context';
import { useDatabase } from '../../app/providers/storage-context';
import { exportBackup, restoreBackup } from '../../db/backup';
import {
  BackupValidationError,
  MAX_BACKUP_BYTES,
  parseBackupText,
  type OrbitBackup,
} from '../../lib/backup-format';
import { localDay } from '../../lib/dates';
import { useAction } from '../../lib/use-action';
import { dateLocale } from '../../i18n/active';
import { useMessages } from '../../i18n/language-context';
import { settingsMessages } from './settings-messages';
import { useAccount } from '../account/account-context';
import { accountMessages } from '../account/account-messages';
import { ActionError } from '../../lib/action-errors';
import { ApiError } from '../../sync/api';

type Feedback = '' | 'prepared' | 'restored';

export function BackupControls() {
  const account = useAccount();
  const accountText = useMessages(accountMessages);
  const db = useDatabase();
  const id = useId();
  const { state } = useStorage();
  const action = useAction();
  const t = useMessages(settingsMessages).backup;
  const [feedback, setFeedback] = useState<Feedback>('');
  const [review, setReview] = useState<{
    backup: OrbitBackup;
    name: string;
    accountId: string | null;
    expectedCursor: string | undefined;
  } | null>(null);
  const disabled = state.status !== 'ready' || action.pending;
  async function download() {
    setFeedback('');
    await action.run(async () => {
      const text = await exportBackup(db);
      const url = URL.createObjectURL(
        new Blob([text], { type: 'application/json' }),
      );
      const link = document.createElement('a');
      link.href = url;
      link.download = `orbit-backup-${localDay()}.json`;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setFeedback('prepared');
    });
  }
  async function readFile(file: File) {
    setFeedback('');
    await action.run(async () => {
      setReview(null);
      if (file.size > MAX_BACKUP_BYTES)
        throw new BackupValidationError(
          'Backup files must be 20 MiB or smaller. No local data was changed.',
        );
      const backup = parseBackupText(await file.text());
      let expectedCursor: string | undefined;
      if (account?.account) {
        if (!account.engine) throw new ActionError(accountText.restoreBlocked);
        try {
          expectedCursor = await account.engine.prepareReplacement();
        } catch {
          throw new ActionError(accountText.restoreBlocked);
        }
      }
      setReview({
        backup,
        name: file.name,
        accountId: account?.account?.id ?? null,
        expectedCursor,
      });
    });
  }
  return (
    <section className="settings-section" aria-labelledby="backup-heading">
      <div className="section-intro">
        <h2 id="backup-heading">{t.heading}</h2>
        <p>{t.intro}</p>
      </div>
      <p className="storage-explanation">{t.explanation}</p>
      <div className="backup-actions">
        <Button
          disabled={disabled}
          onClick={() => {
            void download();
          }}
        >
          {t.export}
        </Button>
      </div>
      <div className="restore-file">
        <label htmlFor={id} className="field-label">
          {t.restoreLabel}
        </label>
        <input
          id={id}
          type="file"
          accept=".json,application/json"
          disabled={disabled}
          aria-describedby={`${id}-help`}
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = '';
            if (file) void readFile(file);
          }}
        />
        <p id={`${id}-help`} className="field-help">
          {t.restoreHelp}
        </p>
      </div>
      {action.pending && (
        <p role="status" className="form-feedback">
          {t.preparing}
        </p>
      )}
      {action.error && (
        <p role="alert" className="form-error">
          {action.error}
        </p>
      )}
      {feedback && (
        <p role="status" className="form-feedback">
          {feedback === 'prepared' ? t.prepared : t.restored}
        </p>
      )}
      {review && (
        <ConfirmDialog
          title={
            account?.account ? accountText.accountRestoreTitle : t.confirmTitle
          }
          description={
            account?.account
              ? accountText.accountRestoreHelp
              : t.confirmDescription
          }
          confirmLabel={
            account?.account ? accountText.accountRestore : t.confirm
          }
          onClose={() => setReview(null)}
          onConfirm={async () => {
            if ((account?.account?.id ?? null) !== review.accountId)
              throw new ActionError(accountText.error.account_changed);
            if (account?.account && account.engine) {
              try {
                await account.engine.replace(
                  review.backup.data,
                  review.expectedCursor,
                );
              } catch (error) {
                const errors: Record<string, string> = accountText.error;
                throw new ActionError(
                  error instanceof ApiError
                    ? (errors[error.code] ?? accountText.restoreBlocked)
                    : accountText.restoreBlocked,
                );
              }
            } else await restoreBackup(db, review.backup);
            setFeedback('restored');
          }}
        >
          <p className="backup-file-name">{review.name}</p>
          <p className="field-help">
            {t.exported}{' '}
            {new Intl.DateTimeFormat(dateLocale(), {
              dateStyle: 'medium',
              timeStyle: 'short',
            }).format(new Date(review.backup.exportedAt))}
          </p>
          <dl className="data-details">
            {Object.entries(review.backup.data).map(([name, records]) => (
              <div key={name}>
                <dt>
                  {Object.entries(t.collections).find(
                    ([key]) => key === name,
                  )?.[1] ?? name}
                </dt>
                <dd>{records.length}</dd>
              </div>
            ))}
          </dl>
        </ConfirmDialog>
      )}
    </section>
  );
}
