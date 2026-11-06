import { liveQuery } from 'dexie';
import { useCallback, useEffect, useState } from 'react';

type QueryResult<T> =
  | { status: 'loading' }
  | { status: 'ready'; data: T }
  | { status: 'error'; error: unknown };

/** Consume existing Dexie observables without polling or copying persisted data. */
export function useDatabaseQuery<T>(query: () => Promise<T>) {
  const [result, setResult] = useState<{
    query: (() => Promise<T>) | null;
    value: QueryResult<T>;
  }>({ query: null, value: { status: 'loading' } });
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const subscription = liveQuery(query).subscribe({
      next: (data) => setResult({ query, value: { status: 'ready', data } }),
      error: (error: unknown) =>
        setResult({ query, value: { status: 'error', error } }),
    });
    return () => subscription.unsubscribe();
  }, [query, revision]);
  const retry = useCallback(() => {
    setResult({ query: null, value: { status: 'loading' } });
    setRevision((value) => value + 1);
  }, []);
  const current: QueryResult<T> =
    result.query === query ? result.value : { status: 'loading' };
  return { ...current, retry };
}
