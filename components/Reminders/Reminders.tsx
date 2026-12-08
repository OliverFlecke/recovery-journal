"use client";

import { useEffect, useState } from "react";
import { sendTestPush, subscribePush, unsubscribePush } from "@/app/actions";
import shared from "../EntryPanel/shared.module.css";
import styles from "./Reminders.module.css";

type Status = "loading" | "unsupported" | "denied" | "off" | "on";

function toBytes(b64url: string) {
	const b64 = b64url.replace(/-/g, "+").replace(/_/g, "/");
	return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
}

export default function Reminders({ publicKey }: { publicKey: string }) {
	const [status, setStatus] = useState<Status>("loading");
	const [error, setError] = useState("");

	useEffect(() => {
		(async () => {
			// iOS only exposes PushManager to the home-screen app, not Safari tabs.
			if (!("serviceWorker" in navigator) || !("PushManager" in window))
				return setStatus("unsupported");
			const reg = await navigator.serviceWorker.register("/sw.js", {
				updateViaCache: "none",
			});
			if (Notification.permission === "denied") return setStatus("denied");
			setStatus((await reg.pushManager.getSubscription()) ? "on" : "off");
		})().catch(() => setStatus("unsupported"));
	}, []);

	async function enable() {
		setError("");
		try {
			// Must run from a user tap on iOS.
			if ((await Notification.requestPermission()) !== "granted")
				return setStatus("denied");
			const reg = await navigator.serviceWorker.ready;
			const sub = await reg.pushManager.subscribe({
				userVisibleOnly: true,
				applicationServerKey: toBytes(publicKey),
			});
			const json = sub.toJSON();
			const res = await subscribePush({
				endpoint: json.endpoint,
				keys: json.keys,
				timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
			});
			if (!res.ok) {
				await sub.unsubscribe();
				return setError(res.error);
			}
			setStatus("on");
		} catch {
			setError("Could not enable reminders");
		}
	}

	async function disable() {
		setError("");
		try {
			const reg = await navigator.serviceWorker.ready;
			const sub = await reg.pushManager.getSubscription();
			if (sub) {
				await unsubscribePush(sub.endpoint);
				await sub.unsubscribe();
			}
			setStatus("off");
		} catch {
			setError("Could not disable reminders");
		}
	}

	async function sendTest() {
		setError("");
		try {
			const sub = await (
				await navigator.serviceWorker.ready
			).pushManager.getSubscription();
			const res = sub ? await sendTestPush(sub.endpoint) : null;
			if (!res?.ok) setError(res?.error ?? "Not subscribed");
		} catch {
			setError("Could not send test");
		}
	}

	if (status === "loading") return null;
	return (
		<section className={styles.reminders}>
			{status === "off" && (
				<button type="button" className={shared.button} onClick={enable}>
					Enable reminders
				</button>
			)}
			{status === "on" && (
				<>
					<button type="button" className={shared.button} onClick={sendTest}>
						Send test notification
					</button>
					<button type="button" className={shared.button} onClick={disable}>
						Disable reminders
					</button>
				</>
			)}
			{status === "unsupported" && (
				<p className={styles.hint}>
					Reminders need the app installed to the home screen (iOS 16.4+).
				</p>
			)}
			{status === "denied" && (
				<p className={styles.hint}>
					Notifications are blocked. Allow them in system settings.
				</p>
			)}
			{error && <p className={styles.hint}>{error}</p>}
		</section>
	);
}
