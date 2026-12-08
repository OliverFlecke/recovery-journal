// Push-only service worker: no fetch handler, nothing is cached.
self.addEventListener("push", (event) => {
	// Always show something: on iOS a push without a visible notification counts against the
	// subscription, so a malformed payload falls back to the defaults.
	let data = {};
	try {
		data = event.data?.json() ?? {};
	} catch {}
	event.waitUntil(
		self.registration.showNotification(data.title ?? "Recovery Journal", {
			body: data.body ?? "",
			icon: "/icons/icon-192.png",
		}),
	);
});

self.addEventListener("notificationclick", (event) => {
	event.notification.close();
	event.waitUntil(self.clients.openWindow("/"));
});
