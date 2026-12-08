CREATE TABLE push_subscriptions (
  endpoint   TEXT PRIMARY KEY,
  p256dh     TEXT NOT NULL,
  auth       TEXT NOT NULL,
  timezone   TEXT NOT NULL,                          -- IANA, e.g. 'Asia/Singapore'
  reminder_hour INTEGER NOT NULL DEFAULT 21 CHECK (reminder_hour BETWEEN 0 AND 23), -- local hour
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
