import { Pool } from "pg";

let pool: Pool | null = null;
let schemaPromise: Promise<void> | null = null;

export function getDbPool(): Pool {
  if (pool) return pool;

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is not set. Add it to your environment (e.g. .env.local)."
    );
  }

  // Avoid hanging requests if Postgres isn't running.
  pool = new Pool({
    connectionString,
    connectionTimeoutMillis: 2500,
    idleTimeoutMillis: 10000,
    max: 5,
  });
  return pool;
}

export async function ensureSchema() {
  if (schemaPromise) return schemaPromise;

  schemaPromise = (async () => {
    const db = getDbPool();
    await db.query(`
      CREATE TABLE IF NOT EXISTS pl_players (
        id INTEGER PRIMARY KEY,
        web_name TEXT NOT NULL,
        first_name TEXT NOT NULL,
        second_name TEXT NOT NULL,
        team_id INTEGER NOT NULL,
        team_name TEXT NOT NULL,
        position TEXT NOT NULL,
        cost_tenths INTEGER NOT NULL,
        minutes INTEGER NOT NULL,
        goals INTEGER NOT NULL,
        assists INTEGER NOT NULL,
        total_points INTEGER NOT NULL,
        chance_playing_next_round INTEGER,
        news TEXT,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      );

      CREATE INDEX IF NOT EXISTS pl_players_position_idx ON pl_players(position);
      CREATE INDEX IF NOT EXISTS pl_players_total_points_idx ON pl_players(total_points DESC);

      -- In case the table already existed without the new columns
      ALTER TABLE pl_players
        ADD COLUMN IF NOT EXISTS chance_playing_next_round INTEGER;
      ALTER TABLE pl_players
        ADD COLUMN IF NOT EXISTS news TEXT;

      CREATE TABLE IF NOT EXISTS pl_gw_stats (
        player_id INTEGER NOT NULL REFERENCES pl_players(id) ON DELETE CASCADE,
        gw INTEGER NOT NULL,
        minutes INTEGER NOT NULL,
        goals INTEGER NOT NULL,
        assists INTEGER NOT NULL,
        total_points INTEGER NOT NULL,
        PRIMARY KEY (player_id, gw)
      );

      CREATE TABLE IF NOT EXISTS pl_settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );
    `);
  })().catch((err) => {
    // if schema init fails, allow retry next request
    schemaPromise = null;
    throw err;
  });

  return schemaPromise;
}

