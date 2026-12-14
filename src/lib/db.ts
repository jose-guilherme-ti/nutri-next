import { Pool, QueryResultRow } from "pg";

/**
 * Pool global reutilizado em serverless (evita abrir conexão a cada request).
 * Configure DATABASE_URL no .env.local
 * Ex.: postgresql://user:pass@host:5432/dbname?sslmode=require
 */
const globalForPg = globalThis as unknown as { pgPool?: Pool };

function createPool() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL não configurada. Defina no .env.local (PostgreSQL)."
    );
  }
  return new Pool({
    connectionString,
    ssl:
      process.env.DATABASE_SSL === "false"
        ? false
        : { rejectUnauthorized: false },
    max: 5,
  });
}

export function getPool(): Pool {
  if (!globalForPg.pgPool) {
    globalForPg.pgPool = createPool();
  }
  return globalForPg.pgPool;
}

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[]
) {
  const pool = getPool();
  return pool.query<T>(text, params);
}
