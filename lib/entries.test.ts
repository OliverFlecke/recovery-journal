import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { getEntry, saveEntryWithMedia } from "./entries.ts";
import { createFakeD1, installCloudflareContext } from "./fake-d1.ts";

// Minimal R2 stand-in: only head and delete are used by saveEntryWithMedia.
let r2: Map<string, string>;
beforeEach(() => {
	const { d1 } = createFakeD1();
	r2 = new Map();
	installCloudflareContext({
		DB: d1,
		MEDIA: {
			head: async (k: string) =>
				r2.has(k) ? { httpMetadata: { contentType: r2.get(k) } } : null,
			delete: async (k: string) => void r2.delete(k),
		},
	});
});

const a = {
	media_key: "media/a.jpg",
	media_type: "image/jpeg",
	caption: "Day 1",
};
const b = { media_key: "media/b.png", media_type: "image/png", caption: "" };
const base = { date: "2024-01-01", body: "", score: 5 };
// node:sqlite rows have null prototypes, so spread them before deepEqual.
const mediaOf = async () =>
	(await getEntry(base.date))?.media.map((m) => ({ ...m }));

test("saves several media with captions, in order", async () => {
	r2.set(a.media_key, a.media_type);
	r2.set(b.media_key, b.media_type);
	await saveEntryWithMedia({ ...base, media: [a, b] });
	assert.deepEqual(await mediaOf(), [a, b]);
});

test("caption-only edit keeps media and does not touch R2", async () => {
	r2.set(a.media_key, a.media_type);
	await saveEntryWithMedia({ ...base, media: [a] });
	await saveEntryWithMedia({ ...base, media: [{ ...a, caption: "Edited" }] });
	assert.deepEqual(await mediaOf(), [{ ...a, caption: "Edited" }]);
	assert.ok(r2.has(a.media_key));
});

test("removing one item deletes only its R2 object", async () => {
	r2.set(a.media_key, a.media_type);
	r2.set(b.media_key, b.media_type);
	await saveEntryWithMedia({ ...base, media: [a, b] });
	await saveEntryWithMedia({ ...base, media: [b] });
	assert.deepEqual(await mediaOf(), [b]);
	assert.ok(!r2.has(a.media_key));
	assert.ok(r2.has(b.media_key));
});

test("rejects a new key that is not in R2 or has the wrong type", async () => {
	r2.set(a.media_key, "image/png");
	await assert.rejects(
		saveEntryWithMedia({ ...base, media: [a] }),
		/Unknown media/,
	);
	assert.equal(await getEntry(base.date), null);
});
