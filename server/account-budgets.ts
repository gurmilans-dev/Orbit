import type { PoolConnection, RowDataPacket } from 'mysql2/promise';
import type { Config } from './config';
import { rows, transaction, type DatabasePool } from './database';
import { HttpError } from './errors';
import type { VersionedRecord } from '../shared/contracts';

export const jsonBytes = (value: unknown) =>
  Buffer.byteLength(JSON.stringify(value), 'utf8');

/** One persistent bucket per authenticated account, shared by all API processes/devices. */
export async function accountRequest(
  pool: DatabasePool,
  accountId: string,
  maximum: number,
  now = Date.now(),
) {
  const accepted = await transaction(pool, async (connection) => {
    await connection.execute(
      'INSERT INTO account_request_budgets (user_id,window_start,requests) VALUES (?,?,0) ON DUPLICATE KEY UPDATE user_id=VALUES(user_id)',
      [accountId, now],
    );
    const [budget] = await rows<
      RowDataPacket & { window_start: number; requests: number }
    >(
      connection,
      'SELECT window_start,requests FROM account_request_budgets WHERE user_id=? FOR UPDATE',
      [accountId],
    );
    if (!budget) throw new Error('Account request budget unavailable');
    const expired = now >= Number(budget.window_start) + 60_000;
    if (!expired && budget.requests >= maximum) return false;
    await connection.execute(
      'UPDATE account_request_budgets SET window_start=?,requests=? WHERE user_id=?',
      [
        expired ? now : budget.window_start,
        expired ? 1 : budget.requests + 1,
        accountId,
      ],
    );
    return true;
  });
  if (!accepted) throw new HttpError(429, 'too_many_requests');
}

/** Called under the sync-head lock, before loading/parsing the whole account. */
export async function checkStoredWorkspace(
  connection: PoolConnection,
  accountId: string,
  env: Config,
) {
  const [usage] = await rows<
    RowDataPacket & {
      keys_used: string;
      live_records: string;
      data_bytes: string;
    }
  >(
    connection,
    'SELECT COUNT(*) AS keys_used,COUNT(payload) AS live_records,COALESCE(SUM(OCTET_LENGTH(CAST(payload AS CHAR CHARACTER SET utf8mb4))),0) AS data_bytes FROM domain_records WHERE user_id=?',
    [accountId],
  );
  if (
    usage &&
    (Number(usage.keys_used) > env.ACCOUNT_MAX_RECORD_KEYS ||
      Number(usage.live_records) > env.ACCOUNT_MAX_RECORDS ||
      Number(usage.data_bytes) > env.ACCOUNT_MAX_DATA_BYTES * 2)
  )
    throw new HttpError(413, 'account_data_limit');
}

export function checkWorkspace(records: VersionedRecord[], env: Config) {
  let live = 0;
  let bytes = 0;
  for (const record of records)
    if (record.value) {
      live++;
      bytes += jsonBytes(record.value);
    }
  if (
    records.length > env.ACCOUNT_MAX_RECORD_KEYS ||
    live > env.ACCOUNT_MAX_RECORDS ||
    bytes > env.ACCOUNT_MAX_DATA_BYTES
  )
    throw new HttpError(413, 'account_data_limit');
}

/** Durable history is never pruned: old operation IDs and deletion markers stay authoritative. */
export async function reserveHistory(
  connection: PoolConnection,
  accountId: string,
  env: Config,
  bytes: number,
  entries: number,
) {
  const [existing] = await rows<RowDataPacket>(
    connection,
    'SELECT user_id FROM account_sync_budgets WHERE user_id=?',
    [accountId],
  );
  if (!existing) {
    // Lazy initialization also covers accounts created before this additive migration.
    await connection.execute(
      `INSERT INTO account_sync_budgets (user_id,history_bytes,history_entries)
       SELECT ?,COALESCE(SUM(bytes_used),0),COALESCE(SUM(entries_used),0) FROM (
         SELECT COALESCE(SUM(OCTET_LENGTH(CAST(payload AS CHAR CHARACTER SET utf8mb4))),0) AS bytes_used,COUNT(*) AS entries_used FROM change_groups WHERE user_id=?
         UNION ALL SELECT COALESCE(SUM(OCTET_LENGTH(CAST(result AS CHAR CHARACTER SET utf8mb4))),0),COUNT(*) FROM operations WHERE user_id=?
         UNION ALL SELECT COALESCE(SUM(OCTET_LENGTH(CAST(payload AS CHAR CHARACTER SET utf8mb4))),0) + COALESCE(SUM(OCTET_LENGTH(CAST(resolution AS CHAR CHARACTER SET utf8mb4))),0),COUNT(*) FROM sync_conflicts WHERE user_id=?
       ) AS usage_totals`,
      [accountId, accountId, accountId, accountId],
    );
  }
  const [usage] = await rows<
    RowDataPacket & { history_bytes: string; history_entries: string }
  >(
    connection,
    'SELECT history_bytes,history_entries FROM account_sync_budgets WHERE user_id=?',
    [accountId],
  );
  if (
    !usage ||
    Number(usage.history_bytes) + bytes > env.ACCOUNT_MAX_SYNC_HISTORY_BYTES ||
    Number(usage.history_entries) + entries >
      env.ACCOUNT_MAX_SYNC_HISTORY_ENTRIES
  )
    throw new HttpError(413, 'account_history_limit');
  await connection.execute(
    'UPDATE account_sync_budgets SET history_bytes=history_bytes+?,history_entries=history_entries+? WHERE user_id=?',
    [bytes, entries, accountId],
  );
}

export async function checkConflicts(
  connection: PoolConnection,
  accountId: string,
  env: Config,
) {
  const [usage] = await rows<RowDataPacket & { count: number }>(
    connection,
    'SELECT COUNT(*) AS count FROM sync_conflicts WHERE user_id=? AND resolved=FALSE',
    [accountId],
  );
  if (usage && usage.count >= env.ACCOUNT_MAX_CONFLICTS)
    throw new HttpError(409, 'account_conflict_limit');
}
