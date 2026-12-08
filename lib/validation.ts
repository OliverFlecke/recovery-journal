export const MAX_BODY = 10_000;

// CSRF guard for route handlers (server actions get Next's own check). Browsers always send
// Origin on POST, so a missing or mismatched one is rejected.
export function isSameOrigin(origin: string | null, requestUrl: string) {
	try {
		return origin !== null && new URL(origin).host === new URL(requestUrl).host;
	} catch {
		return false;
	}
}
const MEDIA_KEY =
	/^media\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.[a-z0-9]{1,8}$/;
const MEDIA_TYPE = /^(image|video)\/[a-z0-9.+-]{1,100}$/;

export function isValidDate(s: unknown): s is string {
	if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
	const d = new Date(`${s}T00:00:00Z`);
	return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

export function isValidMonth(year: unknown, month: unknown): boolean {
	return (
		Number.isInteger(year) &&
		(year as number) >= 1000 &&
		(year as number) <= 9999 &&
		Number.isInteger(month) &&
		(month as number) >= 1 &&
		(month as number) <= 12
	);
}

export type EntryInput = {
	date: string;
	body: string;
	score: number;
	media_key: string | null;
	media_type: string | null;
};

// Parses untrusted form fields; returns the clean input or an error message.
export function parseEntryForm(
	get: (k: string) => unknown,
): { ok: true; value: EntryInput } | { ok: false; error: string } {
	const date = get("date");
	if (!isValidDate(date)) return { ok: false, error: "Invalid date" };

	const rawScore = get("score");
	const score =
		typeof rawScore === "string" && /^\d{1,2}$/.test(rawScore)
			? Number(rawScore)
			: Number.NaN;
	if (!Number.isInteger(score) || score < 0 || score > 10)
		return { ok: false, error: "Score must be an integer from 0 to 10" };

	const body = get("body") ?? "";
	if (typeof body !== "string") return { ok: false, error: "Invalid text" };
	if (body.length > MAX_BODY)
		return { ok: false, error: `Text is too long (max ${MAX_BODY})` };

	// Empty string (unset form field) means no media.
	const key = get("media_key") || null;
	const type = get("media_type") || null;
	if ((key === null) !== (type === null))
		return { ok: false, error: "media_key and media_type go together" };
	if (key !== null && (typeof key !== "string" || !MEDIA_KEY.test(key)))
		return { ok: false, error: "Invalid media key" };
	if (type !== null && (typeof type !== "string" || !MEDIA_TYPE.test(type)))
		return { ok: false, error: "Invalid media type" };

	return {
		ok: true,
		value: { date, body, score, media_key: key, media_type: type },
	};
}

export type PushSubscriptionInput = {
	endpoint: string;
	p256dh: string;
	auth: string;
	timezone: string;
	reminder_hour: number;
};

const B64URL = /^[A-Za-z0-9_-]{1,512}$/;

export function isValidHour(h: unknown): h is number {
	return Number.isInteger(h) && (h as number) >= 0 && (h as number) <= 23;
}

export function isValidTimezone(tz: unknown): tz is string {
	if (typeof tz !== "string" || tz.length > 64) return false;
	try {
		new Intl.DateTimeFormat("en", { timeZone: tz });
		return true;
	} catch {
		return false;
	}
}

// Parses an untrusted PushSubscription.toJSON() plus timezone.
export function parsePushSubscription(
	endpoint: unknown,
	keys: unknown,
	timezone: unknown,
	hour: unknown,
): { ok: true; value: PushSubscriptionInput } | { ok: false; error: string } {
	const k = (keys ?? {}) as Record<string, unknown>;
	try {
		if (
			typeof endpoint !== "string" ||
			endpoint.length > 2048 ||
			new URL(endpoint).protocol !== "https:"
		)
			throw new Error();
	} catch {
		return { ok: false, error: "Invalid endpoint" };
	}
	const { p256dh, auth } = k;
	if (
		typeof p256dh !== "string" ||
		typeof auth !== "string" ||
		!B64URL.test(p256dh) ||
		!B64URL.test(auth)
	)
		return { ok: false, error: "Invalid keys" };
	if (!isValidTimezone(timezone))
		return { ok: false, error: "Invalid timezone" };
	if (!isValidHour(hour)) return { ok: false, error: "Invalid reminder time" };
	return {
		ok: true,
		value: { endpoint, p256dh, auth, timezone, reminder_hour: hour },
	};
}
