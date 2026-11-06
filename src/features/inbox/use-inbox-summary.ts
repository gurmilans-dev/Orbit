import { useCallback } from 'react';
import { useDatabase } from '../../app/providers/storage-context';
import { readInboxSummary } from '../../db/repositories/inbox';
import { useDatabaseQuery } from '../../lib/use-database-query';

export function useInboxSummary(previewLimit = 2) {
  const db = useDatabase();
  const query = useCallback(
    () => readInboxSummary(db, previewLimit),
    [db, previewLimit],
  );
  return useDatabaseQuery(query);
}
