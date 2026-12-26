-- About Section Redesign CMS Extensions
-- Adds optional owner-approved birth_date (for dynamic age calculation)
-- and structured timeline highlights + related technologies.

ALTER TABLE profile ADD COLUMN birth_date TEXT DEFAULT '';
ALTER TABLE timeline_events ADD COLUMN highlights_json TEXT DEFAULT '[]';
ALTER TABLE timeline_events ADD COLUMN related_tech_json TEXT DEFAULT '[]';
