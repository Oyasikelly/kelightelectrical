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
	const withBalance = openingBalance !== undefined;
	let running = openingBalance ?? 0;
	const rows = entries.map((e) => ({ e, balance: (running += Number(e.amount)) }));

	if (!entries.length) return <p className="py-6 text-center text-sm text-gray-500">Nothing recorded for this period.</p>;

	return (
		<>
		{/* Phones: one simple line per entry */}
		<ul className="divide-y divide-gray-100 sm:hidden">
			{withBalance && (
				<li className="flex justify-between bg-gray-50 px-4 py-2 text-sm text-gray-500">
					<span>Brought forward</span>
					<span className="font-semibold tabular-nums text-gray-900">{formatAmount(openingBalance)}</span>
				</li>
			)}
			{rows.map(({ e, balance }) => (
				<MobileRow key={`m-${e.source}-${e.id}-${e.amount}`} e={e} accounts={accounts} account={accountName(e.account_id)}
					balance={withBalance ? balance : undefined} showAccount={showAccount} fixAccounts={fixAccounts} />
			))}
		</ul>

		{/* Tablets and computers: the full table */}
		<div className="hidden overflow-x-auto sm:block">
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
					{rows.map(({ e, balance }) => (
						<Row key={`${e.source}-${e.id}-${e.amount}`} e={e} accounts={accounts} account={accountName(e.account_id)}
							balance={withBalance ? balance : undefined} showAccount={showAccount} fixAccounts={fixAccounts} />
					))}
				</tbody>
			</table>
		</div>
		</>
	);
}

type RowProps = {
	e: LedgerEntry;
	accounts: Account[];
	account?: string;
	balance?: number;
	showAccount: boolean;
	fixAccounts: boolean;
};

/** Delete / fill-in-account actions shared by the table row and the phone row. */
function useEntryActions(e: LedgerEntry, fixAccounts: boolean) {
	const [pending, startTransition] = useTransition();
	const [error, setError] = useState<string | null>(null);
	const act = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
		startTransition(async () => {
			const r = await fn();
			setError(r.ok ? null : r.error ?? "Failed.");
		});
	return {
		pending,
		error,
		canDelete: e.source !== "payment",
		canFix: fixAccounts && e.account_id == null && e.source !== "transfer",
		remove: () => {
			const what = e.source === "transfer" ? "this transfer (both sides, and any charge on it)" : `"${e.description}"`;
			if (window.confirm(`Delete ${what}?`)) act(() => deleteEntry(e.source, e.id));
		},
		setAccount: (id: number) => act(() => setEntryAccount(e.source, e.id, id)),
	};
}

function MobileRow({ e, accounts, account, balance, showAccount, fixAccounts }: RowProps) {
	const a = useEntryActions(e, fixAccounts);
	const amount = Number(e.amount);
	return (
		<li className={`px-4 py-3 ${a.pending ? "opacity-50" : ""}`}>
			<div className="flex items-start justify-between gap-3">
				<p className="min-w-0 text-sm font-medium text-gray-900">{e.description}</p>
				<p className={`shrink-0 text-sm font-semibold tabular-nums ${amount > 0 ? "text-emerald-700" : "text-gray-900"}`}>
					{amount > 0 ? "+" : "−"}{formatAmount(Math.abs(amount))}
				</p>
			</div>
			<div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gray-500">
				<span className="tabular-nums">{formatDate(e.entry_date)}</span>
				<span className={`rounded px-1.5 py-0.5 font-medium ${SOURCE_STYLE[e.source]}`}>{SOURCE_LABEL[e.source]}</span>
				{e.job_id && <Link href={`/admin/jobs/${e.job_id}`} className="font-medium text-blue-600">{e.job_no}</Link>}
				{e.reference === "NO RCPT" && <span className="font-semibold text-amber-700">NO RCPT</span>}
				{showAccount && !a.canFix && <span>{account ?? <span className="font-medium text-amber-700">No account</span>}</span>}
				{balance !== undefined && <span className="ml-auto tabular-nums">Bal. {formatAmount(balance)}</span>}
			</div>
			{(a.canFix || a.canDelete) && (
				<div className="mt-2 flex items-center gap-2">
					{a.canFix && (
						<select defaultValue="" disabled={a.pending} aria-label="Account"
							className={`${inputClass} py-1.5 text-xs`}
							onChange={(ev) => ev.target.value && a.setAccount(Number(ev.target.value))}>
							<option value="">Which account? (not recorded)</option>
							{accounts.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
						</select>
					)}
					{a.canDelete && (
						<button type="button" onClick={a.remove} disabled={a.pending} className={`${buttonClass.danger} ml-auto`}>Delete</button>
					)}
				</div>
			)}
			{a.error && <p className="mt-1 text-xs text-red-600">{a.error}</p>}
		</li>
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
