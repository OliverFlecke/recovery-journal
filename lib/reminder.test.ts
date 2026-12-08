import assert from "node:assert/strict";
import { test } from "node:test";
import { localParts } from "./reminder.ts";

test("reminder local time", () => {
	const t = new Date("2026-12-08T13:00:00Z");
	assert.deepEqual(localParts(t, "Asia/Singapore"), {
		date: "2026-12-08",
		hour: 21,
	});
	assert.deepEqual(localParts(t, "America/Los_Angeles"), {
		date: "2026-12-08",
		hour: 5,
	});
	// Date rolls over with the zone, midnight is hour 0 (not 24).
	assert.deepEqual(
		localParts(new Date("2026-12-08T16:00:00Z"), "Asia/Singapore"),
		{
			date: "2026-12-09",
			hour: 0,
		},
	);
});

test("localParts: half-hour zones match the hour containing 21:30", () => {
	// 16:00Z is 21:30 in India, so an hourly cron still hits hour 21 exactly once.
	assert.equal(
		localParts(new Date("2026-12-08T16:00:00Z"), "Asia/Kolkata").hour,
		21,
	);
});

test("localParts: follows DST, and the repeated fall-back hour matches twice (known limitation)", () => {
	const tz = "America/New_York";
	assert.equal(localParts(new Date("2026-07-01T01:00:00Z"), tz).hour, 21); // EDT, UTC-4
	assert.equal(localParts(new Date("2026-12-08T02:00:00Z"), tz).hour, 21); // EST, UTC-5
	const first = localParts(new Date("2026-11-01T05:00:00Z"), tz);
	const second = localParts(new Date("2026-11-01T06:00:00Z"), tz);
	assert.deepEqual(first, second);
});
