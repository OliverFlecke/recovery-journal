import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";

// Runs public/sw.js against a fake service worker scope and captures its handlers.
function loadWorker() {
	const handlers: Record<string, (e: unknown) => void> = {};
	const shown: { title: string; options: Record<string, unknown> }[] = [];
	const opened: string[] = [];
	const self = {
		addEventListener: (type: string, fn: (e: unknown) => void) => {
			handlers[type] = fn;
		},
		registration: {
			showNotification: async (
				title: string,
				options: Record<string, unknown>,
			) => {
				shown.push({ title, options });
			},
		},
		clients: {
			openWindow: async (url: string) => {
				opened.push(url);
			},
		},
	};
	vm.runInNewContext(
		readFileSync(new URL("../public/sw.js", import.meta.url), "utf8"),
		{ self },
	);
	const waits: Promise<unknown>[] = [];
	const event = (extra: object) => ({
		waitUntil: (p: Promise<unknown>) => waits.push(p),
		...extra,
	});
	return { handlers, shown, opened, waits, event };
}

test("push shows the notification from the JSON payload", async () => {
	const w = loadWorker();
	w.handlers.push(
		w.event({ data: { json: () => ({ title: "Hi", body: "There" }) } }),
	);
	await Promise.all(w.waits);
	assert.equal(w.shown.length, 1);
	assert.equal(w.shown[0].title, "Hi");
	assert.equal(w.shown[0].options.body, "There");
	assert.equal(w.shown[0].options.icon, "/icons/icon-192.png");
});

test("push still shows a notification when the payload is not valid JSON", async () => {
	const w = loadWorker();
	w.handlers.push(
		w.event({
			data: {
				json: () => {
					throw new SyntaxError("bad");
				},
			},
		}),
	);
	await Promise.all(w.waits);
	assert.equal(w.shown.length, 1);
	assert.equal(w.shown[0].title, "Recovery Journal");
});

test("push still shows a notification when there is no payload", async () => {
	const w = loadWorker();
	w.handlers.push(w.event({}));
	await Promise.all(w.waits);
	assert.equal(w.shown.length, 1);
	assert.equal(w.shown[0].title, "Recovery Journal");
});

test("clicking the notification closes it and opens the app", async () => {
	const w = loadWorker();
	let closed = false;
	w.handlers.notificationclick(
		w.event({ notification: { close: () => (closed = true) } }),
	);
	await Promise.all(w.waits);
	assert.ok(closed);
	assert.deepEqual(w.opened, ["/"]);
});
