import { Pool } from 'pg';
import { config } from '../config.js';

let poolPromise;

function quoteIdentifier(identifier) {
  return `"${String(identifier).replace(/"/g, '""')}"`;
}

function transformPlaceholders(sql) {
  let index = 0;
  return sql.replace(/\?/g, () => `$${++index}`);
}

async function withSearchPath(queryable, operation) {
  const searchPathSql = `SET search_path TO ${quoteIdentifier(config.DB_SCHEMA)}, public`;

  if (typeof queryable.connect === 'function' && typeof queryable.release !== 'function') {
    const client = await queryable.connect();
    try {
      await client.query(searchPathSql);
      return await operation(client);
    } finally {
      client.release();
    }
  }

  await queryable.query(searchPathSql);
  return operation(queryable);
}

function createExecutor(queryable) {
  return {
    async exec(sql) {
      await withSearchPath(queryable, async (activeQueryable) => {
        await activeQueryable.query(sql);
      });
    },
    async get(sql, params = []) {
      const result = await withSearchPath(queryable, (activeQueryable) => activeQueryable.query(transformPlaceholders(sql), params));
      return result.rows[0];
    },
    async all(sql, params = []) {
      const result = await withSearchPath(queryable, (activeQueryable) => activeQueryable.query(transformPlaceholders(sql), params));
      return result.rows;
    },
    async run(sql, params = []) {
      const shouldReturnId = /^\s*insert\s+/i.test(sql) && !/\breturning\b/i.test(sql);
      const statement = shouldReturnId ? `${transformPlaceholders(sql)} RETURNING id` : transformPlaceholders(sql);
      const result = await withSearchPath(queryable, (activeQueryable) => activeQueryable.query(statement, params));
      return {
        lastID: result.rows[0]?.id ?? null,
        changes: result.rowCount ?? 0,
      };
    },
  };
}

async function createPool() {
  const searchPath = `${quoteIdentifier(config.DB_SCHEMA)}, public`;

  if (config.NODE_ENV === 'test') {
    const { newDb } = await import('pg-mem');
    const db = newDb({ autoCreateForeignKeyIndices: true });
    const adapter = db.adapters.createPg();
    const pool = new adapter.Pool({ options: `-c search_path=${config.DB_SCHEMA},public` });
    await pool.query(`CREATE SCHEMA IF NOT EXISTS ${quoteIdentifier(config.DB_SCHEMA)}`);
    return pool;
  }

  const pool = new Pool({
    connectionString: config.DATABASE_URL,
    ssl: config.DB_SSL ? { rejectUnauthorized: false } : undefined,
    options: `-c search_path=${config.DB_SCHEMA},public`,
  });
  await pool.query(`CREATE SCHEMA IF NOT EXISTS ${quoteIdentifier(config.DB_SCHEMA)}`);
  return pool;
}

export function getDb() {
  if (!poolPromise) {
    poolPromise = createPool();
  }

  return poolPromise.then((pool) => createExecutor(pool));
}

export async function withTransaction(work) {
  const pool = await (poolPromise ?? createPool());
  poolPromise = Promise.resolve(pool);
  const client = await pool.connect();
  const db = createExecutor(client);

  await client.query(`SET search_path TO ${quoteIdentifier(config.DB_SCHEMA)}, public`);
  await client.query('BEGIN');

  try {
    const result = await work(db);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function closeDb() {
  if (!poolPromise) {
    return;
  }

  const pool = await poolPromise;
  await pool.end();
  poolPromise = undefined;
}