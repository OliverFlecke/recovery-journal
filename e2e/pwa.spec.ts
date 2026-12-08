import { expect, test } from "@playwright/test";

test("manifest is installable", async ({ request }) => {
	const res = await request.get("/manifest.webmanifest");
	expect(res.ok()).toBe(true);
	const m = await res.json();
	expect(m).toMatchObject({
		name: "Recovery Journal",
		display: "standalone",
		start_url: "/",
	});
	for (const icon of m.icons) {
		expect((await request.get(icon.src)).ok()).toBe(true);
	}
	expect(m.icons.map((i: { sizes: string }) => i.sizes)).toEqual(
		expect.arrayContaining(["192x192", "512x512"]),
	);
});

test("service worker registers on the settings page", async ({ page }) => {
	await page.goto("/settings");
	const scope = await page.evaluate(async () => {
		const reg = await navigator.serviceWorker.ready;
		return new URL(reg.scope).pathname;
	});
	expect(scope).toBe("/");
});
