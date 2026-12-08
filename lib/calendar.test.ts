import assert from "node:assert/strict";
import { test } from "node:test";
import { buildMonthWeeks, buildWeek, localToday, ymd } from "./calendar.ts";

test("month weeks are full and Monday-first", () => {
	// 2024-02-01 is a Thursday, leap year
	const w = buildMonthWeeks(2024, 2);
	assert.deepEqual(w[0][0], "2024-01-29");
	assert.equal(w.at(-1)?.[6], "2024-03-03");
	// 2024-04-01 is a Monday: starts on the 1st
	assert.equal(buildMonthWeeks(2024, 4)[0][0], "2024-04-01");
	// 2023-10-01 is a Sunday: first week is Sep 25-Oct 1
	assert.equal(buildMonthWeeks(2023, 10)[0][6], "2023-10-01");
	// month ending on a Sunday adds no extra week
	assert.equal(buildMonthWeeks(2024, 6).at(-1)?.[6], "2024-06-30");
});

test("local dates", () => {
	assert.equal(ymd(2024, 3, 5), "2024-03-05");
	assert.equal(localToday(new Date(2024, 0, 1, 0, 30)), "2024-01-01");
});

test("buildWeek is Monday-first and crosses months", () => {
	assert.equal(buildWeek("2026-12-02")[0], "2026-11-30");
	assert.equal(buildWeek("2026-12-06")[6], "2026-12-06");
});
