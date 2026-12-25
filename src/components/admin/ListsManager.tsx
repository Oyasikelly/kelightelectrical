"use client";

import { useActionState, useEffect, useRef } from "react";
import { addCategory, saveAccount } from "@/app/admin/actions";
import type { Account, CategoryGroup, ExpenseCategory } from "@/lib/accounting/types";
import { Notice, buttonClass, inputClass } from "./ui";
import { todayISO } from "@/lib/accounting/format";

const KINDS = [
	["bank", "Bank"],
	["mobile", "Mobile wallet"],
	["cash", "Cash"],
	["other", "Other"],
] as const;

const GROUPS: [CategoryGroup, string][] = [
	["materials", "Materials"],
	["labour", "Labour"],
	["transport", "Transport"],
	["welfare", "Feeding / welfare"],
	["overhead", "Running costs"],
	["other", "Other"],
];

export function AccountsManager({ accounts }: { accounts: Account[] }) {
	return (
		<div className="space-y-3">
			<p className="text-sm text-gray-500">
				The places money goes in and out of. Set an <strong>opening balance</strong> and its date (the real balance on that day) and the
				ledger will show what each account should hold.
			</p>
			<div className="hidden grid-cols-[1.5fr_1fr_1fr_1fr_auto_auto_auto] gap-2 px-1 text-xs font-medium uppercase tracking-wide text-gray-500 md:grid">
				<span>Name</span><span>Type</span><span>Opening ₦</span><span>On date</span><span>Business</span><span>In use</span><span />
			</div>
			{accounts.map((a) => <AccountRow key={a.id} a={a} />)}
			<AccountRow />
		</div>
	);
}

function AccountRow({ a }: { a?: Account }) {
	const [result, action, pending] = useActionState(saveAccount, null);
	const ref = useRef<HTMLFormElement>(null);
	useEffect(() => {
		if (!a && result?.ok) ref.current?.reset(); // clear the "new account" row after adding
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [result]);
	return (
		<form ref={ref} action={action} className={`rounded-lg border p-2 ${a ? "border-gray-200" : "border-dashed border-blue-300 bg-blue-50/40"}`}>
			{a && <input type="hidden" name="id" value={a.id} />}
			<div className="grid grid-cols-2 items-center gap-2 md:grid-cols-[1.5fr_1fr_1fr_1fr_auto_auto_auto]">
				<input name="name" required defaultValue={a?.name ?? ""} placeholder="New account, e.g. Moniepoint" className={`${inputClass} col-span-2 md:col-span-1`} />
				<select name="kind" defaultValue={a?.kind ?? "bank"} className={inputClass}>
					{KINDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
				</select>
				<input name="opening_balance" inputMode="decimal" defaultValue={a?.opening_balance ?? 0} aria-label="Opening balance" className={inputClass} />
				<input name="opening_date" type="date" max={todayISO()} defaultValue={a?.opening_date ?? ""} aria-label="Opening date" className={inputClass} />
				<label className="flex items-center gap-1.5 text-sm text-gray-600">
					<input type="checkbox" name="is_business" defaultChecked={a?.is_business ?? false} /> <span className="md:hidden">Business</span>
				</label>
				<label className="flex items-center gap-1.5 text-sm text-gray-600">
					{a ? <input type="checkbox" name="active" defaultChecked={a.active} /> : <input type="checkbox" checked disabled readOnly />}
					<span className="md:hidden">In use</span>
				</label>
				<button disabled={pending} className={a ? buttonClass.secondary : buttonClass.primary}>{pending ? "…" : a ? "Save" : "Add"}</button>
			</div>
			{result && !result.ok && <div className="mt-2"><Notice result={result} /></div>}
			{result?.ok && <p className="mt-1 text-xs text-emerald-700">{result.message}</p>}
		</form>
	);
}

export function CategoriesManager({ categories }: { categories: ExpenseCategory[] }) {
	const [result, action, pending] = useActionState(addCategory, null);
	return (
		<div className="space-y-4">
			<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
				{GROUPS.map(([g, label]) => {
					const items = categories.filter((c) => c.group_name === g);
					if (!items.length) return null;
					return (
						<div key={g}>
							<p className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-500">{label}</p>
							<ul className="space-y-0.5 text-sm text-gray-700">{items.map((c) => <li key={c.id}>{c.name}</li>)}</ul>
						</div>
					);
				})}
			</div>
			<form action={action} className="flex flex-wrap items-end gap-2 border-t border-gray-100 pt-4">
				<input name="name" required placeholder="New category, e.g. Generator fuel" className={`${inputClass} w-64`} />
				<select name="group_name" defaultValue="overhead" className={`${inputClass} w-auto`}>
					{GROUPS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
				</select>
				<button disabled={pending} className={buttonClass.primary}>{pending ? "…" : "Add category"}</button>
			</form>
			<Notice result={result} />
		</div>
	);
}
