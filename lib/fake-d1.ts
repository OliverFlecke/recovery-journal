import { readdirSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

// Minimal D1 stand-in over in-memory SQLite that runs the real migrations, so tests exercise
// the actual schema and SQL. Only covers what the app uses: prepare/bind/run/first/all.
export function createFakeD1() {
	const raw = new DatabaseSync(":memory:");
	const dir = new URL("../migrations/", import.meta.url);
	for (const f of readdirSync(dir).sort())
		raw.exec(readFileSync(new URL(f, dir), "utf8"));

	const d1 = {
		prepare(sql: string) {
			const st = raw.prepare(sql);
			let params: (string | number | null)[] = [];
			const q = {
				bind(...p: (string | number | null)[]) {
					params = p;
					return q;
				},
				async run() {
					st.run(...params);
					return { success: true };
				},
				async first() {
					return st.get(...params) ?? null;
				},
				async all() {
					return { results: st.all(...params) };
				},
			};
			return q;
		},
		batch(stmts: { run(): Promise<unknown> }[]) {
			return Promise.all(stmts.map((s) => s.run()));
		},
	} as unknown as D1Database;
	return { d1, raw };
}

// lib/db.ts reads the DB through OpenNext's global context; install a fake one for tests.
export function installCloudflareContext(env: object) {
	(globalThis as Record<symbol, unknown>)[
		Symbol.for("__cloudflare-context__")
	] = { env, ctx: {}, cf: {} };
}
