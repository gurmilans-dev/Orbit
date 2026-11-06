import Dexie from 'dexie';
import type { DBCoreTransaction } from 'dexie';
import {
  collections,
  collectionSchema,
  parseRecord,
  recordKey,
  type Mutation,
} from '../../shared/contracts';
import type { OutboxEntry, ServerVersion } from './sync-metadata';

const metadata = ['syncOutbox', 'syncVersions', 'syncMeta', 'syncConflicts'];
/** DBCore covers all mutations (including bulk/delete ranges) and shares the native IDB commit. */
export function installOutbox(database: Dexie): void {
  database.use({
    stack: 'dbcore',
    name: 'orbit-durable-outbox',
    level: 1,
    create(core) {
      const transactions = new WeakMap<
        DBCoreTransaction,
        { entry: OutboxEntry; tail: Promise<unknown> }
      >();
      return {
        ...core,
        transaction(stores, mode, options) {
          const capture =
            mode === 'readwrite' &&
            stores.some((s) => collections.some((c) => c === s)) &&
            !stores.some((s) => metadata.includes(s));
          const trans = core.transaction(
            capture ? [...new Set([...stores, ...metadata])] : stores,
            mode,
            options,
          );
          if (capture)
            transactions.set(trans, {
              entry: {
                group: { operationId: crypto.randomUUID(), mutations: [] },
              },
              tail: Dexie.Promise.resolve(),
            });
          return trans;
        },
        table(name) {
          const table = core.table(name);
          const collection = collectionSchema.safeParse(name);
          if (!collection.success) return table;
          return {
            ...table,
            mutate(request) {
              const state = transactions.get(request.trans);
              if (!state) return table.mutate(request);
              // Serialize middleware work inside a transaction, including Promise.all / bulk operations.
              const execute = async () => {
                const trans = request.trans;
                const keys: string[] =
                  request.type === 'deleteRange'
                    ? (
                        await table.query({
                          trans,
                          values: false,
                          query: {
                            index: table.schema.primaryKey,
                            range: request.range,
                          },
                        })
                      ).result.map((key: unknown) => String(key))
                    : request.type === 'delete'
                      ? request.keys.map((key: unknown) => String(key))
                      : request.values.map((value: unknown) =>
                          recordKey(
                            collection.data,
                            parseRecord(
                              collection.data,
                              String(
                                table.schema.primaryKey.extractKey?.(value),
                              ),
                              value,
                            ),
                          ),
                        );
                const previous: unknown[] = await table.getMany({
                  trans,
                  keys,
                });
                const result = await table.mutate(request);
                if (result.numFailures) {
                  trans.abort();
                  throw new Error(
                    'Local transaction failed; no changes committed',
                  );
                }
                const next: unknown[] = await table.getMany({ trans, keys });
                for (const [index, key] of keys.entries()) {
                  const before =
                    previous[index] === undefined
                      ? null
                      : {
                          ...parseRecord(collection.data, key, previous[index]),
                        };
                  const after =
                    next[index] === undefined
                      ? null
                      : { ...parseRecord(collection.data, key, next[index]) };
                  if (JSON.stringify(before) === JSON.stringify(after))
                    continue;
                  const address = `${name}/${key}`;
                  const version = (await core
                    .table('syncVersions')
                    .get({ trans, key: address })) as ServerVersion | undefined;
                  const existing = state.entry.group.mutations.find(
                    (m) => m.collection === name && m.key === key,
                  );
                  if (existing) existing.after = after;
                  else
                    state.entry.group.mutations.push({
                      collection: collection.data,
                      key,
                      baseRevision: version?.revision ?? '0',
                      before,
                      after,
                    } satisfies Mutation);
                }
                if (state.entry.group.mutations.length) {
                  const saved = await core.table('syncOutbox').mutate({
                    type: state.entry.sequence === undefined ? 'add' : 'put',
                    trans,
                    values: [state.entry],
                  });
                  if (saved.numFailures) {
                    trans.abort();
                    throw new Error(
                      'Outbox unavailable; local changes rolled back',
                    );
                  }
                  state.entry.sequence = Number(saved.lastResult);
                }
                return result;
              };
              const pending = state.tail.then(execute);
              state.tail = pending;
              return pending;
            },
          };
        },
      };
    },
  });
}
