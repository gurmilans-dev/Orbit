import { useCallback } from 'react';
import { useDatabase } from '../../app/providers/storage-context';
import {
  readDirectionData,
  readWorkData,
} from '../../db/repositories/direction';
import { useDatabaseQuery } from '../../lib/use-database-query';

export function useDirectionData() {
  const db = useDatabase();
  return useDatabaseQuery(useCallback(() => readDirectionData(db), [db]));
}
export function useWorkData() {
  const db = useDatabase();
  return useDatabaseQuery(useCallback(() => readWorkData(db), [db]));
}
