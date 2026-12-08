"use server";

import { revalidatePath } from "next/cache";
import { requireAccess } from "@/lib/access";
import * as db from "@/lib/entries";
import {
	deleteSubscription as deletePushSubscription,
	saveSubscription as savePushSubscription,
} from "@/lib/push";
import {
	isValidDate,
	isValidMonth,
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
}): Promise<{ ok: true } | { ok: false; error: string }> {
	await requireAccess();
	const parsed = parsePushSubscription(sub.endpoint, sub.keys, sub.timezone);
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
