const pad = (n: number) => String(n).padStart(2, "0");

export const ymd = (y: number, m: number, d: number) =>
	`${y}-${pad(m)}-${pad(d)}`;

// Local date of the client, built from numbers (no toISOString => no UTC shift).
export function localToday(now = new Date()) {
	return ymd(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

// The Monday-first week (7 'YYYY-MM-DD' strings) containing `date`.
export function buildWeek(date: string): string[] {
	const [y, m, d] = date.split("-").map(Number);
	const monday = d - ((new Date(y, m - 1, d).getDay() + 6) % 7);
	return Array.from({ length: 7 }, (_, i) => {
		const x = new Date(y, m - 1, monday + i);
		return ymd(x.getFullYear(), x.getMonth() + 1, x.getDate());
	});
}

// Month (1-12) as full Monday-first weeks; days of neighbouring months fill the edges.
export function buildMonthWeeks(year: number, month: number): string[][] {
	const last = ymd(year, month, new Date(year, month, 0).getDate());
	const weeks = [buildWeek(ymd(year, month, 1))];
	for (let w = weeks[0]; w[6] < last; ) {
		const [y, m, d] = w[6].split("-").map(Number);
		const x = new Date(y, m - 1, d + 1);
		w = buildWeek(ymd(x.getFullYear(), x.getMonth() + 1, x.getDate()));
		weeks.push(w);
	}
	return weeks;
}
