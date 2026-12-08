import { expect, test } from "@playwright/test";

test("create, reload and edit an entry", async ({ page }) => {
	// A fixed far-past date keeps the shared test DB deterministic.
	await page.goto("/?date=2001-02-03");
	await expect(
		page.getByRole("heading", { name: "Saturday, February 3, 2001" }),
	).toBeVisible();

	await page.getByLabel("Notes").fill("Knee felt stiff");
	await page.getByRole("button", { name: "Save" }).click();
	await expect(page.getByText("Score: ")).toHaveCount(0); // score is required: form blocks submit
	await page.getByRole("radio", { name: "7" }).check({ force: true });
	await page.getByRole("button", { name: "Save" }).click();

	await expect(page.getByText("Score: 7 / 10")).toBeVisible();
	await expect(page.getByText("Knee felt stiff")).toBeVisible();
	await page.reload();
	await expect(page.getByText("Score: 7 / 10")).toBeVisible();
	await expect(
		page.getByRole("link", { name: "2001-02-03, score 7" }),
	).toBeVisible();

	await page.getByRole("button", { name: "Edit" }).click();
	await page.getByLabel("Notes").fill("Better");
	await page.getByRole("button", { name: "Cancel" }).click();
	await expect(page.getByText("Knee felt stiff")).toBeVisible();
});

test("root redirects to today", async ({ page }) => {
	await page.goto("/");
	await expect(page).toHaveURL(/\/\?date=\d{4}-\d{2}-\d{2}$/);
});

test("calendar expands and navigates months", async ({ page }) => {
	await page.goto("/?date=2001-02-03");
	await expect(
		page.getByRole("heading", { name: "February 2001" }),
	).toBeVisible();
	await page.getByRole("button", { name: "Show month" }).click();
	await page.getByRole("button", { name: "Next month" }).click();
	await expect(page.getByRole("heading", { name: "March 2001" })).toBeVisible();
});
