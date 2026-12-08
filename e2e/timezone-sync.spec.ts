import { expect, test } from "@playwright/test";
import { mockPush, pushRows } from "./push-mock";

test("opening the app refreshes the stored timezone", async ({ browser }) => {
	const berlin = await browser.newContext({ timezoneId: "Europe/Berlin" });
	await mockPush(berlin);
	const page = await berlin.newPage();
	await page.goto("/settings");
	await page.getByRole("button", { name: "Enable reminders" }).click();
	await expect(page.getByLabel("Remind me at")).toBeVisible();
	const state = await berlin.storageState();
	const endpoint = await page.evaluate(
		() => JSON.parse(localStorage.getItem("e2e-push-sub") ?? "{}").endpoint,
	);
	await berlin.close();
	expect(pushRows().find((r) => r.endpoint === endpoint)?.timezone).toBe(
		"Europe/Berlin",
	);

	const tokyo = await browser.newContext({
		timezoneId: "Asia/Tokyo",
		storageState: state,
	});
	await mockPush(tokyo);
	const tokyoPage = await tokyo.newPage();
	// storageState carries localStorage but not the service worker registration, so register it
	// without visiting Settings (whose Reminders component would sync too).
	await tokyoPage.goto("/manifest.webmanifest");
	await tokyoPage.evaluate(async () => {
		await navigator.serviceWorker.register("/sw.js");
		await navigator.serviceWorker.ready;
	});
	await tokyoPage.goto("/");
	await expect
		.poll(() => pushRows().find((r) => r.endpoint === endpoint)?.timezone)
		.toBe("Asia/Tokyo");
	await tokyo.close();
});
