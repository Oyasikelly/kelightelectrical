/*
 * Service worker for the KelightElectrical Books app (scope: /admin/).
 *
 * What it does:
 *  - Caches the app's static files (Next.js build files, icons) so the app opens quickly.
 *  - Shows a friendly offline page when there is no connection.
 *
 * What it deliberately does NOT do:
 *  - Cache admin pages, Supabase responses, exports or form submissions.
 *    Financial data is never stored on the device, and figures are always live.
 */
const VERSION = "ke-books-v1";
const STATIC_CACHE = `${VERSION}-static`;
const OFFLINE_URL = "/books-offline.html";
const PRECACHE = [OFFLINE_URL, "/icons/icon-192.png", "/icons/icon-512.png", "/logo.png"];

self.addEventListener("install", (event) => {
	event.waitUntil(caches.open(STATIC_CACHE).then((cache) => cache.addAll(PRECACHE)));
	self.skipWaiting();
});

self.addEventListener("activate", (event) => {
	event.waitUntil(
		caches
			.keys()
			.then((keys) => Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))))
			.then(() => self.clients.claim())
	);
});

const isStaticAsset = (url) =>
	url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/") || url.pathname === "/logo.png";

self.addEventListener("fetch", (event) => {
	const { request } = event;
	if (request.method !== "GET") return; // server actions, logins: straight to the network
	const url = new URL(request.url);
	if (url.origin !== self.location.origin) return; // Supabase and anything else external: untouched

	// Pages: always from the network; offline page only when the network fails.
	if (request.mode === "navigate") {
		event.respondWith(fetch(request).catch(() => caches.match(OFFLINE_URL)));
		return;
	}

	// Build files have content hashes in their names, so cache-first is safe.
	if (isStaticAsset(url)) {
		event.respondWith(
			caches.match(request).then(
				(cached) =>
					cached ||
					fetch(request).then((response) => {
						if (response.ok) {
							const copy = response.clone();
							caches.open(STATIC_CACHE).then((cache) => cache.put(request, copy));
						}
						return response;
					})
			)
		);
	}
	// Everything else (data requests, Excel export, images): normal network behaviour.
});
