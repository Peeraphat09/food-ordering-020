import mysql from 'mysql2/promise';
let pool: mysql.Pool | undefined;
export function db() {
  const { DB_HOST, DB_PORT, DB_USER, DB_NAME, DB_PASSWORD } = process.env;
  return pool ??= mysql.createPool({host:DB_HOST,port:Number(DB_PORT ?? 3306),user:DB_USER,database:DB_NAME,password:DB_PASSWORD,connectionLimit:5,connectTimeout:7500,timezone:'Z'});
}
export async function transaction<T>(fn: (conn: mysql.PoolConnection) => Promise<T>) {
  const conn = await db().getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally { conn.release(); }
}
