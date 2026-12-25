"use client";

import { useTransition } from "react";
import { setMatterCleared } from "@/app/admin/actions";
import { buttonClass } from "./ui";

export default function MatterClearButton({ matter, cleared, balanced }: { matter: string; cleared: boolean; balanced: boolean }) {
	const [pending, startTransition] = useTransition();
	return (
		<button
			type="button"
			disabled={pending}
			className={cleared ? buttonClass.secondary : buttonClass.primary}
			onClick={() => {
				if (!cleared && !balanced && !window.confirm("IN and OUT don't match yet. Mark it CLEARED anyway?")) return;
				startTransition(async () => {
					await setMatterCleared(matter, !cleared);
				});
			}}>
			{pending ? "…" : cleared ? "Reopen" : "Mark CLEARED"}
		</button>
	);
}
