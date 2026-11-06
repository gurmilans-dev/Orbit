import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { db as guestDatabase, type OrbitDatabase } from '../../db/db';
import { storageErrorMessage } from '../../db/storage-errors';
import { StorageContext, type StorageState } from './storage-context';

export function StorageProvider({
  children,
  database: db = guestDatabase,
}: {
  children: ReactNode;
  database?: OrbitDatabase;
}) {
  const [state, setState] = useState<StorageState>({ status: 'opening' });
  const mounted = useRef(false);
  const generation = useRef(0);
  const invalidate = useCallback(() => {
    generation.current += 1;
  }, []);
  const open = useCallback(() => {
    const requestGeneration = ++generation.current;
    return Promise.resolve()
      .then(() => db.open())
      .then(
        () => {
          if (mounted.current && generation.current === requestGeneration)
            setState({ status: 'ready' });
        },
        (error: unknown) => {
          if (mounted.current && generation.current === requestGeneration)
            setState({
              status: 'error',
              message: storageErrorMessage(error),
            });
        },
      );
  }, [db]);

  useEffect(() => {
    mounted.current = true;
    const blocked = () =>
      setState({
        status: 'blocked',
        message:
          'Another Orbit tab is holding local storage open. Close that tab to continue.',
      });
    const changed = () => {
      db.close();
      setState({
        status: 'error',
        message:
          'Local storage changed in another tab. Reload this page to reconnect safely.',
      });
    };
    db.on('blocked', blocked);
    db.on('versionchange', changed);
    void open();
    return () => {
      mounted.current = false;
      invalidate();
      db.on('blocked').unsubscribe(blocked);
      db.on('versionchange').unsubscribe(changed);
      if (db.accountId) db.close();
    };
  }, [open, db, invalidate]);

  const retry = () => {
    setState({ status: 'opening' });
    void open();
  };
  return (
    <StorageContext value={{ state, retry, database: db }}>
      {children}
    </StorageContext>
  );
}
