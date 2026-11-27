import { type Entry, getDb } from "./db";
import { getMedia } from "./media";
import type { EntryInput } from "./validation";

export async function getEntry(date: string): Promise<Entry | null> {
  return getDb()
    .prepare("SELECT * FROM entries WHERE date = ?")
    .bind(date)
    .first<Entry>();
}

export async function getMonthSummary(year: number, month: number) {
  const pad = (n: number) => String(n).padStart(2, "0");
  const start = `${year}-${pad(month)}-01`;
  const end =
    month === 12 ? `${year + 1}-01-01` : `${year}-${pad(month + 1)}-01`;
  const { results } = await getDb()
    .prepare(
      "SELECT date, score FROM entries WHERE date >= ? AND date < ? ORDER BY date",
    )
    .bind(start, end)
    .all<{ date: string; score: number }>();
  return results;
}

export async function upsertEntry(e: EntryInput): Promise<void> {
  await getDb()
    .prepare(
      `INSERT INTO entries (date, body, score, media_key, media_type)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(date) DO UPDATE SET
         body = excluded.body, score = excluded.score,
         media_key = excluded.media_key, media_type = excluded.media_type,
         updated_at = datetime('now')`,
    )
    .bind(e.date, e.body, e.score, e.media_key, e.media_type)
    .run();
}

// Upserts, then deletes the previous media object if it was replaced or removed.
// Throws if a new media_key is not in R2 or its type does not match the stored one.
export async function saveEntryWithMedia(e: EntryInput): Promise<void> {
  const old = (await getEntry(e.date))?.media_key ?? null;
  if (e.media_key && e.media_key !== old) {
    const head = await getMedia().head(e.media_key);
    if (!head || head.httpMetadata?.contentType !== e.media_type)
      throw new Error("Unknown media");
  }
  await upsertEntry(e);
  if (old && old !== e.media_key) await getMedia().delete(old);
}
