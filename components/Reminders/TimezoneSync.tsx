"use client";

import { useEffect } from "react";
import { syncReminder } from "@/app/actions";

// Keeps the stored timezone current (e.g. after travel) every time the app opens, so the
// reminder fires at the right local time without visiting Settings. Renders nothing.
export default function TimezoneSync() {
	useEffect(() => {
		(async () => {
			if (!("serviceWorker" in navigator) || !("PushManager" in window)) return;
			const reg = await navigator.serviceWorker.getRegistration();
			const sub = await reg?.pushManager.getSubscription();
			if (sub)
				await syncReminder(
					sub.endpoint,
					Intl.DateTimeFormat().resolvedOptions().timeZone,
				);
		})().catch(() => {});
	}, []);
	return null;
}
