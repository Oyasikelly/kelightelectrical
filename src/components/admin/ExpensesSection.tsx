"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { addExpense, deleteExpense } from "@/app/admin/actions";
import type { Account, CategoryGroup, Expense, ExpenseCategory } from "@/lib/accounting/types";
import { PAYMENT_METHODS } from "@/lib/accounting/types";
import { formatDate, formatNaira, todayISO } from "@/lib/accounting/format";
import { Field, Notice, buttonClass, inputClass } from "./ui";

// Section headings in the same order as the Job Book page.
const GROUPS: { key: CategoryGroup[]; title: string }[] = [
	{ key: ["materials"], title: "Materials out" },
	{ key: ["labour"], title: "Labour" },
	{ key: ["transport"], title: "Transport" },
	{ key: ["welfare"], title: "Feeding / site refreshments" },
	{ key: ["overhead", "other"], title: "Other costs" },
];

const RECEIPT_LABEL = { yes: "Receipt ✓", no: "NO RCPT", partial: "Part receipt" } as const;

export default function ExpensesSection({ jobId, expenses, categories, accounts }: {
	jobId: string;
	expenses: Expense[];
	categories: ExpenseCategory[];
	accounts: Account[];
}) {
	const [open, setOpen] = useState(false);
	const [result, formAction, pending] = useActionState(addExpense, null);
	const formRef = useRef<HTMLFormElement>(null);
	const catById = new Map(categories.map((c) => [c.id, c]));
	const accountName = (id: number | null) => accounts.find((a) => a.id === id)?.name;

	useEffect(() => {
		if (result?.ok) {
			// keep date and category for the next line — handy when entering a receipt with several items
			const form = formRef.current;
			if (!form) return;
			for (const name of ["description", "amount", "notes"]) {
				const el = form.elements.namedItem(name) as HTMLInputElement | null;
				if (el) el.value = "";
			}
			(form.elements.namedItem("description") as HTMLInputElement | null)?.focus();
		}
	}, [result]);

	return (
		<div className="space-y-5">
			{expenses.length === 0 && <p className="text-sm text-gray-500">No costs recorded yet.</p>}

			{GROUPS.map((g) => {
				const rows = expenses.filter((e) => g.key.includes(catById.get(e.category_id)?.group_name ?? "other"));
				if (!rows.length) return null;
				const total = rows.reduce((s, e) => s + (Number(e.amount) * Number(e.business_share)) / 100, 0);
				return (
					<div key={g.title}>
						<h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-500">{g.title}</h3>
						<ul className="divide-y divide-gray-100 border-y border-gray-100">
							{rows.map((e) => (
								<ExpenseRow key={e.id} e={e} category={catById.get(e.category_id)?.name ?? ""} account={accountName(e.account_id)} />
							))}
						</ul>
						<p className="mt-1 text-right text-sm font-semibold tabular-nums text-gray-900">
							Total {g.title.toLowerCase()}: {formatNaira(total)}
						</p>
					</div>
				);
			})}

			{!open ? (
				<button type="button" onClick={() => setOpen(true)} className={buttonClass.secondary}>+ Record money out</button>
			) : (
				<form ref={formRef} action={formAction} className="space-y-4 rounded-lg border border-gray-200 bg-gray-50 p-4">
					<input type="hidden" name="job_id" value={jobId} />
					<div className="grid gap-4 sm:grid-cols-3">
						<Field label="Date *">
							<input type="date" name="spent_on" max={todayISO()} required defaultValue={todayISO()} className={inputClass} />
						</Field>
						<Field label="Category *">
							<select name="category_id" required defaultValue="" className={inputClass}>
								<option value="" disabled>Choose…</option>
								{GROUPS.map((g) => (
									<optgroup key={g.title} label={g.title}>
										{categories.filter((c) => g.key.includes(c.group_name)).map((c) => (
											<option key={c.id} value={c.id}>{c.name}</option>
										))}
									</optgroup>
								))}
							</select>
						</Field>
						<Field label="Amount ₦ *">
							<input name="amount" inputMode="decimal" required className={inputClass} />
						</Field>
						<Field label="What it was for *" className="sm:col-span-2">
							<input name="description" required placeholder="e.g. 2.5mm cable x3 rolls / helper day 1 (2 men) / transport to site"
								className={inputClass} />
						</Field>
						<Field label="Vendor / paid to">
							<input name="payee" placeholder="e.g. Ganro, Sapele" className={inputClass} />
						</Field>
						<Field label="Paid from">
							<select name="account_id" defaultValue="" className={inputClass}>
								<option value="">Not recorded</option>
								{accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
							</select>
						</Field>
						<Field label="Method">
							<select name="method" defaultValue="Cash" className={inputClass}>
								{PAYMENT_METHODS.map((m) => <option key={m}>{m}</option>)}
							</select>
						</Field>
						<Field label="Receipt?">
							<select name="receipt_status" defaultValue="no" className={inputClass}>
								<option value="yes">Yes, I have it</option>
								<option value="no">NO RCPT</option>
								<option value="partial">Partial</option>
							</select>
						</Field>
						<Field label="Business share" hint="Use 50% for HALF BIZ items such as airtime.">
							<select name="business_share" defaultValue="100" className={inputClass}>
								<option value="100">100% business</option>
								<option value="50">50% (HALF BIZ)</option>
							</select>
						</Field>
						<Field label="Notes" className="sm:col-span-2" hint="e.g. One-off gig, not employees. / approx ₦7,500/day × 6 days, from memory">
							<input name="notes" className={inputClass} />
						</Field>
					</div>
					<Notice result={result} />
					<div className="flex gap-2">
						<button type="submit" disabled={pending} className={buttonClass.primary}>
							{pending ? "Saving…" : "Save cost"}
						</button>
						<button type="button" onClick={() => setOpen(false)} className={buttonClass.secondary}>Close</button>
					</div>
				</form>
			)}
		</div>
	);
}

function ExpenseRow({ e, category, account }: { e: Expense; category: string; account?: string }) {
	const [pending, startTransition] = useTransition();
	const [error, setError] = useState<string | null>(null);
	const share = Number(e.business_share);

	return (
		<li className="flex items-start justify-between gap-3 py-2 text-sm">
			<div className="min-w-0">
				<p className="text-gray-900">
					<span className="mr-2 text-gray-400 tabular-nums">{formatDate(e.spent_on)}</span>
					{e.description}
				</p>
				<p className="text-xs text-gray-500">
					{[e.payee, category, account, e.method].filter(Boolean).join(" · ")}
					{" · "}
					<span className={e.receipt_status === "no" ? "font-semibold text-amber-700" : ""}>{RECEIPT_LABEL[e.receipt_status]}</span>
					{share < 100 && <span className="font-semibold"> · {share}% business</span>}
				</p>
				{e.notes && <p className="text-xs text-gray-400">{e.notes}</p>}
				{error && <p className="text-xs text-red-600">{error}</p>}
			</div>
			<div className="flex shrink-0 items-center gap-1">
				<span className="font-semibold tabular-nums">{formatNaira(e.amount)}</span>
				<button type="button" disabled={pending} className={buttonClass.danger} aria-label="Delete"
					onClick={() => {
						if (!window.confirm(`Delete "${e.description}" (${formatNaira(e.amount)})?`)) return;
						startTransition(async () => {
							const r = await deleteExpense(e.id);
							if (!r.ok) setError(r.error);
						});
					}}>
					✕
				</button>
			</div>
		</li>
	);
}
