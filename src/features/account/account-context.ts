import { createContext, useContext } from 'react';
import type { Account } from '../../../shared/contracts';
import type { ApiClient } from '../../sync/api';
import type { SyncEngine } from '../../sync/engine';

export interface AccountContextValue {
  account: Account | null;
  engine: SyncEngine | null;
  api: ApiClient;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
  initializeNotifications: () => Promise<void>;
}
export const AccountContext = createContext<AccountContextValue | null>(null);
export function useAccount() {
  return useContext(AccountContext);
}
