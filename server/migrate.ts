import { readFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import type { RowDataPacket } from 'mysql2/promise';
import { config } from './config';
import { createPool, rows, type DatabasePool } from './database';

export async function migrate(pool: DatabasePool): Promise<void> {
  const connection = await pool.getConnection();
  try {
    const lock = await rows<RowDataPacket & { acquired: number }>(
      connection,
      "SELECT GET_LOCK('orbit_schema_migrations', 30) AS acquired",
    );
    if (Number(lock[0]?.acquired) !== 1)
      throw new Error('Migration lock unavailable');
    await connection.execute(
      'CREATE TABLE IF NOT EXISTS schema_migrations (name VARCHAR(100) PRIMARY KEY, checksum CHAR(64) NOT NULL) ENGINE=InnoDB',
    );
    for (const name of (
      await readdir(new URL('./migrations/', import.meta.url))
    )
      .filter((v) => v.endsWith('.sql'))
      .sort()) {
      const sql = await readFile(
        new URL(`./migrations/${name}`, import.meta.url),
        'utf8',
      );
      const checksum = createHash('sha256').update(sql).digest('hex');
      const previous = await rows<RowDataPacket & { checksum: string }>(
        connection,
        'SELECT checksum FROM schema_migrations WHERE name=?',
        [name],
      );
      if (previous[0]) {
        if (previous[0].checksum !== checksum)
          throw new Error(`Released migration changed: ${name}`);
        continue;
      }
      // DDL implicitly commits in MySQL. Every statement is restart-safe; record only after all succeed.
      for (const statement of sql
        .split(';')
        .map((v) => v.trim())
        .filter(Boolean))
        await connection.execute(statement);
      await connection.execute(
        'INSERT INTO schema_migrations (name,checksum) VALUES (?,?)',
        [name, checksum],
      );
    }
  } finally {
    await connection.execute("SELECT RELEASE_LOCK('orbit_schema_migrations')");
    connection.release();
  }
}
if (process.argv[1]?.replaceAll('\\', '/').endsWith('/server/migrate.ts')) {
  const pool = createPool(config());
  try {
    await migrate(pool);
    process.stdout.write('Migrations complete\n');
  } finally {
    await pool.end();
  }
}
