// Database connection to Supabase Postgres (replaces mysqli_connect in the PHP files)
import pg from 'pg';

const { Pool, types } = pg;

// Return DATE columns as plain 'YYYY-MM-DD' strings (no timezone shifting)
types.setTypeParser(1082, (value) => value);
// Return TIMESTAMP columns as plain strings too
types.setTypeParser(1114, (value) => value);
// NUMERIC/DECIMAL columns come back as strings by default, turn them into numbers
types.setTypeParser(1700, (value) => (value === null ? null : parseFloat(value)));
// COUNT(*) returns BIGINT, turn it into a normal number
types.setTypeParser(20, (value) => parseInt(value, 10));

if (!process.env.DATABASE_URL) {
  console.error('\n[db] DATABASE_URL is missing. Copy server/.env.example to server/.env and fill it in.\n');
  process.exit(1);
}

const isLocal = /@(localhost|127\.0\.0\.1)[:/]/.test(process.env.DATABASE_URL);

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  // Supabase requires SSL; a local Postgres usually does not
  ssl: isLocal ? false : { rejectUnauthorized: false },
  max: 5,
});

pool.on('error', (err) => {
  console.error('[db] Unexpected idle client error', err.message);
});

// Run a query and get all rows
export async function query(text, params = []) {
  const { rows } = await pool.query(text, params);
  return rows;
}

// Run a query and get the first row (or null)
export async function one(text, params = []) {
  const rows = await query(text, params);
  return rows[0] ?? null;
}

// BEGIN / COMMIT / ROLLBACK helper (replaces mysqli_begin_transaction etc.)
// Use the `client` passed to fn for every query that belongs to the transaction.
export async function withTransaction(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

// The "can this account see this project?" rule used everywhere in the PHP version:
// creator of the project OR the project's client OR assigned to the project.
// Expects the project aliased as p and the client as c (LEFT JOIN client c ...).
export function accessCondition(param = '$1') {
  return `(
    p."CreatedBy_ID" = ${param}
    OR c."Account_ID" = ${param}
    OR EXISTS (
      SELECT 1 FROM projectassignment pa
      WHERE pa."Project_ID" = p."Project_ID" AND pa."Account_ID" = ${param}
    )
  )`;
}
