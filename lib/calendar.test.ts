import assert from "node:assert/strict";
import { test } from "node:test";
import { buildMonthGrid, buildWeek, localToday, ymd } from "./calendar.ts";

test("grid is Monday-first", () => {
	// 2024-02-01 is a Thursday, leap year
	const g = buildMonthGrid(2024, 2);
	assert.deepEqual(g.slice(0, 4), [null, null, null, "2024-02-01"]);
	assert.equal(g.length, 3 + 29);
	assert.equal(g.at(-1), "2024-02-29");
	// 2024-04-01 is a Monday: no blanks
	assert.equal(buildMonthGrid(2024, 4)[0], "2024-04-01");
	// 2023-10-01 is a Sunday: 6 blanks
	assert.equal(buildMonthGrid(2023, 10).indexOf("2023-10-01"), 6);
	assert.equal(buildMonthGrid(2024, 12).at(-1), "2024-12-31");
});

test("local dates", () => {
	assert.equal(ymd(2024, 3, 5), "2024-03-05");
	assert.equal(localToday(new Date(2024, 0, 1, 0, 30)), "2024-01-01");
});

test("buildWeek is Monday-first and crosses months", () => {
	assert.equal(buildWeek("2026-12-02")[0], "2026-11-30");
	assert.equal(buildWeek("2026-12-06")[6], "2026-12-06");
});
