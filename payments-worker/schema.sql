-- LinkLasso Pro license ledger — one table in the common FodyLabs D1 (`fodylabs_db`,
-- shared with FodyShot's `fodyshot_licenses`). One row per Paddle transaction
-- (webhooks retry => UNIQUE + INSERT OR IGNORE).
-- status: 'paid' | 'revoked' (canceled / revised / refunded via Paddle adjustment).
CREATE TABLE IF NOT EXISTS linklasso_licenses (
  id TEXT PRIMARY KEY,
  paddle_transaction_id TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'paid',
  created_at INTEGER NOT NULL,
  revoked_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_linklasso_licenses_created ON linklasso_licenses (created_at);
