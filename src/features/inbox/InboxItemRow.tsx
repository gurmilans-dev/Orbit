import { useState } from 'react';
import { Archive, ArchiveRestore, ListPlus, Trash2 } from 'lucide-react';
import type { InboxItem } from '../../types/domain';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { useDatabase } from '../../app/providers/storage-context';
import { deleteInboxItem, setInboxArchived } from '../../db/repositories/inbox';
import { useAction } from '../../lib/use-action';
import { inboxExcerpt } from './inbox-rules';
import { dateLocale } from '../../i18n/active';
import { useMessages } from '../../i18n/language-context';
import { inboxMessages } from './inbox-messages';

export function InboxItemRow({
  item,
  onConvert,
  onFeedback,
}: {
  item: InboxItem;
  onConvert: () => void;
  onFeedback: (message: string) => void;
}) {
  const db = useDatabase();
  const [deleting, setDeleting] = useState(false);
  const action = useAction();
  const t = useMessages(inboxMessages);
  return (
    <li className="inbox-item" aria-busy={action.pending}>
      <p className="inbox-content">{item.content}</p>
      <time className="field-help" dateTime={item.createdAt}>
        {new Intl.DateTimeFormat(dateLocale(), {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }).format(new Date(item.createdAt))}
      </time>
      <div className="inbox-item-actions">
        {item.status === 'unprocessed' && (
          <>
            <Button
              icon={ListPlus}
              disabled={action.pending}
              onClick={onConvert}
            >
              {t.convert}
            </Button>
            <Button
              variant="ghost"
              icon={Archive}
              disabled={action.pending}
              onClick={() => {
                void action
                  .run(() => setInboxArchived(db, item.id, true))
                  .then((success) => {
                    if (success) onFeedback(t.archived);
                  });
              }}
            >
              {t.archive}
            </Button>
          </>
        )}
        {item.status === 'archived' && (
          <Button
            icon={ArchiveRestore}
            disabled={action.pending}
            onClick={() => {
              void action
                .run(() => setInboxArchived(db, item.id, false))
                .then((success) => {
                  if (success) onFeedback(t.restored);
                });
            }}
          >
            {t.restore}
          </Button>
        )}
        <Button
          variant="ghost"
          icon={Trash2}
          className="error-text"
          disabled={action.pending}
          onClick={() => setDeleting(true)}
        >
          {t.delete}
        </Button>
      </div>
      {action.error && (
        <p className="form-error" role="alert">
          {action.error}
        </p>
      )}
      {deleting && (
        <ConfirmDialog
          title={t.deleteTitle}
          description={t.deleteDescription(inboxExcerpt(item.content))}
          confirmLabel={t.deleteConfirm}
          onClose={() => setDeleting(false)}
          onConfirm={async () => {
            await deleteInboxItem(db, item.id);
            onFeedback(t.deleted);
          }}
        />
      )}
    </li>
  );
}
