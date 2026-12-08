"use client";

import { useEffect, useState } from "react";
import {
	sendTestPush,
	subscribePush,
	syncReminder,
	unsubscribePush,
} from "@/app/actions";
import shared from "../EntryPanel/shared.module.css";
import styles from "./Reminders.module.css";

type Status = "loading" | "unsupported" | "denied" | "off" | "on";

const HOURS = Array.from({ length: 24 }, (_, h) => h);
const timezone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

function toBytes(b64url: string) {
	const b64 = b64url.replace(/-/g, "+").replace(/_/g, "/");
	return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
}

export default function Reminders({ publicKey }: { publicKey: string }) {
	const [status, setStatus] = useState<Status>("loading");
	const [error, setError] = useState("");
	const [hour, setHour] = useState(21);

	useEffect(() => {
		(async () => {
			// iOS only exposes PushManager to the home-screen app, not Safari tabs.
			if (!("serviceWorker" in navigator) || !("PushManager" in window))
				return setStatus("unsupported");
			const reg = await navigator.serviceWorker.register("/sw.js", {
				updateViaCache: "none",
			});
			if (Notification.permission === "denied") return setStatus("denied");
			const sub = await reg.pushManager.getSubscription();
			if (!sub) return setStatus("off");
			// Also refreshes the stored timezone in case of travel.
			const saved = await syncReminder(sub.endpoint, timezone());
			if (saved === null) {
				// The server no longer has it (e.g. expired): start clean.
				await sub.unsubscribe();
				return setStatus("off");
			}
			setHour(saved);
			setStatus("on");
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
				timezone: timezone(),
				hour,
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

	async function changeHour(h: number) {
		setHour(h);
		if (status !== "on") return;
		setError("");
		try {
			const sub = await (
				await navigator.serviceWorker.ready
			).pushManager.getSubscription();
			if (!sub || (await syncReminder(sub.endpoint, timezone(), h)) === null)
				setError("Could not save reminder time");
		} catch {
			setError("Could not save reminder time");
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
			{(status === "off" || status === "on") && (
				<label className={styles.time}>
					Remind me at
					<select
						className={styles.select}
						value={hour}
						onChange={(e) => changeHour(Number(e.target.value))}
					>
						{HOURS.map((h) => (
							<option key={h} value={h}>
								{String(h).padStart(2, "0")}:00
							</option>
						))}
					</select>
				</label>
			)}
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
