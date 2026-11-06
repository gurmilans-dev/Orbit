import { useSyncExternalStore } from 'react';
import type { SyncEngine, SyncState } from '../../sync/engine';
const noop = () => () => {};
const local = (): SyncState => 'local';
export function useSyncStatus(engine: SyncEngine | null | undefined) {
  return useSyncExternalStore(
    engine?.subscribe ?? noop,
    engine?.getSnapshot ?? local,
    local,
  );
}
