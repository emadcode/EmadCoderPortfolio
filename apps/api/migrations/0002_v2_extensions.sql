-- EMAD CODER V2 — Non-destructive Extension Migration
-- Preserves all existing tables and data.

CREATE TABLE IF NOT EXISTS imported_profile_data (
  id TEXT PRIMARY KEY,
  source_name TEXT NOT NULL,
  field_key TEXT NOT NULL,
  value_json TEXT NOT NULL,
  review_status TEXT NOT NULL DEFAULT 'pending' CHECK (review_status IN ('pending', 'approved', 'rejected')),
  reviewed_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_imported_profile_status ON imported_profile_data(review_status);

CREATE TABLE IF NOT EXISTS pc_build_categories (
  id TEXT PRIMARY KEY,
  title_en TEXT NOT NULL,
  title_ar TEXT NOT NULL,
  summary_en TEXT NOT NULL,
  summary_ar TEXT NOT NULL,
  highlights_json TEXT NOT NULL DEFAULT '[]',
  selection_json TEXT NOT NULL,
  accent_color TEXT NOT NULL DEFAULT '#377DFF',
  is_example_only INTEGER NOT NULL DEFAULT 1,
  display_order INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS motion_settings (
  id TEXT PRIMARY KEY,
  mouse_sensitivity REAL NOT NULL DEFAULT 1.0,
  animation_speed REAL NOT NULL DEFAULT 1.0,
  parallax_intensity REAL NOT NULL DEFAULT 1.0,
  scroll_animations_enabled INTEGER NOT NULL DEFAULT 1,
  reduced_motion_default INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS cursor_settings (
  id TEXT PRIMARY KEY,
  cursor_enabled INTEGER NOT NULL DEFAULT 1,
  cursor_size INTEGER NOT NULL DEFAULT 28,
  magnetic_buttons_enabled INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS audio_settings (
  id TEXT PRIMARY KEY,
  sound_fx_default INTEGER NOT NULL DEFAULT 0,
  ambient_music_default INTEGER NOT NULL DEFAULT 0,
  volume_default REAL NOT NULL DEFAULT 0.4,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS model_assets (
  id TEXT PRIMARY KEY,
  slot_key TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  format TEXT NOT NULL DEFAULT 'procedural',
  file_url TEXT DEFAULT '',
  license_note TEXT DEFAULT 'Original procedural Three.js model',
  is_active INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS gaming_media (
  id TEXT PRIMARY KEY,
  game_slug TEXT NOT NULL,
  media_kind TEXT NOT NULL CHECK (media_kind IN ('cover', 'hero', 'screenshot')),
  file_url TEXT NOT NULL,
  attribution_note TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_gaming_media_slug ON gaming_media(game_slug);
