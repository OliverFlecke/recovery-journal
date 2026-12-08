import { readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import type { BrowserContext } from "@playwright/test";

// Headless Chromium has no push service, so PushManager.subscribe/getSubscription are replaced by a
// stub that keeps the subscription in localStorage (it survives reloads and can be carried to
// another context via storageState). Everything else (service worker, server actions, D1) is real.
export async function mockPush(
	ctx: BrowserContext,
	opts: { endpoint?: string } = {},
) {
	await ctx.addInitScript((forced) => {
		const KEY = "e2e-push-sub";
		const make = () => {
			const raw = localStorage.getItem(KEY);
			if (!raw) return null;
			const sub = JSON.parse(raw);
			return {
				...sub,
				toJSON: () => sub,
				unsubscribe: async () => {
					localStorage.removeItem(KEY);
					return true;
				},
			};
		};
		// Headless Chromium reports notifications as denied even after grantPermissions.
		Object.defineProperty(Notification, "permission", { get: () => "granted" });
		Notification.requestPermission = async () => "granted";
		PushManager.prototype.getSubscription = async () => make();
		PushManager.prototype.subscribe = async () => {
			localStorage.setItem(
				KEY,
				JSON.stringify({
					endpoint:
						forced ?? `https://push.example.test/${crypto.randomUUID()}`,
					keys: { p256dh: "BPubKeyAAAA", auth: "AuthAAAA" },
				}),
			);
			return make() as unknown as PushSubscription;
		};
	}, opts.endpoint);
}

// Reads the persisted local D1 used by the dev server (see playwright.config.ts).
export function pushRows(): {
	endpoint: string;
	timezone: string;
	reminder_hour: number;
}[] {
	const dir = ".wrangler/e2e/v3/d1/miniflare-D1DatabaseObject";
	const file = readdirSync(dir).find((f) => f.endsWith(".sqlite"));
	const db = new DatabaseSync(`${dir}/${file}`, { readOnly: true });
	try {
		return db
			.prepare(
				"SELECT endpoint, timezone, reminder_hour FROM push_subscriptions",
			)
			.all() as never;
	} finally {
		db.close();
	}
}
