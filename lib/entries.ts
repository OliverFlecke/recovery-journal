import { type Entry, getDb, type Media } from "./db.ts";
import { getMedia } from "./media.ts";
import type { EntryInput } from "./validation";

export async function getEntry(date: string): Promise<Entry | null> {
	const row = await getDb()
		.prepare("SELECT date, body, score, updated_at FROM entries WHERE date = ?")
		.bind(date)
		.first<Omit<Entry, "media">>();
	if (!row) return null;
	const { results } = await getDb()
		.prepare(
			"SELECT media_key, media_type, caption FROM entry_media WHERE date = ? ORDER BY id",
		)
		.bind(date)
		.all<Media>();
	return { ...row, media: results };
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

// Replaces the day's entry and its media rows in one batch (atomic on D1).
async function upsertEntry(e: EntryInput): Promise<void> {
	const db = getDb();
	await db.batch([
		db
			.prepare(
				`INSERT INTO entries (date, body, score) VALUES (?, ?, ?)
         ON CONFLICT(date) DO UPDATE SET
           body = excluded.body, score = excluded.score,
           updated_at = datetime('now')`,
			)
			.bind(e.date, e.body, e.score),
		db.prepare("DELETE FROM entry_media WHERE date = ?").bind(e.date),
		...e.media.map((m) =>
			db
				.prepare(
					"INSERT INTO entry_media (date, media_key, media_type, caption) VALUES (?, ?, ?, ?)",
				)
				.bind(e.date, m.media_key, m.media_type, m.caption),
		),
	]);
}

// Saves the entry, then deletes R2 objects no longer attached to it.
// Throws if a new media_key is not in R2 or its type does not match the stored one.
export async function saveEntryWithMedia(e: EntryInput): Promise<void> {
	const old = (await getEntry(e.date))?.media.map((m) => m.media_key) ?? [];
	const kept = e.media.map((m) => m.media_key);
	for (const m of e.media) {
		if (old.includes(m.media_key)) continue;
		const head = await getMedia().head(m.media_key);
		if (!head || head.httpMetadata?.contentType !== m.media_type)
			throw new Error("Unknown media");
	}
	await upsertEntry(e);
	for (const key of old) if (!kept.includes(key)) await getMedia().delete(key);
}
