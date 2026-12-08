import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { createFakeD1, installCloudflareContext } from "./fake-d1.ts";
import {
	deleteSubscription,
	getSubscription,
	saveSubscription,
	updateReminder,
} from "./push.ts";

const sub = {
	endpoint: "https://push.example.com/a",
	p256dh: "key1",
	auth: "auth1",
	timezone: "Asia/Singapore",
	reminder_hour: 21,
};

let raw: ReturnType<typeof createFakeD1>["raw"];
beforeEach(() => {
	const fake = createFakeD1();
	raw = fake.raw;
	installCloudflareContext({ DB: fake.d1 });
});

const count = () =>
	(
		raw.prepare("SELECT count(*) c FROM push_subscriptions").get() as {
			c: number;
		}
	).c;

test("save and get a subscription", async () => {
	await saveSubscription(sub);
	assert.deepEqual({ ...(await getSubscription(sub.endpoint)) }, sub);
	assert.equal(await getSubscription("https://push.example.com/other"), null);
});

test("saving the same endpoint again updates it instead of duplicating", async () => {
	await saveSubscription(sub);
	await saveSubscription({
		...sub,
		p256dh: "key2",
		auth: "auth2",
		timezone: "Europe/Berlin",
		reminder_hour: 8,
	});
	assert.equal(count(), 1);
	const row = await getSubscription(sub.endpoint);
	assert.equal(row?.p256dh, "key2");
	assert.equal(row?.timezone, "Europe/Berlin");
	assert.equal(row?.reminder_hour, 8);
});

test("delete removes only that subscription", async () => {
	await saveSubscription(sub);
	await saveSubscription({ ...sub, endpoint: "https://push.example.com/b" });
	await deleteSubscription(sub.endpoint);
	assert.equal(count(), 1);
	assert.equal(await getSubscription(sub.endpoint), null);
});

test("updateReminder refreshes the timezone and keeps the hour when none is given", async () => {
	await saveSubscription({ ...sub, reminder_hour: 18 });
	assert.equal(await updateReminder(sub.endpoint, "Europe/Berlin", null), 18);
	const row = await getSubscription(sub.endpoint);
	assert.equal(row?.timezone, "Europe/Berlin");
	assert.equal(row?.reminder_hour, 18);
});

test("updateReminder changes the hour, including midnight", async () => {
	await saveSubscription(sub);
	assert.equal(await updateReminder(sub.endpoint, sub.timezone, 0), 0);
	assert.equal((await getSubscription(sub.endpoint))?.reminder_hour, 0);
});

test("updateReminder returns null and inserts nothing for an unknown endpoint", async () => {
	assert.equal(
		await updateReminder("https://nope.example.com", "UTC", 5),
		null,
	);
	assert.equal(count(), 0);
});

test("the schema defaults the hour to 21 and rejects hours outside 0-23", () => {
	raw.exec(
		"INSERT INTO push_subscriptions (endpoint, p256dh, auth, timezone) VALUES ('e','p','a','UTC')",
	);
	assert.equal(
		(
			raw.prepare("SELECT reminder_hour h FROM push_subscriptions").get() as {
				h: number;
			}
		).h,
		21,
	);
	for (const bad of [24, -1])
		assert.throws(() =>
			raw.exec(
				`INSERT INTO push_subscriptions (endpoint, p256dh, auth, timezone, reminder_hour) VALUES ('x${bad}','p','a','UTC',${bad})`,
			),
		);
});
