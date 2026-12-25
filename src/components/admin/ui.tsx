// Small building blocks for the admin screens. Plain Tailwind, no extra dependencies.
import React from "react";
import type { JobStatus } from "@/lib/accounting/types";
import { JOB_STATUS_LABEL } from "@/lib/accounting/types";

export const inputClass =
	"w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm " +
	"focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-gray-100";

export const buttonClass = {
	primary:
		"inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white " +
		"shadow-sm hover:bg-blue-700 disabled:opacity-50 transition-colors",
	secondary:
		"inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm " +
		"font-medium text-gray-700 shadow-sm hover:bg-gray-50 disabled:opacity-50 transition-colors",
	danger:
		"inline-flex items-center justify-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-red-600 " +
		"hover:bg-red-50 disabled:opacity-50 transition-colors",
};

export function Card({ title, actions, children, className = "" }: {
	title?: React.ReactNode;
	actions?: React.ReactNode;
	children: React.ReactNode;
	className?: string;
}) {
	return (
		<section className={`rounded-xl border border-gray-200 bg-white shadow-sm ${className}`}>
			{(title || actions) && (
				<header className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 px-4 py-3 sm:px-5">
					{title && <h2 className="text-base font-semibold text-gray-900">{title}</h2>}
					{actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
				</header>
			)}
			<div className="p-4 sm:p-5">{children}</div>
		</section>
	);
}

export function Field({ label, hint, children, className = "" }: {
	label: string;
	hint?: string;
	children: React.ReactNode;
	className?: string;
}) {
	return (
		<label className={`block ${className}`}>
			<span className="mb-1 block text-xs font-medium uppercase tracking-wide text-gray-500">{label}</span>
			{children}
			{hint && <span className="mt-1 block text-xs text-gray-400">{hint}</span>}
		</label>
	);
}

export function Stat({ label, value, tone = "default", sub }: {
	label: string;
	value: string;
	tone?: "default" | "good" | "bad";
	sub?: string;
}) {
	const color = tone === "good" ? "text-emerald-600" : tone === "bad" ? "text-red-600" : "text-gray-900";
	return (
		<div className="min-w-0 rounded-xl border border-gray-200 bg-white p-3 shadow-sm sm:p-4">
			<p className="text-[11px] font-medium uppercase tracking-wide text-gray-500 sm:text-xs">{label}</p>
			<p className={`mt-1 break-words text-lg font-bold tabular-nums sm:text-2xl ${color}`}>{value}</p>
			{sub && <p className="mt-0.5 text-xs text-gray-400">{sub}</p>}
		</div>
	);
}

const STATUS_STYLE: Record<JobStatus, string> = {
	quoted: "bg-amber-50 text-amber-700 ring-amber-200",
	in_progress: "bg-blue-50 text-blue-700 ring-blue-200",
	completed: "bg-emerald-50 text-emerald-700 ring-emerald-200",
	cancelled: "bg-gray-100 text-gray-500 ring-gray-200",
};

export function StatusBadge({ status }: { status: JobStatus }) {
	return (
		<span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${STATUS_STYLE[status]}`}>
			{JOB_STATUS_LABEL[status]}
		</span>
	);
}

export function Notice({ result }: { result: { ok: boolean; message?: string; error?: string } | null }) {
	if (!result) return null;
	if (result.ok && !result.message) return null;
	return (
		<p
			role="status"
			className={`rounded-lg px-3 py-2 text-sm ${result.ok ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
			{result.ok ? result.message : result.error}
		</p>
	);
}
