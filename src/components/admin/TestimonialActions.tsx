"use client";

import { useState, useTransition } from "react";
import { deleteTestimonial, setTestimonialStatus } from "@/app/admin/actions";
import type { TestimonialStatus } from "@/lib/accounting/types";
import { buttonClass } from "./ui";

export default function TestimonialActions({ id, status }: { id: string; status: TestimonialStatus }) {
	const [pending, start] = useTransition();
	const [error, setError] = useState<string | null>(null);
	const run = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
		start(async () => {
			const r = await fn();
			setError(r.ok ? null : r.error ?? "Failed.");
		});

	return (
		<div className="flex flex-wrap items-center gap-2">
			{status !== "approved" && (
				<button type="button" disabled={pending} className={buttonClass.primary} onClick={() => run(() => setTestimonialStatus(id, "approved"))}>
					Approve
				</button>
			)}
			{status !== "rejected" && (
				<button type="button" disabled={pending} className={buttonClass.secondary} onClick={() => run(() => setTestimonialStatus(id, "rejected"))}>
					{status === "approved" ? "Take off website" : "Hide"}
				</button>
			)}
			<button type="button" disabled={pending} className={buttonClass.danger}
				onClick={() => window.confirm("Delete this testimonial for good?") && run(() => deleteTestimonial(id))}>
				Delete
			</button>
			{error && <span className="text-xs text-red-600">{error}</span>}
		</div>
	);
}
