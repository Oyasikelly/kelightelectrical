"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { deleteEntry, setEntryAccount } from "@/app/admin/actions";
import type { Account, LedgerEntry } from "@/lib/accounting/types";
import { SOURCE_LABEL } from "@/lib/accounting/types";
import { formatAmount, formatDate } from "@/lib/accounting/format";
import { buttonClass, inputClass } from "./ui";

type Props = {
	entries: LedgerEntry[];
	accounts: Account[];
	/** When set, a running balance column is shown, starting from this figure. */
	openingBalance?: number;
	showAccount?: boolean;
	/** Show a drop-down to fill in the account on entries recorded without one. */
	fixAccounts?: boolean;
};

const SOURCE_STYLE: Record<string, string> = {
	payment: "bg-emerald-50 text-emerald-700",
	expense: "bg-gray-100 text-gray-700",
	drawing: "bg-purple-50 text-purple-700",
	transfer: "bg-blue-50 text-blue-700",
	pass_through: "bg-amber-50 text-amber-700",
};

export default function EntriesTable({ entries, accounts, openingBalance, showAccount = true, fixAccounts = false }: Props) {
	const accountName = (id: number | null) => accounts.find((a) => a.id === id)?.name;
	let running = openingBalance ?? 0;
	const withBalance = openingBalance !== undefined;

	if (!entries.length) return <p className="py-6 text-center text-sm text-gray-500">Nothing recorded for this period.</p>;

	return (
		<div className="overflow-x-auto">
			<table className="w-full min-w-[720px] text-sm">
				<thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
					<tr>
						<th className="px-4 py-2 text-left font-medium">Date</th>
						<th className="px-2 py-2 text-left font-medium">Type</th>
						<th className="px-2 py-2 text-left font-medium">What it was for</th>
						<th className="px-2 py-2 text-left font-medium">Job</th>
						{showAccount && <th className="px-2 py-2 text-left font-medium">Account</th>}
						<th className="px-2 py-2 text-right font-medium">In (₦)</th>
						<th className="px-2 py-2 text-right font-medium">Out (₦)</th>
						{withBalance && <th className="px-2 py-2 text-right font-medium">Balance (₦)</th>}
						<th className="w-10 px-2 py-2" />
					</tr>
				</thead>
				<tbody className="divide-y divide-gray-100">
					{withBalance && (
						<tr className="bg-gray-50/50 text-gray-500">
							<td className="px-4 py-2" colSpan={showAccount ? 7 : 6}>Balance brought forward</td>
							<td className="px-2 py-2 text-right font-semibold tabular-nums text-gray-900">{formatAmount(openingBalance)}</td>
							<td />
						</tr>
					)}
					{entries.map((e) => {
						running += Number(e.amount);
						return (
							<Row key={`${e.source}-${e.id}-${e.amount}`} e={e} accounts={accounts} account={accountName(e.account_id)}
								balance={withBalance ? running : undefined} showAccount={showAccount} fixAccounts={fixAccounts} />
						);
					})}
				</tbody>
			</table>
		</div>
	);
}

function Row({ e, accounts, account, balance, showAccount, fixAccounts }: {
	e: LedgerEntry;
	accounts: Account[];
	account?: string;
	balance?: number;
	showAccount: boolean;
	fixAccounts: boolean;
}) {
	const [pending, startTransition] = useTransition();
	const [error, setError] = useState<string | null>(null);
	const amount = Number(e.amount);
	const canDelete = e.source !== "payment";
	const canFix = fixAccounts && e.account_id == null && e.source !== "transfer";

	const act = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
		startTransition(async () => {
			const r = await fn();
			setError(r.ok ? null : r.error ?? "Failed.");
		});

	return (
		<tr className={`align-top ${pending ? "opacity-50" : ""}`}>
			<td className="whitespace-nowrap px-4 py-2 tabular-nums text-gray-600">{formatDate(e.entry_date)}</td>
			<td className="px-2 py-2">
				<span className={`inline-block whitespace-nowrap rounded px-1.5 py-0.5 text-xs font-medium ${SOURCE_STYLE[e.source]}`}>
					{SOURCE_LABEL[e.source]}
				</span>
			</td>
			<td className="px-2 py-2">
				<span className="text-gray-900">{e.description}</span>
				<span className="block text-xs text-gray-500">
					{[e.party, e.category !== SOURCE_LABEL[e.source] ? e.category : null, e.reference].filter(Boolean).join(" · ")}
				</span>
				{error && <span className="block text-xs text-red-600">{error}</span>}
			</td>
			<td className="whitespace-nowrap px-2 py-2">
				{e.job_id ? <Link href={`/admin/jobs/${e.job_id}`} className="text-blue-600 hover:underline">{e.job_no}</Link> : <span className="text-gray-300">—</span>}
			</td>
			{showAccount && (
				<td className="px-2 py-2 text-gray-600">
					{canFix ? (
						<select defaultValue="" disabled={pending} className={`${inputClass} py-1 text-xs`}
							onChange={(ev) => ev.target.value && act(() => setEntryAccount(e.source, e.id, Number(ev.target.value)))}>
							<option value="">Not recorded…</option>
							{accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
						</select>
					) : (
						account ?? <span className="font-medium text-amber-700">Not recorded</span>
					)}
				</td>
			)}
			<td className="whitespace-nowrap px-2 py-2 text-right font-medium tabular-nums text-emerald-700">{amount > 0 ? formatAmount(amount) : ""}</td>
			<td className="whitespace-nowrap px-2 py-2 text-right font-medium tabular-nums text-gray-900">{amount < 0 ? formatAmount(-amount) : ""}</td>
			{balance !== undefined && (
				<td className={`whitespace-nowrap px-2 py-2 text-right tabular-nums ${balance < 0 ? "text-red-600" : "text-gray-700"}`}>{formatAmount(balance)}</td>
			)}
			<td className="px-2 py-2 text-right">
				{canDelete && (
					<button type="button" aria-label="Delete" disabled={pending} className={buttonClass.danger}
						onClick={() => {
							const what = e.source === "transfer" ? "this transfer (both sides, and any charge on it)" : `"${e.description}"`;
							if (window.confirm(`Delete ${what}?`)) act(() => deleteEntry(e.source, e.id));
						}}>
						✕
					</button>
				)}
			</td>
		</tr>
	);
}
