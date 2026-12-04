import {
  CircleCheck,
  CloudOff,
  GitCompareArrows,
  HardDrive,
  KeyRound,
  RefreshCw,
  ShieldCheck,
  TriangleAlert,
} from 'lucide-react';
import { StatusBadge } from '../../components/ui/StatusBadge';
import type { SyncState } from '../../sync/engine';
import { useMessages } from '../../i18n/language-context';
import { accountMessages } from './account-messages';

const states = {
  local: { icon: HardDrive, tone: 'neutral' },
  syncing: { icon: RefreshCw, tone: 'info' },
  synced: { icon: CircleCheck, tone: 'success' },
  offline: { icon: CloudOff, tone: 'neutral' },
  signIn: { icon: KeyRound, tone: 'warning' },
  conflicts: { icon: GitCompareArrows, tone: 'warning' },
  verification: { icon: ShieldCheck, tone: 'warning' },
  error: { icon: TriangleAlert, tone: 'danger' },
  updateRequired: { icon: TriangleAlert, tone: 'warning' },
  limited: { icon: TriangleAlert, tone: 'warning' },
} as const;
export function SyncIndicator({ state }: { state: SyncState }) {
  const t = useMessages(accountMessages);
  return (
    <StatusBadge
      {...states[state]}
      plain
      className={state === 'syncing' ? 'is-syncing' : ''}
    >
      {t.status[state]}
    </StatusBadge>
  );
}
