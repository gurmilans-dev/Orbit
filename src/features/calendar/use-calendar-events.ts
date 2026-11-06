import { useCallback } from 'react';
import { useDatabase } from '../../app/providers/storage-context';
import { readCalendarEvents } from '../../db/repositories/calendar-events';
import { useDatabaseQuery } from '../../lib/use-database-query';

export function useCalendarEvents(start: string, end: string) {
  const db = useDatabase();
  const query = useCallback(
    () => readCalendarEvents(db, start, end),
    [db, start, end],
  );
  return useDatabaseQuery(query);
}
