-- Persistent Amazon Egypt / authorized hardware pricing snapshots & sync logs
CREATE TABLE IF NOT EXISTS hardware_price_snapshots (
  id TEXT PRIMARY KEY,
  component_id TEXT NOT NULL,
  retailer TEXT NOT NULL DEFAULT 'amazon_eg',
  asin TEXT DEFAULT '',
  price_egp REAL NOT NULL,
  currency TEXT NOT NULL DEFAULT 'EGP',
  availability TEXT NOT NULL DEFAULT 'in_stock',
  seller TEXT DEFAULT '',
  product_url TEXT DEFAULT '',
  price_source TEXT NOT NULL DEFAULT 'authorized_api',
  fetched_at TEXT NOT NULL DEFAULT (datetime('now')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_hw_price_comp_fetched
  ON hardware_price_snapshots (component_id, fetched_at DESC);

CREATE TABLE IF NOT EXISTS hardware_sync_logs (
  id TEXT PRIMARY KEY,
  retailer TEXT NOT NULL DEFAULT 'amazon_eg',
  trigger_type TEXT NOT NULL DEFAULT 'manual',
  status TEXT NOT NULL,
  updated_count INTEGER NOT NULL DEFAULT 0,
  failed_count INTEGER NOT NULL DEFAULT 0,
  stale_count INTEGER NOT NULL DEFAULT 0,
  missing_model_count INTEGER NOT NULL DEFAULT 0,
  message TEXT DEFAULT '',
  started_at TEXT NOT NULL DEFAULT (datetime('now')),
  finished_at TEXT NOT NULL DEFAULT (datetime('now'))
);
