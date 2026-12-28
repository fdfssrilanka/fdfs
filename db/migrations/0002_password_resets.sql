-- "Forgot password" for owner and admin logins: one-use links for an hour; only the SHA-256 of the link's token is kept.
CREATE TABLE password_resets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  used_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX password_resets_user ON password_resets (user_id, created_at);

-- A sign-in cookie issued before the password last changed no longer counts.
ALTER TABLE users ADD COLUMN password_changed_at TEXT;
