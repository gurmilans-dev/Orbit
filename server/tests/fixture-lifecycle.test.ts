import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import mysql, { type RowDataPacket } from 'mysql2/promise';
import { config } from '../config';
import { fixture } from './helpers';

void test('failed fixture initialization removes its disposable database and closes its connections', async () => {
  const env = config();
  const admin = await mysql.createConnection({
    host: env.MYSQL_HOST,
    port: env.MYSQL_PORT,
    user: 'root',
    password: process.env.TEST_MYSQL_ROOT_PASSWORD ?? 'orbit-local-root',
  });
  const databases = async () => {
    const [result] = await admin.execute<RowDataPacket[]>(
      'SELECT SCHEMA_NAME FROM information_schema.SCHEMATA WHERE SCHEMA_NAME LIKE ? ORDER BY SCHEMA_NAME',
      [`orbit_test_${process.pid}_%`],
    );
    return result.map((row) => String(row.SCHEMA_NAME));
  };
  try {
    const before = await databases();
    await assert.rejects(
      fixture(undefined, undefined, undefined, {
        MYSQL_DATABASE: `orbit_missing_${randomUUID().replaceAll('-', '')}`,
      }),
      { code: 'ER_BAD_DB_ERROR' },
    );
    assert.deepEqual(await databases(), before);
  } finally {
    await admin.end();
  }
});
