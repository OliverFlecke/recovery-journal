import { expect, test } from "@playwright/test";
import { mockPush, pushRows } from "./push-mock";

const enable = (page: import("@playwright/test").Page) =>
	page.getByRole("button", { name: "Enable reminders" });

test("shows the unsupported hint without PushManager", async ({ page }) => {
	await page.addInitScript(() => {
		// biome-ignore lint/suspicious/noExplicitAny: removing a browser global
		delete (window as any).PushManager;
	});
	await page.goto("/settings");
	await expect(page.getByText(/need the app installed/)).toBeVisible();
	await expect(enable(page)).toHaveCount(0);
});

test("shows the denied state when notifications are blocked", async ({
	page,
}) => {
	await page.addInitScript(() => {
		Object.defineProperty(Notification, "permission", { get: () => "denied" });
	});
	await page.goto("/settings");
	await expect(page.getByText(/Notifications are blocked/)).toBeVisible();
});

test("enable subscribes at 21:00, hour persists, disable removes it", async ({
	context,
	page,
}) => {
	await mockPush(context);
	await page.goto("/settings");
	await enable(page).click();

	const hour = page.getByLabel("Remind me at");
	await expect(hour).toHaveValue("21");
	await expect(
		page.getByRole("button", { name: "Send test notification" }),
	).toBeVisible();
	const endpoint = await page.evaluate(
		() => JSON.parse(localStorage.getItem("e2e-push-sub") ?? "{}").endpoint,
	);
	expect(pushRows().find((r) => r.endpoint === endpoint)?.reminder_hour).toBe(
		21,
	);

	await hour.selectOption("7");
	await expect
		.poll(() => pushRows().find((r) => r.endpoint === endpoint)?.reminder_hour)
		.toBe(7);
	await page.reload();
	await expect(page.getByLabel("Remind me at")).toHaveValue("7");

	await page.getByRole("button", { name: "Disable reminders" }).click();
	await expect(enable(page)).toBeVisible();
	expect(pushRows().some((r) => r.endpoint === endpoint)).toBe(false);
});

test("shows the server's error for an invalid subscription", async ({
	context,
	page,
}) => {
	await mockPush(context, { endpoint: "http://insecure.example.test/x" });
	await page.goto("/settings");
	await enable(page).click();
	await expect(page.getByText("Invalid endpoint")).toBeVisible();
	await expect(enable(page)).toBeVisible();
});

test("test notification is attempted for a stored endpoint", async ({
	context,
	page,
}) => {
	await mockPush(context);
	await page.goto("/settings");
	await enable(page).click();
	await page.getByRole("button", { name: "Send test notification" }).click();
	// No VAPID private key or push service in tests: the send fails, but the endpoint was found
	// (an unknown one would say "Not subscribed").
	await expect(page.getByText(/Could not send test|Push failed/)).toBeVisible();
});

test("a subscription the server forgot is dropped on open", async ({
	context,
	page,
}) => {
	await mockPush(context);
	await page.addInitScript(() =>
		localStorage.setItem(
			"e2e-push-sub",
			JSON.stringify({
				endpoint: "https://push.example.test/unknown",
				keys: { p256dh: "AAAA", auth: "AAAA" },
			}),
		),
	);
	await page.goto("/settings");
	await expect(enable(page)).toBeVisible();
});
