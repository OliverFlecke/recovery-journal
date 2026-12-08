import assert from "node:assert/strict";
import { createECDH, generateKeyPairSync, randomBytes } from "node:crypto";
import { afterEach, beforeEach, test } from "node:test";
import { createFakeD1 } from "./fake-d1.ts";
import { runReminders, sendPush } from "./reminder.ts";

// A valid VAPID keypair and subscriber keys, so the real encryption and signing run.
const vapid = (() => {
	const { publicKey, privateKey } = generateKeyPairSync("ec", {
		namedCurve: "P-256",
	});
	const pub = publicKey.export({ format: "jwk" });
	return {
		VAPID_SUBJECT: "https://app.example.com",
		VAPID_PUBLIC_KEY: Buffer.concat([
			Buffer.from([4]),
			Buffer.from(pub.x as string, "base64url"),
			Buffer.from(pub.y as string, "base64url"),
		]).toString("base64url"),
		VAPID_PRIVATE_KEY: privateKey.export({ format: "jwk" }).d as string,
	};
})();

function keys() {
	const c = createECDH("prime256v1");
	c.generateKeys();
	return {
		p256dh: c.getPublicKey().toString("base64url"),
		auth: randomBytes(16).toString("base64url"),
	};
}

const NOW = new Date("2026-12-08T13:00:00Z"); // 21:00 in Singapore, 13:00 in UTC

let raw: ReturnType<typeof createFakeD1>["raw"];
let env: CloudflareEnv;
let calls: { url: string; init: RequestInit }[];
let respond: (url: string) => number | Error;
const realFetch = globalThis.fetch;

beforeEach(() => {
	const fake = createFakeD1();
	raw = fake.raw;
	env = { DB: fake.d1, ...vapid } as unknown as CloudflareEnv;
	calls = [];
	respond = () => 201;
	globalThis.fetch = (async (url: string, init: RequestInit) => {
		calls.push({ url, init });
		const r = respond(url);
		if (r instanceof Error) throw r;
		return new Response(null, { status: r });
	}) as typeof fetch;
});
afterEach(() => {
	globalThis.fetch = realFetch;
});

function addSub(endpoint: string, timezone: string, hour = 21) {
	const k = keys();
	raw
		.prepare(
			"INSERT INTO push_subscriptions (endpoint, p256dh, auth, timezone, reminder_hour) VALUES (?,?,?,?,?)",
		)
		.run(endpoint, k.p256dh, k.auth, timezone, hour);
}
const addEntry = (date: string) =>
	raw.prepare("INSERT INTO entries (date, score) VALUES (?, 5)").run(date);
const subCount = () =>
	(
		raw.prepare("SELECT count(*) c FROM push_subscriptions").get() as {
			c: number;
		}
	).c;
const sentTo = () => calls.map((c) => c.url);

test("sends an encrypted, signed push at the reminder hour when there is no entry", async () => {
	addSub("https://push.example.com/sg", "Asia/Singapore");
	await runReminders(env, NOW);
	assert.deepEqual(sentTo(), ["https://push.example.com/sg"]);
	const { init } = calls[0];
	const h = init.headers as Record<string, string>;
	assert.equal(init.method?.toUpperCase(), "POST");
	assert.equal(h["content-encoding"], "aes128gcm");
	assert.match(h.authorization, /^vapid /);
	assert.equal(h.ttl, "3600");
	assert.ok(init.signal, "the send is time-bounded");
});

test("does nothing when it is not the reminder hour", async () => {
	addSub("https://push.example.com/sg", "Asia/Singapore");
	await runReminders(env, new Date("2026-12-08T14:00:00Z"));
	assert.deepEqual(sentTo(), []);
});

test("skips when today's entry exists", async () => {
	addSub("https://push.example.com/sg", "Asia/Singapore");
	addEntry("2026-12-08");
	await runReminders(env, NOW);
	assert.deepEqual(sentTo(), []);
});

test("checks the entry for the subscriber's local date, not the UTC date", async () => {
	// 16:30Z is 00:30 on the 9th in Singapore; an entry on the 8th must not suppress it.
	addSub("https://push.example.com/sg", "Asia/Singapore", 0);
	addEntry("2026-12-08");
	await runReminders(env, new Date("2026-12-08T16:30:00Z"));
	assert.deepEqual(sentTo(), ["https://push.example.com/sg"]);
});

test("each subscription uses its own timezone and hour", async () => {
	addSub("https://push.example.com/sg-21", "Asia/Singapore", 21); // due
	addSub("https://push.example.com/utc-13", "UTC", 13); // due
	addSub("https://push.example.com/utc-21", "UTC", 21); // not due
	addSub("https://push.example.com/sg-20", "Asia/Singapore", 20); // not due
	await runReminders(env, NOW);
	assert.deepEqual(sentTo().sort(), [
		"https://push.example.com/sg-21",
		"https://push.example.com/utc-13",
	]);
});

test("removes subscriptions the push service reports gone (404/410), keeps others", async () => {
	addSub("https://push.example.com/gone410", "Asia/Singapore");
	addSub("https://push.example.com/gone404", "Asia/Singapore");
	addSub("https://push.example.com/flaky", "Asia/Singapore");
	respond = (url) =>
		url.endsWith("gone410") ? 410 : url.endsWith("gone404") ? 404 : 500;
	await runReminders(env, NOW);
	assert.equal(calls.length, 3);
	assert.equal(subCount(), 1);
});

test("one failing subscription does not stop the others", async () => {
	addSub("https://push.example.com/bad-tz", "Mars/Base"); // localParts throws
	addSub("https://push.example.com/network", "Asia/Singapore");
	addSub("https://push.example.com/ok", "Asia/Singapore");
	respond = (url) => (url.endsWith("network") ? new Error("boom") : 201);
	const errors = console.error;
	console.error = () => {};
	try {
		await runReminders(env, NOW);
	} finally {
		console.error = errors;
	}
	assert.ok(sentTo().includes("https://push.example.com/ok"));
	assert.equal(subCount(), 3);
});

test("sendPush returns the push service status", async () => {
	const k = keys();
	const sub = {
		endpoint: "https://push.example.com/x",
		...k,
		timezone: "UTC",
		reminder_hour: 21,
	};
	respond = () => 201;
	assert.equal(await sendPush(env, sub, { title: "t", body: "b" }), 201);
});
