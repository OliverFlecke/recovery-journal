import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;

export default defineConfig({
	testDir: "e2e",
	fullyParallel: false, // tests share one local D1
	workers: 1,
	forbidOnly: !!process.env.CI,
	retries: process.env.CI ? 1 : 0,
	reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
	use: {
		baseURL: `http://localhost:${PORT}`,
		trace: "on-first-retry",
		serviceWorkers: "allow",
	},
	projects: [{ name: "mobile", use: { ...devices["Pixel 7"] } }],
	// E2E=1 makes next.config.ts persist D1/R2 to .wrangler/e2e, so dev data is untouched.
	// `next dev` skips the Cloudflare Access check (see lib/access.ts).
	webServer: {
		command: `rm -rf .wrangler/e2e && wrangler d1 migrations apply DB --local --persist-to .wrangler/e2e && next dev --port ${PORT}`,
		url: `http://localhost:${PORT}/manifest.webmanifest`,
		env: { E2E: "1" },
		reuseExistingServer: !process.env.CI,
		timeout: 120_000,
	},
});
