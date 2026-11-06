import mysql, { type PoolConnection, type RowDataPacket } from 'mysql2/promise';
import type { Config } from './config';

export function createPool(env: Config) {
  return mysql.createPool({
    host: env.MYSQL_HOST,
    port: env.MYSQL_PORT,
    database: env.MYSQL_DATABASE,
    user: env.MYSQL_USER,
    password: env.MYSQL_PASSWORD,
    connectionLimit: 8,
    queueLimit: 32,
    connectTimeout: 10_000,
    supportBigNumbers: true,
    bigNumberStrings: true,
    timezone: 'Z',
    charset: 'utf8mb4',
    multipleStatements: false,
  });
}
export type DatabasePool = ReturnType<typeof createPool>;
export async function rows<T extends RowDataPacket>(
  connection: DatabasePool | PoolConnection,
  sql: string,
  params: (string | number | null)[] = [],
): Promise<T[]> {
  const [result] = await connection.execute<T[]>(sql, params);
  return result;
}
export async function transaction<T>(
  pool: DatabasePool,
  action: (connection: PoolConnection) => Promise<T>,
): Promise<T> {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const result = await action(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}
