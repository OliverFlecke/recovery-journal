CREATE TABLE entries (
  date       TEXT PRIMARY KEY,                       -- 'YYYY-MM-DD'
  body       TEXT NOT NULL DEFAULT '',
  score      INTEGER NOT NULL CHECK (score BETWEEN 0 AND 10),
  media_key  TEXT,
  media_type TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
