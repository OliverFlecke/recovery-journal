// Push-only service worker: no fetch handler, nothing is cached.
self.addEventListener("push", (event) => {
	const data = event.data?.json() ?? {};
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
