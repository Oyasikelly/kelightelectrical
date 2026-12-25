"use client";

import { useEffect } from "react";

/** Registers the Books service worker (production only — in development it would serve stale code). */
export default function PwaRegister() {
	useEffect(() => {
		if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
		navigator.serviceWorker.register("/books-sw.js", { scope: "/admin/" }).catch(() => {
			// Not fatal: the Books work the same without it, just not installable/offline-aware.
		});
	}, []);
	return null;
}
