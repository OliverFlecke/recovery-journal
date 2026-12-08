import { getDb } from "./db.ts";
import type { PushSubscriptionInput } from "./validation";

export async function saveSubscription(s: PushSubscriptionInput) {
	await getDb()
		.prepare(
			`INSERT INTO push_subscriptions (endpoint, p256dh, auth, timezone, reminder_hour)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(endpoint) DO UPDATE SET
         p256dh = excluded.p256dh, auth = excluded.auth, timezone = excluded.timezone,
         reminder_hour = excluded.reminder_hour`,
		)
		.bind(s.endpoint, s.p256dh, s.auth, s.timezone, s.reminder_hour)
		.run();
}

export async function deleteSubscription(endpoint: string) {
	await getDb()
		.prepare("DELETE FROM push_subscriptions WHERE endpoint = ?")
		.bind(endpoint)
		.run();
}

export async function getSubscription(endpoint: string) {
	return getDb()
		.prepare(
			"SELECT endpoint, p256dh, auth, timezone, reminder_hour FROM push_subscriptions WHERE endpoint = ?",
		)
		.bind(endpoint)
		.first<PushSubscriptionInput>();
}

// Refreshes the timezone (travel) and optionally the hour; returns the stored hour, or null if
// there is no such subscription.
export async function updateReminder(
	endpoint: string,
	timezone: string,
	hour: number | null,
) {
	const row = await getDb()
		.prepare(
			`UPDATE push_subscriptions
       SET timezone = ?, reminder_hour = COALESCE(?, reminder_hour)
       WHERE endpoint = ? RETURNING reminder_hour`,
		)
		.bind(timezone, hour, endpoint)
		.first<{ reminder_hour: number }>();
	return row?.reminder_hour ?? null;
}
