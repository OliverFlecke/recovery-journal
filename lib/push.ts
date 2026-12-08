import { getDb } from "./db";
import type { PushSubscriptionInput } from "./validation";

export async function saveSubscription(s: PushSubscriptionInput) {
	await getDb()
		.prepare(
			`INSERT INTO push_subscriptions (endpoint, p256dh, auth, timezone)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(endpoint) DO UPDATE SET
         p256dh = excluded.p256dh, auth = excluded.auth, timezone = excluded.timezone`,
		)
		.bind(s.endpoint, s.p256dh, s.auth, s.timezone)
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
			"SELECT endpoint, p256dh, auth, timezone FROM push_subscriptions WHERE endpoint = ?",
		)
		.bind(endpoint)
		.first<PushSubscriptionInput>();
}
