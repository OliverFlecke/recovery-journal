import { buildPushPayload } from "@block65/webcrypto-web-push";
import type { PushSubscriptionInput as Sub } from "./validation";

// The cron runs hourly in UTC; a subscriber's local date and hour come from their stored timezone.
export function localParts(now: Date, timeZone: string) {
	const p = Object.fromEntries(
		new Intl.DateTimeFormat("en-CA", {
			timeZone,
			year: "numeric",
			month: "2-digit",
			day: "2-digit",
			hour: "2-digit",
			hourCycle: "h23",
		})
			.formatToParts(now)
			.map((x) => [x.type, x.value]),
	);
	return { date: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour) };
}

const REMINDER = {
	title: "Recovery Journal",
	body: "No entry yet today. Take a minute to log how it went.",
};

// Sends one push and returns the push service's status. 404/410 mean the subscription is gone
// (app removed, permission revoked), so the row is deleted.
export async function sendPush(
	env: CloudflareEnv,
	s: Sub,
	data: { title: string; body: string },
) {
	const payload = await buildPushPayload(
		{
			data,
			// Drop it if undelivered after an hour; the topic replaces any pending one.
			options: { ttl: 3600, topic: "daily-reminder" },
		},
		{
			endpoint: s.endpoint,
			expirationTime: null,
			keys: { p256dh: s.p256dh, auth: s.auth },
		},
		{
			subject: env.VAPID_SUBJECT,
			publicKey: env.VAPID_PUBLIC_KEY,
			privateKey: env.VAPID_PRIVATE_KEY,
		},
	);
	// Bounded so one hanging push service cannot stall the rest of the run.
	const res = await fetch(s.endpoint, {
		...payload,
		signal: AbortSignal.timeout(10_000),
	});
	if (res.status === 404 || res.status === 410)
		await env.DB.prepare("DELETE FROM push_subscriptions WHERE endpoint = ?")
			.bind(s.endpoint)
			.run();
	else if (!res.ok) console.error("push failed", res.status);
	return res.status;
}

// Runs from the Worker's scheduled handler, outside a request, so it takes env explicitly
// instead of using getCloudflareContext().
export async function runReminders(env: CloudflareEnv, now = new Date()) {
	const { results } = await env.DB.prepare(
		"SELECT endpoint, p256dh, auth, timezone, reminder_hour FROM push_subscriptions",
	).all<Sub>();
	const hasEntry = new Map<string, boolean>();

	for (const s of results) {
		// Everything per subscription is inside the try: one failure must not skip the others.
		try {
			const { date, hour } = localParts(now, s.timezone);
			if (hour !== s.reminder_hour) continue;
			if (!hasEntry.has(date))
				hasEntry.set(
					date,
					!!(await env.DB.prepare("SELECT 1 FROM entries WHERE date = ?")
						.bind(date)
						.first()),
				);
			if (hasEntry.get(date)) continue;
			await sendPush(env, s, REMINDER);
		} catch (e) {
			console.error("push error", e);
		}
	}
}
