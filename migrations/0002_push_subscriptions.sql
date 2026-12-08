CREATE TABLE push_subscriptions (
  endpoint   TEXT PRIMARY KEY,
  p256dh     TEXT NOT NULL,
  auth       TEXT NOT NULL,
  timezone   TEXT NOT NULL,                          -- IANA, e.g. 'Asia/Singapore'
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
