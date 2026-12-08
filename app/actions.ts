"use server";

import { getCloudflareContext } from "@opennextjs/cloudflare";
import { revalidatePath } from "next/cache";
import { requireAccess } from "@/lib/access";
import * as db from "@/lib/entries";
import {
	deleteSubscription as deletePushSubscription,
	getSubscription,
	saveSubscription as savePushSubscription,
	updateReminder,
} from "@/lib/push";
import { sendPush } from "@/lib/reminder";
import {
	isValidDate,
	isValidHour,
	isValidMonth,
	isValidTimezone,
	parseEntryForm,
	parsePushSubscription,
} from "@/lib/validation";

// Every action re-checks Cloudflare Access: they are public POST endpoints.
export async function getEntry(date: string) {
	await requireAccess();
	return isValidDate(date) ? db.getEntry(date) : null;
}

export async function getMonthSummary(year: number, month: number) {
	await requireAccess();
	return isValidMonth(year, month) ? db.getMonthSummary(year, month) : [];
}

export async function saveEntry(
	formData: FormData,
): Promise<{ ok: true } | { ok: false; error: string }> {
	await requireAccess();
	const parsed = parseEntryForm((k) => formData.get(k) ?? undefined);
	if (!parsed.ok) return parsed;
	try {
		await db.saveEntryWithMedia(parsed.value);
	} catch {
		return { ok: false, error: "Could not save entry" };
	}
	revalidatePath("/");
	return { ok: true };
}

export async function subscribePush(sub: {
	endpoint: unknown;
	keys: unknown;
	timezone: unknown;
	hour: unknown;
}): Promise<{ ok: true } | { ok: false; error: string }> {
	await requireAccess();
	const parsed = parsePushSubscription(
		sub.endpoint,
		sub.keys,
		sub.timezone,
		sub.hour,
	);
	if (!parsed.ok) return parsed;
	try {
		await savePushSubscription(parsed.value);
	} catch {
		return { ok: false, error: "Could not save subscription" };
	}
	return { ok: true };
}

export async function unsubscribePush(endpoint: unknown) {
	await requireAccess();
	if (typeof endpoint === "string") await deletePushSubscription(endpoint);
}

// Called on app open (TimezoneSync refreshes the timezone) and when the hour changes in Settings. Returns the stored
// hour, or null if the input is invalid or the subscription no longer exists.
export async function syncReminder(
	endpoint: unknown,
	timezone: unknown,
	hour?: unknown,
): Promise<number | null> {
	await requireAccess();
	if (
		typeof endpoint !== "string" ||
		!isValidTimezone(timezone) ||
		(hour !== undefined && !isValidHour(hour))
	)
		return null;
	return updateReminder(endpoint, timezone, hour ?? null);
}

// Only sends to a stored subscription: never fetch a caller-supplied URL.
export async function sendTestPush(
	endpoint: unknown,
): Promise<{ ok: true } | { ok: false; error: string }> {
	await requireAccess();
	const sub =
		typeof endpoint === "string" ? await getSubscription(endpoint) : null;
	if (!sub) return { ok: false, error: "Not subscribed" };
	try {
		const status = await sendPush(getCloudflareContext().env, sub, {
			title: "Recovery Journal",
			body: "Test: notifications are working.",
		});
		return status < 300
			? { ok: true }
			: { ok: false, error: `Push failed (${status})` };
	} catch {
		return { ok: false, error: "Could not send test" };
	}
}
