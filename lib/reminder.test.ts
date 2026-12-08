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
