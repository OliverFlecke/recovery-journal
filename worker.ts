// Custom Worker entry (excluded from tsconfig: it imports build output that only exists after
// `opennextjs-cloudflare build`): OpenNext's worker only exports `fetch`, so wrap it to add the cron handler.
import handler from "./.open-next/worker.js";
import { runReminders } from "./lib/reminder";

export default {
	fetch: handler.fetch,
	async scheduled(
		_controller: ScheduledController,
		env: CloudflareEnv,
		ctx: ExecutionContext,
	) {
		ctx.waitUntil(runReminders(env));
	},
};
