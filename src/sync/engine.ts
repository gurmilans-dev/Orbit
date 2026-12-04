import { liveQuery } from 'dexie';
import {
  bootstrapSchema,
  syncProtocol,
  changesSchema,
  collections,
  conflictListSchema,
  emptySnapshot,
  parseRecord,
  pushResultSchema,
  rebase,
  type Account,
  type ChangeGroup,
  type Collection,
  type DomainRecord,
  type PushGroup,
  type PushResult,
  type Snapshot,
  type SyncConflict,
  type VersionedRecord,
} from '../../shared/contracts';
import { validateGraph } from '../../shared/graph';
import { same } from '../../shared/equality';
import type { OrbitDatabase } from '../db/db';
import type { OutboxEntry } from '../db/sync-metadata';
import { ApiClient, ApiError } from './api';

export type SyncState =
  | 'local'
  | 'syncing'
  | 'synced'
  | 'offline'
  | 'signIn'
  | 'conflicts'
  | 'verification'
  | 'updateRequired'
  | 'limited'
  | 'error';
const address = (r: { collection: string; key: string }) =>
  `${r.collection}/${r.key}`;
const valueObject = (input: DomainRecord) => ({ ...input });
const limitCodes = new Set([
  'account_data_limit',
  'account_history_limit',
  'account_conflict_limit',
  'sync_group_limit',
  'payload_too_large',
]);
export class SyncEngine {
  private controller = new AbortController();
  api = new ApiClient(this.controller.signal);
  private stopped = false;
  private running: Promise<void> | undefined;
  private rerun = false;
  private listeners = new Set<() => void>();
  state: SyncState = 'local';
  constructor(
    readonly database: OrbitDatabase,
    readonly account: Account,
  ) {}
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };
  getSnapshot = () => this.state;
  private status(value: SyncState) {
    if (this.stopped) return;
    this.state = value;
    this.listeners.forEach((listener) => listener());
  }
  start() {
    this.stopped = false;
    if (this.controller.signal.aborted) {
      this.controller = new AbortController();
      this.api = new ApiClient(this.controller.signal);
      this.running = undefined;
    }
    const trigger = () => {
      if (document.visibilityState !== 'hidden') {
        if (this.running) this.rerun = true;
        else void this.sync();
      }
    };
    const subscription = liveQuery(() =>
      this.database.syncOutbox.count(),
    ).subscribe({ next: trigger, error: () => this.status('error') });
    const interval = window.setInterval(trigger, 10000);
    window.addEventListener('online', trigger);
    window.addEventListener('offline', trigger);
    document.addEventListener('visibilitychange', trigger);
    trigger();
    return () => {
      this.stopped = true;
      this.controller.abort();
      subscription.unsubscribe();
      clearInterval(interval);
      window.removeEventListener('online', trigger);
      window.removeEventListener('offline', trigger);
      document.removeEventListener('visibilitychange', trigger);
    };
  }
  private assertActive() {
    if (this.stopped) throw new DOMException('Account changed', 'AbortError');
  }
  async sync(): Promise<void> {
    if (this.stopped) return;
    if (this.running) return this.running;
    this.running = (async () => {
      const action = async () => {
        this.assertActive();
        if (!navigator.onLine) {
          this.status('offline');
          return;
        }
        this.status('syncing');
        try {
          const session = await this.api.session();
          this.assertActive();
          if (!session.account || session.account.id !== this.account.id) {
            this.status('signIn');
            return;
          }
          if (!session.account.verified) {
            this.status('verification');
            return;
          }
          const existingCursor = await this.database.syncMeta.get('cursor');
          if (
            !existingCursor ||
            !(await this.database.syncMeta.get('locationProtocol'))
          ) {
            const initial = bootstrapSchema.parse(
              await this.api.request(
                `sync/bootstrap?accountId=${this.account.id}`,
              ),
            );
            this.assertActive();
            if (initial.accountId !== this.account.id)
              throw new Error('Account mismatch');
            await this.accept(
              {
                cursor: initial.cursor,
                operationId: crypto.randomUUID(),
                records: initial.records,
              },
              !existingCursor,
            );
            // With a legacy cursor, replay missed groups (including conflict resolutions).
            await this.database.syncMeta.put({
              key: 'locationProtocol',
              value: '2',
            });
          }
          await this.pull();
          const blocked = new Set<string>();
          let limited = false;
          for (const scheduled of await this.database.syncOutbox
            .orderBy('sequence')
            .toArray()) {
            this.assertActive();
            // Earlier acknowledgements may have rebased this group since the queue snapshot.
            const entry = await this.database.syncOutbox.get(
              scheduled.sequence!,
            );
            if (!entry) continue;
            const dependencies = entry.group.mutations.flatMap((m) => [
              m.key,
              ...referencedIds(m.before),
              ...referencedIds(m.after),
            ]);
            if (
              entry.conflictId ||
              dependencies.some((key) => blocked.has(key))
            ) {
              entry.group.mutations.forEach((m) => blocked.add(m.key));
              continue;
            }
            const request =
              entry.request ??
              JSON.stringify({
                accountId: this.account.id,
                timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
                group: entry.group,
              });
            // Persist exactly the bytes being sent. A retry after a crash uses the same operation and body.
            await this.database.syncOutbox.update(entry.sequence!, { request });
            let result: PushResult;
            try {
              result = pushResultSchema.parse(
                await this.api.raw('sync/push', request),
              );
            } catch (error) {
              if (!(error instanceof ApiError) || !limitCodes.has(error.code))
                throw error;
              this.assertActive();
              limited = true;
              entry.group.mutations.forEach((m) => blocked.add(m.key));
              // Account history cannot be freed by another domain edit. Other limits may
              // still permit unrelated edits/deletions and resolution of existing conflicts.
              if (error.code === 'account_history_limit') break;
              continue;
            }
            this.assertActive();
            if (result.status === 'conflict') {
              await this.database.transaction(
                'rw',
                [this.database.syncOutbox, this.database.syncConflicts],
                async () => {
                  await this.database.syncConflicts.put(result.conflict);
                  await this.database.syncOutbox.update(entry.sequence!, {
                    conflictId: result.conflict.id,
                  });
                },
              );
              entry.group.mutations.forEach((m) => blocked.add(m.key));
            } else await this.acknowledge(entry, result.change);
          }
          await this.pull();
          await this.refreshConflicts();
          const conflicts = await this.database.syncConflicts.count();
          this.status(
            limited
              ? 'limited'
              : conflicts
                ? 'conflicts'
                : (await this.database.syncOutbox.count())
                  ? 'local'
                  : 'synced',
          );
        } catch (error) {
          if (this.stopped) return;
          if (
            error instanceof ApiError &&
            ['sign_in_required', 'account_changed', 'csrf_failed'].includes(
              error.code,
            )
          )
            this.status('signIn');
          else if (
            error instanceof ApiError &&
            error.code === 'verification_required'
          )
            this.status('verification');
          else if (
            error instanceof ApiError &&
            error.code === 'sync_update_required'
          )
            this.status('updateRequired');
          else if (error instanceof ApiError && limitCodes.has(error.code))
            this.status('limited');
          else this.status(navigator.onLine ? 'error' : 'offline');
        }
      };
      if (navigator.locks)
        await navigator.locks.request(
          `orbit-sync-${this.account.id}`,
          { signal: this.controller.signal },
          action,
        );
      else await action();
    })()
      .catch(() => {
        if (!this.stopped) this.status('error');
      })
      .finally(() => {
        this.running = undefined;
        if (this.rerun && this.state === 'local' && !this.stopped) {
          this.rerun = false;
          queueMicrotask(() => {
            void this.sync();
          });
        } else this.rerun = false;
      });
    return this.running;
  }
  private async pull() {
    let more = true;
    while (more) {
      const cursor = (await this.database.syncMeta.get('cursor'))?.value ?? '0';
      const result = changesSchema.parse(
        await this.api.request(
          `sync/changes?accountId=${this.account.id}&cursor=${cursor}`,
        ),
      );
      this.assertActive();
      if (result.accountId !== this.account.id)
        throw new Error('Account mismatch');
      for (const group of result.groups) await this.accept(group, true);
      more = result.hasMore;
    }
  }
  private async accept(change: ChangeGroup, advanceCursor: boolean) {
    this.assertActive();
    await this.database.transaction('rw', this.database.tables, async () => {
      this.assertActive();
      await this.storeVersions(change.records);
      const resolved = change.resolves
        ? await this.database.syncOutbox
            .where('group.operationId')
            .equals(change.resolves.operationId)
            .first()
        : undefined;
      if (resolved) await this.acknowledge(resolved, change);
      else await this.materialize();
      if (change.resolves)
        await this.database.syncConflicts.delete(change.resolves.conflictId);
      if (advanceCursor)
        await this.database.syncMeta.put({
          key: 'cursor',
          value: change.cursor,
        });
    });
  }
  private async storeVersions(records: VersionedRecord[]) {
    for (const record of records) {
      if (record.value)
        parseRecord(record.collection, record.key, record.value);
      const old = await this.database.syncVersions.get(address(record));
      if (!old || BigInt(record.revision) >= BigInt(old.revision))
        await this.database.syncVersions.put({
          ...record,
          address: address(record),
        });
    }
  }
  private async acknowledge(entry: OutboxEntry, change: ChangeGroup) {
    await this.database.transaction('rw', this.database.tables, async () => {
      this.assertActive();
      await this.storeVersions(change.records);
      await this.database.syncOutbox.delete(entry.sequence!);
      if (entry.conflictId)
        await this.database.syncConflicts.delete(entry.conflictId);
      for (const queued of await this.database.syncOutbox
        .orderBy('sequence')
        .toArray()) {
        if (queued.request || queued.conflictId) continue;
        for (const mutation of queued.group.mutations) {
          const server = change.records.find(
            (r) => address(r) === address(mutation),
          );
          // A tombstone cannot turn a queued edit into an automatic recreation.
          if (!server || (!server.value && mutation.after)) continue;
          mutation.after = rebase(
            mutation.before,
            mutation.after,
            server.value,
          );
          mutation.before = server.value;
          mutation.baseRevision = server.revision;
        }
        await this.database.syncOutbox.put(queued);
      }
      await this.materialize();
    });
  }
  private async materialize() {
    const byKey = new Map(
      (await this.database.syncVersions.toArray())
        .filter((r) => r.value)
        .map((r) => [r.address, r]),
    );
    for (const queued of await this.database.syncOutbox
      .orderBy('sequence')
      .toArray())
      for (const m of queued.group.mutations) {
        const value = rebase(
          m.before,
          m.after,
          byKey.get(address(m))?.value ?? null,
        );
        if (value)
          byKey.set(address(m), {
            collection: m.collection,
            key: m.key,
            revision: m.baseRevision,
            value,
            address: address(m),
          });
        else byKey.delete(address(m));
      }
    const data: Record<Collection, DomainRecord[]> = emptySnapshot();
    for (const r of byKey.values())
      if (r.value)
        data[r.collection].push(parseRecord(r.collection, r.key, r.value));
    // A conflicting relationship must not partially replace a valid local graph.
    // Versions and local candidates remain durable until the user resolves the conflicting group.
    try {
      validateGraph(data);
    } catch {
      return;
    }
    for (const name of collections) {
      await this.database.table(name).clear();
      await this.database.table(name).bulkPut(data[name]);
    }
  }
  async resolve(conflict: SyncConflict, choice: 'device' | 'synced') {
    await this.sync();
    if (
      !navigator.onLine ||
      ['signIn', 'offline', 'verification', 'error', 'updateRequired'].includes(
        this.state,
      )
    )
      throw new Error('Synchronization is unavailable');
    const saved = await this.database.syncConflicts.get(conflict.id);
    if (!saved) return;
    const resolutionRequest =
      saved?.resolutionRequest ??
      JSON.stringify({
        accountId: this.account.id,
        conflictId: conflict.id,
        operationId: crypto.randomUUID(),
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        expected: conflict.current,
        reviewedProtocol: syncProtocol,
        choice,
      });
    await this.database.syncConflicts.put({ ...conflict, resolutionRequest });
    const result = pushResultSchema.parse(
      await this.api.raw('sync/resolve', resolutionRequest),
    );
    this.assertActive();
    if (result.status === 'conflict') {
      await this.database.syncConflicts.put(result.conflict);
      throw new Error(
        'The synced version changed or its relationships need review. Compare again.',
      );
    }
    const entry = await this.database.syncOutbox
      .where('conflictId')
      .equals(conflict.id)
      .first();
    if (entry) await this.acknowledge(entry, result.change);
    else await this.accept(result.change, false);
    await this.database.syncConflicts.delete(conflict.id);
    await this.sync();
  }
  async prepareReplacement(): Promise<string> {
    await this.sync();
    this.assertActive();
    if (this.state !== 'synced' || !navigator.onLine)
      throw new Error(
        'Finish synchronization and resolve conflicts before replacing account data.',
      );
    return (await this.database.syncMeta.get('cursor'))?.value ?? '0';
  }
  async replace(data: Snapshot, expectedCursor?: string) {
    const cursor = await this.prepareReplacement();
    if (expectedCursor !== undefined && expectedCursor !== cursor)
      throw new ApiError('workspace_changed', 409);
    const result = pushResultSchema.parse(
      await this.api.request('sync/replace', {
        accountId: this.account.id,
        expectedCursor: expectedCursor ?? cursor,
        operationId: crypto.randomUUID(),
        data,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      }),
    );
    this.assertActive();
    if (result.status !== 'applied')
      throw new Error('Account replacement failed');
    await this.accept(result.change, false);
    await this.sync();
  }
  async importGuest(data: Snapshot, migrationId: string) {
    validateGraph(data);
    await this.database.transaction('rw', this.database.tables, async () => {
      if (await this.database.syncMeta.get(`migration/${migrationId}`)) return;
      const mutations: PushGroup['mutations'] = [];
      for (const c of collections)
        for (const record of data[c]) {
          const key = 'id' in record ? record.id : record.date;
          const local = (await this.database.table(c).get(key)) as unknown;
          if (same(local, record)) continue;
          // Copy has base revision zero: existing IDs are compared and become explicit conflicts.
          mutations.push({
            collection: c,
            key,
            baseRevision: '0',
            before: null,
            after: valueObject(record),
          });
        }
      if (mutations.length)
        await this.database.syncOutbox.add({
          group: { operationId: migrationId, intent: 'guest-copy', mutations },
        });
      await this.database.syncMeta.put({
        key: `migration/${migrationId}`,
        value: 'copied',
      });
      await this.materialize();
    });
    await this.sync();
  }
  async refreshConflicts() {
    const result = conflictListSchema.parse(
      await this.api.request(`sync/conflicts?accountId=${this.account.id}`),
    );
    this.assertActive();
    for (const c of result.conflicts) {
      const existing = await this.database.syncConflicts.get(c.id);
      await this.database.syncConflicts.put({
        ...c,
        ...(existing?.resolutionRequest
          ? { resolutionRequest: existing.resolutionRequest }
          : {}),
      });
    }
  }
}
function referencedIds(value: Record<string, unknown> | null): string[] {
  if (!value) return [];
  return Object.entries(value).flatMap(([key, v]) =>
    key === 'id'
      ? []
      : key.endsWith('Id') && typeof v === 'string'
        ? [v]
        : key === 'taskIds' && Array.isArray(v)
          ? v.filter((id): id is string => typeof id === 'string')
          : key === 'condition' && typeof v === 'object' && v
            ? referencedIds(v as Record<string, unknown>)
            : [],
  );
}
