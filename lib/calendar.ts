const pad = (n: number) => String(n).padStart(2, "0");

export const ymd = (y: number, m: number, d: number) =>
	`${y}-${pad(m)}-${pad(d)}`;

// Local date of the client, built from numbers (no toISOString => no UTC shift).
export function localToday(now = new Date()) {
	return ymd(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

// Monday-first flat grid for month (1-12): null = leading blank, else 'YYYY-MM-DD'.
export function buildMonthGrid(year: number, month: number): (string | null)[] {
	const lead = (new Date(year, month - 1, 1).getDay() + 6) % 7;
	const days = new Date(year, month, 0).getDate();
	return [
		...Array<null>(lead).fill(null),
		...Array.from({ length: days }, (_, i) => ymd(year, month, i + 1)),
	];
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
