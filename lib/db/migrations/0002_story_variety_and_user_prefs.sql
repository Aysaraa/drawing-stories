-- Phase 9: Story variety system + user audio preferences
-- Migration: 0002_story_variety_and_user_prefs

-- ─── stories table enhancements ───────────────────────────────────────────────

ALTER TABLE stories ADD COLUMN genre TEXT;
ALTER TABLE stories ADD COLUMN length_preset TEXT;
ALTER TABLE stories ADD COLUMN regeneration_of TEXT REFERENCES stories(id) ON DELETE SET NULL;
ALTER TABLE stories ADD COLUMN parent_rating INTEGER; -- 1-5, nullable
ALTER TABLE stories ADD COLUMN child_liked_it INTEGER; -- boolean (0/1), nullable

CREATE INDEX IF NOT EXISTS stories_genre_idx ON stories(genre);
CREATE INDEX IF NOT EXISTS stories_regeneration_of_idx ON stories(regeneration_of);

-- ─── users table: audio/TTS preferences ──────────────────────────────────────

ALTER TABLE users ADD COLUMN preferred_voice_name TEXT;
ALTER TABLE users ADD COLUMN preferred_rate REAL NOT NULL DEFAULT 0.85;
ALTER TABLE users ADD COLUMN preferred_pitch REAL NOT NULL DEFAULT 1.1;
ALTER TABLE users ADD COLUMN preferred_language TEXT NOT NULL DEFAULT 'en-US';