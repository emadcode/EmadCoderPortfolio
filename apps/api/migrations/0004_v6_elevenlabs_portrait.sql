-- EMAD CODER V6 — Non-destructive ElevenLabs Voice Studio & 3D Portrait Settings
-- Preserves all existing tables and data.

CREATE TABLE IF NOT EXISTS eco_voice_studio (
  id TEXT PRIMARY KEY,
  assistant_name TEXT NOT NULL DEFAULT 'E.C.O',
  voice_id TEXT NOT NULL DEFAULT 'pNInz6obpgDQGcFmaJgB',
  model_id TEXT NOT NULL DEFAULT 'eleven_flash_v2_5',
  stability REAL NOT NULL DEFAULT 0.45,
  similarity_boost REAL NOT NULL DEFAULT 0.78,
  style REAL NOT NULL DEFAULT 0.20,
  speed REAL NOT NULL DEFAULT 1.0,
  default_language TEXT NOT NULL DEFAULT 'auto',
  personality_prompt TEXT NOT NULL DEFAULT 'Calm, intelligent, concise personal portfolio guide inspired by the conversational polish of modern AI operators. Speak naturally in Egyptian Arabic or English without exaggerating or inventing facts.',
  welcome_en TEXT NOT NULL DEFAULT 'E.C.O online. Ask about Emad''s hardware work, public projects, or compatible PC builds.',
  welcome_ar TEXT NOT NULL DEFAULT 'أهلاً بك، أنا E.C.O. اسألني عن خبرة عماد في الهاردوير، مشاريعه، أو تجميعات الكمبيوتر.',
  daily_char_limit INTEGER NOT NULL DEFAULT 15000,
  idle_timeout_sec INTEGER NOT NULL DEFAULT 120,
  enabled INTEGER NOT NULL DEFAULT 1,
  portrait_color_preset TEXT NOT NULL DEFAULT 'electric-blue',
  portrait_default_mode TEXT NOT NULL DEFAULT 'hybrid',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS eco_usage_daily (
  usage_date TEXT PRIMARY KEY,
  characters_used INTEGER NOT NULL DEFAULT 0,
  requests_count INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
