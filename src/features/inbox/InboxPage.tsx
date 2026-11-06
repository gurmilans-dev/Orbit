import { matchesSearch } from '../../lib/collection-search';
import { useCallback, useState } from 'react';
import type { InboxItem } from '../../types/domain';
import { useStorage } from '../../app/providers/storage-context';
import { PageHeader } from '../../components/ui/PageHeader';
import { Button } from '../../components/ui/Button';
import { useDatabase } from '../../app/providers/storage-context';
import { convertInboxItem, listInboxItems } from '../../db/repositories/inbox';
import { useDatabaseQuery } from '../../lib/use-database-query';
import { actionErrorMessage } from '../../lib/action-errors';
import { useLocalDay } from '../../lib/use-local-day';
import { TaskEditor } from '../tasks/TaskEditor';
import { InboxItemRow } from './InboxItemRow';
import { QuickCapture } from './QuickCapture';
import { inboxTaskDraft } from './inbox-rules';
import { useMessages } from '../../i18n/language-context';
import { inboxMessages } from './inbox-messages';
import {
  CollectionSearch,
  SearchEmpty,
} from '../../components/ui/CollectionSearch';

export function InboxPage() {
  const { state } = useStorage();
  const t = useMessages(inboxMessages);
  return (
    <>
      <PageHeader title={t.title} description={t.description} />
      {state.status === 'ready' ? (
        <InboxContent />
      ) : (
        <p>{state.status === 'opening' ? t.opening : t.reconnect}</p>
      )}
    </>
  );
}

function InboxContent() {
  const db = useDatabase();
  const t = useMessages(inboxMessages);
  const [view, setView] = useState<InboxItem['status']>('unprocessed');
  const [converting, setConverting] = useState<InboxItem | null>(null);
  const [feedback, setFeedback] = useState('');
  const [search, setSearch] = useState('');
  const today = useLocalDay();
  const query = useCallback(() => listInboxItems(db), [db]);
  const result = useDatabaseQuery(query);
  const items =
    result.status === 'ready'
      ? result.data.filter(
          (item) => item.status === view && matchesSearch(search, item.content),
        )
      : [];
  return (
    <>
      <div className="inbox-workspace">
        <aside className="inbox-compose">
          <QuickCapture />
        </aside>
        <div className="inbox-collection">
          <CollectionSearch value={search} onChange={setSearch} />
          <div className="view-controls" role="group" aria-label={t.view}>
            {(['unprocessed', 'archived', 'processed'] as const).map(
              (status) => (
                <Button
                  key={status}
                  variant="ghost"
                  aria-pressed={view === status}
                  onClick={() => setView(status)}
                >
                  {t.views[status]}
                </Button>
              ),
            )}
          </div>
          {feedback && (
            <p role="status" className="form-feedback">
              {feedback}
            </p>
          )}
          {result.status === 'loading' && <p role="status">{t.loading}</p>}
          {result.status === 'error' && (
            <div role="alert">
              <p>{actionErrorMessage(result.error)}</p>
              <Button onClick={result.retry}>{t.tryLoadingAgain}</Button>
            </div>
          )}
          {result.status === 'ready' &&
            (items.length ? (
              <ul className="inbox-list">
                {items.map((item) => (
                  <InboxItemRow
                    key={item.id}
                    item={item}
                    onConvert={() => setConverting(item)}
                    onFeedback={setFeedback}
                  />
                ))}
              </ul>
            ) : search ? (
              <SearchEmpty />
            ) : (
              <p className="compact-empty">
                {view === 'unprocessed'
                  ? t.emptyActive
                  : view === 'archived'
                    ? t.emptyArchived
                    : t.emptyProcessed}
              </p>
            ))}
        </div>
      </div>
      {converting && (
        <TaskEditor
          title={t.convert}
          initial={inboxTaskDraft(converting, today)}
          submitLabel={t.createTask}
          onClose={() => setConverting(null)}
          onSubmit={async (draft) => {
            await convertInboxItem(db, converting.id, draft);
            setFeedback(t.converted);
          }}
        />
      )}
    </>
  );
}
