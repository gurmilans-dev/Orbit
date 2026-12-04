import { reconcileReminders } from './notification-schedules';
import { randomUUID } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import type { PoolConnection, RowDataPacket } from 'mysql2/promise';
import { z } from 'zod';
import {
  collections,
  emptySnapshot,
  parseRecord,
  recordKey,
  rebase,
  naturalKey,
  pushSchema,
  resolveSchema,
  replaceSchema,
  type ChangeGroup,
  type Collection,
  type DomainRecord,
  type Mutation,
  type PushGroup,
  type PushResult,
  type Snapshot,
  type SyncConflict,
  type VersionedRecord,
} from '../shared/contracts';
import { validateClaims, validateGraph } from '../shared/graph';
import { same } from '../shared/equality';
import { digest, type authService } from './auth';
import { rows, transaction, type DatabasePool } from './database';
import { HttpError } from './errors';
import type { Config } from './config';
import {
  checkConflicts,
  checkStoredWorkspace,
  checkWorkspace,
  jsonBytes,
  reserveHistory,
} from './account-budgets';

type Stored = RowDataPacket & {
  collection: Collection;
  record_key: string;
  revision: string;
  payload: Mutation['after'];
};
type SavedOperation = RowDataPacket & {
  request_hash: string;
  result: PushResult;
};
export const address = (r: { collection: string; key: string }) =>
  `${r.collection}/${r.key}`;
function currentRecords(stored: Stored[]): VersionedRecord[] {
  return stored.map((r) => ({
    collection: r.collection,
    key: r.record_key,
    revision: String(r.revision),
    value: r.payload,
  }));
}
function snapshot(records: VersionedRecord[]): Snapshot {
  const data: Record<Collection, DomainRecord[]> = emptySnapshot();
  for (const r of records)
    if (r.value)
      data[r.collection].push(parseRecord(r.collection, r.key, r.value));
  return validateGraph(data);
}
async function lock(
  connection: PoolConnection,
  accountId: string,
): Promise<string> {
  const head = (
    await rows<RowDataPacket & { sequence: string }>(
      connection,
      'SELECT sequence FROM sync_heads WHERE user_id=? FOR UPDATE',
      [accountId],
    )
  )[0];
  if (!head) throw new HttpError(404, 'account_not_found');
  return String(head.sequence);
}
async function load(
  connection: PoolConnection,
  accountId: string,
  env: Config,
): Promise<VersionedRecord[]> {
  await checkStoredWorkspace(connection, accountId, env);
  return currentRecords(
    await rows<Stored>(
      connection,
      'SELECT collection,record_key,revision,payload FROM domain_records WHERE user_id=?',
      [accountId],
    ),
  );
}
async function prior(
  connection: PoolConnection,
  accountId: string,
  operationId: string,
  requestHash: string,
): Promise<PushResult | undefined> {
  const old = (
    await rows<SavedOperation>(
      connection,
      'SELECT request_hash,result FROM operations WHERE user_id=? AND operation_id=?',
      [accountId, operationId],
    )
  )[0];
  if (!old) return undefined;
  if (old.request_hash !== requestHash)
    throw new HttpError(409, 'operation_id_reused');
  return old.result;
}
async function remember(
  connection: PoolConnection,
  accountId: string,
  env: Config,
  operationId: string,
  requestHash: string,
  result: PushResult,
): Promise<PushResult> {
  await reserveHistory(connection, accountId, env, jsonBytes(result), 1);
  await connection.execute(
    'INSERT INTO operations (user_id,operation_id,request_hash,result) VALUES (?,?,?,?)',
    [accountId, operationId, requestHash, JSON.stringify(result)],
  );
  return result;
}
async function commit(
  connection: PoolConnection,
  accountId: string,
  env: Config,
  cursor: string,
  operationId: string,
  records: VersionedRecord[],
  resolves?: ChangeGroup['resolves'],
): Promise<ChangeGroup> {
  const sequence = (BigInt(cursor) + 1n).toString();
  const committed = records.map((r) => ({ ...r, revision: sequence }));
  // Release all unique natural keys first so valid swaps in one transaction cannot fail on write order.
  for (const r of committed)
    await connection.execute(
      'UPDATE domain_records SET natural_key=NULL WHERE user_id=? AND collection=? AND record_key=?',
      [accountId, r.collection, r.key],
    );
  for (const r of committed)
    await connection.execute(
      'INSERT INTO domain_records (user_id,collection,record_key,revision,payload,natural_key) VALUES (?,?,?,?,?,?) ON DUPLICATE KEY UPDATE revision=VALUES(revision),payload=VALUES(payload),natural_key=VALUES(natural_key)',
      [
        accountId,
        r.collection,
        r.key,
        sequence,
        r.value === null ? null : JSON.stringify(r.value),
        naturalKey(r),
      ],
    );
  for (const record of committed)
    if (record.collection === 'calendarEvents')
      await reconcileReminders(connection, accountId, record.key, record.value);
  const change: ChangeGroup = {
    cursor: sequence,
    operationId,
    records: committed,
    ...(resolves ? { resolves } : {}),
  };
  await reserveHistory(connection, accountId, env, jsonBytes(change), 1);
  await connection.execute(
    'INSERT INTO change_groups (user_id,sequence,operation_id,payload) VALUES (?,?,?,?)',
    [accountId, sequence, operationId, JSON.stringify(change)],
  );
  await connection.execute('UPDATE sync_heads SET sequence=? WHERE user_id=?', [
    sequence,
    accountId,
  ]);
  return change;
}
function relevant(
  group: PushGroup,
  current: VersionedRecord[],
): VersionedRecord[] {
  const byAddress = new Map(current.map((r) => [address(r), r]));
  const direct = group.mutations.map(
    (m) =>
      byAddress.get(address(m)) ?? {
        collection: m.collection,
        key: m.key,
        revision: '0',
        value: null,
      },
  );
  const result = new Map(direct.map((r) => [address(r), r]));
  const keys = new Set(
    group.mutations.flatMap((m) => {
      const key = naturalKey({ collection: m.collection, value: m.after });
      return key ? [`${m.collection}/${key}`] : [];
    }),
  );
  for (const r of current) {
    const key = naturalKey(r);
    if (key && keys.has(`${r.collection}/${key}`)) result.set(address(r), r);
  }
  return [...result.values()];
}
async function conflict(
  connection: PoolConnection,
  accountId: string,
  env: Config,
  group: PushGroup,
  current: VersionedRecord[],
  reason: string,
): Promise<PushResult> {
  await checkConflicts(connection, accountId, env);
  const value: SyncConflict = {
    id: randomUUID(),
    group,
    current: relevant(group, current),
    reason,
  };
  await reserveHistory(connection, accountId, env, jsonBytes(value), 1);
  await connection.execute(
    'INSERT INTO sync_conflicts (user_id,id,payload) VALUES (?,?,?)',
    [accountId, value.id, JSON.stringify(value)],
  );
  return { status: 'conflict', conflict: value };
}
function staged(
  group: PushGroup,
  current: VersionedRecord[],
): VersionedRecord[] {
  const byKey = new Map(current.map((r) => [address(r), r]));
  const seen = new Set<string>();
  for (const m of group.mutations) {
    if (seen.has(address(m)))
      throw new Error('A group must change each record once');
    seen.add(address(m));
    if (m.after) parseRecord(m.collection, m.key, m.after);
    byKey.set(address(m), {
      collection: m.collection,
      key: m.key,
      revision: m.baseRevision,
      value: m.after,
    });
  }
  return [...byKey.values()];
}
function validateNewDates(before: Snapshot, after: Snapshot, timeZone: string) {
  const previous = new Set(before.habitCompletions.map((record) => record.id));
  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
  for (const r of after.habitCompletions)
    if (!previous.has(r.id) && r.date > today)
      throw new Error('Habit completions cannot be in the future');
}
export function syncRoutes(
  app: FastifyInstance,
  pool: DatabasePool,
  auth: ReturnType<typeof authService>,
  env: Config,
  protocol: 1 | 2,
) {
  function checkInput(body: unknown, kind: 'push' | 'resolve' | 'replace') {
    const input = z
      .object({
        group: z
          .object({
            intent: z.unknown().optional(),
            mutations: z.array(z.unknown()),
          })
          .optional(),
        expected: z.array(z.unknown()).optional(),
        data: z.record(z.string(), z.array(z.unknown())).optional(),
      })
      .parse(body);
    const count =
      kind === 'push'
        ? (input.group?.mutations.length ?? 0)
        : kind === 'resolve'
          ? (input.expected?.length ?? 0)
          : Object.values(input.data ?? {}).reduce(
              (sum, records) => sum + records.length,
              0,
            );
    const maximum =
      kind === 'push' && input.group?.intent !== 'guest-copy'
        ? env.SYNC_MAX_MUTATIONS
        : kind === 'resolve'
          ? env.ACCOUNT_MAX_RECORD_KEYS
          : env.ACCOUNT_MAX_RECORDS;
    if (count > maximum) throw new HttpError(413, 'sync_group_limit');
  }
  const query = z.object({
    accountId: z.uuid(),
    cursor: z
      .string()
      .regex(/^(0|[1-9]\d{0,19})$/)
      .default('0'),
  });
  app.get('/bootstrap', async (request) => {
    const { accountId } = query.parse(request.query);
    await auth.requireAccount(request, accountId);
    return transaction(pool, async (connection) => {
      const cursor = await lock(connection, accountId);
      return {
        version: protocol,
        accountId,
        cursor,
        records: await load(connection, accountId, env),
      };
    });
  });
  app.get('/changes', async (request) => {
    const { accountId, cursor } = query.parse(request.query);
    await auth.requireAccount(request, accountId);
    return transaction(pool, async (connection) => {
      const head = await lock(connection, accountId);
      if (BigInt(cursor) > BigInt(head))
        throw new HttpError(409, 'invalid_cursor');
      const found = await rows<
        RowDataPacket & { sequence: string; bytes: number }
      >(
        connection,
        'SELECT sequence,OCTET_LENGTH(CAST(payload AS CHAR CHARACTER SET utf8mb4)) AS bytes FROM change_groups WHERE user_id=? AND sequence>? ORDER BY sequence LIMIT 51',
        [accountId, cursor],
      );
      let bytes = 0;
      let count = 0;
      for (const row of found.slice(0, 50)) {
        if (count && bytes + Number(row.bytes) > env.SYNC_MAX_REQUEST_BYTES)
          break;
        bytes += Number(row.bytes);
        count++;
      }
      // Keep transaction groups intact, but do not materialize fifty large JSON groups at once.
      const selected = count
        ? await rows<RowDataPacket & { payload: ChangeGroup }>(
            connection,
            'SELECT payload FROM change_groups WHERE user_id=? AND sequence>? AND sequence<=? ORDER BY sequence',
            [accountId, cursor, String(found[count - 1]!.sequence)],
          )
        : [];
      const groups = selected.map((row) => row.payload);
      return {
        version: protocol,
        accountId,
        cursor: groups.at(-1)?.cursor ?? head,
        groups,
        hasMore: found.length > count,
      };
    });
  });
  app.post('/push', async (request) => {
    checkInput(request.body, 'push');
    const input = pushSchema.parse(request.body);
    await auth.requireAccount(request, input.accountId);
    return transaction(pool, async (connection) => {
      const { accountId, group } = input;
      const cursor = await lock(connection, accountId);
      const requestHash = digest(JSON.stringify(input));
      const old = await prior(
        connection,
        accountId,
        group.operationId,
        requestHash,
      );
      if (old) return old;
      await reserveHistory(connection, accountId, env, 0, 0);
      const current = await load(connection, accountId, env);
      const relevantCurrent = relevant(group, current);
      // A v1 writer (or its durable request retried after upgrade) has no intent
      // to change a field it never received. Hash the original body before enrichment.
      for (const [index, mutation] of group.mutations.entries()) {
        if (mutation.collection !== 'calendarEvents') continue;
        const place = relevantCurrent[index]?.value?.location;
        if (
          protocol === 1 &&
          (mutation.before?.location !== undefined ||
            mutation.after?.location !== undefined)
        )
          throw new HttpError(426, 'sync_update_required');
        if (
          typeof place === 'string' &&
          mutation.before &&
          mutation.before.location === undefined &&
          mutation.after?.location === undefined
        ) {
          mutation.before = { ...mutation.before, location: place };
          if (mutation.after)
            mutation.after = { ...mutation.after, location: place };
        }
      }
      let result: PushResult;
      if (
        group.mutations.some(
          (m, i) =>
            m.baseRevision !== relevantCurrent[i]?.revision ||
            !same(m.before, relevantCurrent[i]?.value),
        )
      )
        result = await conflict(
          connection,
          accountId,
          env,
          group,
          current,
          'revision_changed',
        );
      else {
        try {
          const candidate = staged(group, current);
          checkWorkspace(candidate, env);
          const before = snapshot(current);
          const after = snapshot(candidate);
          if (group.intent !== 'guest-copy') validateClaims(before, after);
          validateNewDates(before, after, input.timeZone);
        } catch (error) {
          if (error instanceof HttpError) throw error;
          return remember(
            connection,
            accountId,
            env,
            group.operationId,
            requestHash,
            await conflict(
              connection,
              accountId,
              env,
              group,
              current,
              'relationships_changed',
            ),
          );
        }
        result = {
          status: 'applied',
          change: await commit(
            connection,
            accountId,
            env,
            cursor,
            group.operationId,
            group.mutations.map((m) => ({
              collection: m.collection,
              key: m.key,
              revision: m.baseRevision,
              value: m.after,
            })),
          ),
        };
      }
      return remember(
        connection,
        accountId,
        env,
        group.operationId,
        requestHash,
        result,
      );
    });
  });
  app.get('/conflicts', async (request) => {
    const { accountId } = query.parse(request.query);
    await auth.requireAccount(request, accountId);
    return transaction(pool, async (connection) => {
      await lock(connection, accountId);
      const current = await load(connection, accountId, env);
      const conflicts = await rows<RowDataPacket & { payload: SyncConflict }>(
        connection,
        'SELECT payload FROM sync_conflicts WHERE user_id=? AND resolved=FALSE',
        [accountId],
      );
      return {
        conflicts: conflicts.map((r) => ({
          ...r.payload,
          current: relevant(r.payload.group, current),
        })),
      };
    });
  });
  app.post('/resolve', async (request) => {
    checkInput(request.body, 'resolve');
    const input = resolveSchema.parse(request.body);
    await auth.requireAccount(request, input.accountId);
    return transaction(pool, async (connection) => {
      const { accountId } = input;
      const cursor = await lock(connection, accountId);
      const requestHash = digest(JSON.stringify(input));
      const old = await prior(
        connection,
        accountId,
        input.operationId,
        requestHash,
      );
      if (old) return old;
      await reserveHistory(connection, accountId, env, 0, 0);
      const row = (
        await rows<RowDataPacket & { payload: SyncConflict; resolved: number }>(
          connection,
          'SELECT payload,resolved FROM sync_conflicts WHERE user_id=? AND id=?',
          [accountId, input.conflictId],
        )
      )[0];
      if (!row || row.resolved)
        throw new HttpError(409, 'conflict_already_resolved');
      const current = await load(connection, accountId, env);
      const now = relevant(row.payload.group, current);
      const involvesLocation =
        now.some((r) => r.value?.location !== undefined) ||
        row.payload.group.mutations.some(
          (m) =>
            m.before?.location !== undefined || m.after?.location !== undefined,
        );
      if (protocol === 1 && involvesLocation)
        throw new HttpError(426, 'sync_update_required');
      const expected = new Map(input.expected.map((r) => [address(r), r]));
      if (expected.size !== input.expected.length)
        throw new HttpError(400, 'invalid_request');
      // A pending v1 choice can survive an app upgrade. A committed request
      // already returned above. Otherwise require review of the complete pair.
      if (
        (involvesLocation && !input.reviewedProtocol) ||
        now.some((record) => {
          const reviewed = expected.get(address(record));
          return (
            reviewed?.revision !== record.revision ||
            reviewed.value?.location !== record.value?.location
          );
        })
      )
        return {
          status: 'conflict',
          conflict: {
            ...row.payload,
            current: now,
            reason: 'revision_changed',
          },
        };
      const currentByAddress = new Map(now.map((r) => [address(r), r]));
      const group: PushGroup = {
        operationId: input.operationId,
        mutations: row.payload.group.mutations.map((m) => {
          const server = currentByAddress.get(address(m));
          return {
            ...m,
            baseRevision: server?.revision ?? '0',
            before: server?.value ?? null,
            after:
              input.choice === 'synced'
                ? (server?.value ?? null)
                : rebase(m.before, m.after, server?.value ?? null),
          };
        }),
      };
      if (input.choice === 'device') {
        const direct = new Set(group.mutations.map(address));
        const natural = new Set(
          group.mutations.flatMap((m) => {
            const key = naturalKey({
              collection: m.collection,
              value: m.after,
            });
            return key ? [`${m.collection}/${key}`] : [];
          }),
        );
        for (const r of now) {
          if (direct.has(address(r))) continue;
          const key = naturalKey(r);
          if (key && natural.has(`${r.collection}/${key}`))
            group.mutations.push({
              collection: r.collection,
              key: r.key,
              baseRevision: r.revision,
              before: r.value,
              after: null,
            });
        }
      }
      try {
        const candidate = staged(group, current);
        checkWorkspace(candidate, env);
        const before = snapshot(current);
        const after = snapshot(candidate);
        if (row.payload.group.intent !== 'guest-copy')
          validateClaims(before, after);
        validateNewDates(before, after, input.timeZone);
      } catch (error) {
        if (error instanceof HttpError) throw error;
        return {
          status: 'conflict',
          conflict: {
            ...row.payload,
            current: now,
            reason: 'relationships_changed',
          },
        };
      }
      const result: PushResult = {
        status: 'applied',
        change: await commit(
          connection,
          accountId,
          env,
          cursor,
          input.operationId,
          group.mutations.map((m) => ({
            collection: m.collection,
            key: m.key,
            revision: m.baseRevision,
            value: m.after,
          })),
          {
            conflictId: input.conflictId,
            operationId: row.payload.group.operationId,
          },
        ),
      };
      await reserveHistory(
        connection,
        accountId,
        env,
        jsonBytes({ input, result }),
        0,
      );
      await connection.execute(
        'UPDATE sync_conflicts SET resolved=TRUE,resolution=? WHERE user_id=? AND id=?',
        [JSON.stringify({ input, result }), accountId, input.conflictId],
      );
      return remember(
        connection,
        accountId,
        env,
        input.operationId,
        requestHash,
        result,
      );
    });
  });
  app.post('/replace', async (request) => {
    checkInput(request.body, 'replace');
    const input = replaceSchema.parse(request.body);
    await auth.requireAccount(request, input.accountId);
    return transaction(pool, async (connection) => {
      const cursor = await lock(connection, input.accountId);
      const requestHash = digest(JSON.stringify(input));
      const old = await prior(
        connection,
        input.accountId,
        input.operationId,
        requestHash,
      );
      if (old) return old;
      await reserveHistory(connection, input.accountId, env, 0, 0);
      if (cursor !== input.expectedCursor)
        throw new HttpError(409, 'workspace_changed');
      try {
        validateGraph(input.data);
        validateNewDates(emptySnapshot(), input.data, input.timeZone);
      } catch {
        throw new HttpError(400, 'invalid_backup');
      }
      const current = await load(connection, input.accountId, env);
      if (
        protocol === 1 &&
        (current.some((r) => r.value?.location !== undefined) ||
          input.data.calendarEvents.some(
            (event) => event.location !== undefined,
          ))
      )
        throw new HttpError(426, 'sync_update_required');
      const replacements = new Map<string, VersionedRecord>(
        current.map((r) => [address(r), { ...r, value: null }]),
      );
      for (const c of collections)
        for (const value of input.data[c]) {
          const key = recordKey(c, value);
          replacements.set(address({ collection: c, key }), {
            collection: c,
            key,
            revision: '0',
            value: { ...value },
          });
        }
      checkWorkspace([...replacements.values()], env);
      const result: PushResult = {
        status: 'applied',
        change: await commit(
          connection,
          input.accountId,
          env,
          cursor,
          input.operationId,
          [...replacements.values()],
        ),
      };
      return remember(
        connection,
        input.accountId,
        env,
        input.operationId,
        requestHash,
        result,
      );
    });
  });
}
