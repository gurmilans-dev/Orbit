import { bindAccount } from '../../notifications/device-db';
import { disableNotifications } from '../../notifications/client';
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  accountSchema,
  sessionSchema,
  type Account,
} from '../../../shared/contracts';
import { db, OrbitDatabase } from '../../db/db';
import { StorageProvider } from '../../app/providers/StorageProvider';
import { SyncEngine } from '../../sync/engine';
import { ApiClient, ApiError } from '../../sync/api';
import { AccountContext } from './account-context';

const activeKey = 'orbit.active-account';
const logoutKey = 'orbit.pending-logout';
function cached(): Account | null {
  try {
    const value: unknown = JSON.parse(
      localStorage.getItem(activeKey) ?? 'null',
    );
    const result = accountSchema.safeParse(value);
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}
function remember(account: Account | null) {
  // Failure to save identity prevents persistent access; account data is never deleted.
  if (account) localStorage.setItem(activeKey, JSON.stringify(account));
  else localStorage.removeItem(activeKey);
}
export function AccountProvider({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<Account | null>(cached);
  const [api] = useState(() => new ApiClient());
  const accountId = account?.id;
  const database = useMemo(
    () =>
      accountId
        ? new OrbitDatabase(`orbit-account-${accountId}`, accountId)
        : db,
    [accountId],
  );
  const engine = useMemo(
    () => (account ? new SyncEngine(database, account) : null),
    [database, account],
  );
  const choose = useCallback(async (next: Account | null) => {
    await bindAccount(next?.id ?? null);
    remember(next);
    setAccount(next);
  }, []);
  const initializeNotifications = useCallback(async () => {
    const initialize = async () => {
      // A cached workspace may predate notification support. A stale tab must
      // never restore a binding after another tab has changed the account.
      if ((cached()?.id ?? null) === (accountId ?? null))
        await bindAccount(accountId ?? null);
    };
    // Called only after workspace storage is ready, including successful retries.
    if (navigator.locks)
      await navigator.locks.request('orbit-account-change', initialize);
    else await initialize();
  }, [accountId]);
  const prepare = useCallback(async () => {
    const session = await api.session();
    if (localStorage.getItem(logoutKey)) {
      await api.request('auth/logout', {});
      localStorage.removeItem(logoutKey);
      return api.session();
    }
    return session;
  }, [api]);
  const refresh = useCallback(async () => {
    const current = await prepare();
    if (account && current.account?.id === account.id) {
      if (
        current.account.verified !== account.verified ||
        current.account.email !== account.email
      )
        await choose(current.account);
    }
    // An expired/mismatched cookie never opens another account or erases cached work.
  }, [account, prepare, choose]);
  useEffect(() => {
    const stop = engine?.start();
    return () => {
      stop?.();
    };
  }, [engine]);
  useEffect(() => {
    const changed = (event: StorageEvent) => {
      if (event.key === activeKey) setAccount(cached());
    };
    window.addEventListener('storage', changed);
    return () => window.removeEventListener('storage', changed);
  }, []);
  useEffect(() => {
    // Revocation queued by an offline sign-out runs before a future login.
    const revoke = () => {
      if (localStorage.getItem(logoutKey) && navigator.onLine) {
        const action = async () => {
          if (localStorage.getItem(logoutKey)) await prepare();
        };
        void (
          navigator.locks
            ? navigator.locks.request('orbit-account-change', action)
            : action()
        ).catch(() => {});
      }
    };
    window.addEventListener('online', revoke);
    revoke();
    return () => window.removeEventListener('online', revoke);
  }, [prepare]);
  async function signIn(email: string, password: string) {
    if (!navigator.onLine) throw new ApiError('connection_required', 0);
    const action = async () => {
      try {
        await disableNotifications();
      } catch {
        /* Rebinding disables the previous installation before opening another workspace. */
      }
      await prepare();
      const session = sessionSchema.parse(
        await api.request('auth/login', { email, password }),
      );
      if (!session.account) throw new ApiError('sign_in_required', 401);
      await api.session();
      await choose(session.account);
    };
    if (navigator.locks)
      await navigator.locks.request('orbit-account-change', action);
    else await action();
  }
  async function signOut() {
    const action = async () => {
      localStorage.setItem(logoutKey, account?.id ?? 'logout');
      try {
        await disableNotifications();
      } catch {
        /* The local binding below still blocks the previous account. */
      }
      await choose(null);
      if (navigator.onLine) {
        try {
          await prepare();
        } catch {
          /* Durable revocation marker is retried on reconnect. */
        }
      }
    };
    if (navigator.locks)
      await navigator.locks.request('orbit-account-change', action);
    else await action();
  }
  return (
    <AccountContext
      value={{
        account,
        api,
        engine,
        signIn,
        signOut,
        refresh,
        initializeNotifications,
      }}
    >
      <StorageProvider key={account?.id ?? 'guest'} database={database}>
        {children}
      </StorageProvider>
    </AccountContext>
  );
}
