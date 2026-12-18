CREATE TABLE entry_media (
  id         INTEGER PRIMARY KEY,                    -- insertion order = display order
  date       TEXT NOT NULL REFERENCES entries(date),
  media_key  TEXT NOT NULL,
  media_type TEXT NOT NULL,
  caption    TEXT NOT NULL DEFAULT ''
);
CREATE INDEX entry_media_date ON entry_media(date);
INSERT INTO entry_media (date, media_key, media_type)
  SELECT date, media_key, media_type FROM entries WHERE media_key IS NOT NULL;
ALTER TABLE entries DROP COLUMN media_key;
ALTER TABLE entries DROP COLUMN media_type;
