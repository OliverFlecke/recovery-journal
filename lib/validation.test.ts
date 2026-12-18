import assert from "node:assert/strict";
import { test } from "node:test";
import {
	isSameOrigin,
	isValidDate,
	isValidHour,
	isValidMonth,
	isValidTimezone,
	parseEntryForm,
	parsePushSubscription,
} from "./validation.ts";

test("same origin", () => {
	const url = "https://journal.example.com/api/media";
	assert.ok(isSameOrigin("https://journal.example.com", url));
	for (const o of [
		null,
		"",
		"null",
		"https://evil.example",
		"http://journal.example.com:8080",
	])
		assert.ok(!isSameOrigin(o, url), String(o));
});

const U = "123e4567-e89b-12d3-a456-426614174000";
const form = (o: Record<string, unknown>) => parseEntryForm((k) => o[k]);

test("dates", () => {
	assert.ok(isValidDate("2024-02-29"));
	for (const d of [
		"2023-02-29",
		"2024-13-01",
		"2024-1-01",
		"2024-04-31",
		"",
		5,
		null,
	])
		assert.ok(!isValidDate(d), String(d));
});
test("months", () => {
	assert.ok(isValidMonth(2024, 12));
	for (const [y, m] of [
		[2024, 0],
		[2024, 13],
		[2024, 1.5],
		[99, 1],
		["2024", 1],
	])
		assert.ok(!isValidMonth(y, m));
});
const media = (...items: unknown[]) => JSON.stringify(items);
const photo = {
	media_key: `media/${U}.jpg`,
	media_type: "image/jpeg",
	caption: "",
};

test("entry form", () => {
	assert.ok(form({ date: "2024-01-01", score: "0", body: "x" }).ok);
	assert.ok(form({ date: "2024-01-01", score: "10", media: media(photo) }).ok);
	const ok = form({
		date: "2024-01-01",
		score: "5",
		media: media(photo, { ...photo, caption: "x".repeat(500) }),
	});
	assert.ok(ok.ok);
	assert.deepEqual(ok.ok && ok.value.media[0], photo);
	for (const bad of [
		{ date: "2024-01-01", score: "11" },
		{ date: "2024-01-01", score: "-1" },
		{ date: "2024-01-01", score: "5.5" },
		{ date: "2024-01-01", score: "" },
		{ date: "2024-01-01", score: "5", body: "x".repeat(10_001) },
		{
			date: "2024-01-01",
			score: "5",
			media: media({ ...photo, media_key: "media/../x.jpg" }),
		},
		{ date: "2024-01-01", score: "5", media: "not json" },
		{ date: "2024-01-01", score: "5", media: "{}" },
		{ date: "2024-01-01", score: "5", media: media("x") },
		{
			date: "2024-01-01",
			score: "5",
			media: media({ ...photo, media_type: "text/html" }),
		},
		{ date: "2024-01-01", score: "5", media: media({ ...photo, caption: 5 }) },
		{
			date: "2024-01-01",
			score: "5",
			media: media({ ...photo, caption: "x".repeat(501) }),
		},
		{ date: "2024-01-01", score: "5", media: media(...Array(21).fill(photo)) },
	])
		assert.ok(!form(bad).ok, JSON.stringify(bad));
});

test("push subscription", () => {
	const keys = { p256dh: "BNc_-abc", auth: "xyz_-1" };
	const ok = parsePushSubscription(
		"https://push.example.com/x",
		keys,
		"Asia/Singapore",
		21,
	);
	assert.ok(ok.ok);
	for (const [e, k, tz, h] of [
		["http://push.example.com/x", keys, "Asia/Singapore", 21],
		["not a url", keys, "Asia/Singapore", 21],
		["https://push.example.com/x", { p256dh: "a b", auth: "x" }, "UTC", 21],
		["https://push.example.com/x", null, "UTC", 21],
		["https://push.example.com/x", keys, "Mars/Base", 21],
		["https://push.example.com/x", keys, "UTC", 24],
		["https://push.example.com/x", keys, "UTC", -1],
		["https://push.example.com/x", keys, "UTC", 20.5],
		["https://push.example.com/x", keys, "UTC", "21"],
	] as const)
		assert.ok(!parsePushSubscription(e, k, tz, h).ok);
});

test("reminder hour", () => {
	for (const h of [0, 1, 12, 23]) assert.ok(isValidHour(h));
	for (const h of [-1, 24, 1.5, "21", null, undefined, Number.NaN])
		assert.ok(!isValidHour(h));
});

test("timezone", () => {
	for (const tz of ["UTC", "Asia/Singapore", "America/New_York"])
		assert.ok(isValidTimezone(tz));
	for (const tz of ["", "Mars/Base", "x".repeat(65), 5, null])
		assert.ok(!isValidTimezone(tz));
});
