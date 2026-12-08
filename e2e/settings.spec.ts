import { expect, test } from "@playwright/test";

test("gear icon opens settings and Back returns to the journal", async ({
	page,
}) => {
	await page.goto("/");
	await page.getByRole("link", { name: "Settings" }).click();
	await expect(page).toHaveURL(/\/settings$/);
	await expect(page.getByRole("heading", { name: "Settings" })).toBeVisible();
	await page.getByRole("link", { name: "Back" }).click();
	await expect(page).toHaveURL(/\/\?date=\d{4}-\d{2}-\d{2}$/);
	await expect(page.getByRole("region", { name: "Calendar" })).toBeVisible();
});
