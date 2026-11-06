import { useCallback } from 'react';
import { useDatabase } from '../../app/providers/storage-context';
import { readHabitData } from '../../db/repositories/habits';
import { useDatabaseQuery } from '../../lib/use-database-query';

export function useHabitData() {
  const db = useDatabase();
  const query = useCallback(() => readHabitData(db), [db]);
  return useDatabaseQuery(query);
}
