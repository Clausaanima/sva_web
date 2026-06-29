-- Invalidate all JWT access tokens on logout by bumping session_version.
ALTER TABLE users
    ADD COLUMN IF NOT EXISTS session_version INTEGER NOT NULL DEFAULT 0;
