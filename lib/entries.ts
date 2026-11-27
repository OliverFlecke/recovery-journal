import { type Entry, getDb } from "./db";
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
