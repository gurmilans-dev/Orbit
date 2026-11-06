import { createContext, useContext } from 'react';
import { db, type OrbitDatabase } from '../../db/db';

export type StorageState =
  | { status: 'opening' }
  | { status: 'ready' }
  | { status: 'blocked' | 'error'; message: string };
export interface StorageContextValue {
  database?: OrbitDatabase;
  state: StorageState;
  retry: () => void;
}
export function useDatabase(): OrbitDatabase {
  return useContext(StorageContext)?.database ?? db;
}
export const StorageContext = createContext<StorageContextValue | undefined>(
  undefined,
);
export function useStorage(): StorageContextValue {
  const context = useContext(StorageContext);
  if (!context) throw new Error('StorageProvider is required');
  return context;
}
