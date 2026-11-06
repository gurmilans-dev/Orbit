import { useAccount } from './account-context';
import { useMessages } from '../../i18n/language-context';
import { accountMessages } from './account-messages';
import { useSyncStatus } from './use-sync-status';
import { SyncIndicator } from './SyncIndicator';
export function SyncStatus() {
  const account = useAccount();
  const state = useSyncStatus(account?.engine);
  const t = useMessages(accountMessages);
  return (
    <a
      href="#/settings"
      className="sync-status"
      aria-label={`${t.details}: ${t.status[state]}`}
    >
      <SyncIndicator state={state} />
    </a>
  );
}
