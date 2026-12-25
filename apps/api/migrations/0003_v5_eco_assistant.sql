-- EMAD CODER V5 — Non-destructive E.C.O Assistant Settings Migration
-- Preserves all existing tables and data.

CREATE TABLE IF NOT EXISTS assistant_settings (
  id TEXT PRIMARY KEY,
  assistant_name TEXT NOT NULL DEFAULT 'E.C.O',
  subtitle_en TEXT NOT NULL DEFAULT 'Emad Cognitive Operator',
  subtitle_ar TEXT NOT NULL DEFAULT 'المشغل المعرفي لعماد',
  default_voice TEXT NOT NULL DEFAULT 'en-male',
  welcome_en TEXT NOT NULL DEFAULT 'E.C.O online. Ask about Emad''s hardware experience, software projects, or PC configurations.',
  welcome_ar TEXT NOT NULL DEFAULT 'أهلاً بك، أنا E.C.O. اسألني عن خبرة عماد في الهاردوير، المشاريع، أو استشارة تجميعة كمبيوتر.',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
