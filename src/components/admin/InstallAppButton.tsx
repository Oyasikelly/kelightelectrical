"use client";

import { useEffect, useState } from "react";

type InstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

/**
 * "Install app" in the sidebar.
 * - Chrome / Edge / Android: uses the browser's install prompt.
 * - iPhone / iPad (Safari has no prompt): shows the Share → Add to Home Screen steps.
 * - Hidden once the Books are already running as an installed app.
 */
export default function InstallAppButton() {
	const [prompt, setPrompt] = useState<InstallPromptEvent | null>(null);
	const [ios, setIos] = useState(false);
	const [installed, setInstalled] = useState(true); // assume installed until checked, to avoid a flash
	const [showIosHelp, setShowIosHelp] = useState(false);

	useEffect(() => {
		const standalone =
			window.matchMedia("(display-mode: standalone)").matches ||
			(navigator as Navigator & { standalone?: boolean }).standalone === true;
		setInstalled(standalone);
		setIos(/iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));

		const onPrompt = (e: Event) => {
			e.preventDefault();
			setPrompt(e as InstallPromptEvent);
		};
		const onInstalled = () => {
			setInstalled(true);
			setPrompt(null);
		};
		window.addEventListener("beforeinstallprompt", onPrompt);
		window.addEventListener("appinstalled", onInstalled);
		return () => {
			window.removeEventListener("beforeinstallprompt", onPrompt);
			window.removeEventListener("appinstalled", onInstalled);
		};
	}, []);

	if (installed || (!prompt && !ios)) return null;

	const btn = "w-full rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-left text-sm font-semibold text-blue-700 hover:bg-blue-100";

	if (prompt) {
		return (
			<button type="button" className={btn}
				onClick={async () => {
					await prompt.prompt();
					await prompt.userChoice;
					setPrompt(null);
				}}>
				⬇ Install app
			</button>
		);
	}

	return (
		<div>
			<button type="button" className={btn} onClick={() => setShowIosHelp((v) => !v)}>⬇ Install app</button>
			{showIosHelp && (
				<p className="mt-2 rounded-lg bg-gray-50 p-2 text-xs leading-relaxed text-gray-600">
					In Safari, tap <strong>Share</strong> (the square with an arrow), then <strong>Add to Home Screen</strong>.
				</p>
			)}
		</div>
	);
}
