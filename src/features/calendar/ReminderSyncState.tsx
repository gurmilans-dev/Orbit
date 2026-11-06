import { useCallback } from 'react';
import { useDatabase } from '../../app/providers/storage-context';
import { useDatabaseQuery } from '../../lib/use-database-query';
import { useMessages } from '../../i18n/language-context';
import { useAccount } from '../account/account-context';
import { appointmentMessages } from './appointment-messages';
import {
  CircleCheck,
  CloudOff,
  GitCompareArrows,
  LoaderCircle,
  TriangleAlert,
} from 'lucide-react';
import { StatusBadge } from '../../components/ui/StatusBadge';
export function ReminderSyncState({ eventId }: { eventId: string }) {
  const db = useDatabase();
  const account = useAccount()?.account;
  const t = useMessages(appointmentMessages);
  const result = useDatabaseQuery(
    useCallback(async () => {
      if (!db.accountId) return 'guest';
      const groups = await db.syncOutbox.toArray();
      const relevant = groups.filter((entry) =>
        entry.group.mutations.some(
          (mutation) =>
            mutation.collection === 'calendarEvents' &&
            mutation.key === eventId,
        ),
      );
      return relevant.some((entry) => entry.conflictId)
        ? 'conflict'
        : relevant.length
          ? 'pending'
          : 'synced';
    }, [db, eventId]),
  );
  const state = !account?.verified
    ? 'guest'
    : result.status === 'error'
      ? 'error'
      : result.status === 'loading'
        ? 'loading'
        : result.data;
  return (
    <p className="field-help" role="status">
      <StatusBadge
        plain
        icon={
          state === 'error'
            ? TriangleAlert
            : state === 'conflict'
              ? GitCompareArrows
              : state === 'synced'
                ? CircleCheck
                : state === 'loading'
                  ? LoaderCircle
                  : CloudOff
        }
        tone={
          state === 'error'
            ? 'danger'
            : state === 'conflict' || state === 'pending'
              ? 'warning'
              : state === 'synced'
                ? 'success'
                : 'neutral'
        }
      >
        {!account?.verified
          ? t.guest
          : result.status === 'error'
            ? t.loadError
            : result.status === 'loading'
              ? t.loading
              : t[result.data]}
      </StatusBadge>
    </p>
  );
}
