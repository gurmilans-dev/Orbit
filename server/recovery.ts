import { createHash, randomUUID } from 'node:crypto';
import type { PoolConnection, RowDataPacket } from 'mysql2/promise';
import { rows, transaction, type DatabasePool } from './database';
import { HttpError } from './errors';

const hour = 3_600_000;
const lifetime = 30 * 60_000;
const lease = 60_000;
export const recoveryQueueCapacity = 1000;
const queueTables = {
  recovery: 'recovery_requests',
  verification: 'verification_requests',
} as const;
type Queue = keyof typeof queueTables;
const addressHash = (email: string) =>
  createHash('sha256').update(email).digest('hex');
type Job = RowDataPacket & {
  address_hash: string;
  email: string | null;
  request_id: string;
  status: 'pending' | 'sending' | 'done';
  window_start: number;
  requests: number;
  requested_at: number;
  expires_at: number;
  attempts: number;
};

/** All valid addresses follow the same durable enqueue path, without a users lookup or SMTP. */
export async function enqueueRecovery(
  pool: DatabasePool,
  email: string,
  now = Date.now(),
) {
  await transaction(pool, (connection) =>
    enqueue(connection, 'recovery', email, true, now),
  );
}

export async function enqueueVerification(
  connection: PoolConnection,
  email: string,
  eligible: boolean,
) {
  await enqueue(connection, 'verification', email, eligible, Date.now());
}

async function enqueue(
  connection: PoolConnection,
  queue: Queue,
  email: string,
  eligible: boolean,
  now: number,
) {
  const table = queueTables[queue];
  await connection.execute(
    'SELECT id FROM recovery_queue_guard WHERE id=? FOR UPDATE',
    [queue === 'recovery' ? 1 : 2],
  );
  await connection.execute(
    `DELETE FROM ${table} WHERE expires_at<? AND window_start<?`,
    [now, now - hour],
  );
  const key = addressHash(email);
  const [previous] = await rows<Job>(
    connection,
    `SELECT * FROM ${table} WHERE address_hash=? FOR UPDATE`,
    [key],
  );
  // Suppression depends only on requests, never on whether an account exists.
  if (
    previous &&
    ((previous.status !== 'done' && Number(previous.expires_at) > now) ||
      now < Number(previous.requested_at) + 60_000 ||
      (now < Number(previous.window_start) + hour && previous.requests >= 3))
  )
    return;
  if (!previous) {
    const [count] = await rows<RowDataPacket & { count: number }>(
      connection,
      `SELECT COUNT(*) AS count FROM ${table}`,
    );
    if (count && count.count >= recoveryQueueCapacity) {
      if (queue === 'recovery') throw new HttpError(429, 'too_many_requests');
      // Keep the public response independent of eligibility; signed-in resend remains available.
      if (eligible)
        process.stderr.write(
          'Orbit verification queue is full. Check account email delivery.\n',
        );
      return;
    }
  }
  if (!eligible) return;
  const sameWindow = previous && now < Number(previous.window_start) + hour;
  await connection.execute(
    `INSERT INTO ${table} (address_hash,email,request_id,status,window_start,requests,requested_at,expires_at,attempts,next_attempt)
       VALUES (?,?,?,'pending',?,?,?,?,0,?) ON DUPLICATE KEY UPDATE email=VALUES(email),request_id=VALUES(request_id),status='pending',window_start=VALUES(window_start),requests=VALUES(requests),requested_at=VALUES(requested_at),expires_at=VALUES(expires_at),attempts=0,next_attempt=VALUES(next_attempt),lease_token=NULL,lease_until=NULL`,
    [
      key,
      email,
      randomUUID(),
      sameWindow ? previous.window_start : now,
      sameWindow ? previous.requests + 1 : 1,
      now,
      now + lifetime,
      now,
    ],
  );
}

/** Claims are short transactions; SMTP never holds a queue/database lock. */
export async function processRecovery(
  pool: DatabasePool,
  deliver: (email: string) => Promise<void>,
  now = Date.now(),
  queue: Queue = 'recovery',
): Promise<boolean> {
  const table = queueTables[queue];
  const claimed = await transaction(pool, async (connection) => {
    await connection.execute(
      `DELETE FROM ${table} WHERE expires_at<? AND window_start<?`,
      [now, now - hour],
    );
    await connection.execute(
      `UPDATE ${table} SET status='done',email=NULL,lease_token=NULL,lease_until=NULL WHERE status<>'done' AND (expires_at<=? OR (attempts>=5 AND (status='pending' OR lease_until<=?)))`,
      [now, now],
    );
    const [job] = await rows<Job>(
      connection,
      `SELECT * FROM ${table} WHERE expires_at>? AND attempts<5 AND ((status='pending' AND next_attempt<=?) OR (status='sending' AND lease_until<=?)) ORDER BY next_attempt LIMIT 1 FOR UPDATE SKIP LOCKED`,
      [now, now, now],
    );
    if (!job || !job.email) return undefined;
    const token = randomUUID();
    await connection.execute(
      `UPDATE ${table} SET status='sending',attempts=attempts+1,lease_token=?,lease_until=? WHERE address_hash=?`,
      [token, now + lease, job.address_hash],
    );
    return { job, token, email: job.email };
  });
  if (!claimed) return false;
  const { job, token, email } = claimed;
  try {
    await deliver(email);
    await pool.execute(
      `UPDATE ${table} SET status='done',email=NULL,lease_token=NULL,lease_until=NULL WHERE address_hash=? AND request_id=? AND lease_token=?`,
      [job.address_hash, job.request_id, token],
    );
  } catch {
    // The sender logs only a safe diagnostic category. No address, token or SMTP response is retained.
    const attempts = job.attempts + 1;
    const completedAt = Math.max(now, Date.now());
    const retry = attempts < 5 && completedAt < Number(job.expires_at);
    await pool.execute(
      `UPDATE ${table} SET status=?,email=IF(?,email,NULL),next_attempt=?,lease_token=NULL,lease_until=NULL WHERE address_hash=? AND request_id=? AND lease_token=?`,
      [
        retry ? 'pending' : 'done',
        retry,
        completedAt + Math.min(300_000, 30_000 * 2 ** (attempts - 1)),
        job.address_hash,
        job.request_id,
        token,
      ],
    );
  }
  return true;
}

export function recoveryRunner(
  pool: DatabasePool,
  deliver: (email: string) => Promise<void>,
  queue: Queue = 'recovery',
) {
  let current: Promise<unknown> | undefined;
  const tick = () => {
    if (current) return;
    current = processRecovery(pool, deliver, Date.now(), queue)
      .catch(() => {
        process.stderr.write(`Orbit ${queue} queue unavailable; retrying.\n`);
      })
      .finally(() => {
        current = undefined;
      });
  };
  const timer = setInterval(tick, 1000);
  timer.unref();
  tick();
  return async () => {
    clearInterval(timer);
    await current;
  };
}
