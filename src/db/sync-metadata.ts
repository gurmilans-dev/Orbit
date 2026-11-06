import type {
  PushGroup,
  SyncConflict,
  VersionedRecord,
} from '../../shared/contracts';
export interface OutboxEntry {
  sequence?: number;
  group: PushGroup;
  request?: string;
  conflictId?: string;
}
export interface ServerVersion extends VersionedRecord {
  address: string;
}
export interface SyncMeta {
  key: string;
  value: string;
}
export interface LocalConflict extends SyncConflict {
  localOnly?: boolean;
  resolutionRequest?: string;
}
