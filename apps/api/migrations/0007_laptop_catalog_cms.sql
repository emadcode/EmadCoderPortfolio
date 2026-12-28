-- Database-backed Laptop Catalog CMS & per-angle media metadata
CREATE TABLE IF NOT EXISTS laptop_products (
  id TEXT PRIMARY KEY,
  brand TEXT NOT NULL,
  model_number TEXT NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'business',
  published INTEGER NOT NULL DEFAULT 1,
  payload_json TEXT NOT NULL,
  gallery_json TEXT NOT NULL DEFAULT '[]',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_laptop_products_brand
  ON laptop_products (brand, published);
