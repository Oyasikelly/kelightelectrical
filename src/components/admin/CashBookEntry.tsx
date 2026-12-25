"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
	addDrawing, addExpense, addPassThrough, addPayment, addTransfer, type ActionResult,
} from "@/app/admin/actions";
import type { Account, CategoryGroup, ExpenseCategory } from "@/lib/accounting/types";
import { PAYMENT_METHODS } from "@/lib/accounting/types";
import type { JobOption } from "@/lib/accounting/queries";
import { todayISO } from "@/lib/accounting/format";
import { Field, Notice, buttonClass, inputClass } from "./ui";

export type Tab = "expense" | "income" | "drawing" | "transfer" | "not_mine";

const TABS: { key: Tab; label: string; hint: string }[] = [
	{ key: "expense", label: "Expense", hint: "Business money out: materials, transport, labour, airtime, bank charges…" },
	{ key: "income", label: "Money in", hint: "A customer payment. Every payment belongs to a job and gets a receipt." },
	{ key: "drawing", label: "PERSONAL", hint: "Money you took or spent for yourself. Recorded as Drawings, not an expense." },
	{ key: "transfer", label: "Withdrawal / transfer", hint: "Moving your own money, e.g. POS withdrawal from GTBank into cash. Not an expense." },
	{ key: "not_mine", label: "Not mine", hint: "Loans, group money, money held or paid for someone else. Never income or expense." },
];

const GROUP_TITLES: [CategoryGroup[], string][] = [
	[["materials"], "Materials"],
	[["labour"], "Labour"],
	[["transport"], "Transport"],
	[["welfare"], "Feeding / site refreshments"],
	[["overhead", "other"], "Running costs & other"],
];

type Props = {
	accounts: Account[];
	categories: ExpenseCategory[];
	jobs: JobOption[];
	matters: string[];
	defaultJobId?: string;
	/** Show only this form, without the tab buttons. */
	only?: Tab;
};

export default function CashBookEntry(props: Props) {
	const [tab, setTab] = useState<Tab>(props.only ?? "expense");
	const current = TABS.find((t) => t.key === tab)!;
	return (
		<div className="space-y-4">
			<div className={props.only ? "hidden" : "flex flex-wrap gap-2"}>
				{TABS.map((t) => (
					<button key={t.key} type="button" onClick={() => setTab(t.key)}
						className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
							tab === t.key ? "bg-blue-600 text-white" : "bg-white text-gray-600 ring-1 ring-inset ring-gray-300 hover:bg-gray-50"
						}`}>
						{t.label}
					</button>
				))}
			</div>
			<p className={`text-xs text-gray-500 sm:text-sm ${props.only ? "hidden sm:block" : ""}`}>{current.hint}</p>
			{tab === "expense" && <ExpenseForm {...props} />}
			{tab === "income" && <IncomeForm {...props} />}
			{tab === "drawing" && <DrawingForm {...props} />}
			{tab === "transfer" && <TransferForm {...props} />}
			{tab === "not_mine" && <NotMineForm {...props} />}
		</div>
	);
}

// ─── Shared bits ────────────────────────────────────────────────────────────
function useEntryForm(action: (p: ActionResult | null, fd: FormData) => Promise<ActionResult>, clear: string[]) {
	const [result, formAction, pending] = useActionState(action, null);
	const ref = useRef<HTMLFormElement>(null);
	useEffect(() => {
		// After a save, clear the amount and description but keep date, account and category:
		// the next line in the notebook is usually the same day and the same account.
		// Runs only when a new result arrives, never while typing.
		if (!result?.ok || !ref.current) return;
		for (const name of clear) {
			const el = ref.current.elements.namedItem(name) as HTMLInputElement | null;
			if (el) el.value = el.defaultValue;
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [result]);
	return { result, formAction, pending, ref };
}

function AccountSelect({ accounts, name = "account_id", label, required }: { accounts: Account[]; name?: string; label: string; required?: boolean }) {
	return (
		<Field label={label}>
			<select name={name} defaultValue="" required={required} className={inputClass}>
				<option value="" disabled={required}>{required ? "Choose…" : "Not recorded"}</option>
				{accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
			</select>
		</Field>
	);
}

function JobSelect({ jobs, required, defaultJobId }: { jobs: JobOption[]; required?: boolean; defaultJobId?: string }) {
	return (
		<Field label={required ? "Job *" : "Job"} hint={required ? undefined : "Leave as General if it is not for one job (e.g. airtime, tools)."}>
			<select name="job_id" defaultValue={defaultJobId ?? ""} required={required} className={inputClass}>
				<option value="" disabled={required}>{required ? "Choose the job…" : "General — not for one job"}</option>
				{jobs.map((j) => (
					<option key={j.id} value={j.id}>{j.job_no} — {j.customer_name}</option>
				))}
			</select>
		</Field>
	);
}

function Submit({ pending, label }: { pending: boolean; label: string }) {
	return <button type="submit" disabled={pending} className={buttonClass.primary}>{pending ? "Saving…" : label}</button>;
}

const frame = "space-y-4 sm:rounded-lg sm:border sm:border-gray-200 sm:bg-gray-50 sm:p-4";

// ─── Forms ──────────────────────────────────────────────────────────────────
function ExpenseForm({ accounts, categories, jobs, defaultJobId }: Props) {
	const f = useEntryForm(addExpense, ["amount", "description", "notes", "payee"]);
	return (
		<form ref={f.ref} action={f.formAction} className={frame}>
			<div className="grid gap-4 sm:grid-cols-3">
				<Field label="Date *"><input type="date" name="spent_on" max={todayISO()} required defaultValue={todayISO()} className={inputClass} /></Field>
				<Field label="Amount ₦ *"><input name="amount" inputMode="decimal" required className={inputClass} /></Field>
				<Field label="Category *">
					<select name="category_id" required defaultValue="" className={inputClass}>
						<option value="" disabled>Choose…</option>
						{GROUP_TITLES.map(([groups, title]) => (
							<optgroup key={title} label={title}>
								{categories.filter((c) => groups.includes(c.group_name)).map((c) => (
									<option key={c.id} value={c.id}>{c.name}</option>
								))}
							</optgroup>
						))}
					</select>
				</Field>
				<Field label="What it was for *" className="sm:col-span-2">
					<input name="description" type="text" required placeholder="e.g. transport, Sapele market / airtime, calling suppliers" className={inputClass} />
				</Field>
				<Field label="Vendor / paid to"><input name="payee" type="text" className={inputClass} /></Field>
				<JobSelect jobs={jobs} defaultJobId={defaultJobId} />
				<AccountSelect accounts={accounts} label="Paid from" />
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
				<Field label="Business share">
					<select name="business_share" defaultValue="100" className={inputClass}>
						<option value="100">100% business</option>
						<option value="50">50% (HALF BIZ)</option>
					</select>
				</Field>
				<Field label="Notes"><input name="notes" type="text" className={inputClass} /></Field>
			</div>
			<Notice result={f.result} />
			<Submit pending={f.pending} label="Save expense" />
		</form>
	);
}

function IncomeForm({ accounts, jobs, defaultJobId }: Props) {
	const f = useEntryForm(addPayment, ["gross_amount", "description", "notes"]);
	if (!jobs.length) {
		return <p className="text-sm text-gray-600">Create a job first: every payment belongs to a job. <Link href="/admin/jobs/new" className="text-blue-600 hover:underline">New job</Link></p>;
	}
	return (
		<form ref={f.ref} action={f.formAction} className={frame}>
			<input type="hidden" name="kind" value="payment" />
			<div className="grid gap-4 sm:grid-cols-3">
				<JobSelect jobs={jobs} required defaultJobId={defaultJobId} />
				<Field label="Date *"><input type="date" name="paid_on" max={todayISO()} required defaultValue={todayISO()} className={inputClass} /></Field>
				<Field label="Amount (gross) ₦ *"><input name="gross_amount" inputMode="decimal" required className={inputClass} /></Field>
				<Field label="WHT deducted ₦"><input name="wht_amount" inputMode="decimal" defaultValue="0" className={inputClass} /></Field>
				<AccountSelect accounts={accounts} label="Paid into" />
				<Field label="Method">
					<select name="method" defaultValue="Bank transfer" className={inputClass}>
						{PAYMENT_METHODS.map((m) => <option key={m}>{m}</option>)}
					</select>
				</Field>
				<Field label="Being payment for" className="sm:col-span-2">
					<input name="description" type="text" placeholder="e.g. Deposit / Balance" className={inputClass} />
				</Field>
				<Field label="Notes"><input name="notes" type="text" className={inputClass} /></Field>
			</div>
			<Notice result={f.result} />
			<div className="flex flex-wrap items-center gap-3">
				<Submit pending={f.pending} label="Save & create receipt" />
				<span className="text-xs text-gray-500">Print the receipt from the job page. New small job? <Link href="/admin/jobs/new" className="text-blue-600 hover:underline">Create it first</Link>.</span>
			</div>
		</form>
	);
}

function DrawingForm({ accounts }: Props) {
	const f = useEntryForm(addDrawing, ["amount", "purpose", "notes"]);
	return (
		<form ref={f.ref} action={f.formAction} className={frame}>
			<div className="grid gap-4 sm:grid-cols-3">
				<Field label="Date *"><input type="date" name="taken_on" max={todayISO()} required defaultValue={todayISO()} className={inputClass} /></Field>
				<Field label="Amount ₦ *"><input name="amount" inputMode="decimal" required className={inputClass} /></Field>
				<AccountSelect accounts={accounts} label="Taken from" />
				<Field label="What it was for" className="sm:col-span-2">
					<input name="purpose" type="text" placeholder="e.g. my own upkeep / food for self on the road" className={inputClass} />
				</Field>
				<Field label="Notes"><input name="notes" type="text" className={inputClass} /></Field>
			</div>
			<Notice result={f.result} />
			<Submit pending={f.pending} label="Save drawing" />
		</form>
	);
}

function TransferForm({ accounts }: Props) {
	const f = useEntryForm(addTransfer, ["amount", "charge", "description"]);
	const cash = accounts.find((a) => a.kind === "cash");
	return (
		<form ref={f.ref} action={f.formAction} className={frame}>
			<div className="grid gap-4 sm:grid-cols-3">
				<Field label="Date *"><input type="date" name="moved_on" max={todayISO()} required defaultValue={todayISO()} className={inputClass} /></Field>
				<AccountSelect accounts={accounts} name="from_account_id" label="From *" required />
				<Field label="To *">
					<select name="to_account_id" required defaultValue={cash?.id ?? ""} className={inputClass}>
						<option value="" disabled>Choose…</option>
						{accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
					</select>
				</Field>
				<Field label="Amount ₦ *"><input name="amount" inputMode="decimal" required className={inputClass} /></Field>
				<Field label="Charge ₦" hint="POS or transfer fee. Saved as a Bank charges expense.">
					<input name="charge" inputMode="decimal" defaultValue="0" className={inputClass} />
				</Field>
				<Field label="Description"><input name="description" type="text" placeholder="e.g. POS withdrawal, Edega" className={inputClass} /></Field>
			</div>
			<Notice result={f.result} />
			<Submit pending={f.pending} label="Save transfer" />
		</form>
	);
}

function NotMineForm({ accounts, matters }: Props) {
	const f = useEntryForm(addPassThrough, ["amount", "description"]);
	return (
		<form ref={f.ref} action={f.formAction} className={frame}>
			<div className="grid gap-4 sm:grid-cols-3">
				<Field label="Date *"><input type="date" name="occurred_on" max={todayISO()} required defaultValue={todayISO()} className={inputClass} /></Field>
				<Field label="In or out *">
					<select name="direction" defaultValue="in" className={inputClass}>
						<option value="in">IN — money came to me</option>
						<option value="out">OUT — I paid it on / back</option>
					</select>
				</Field>
				<Field label="Amount ₦ *"><input name="amount" inputMode="decimal" required className={inputClass} /></Field>
				<Field label="Matter *" hint="Use the same name for both halves, so IN and OUT match up.">
					<input name="matter" type="text" required list="matters" placeholder="e.g. Loan - Bro Roland" className={inputClass} />
					<datalist id="matters">{matters.map((m) => <option key={m} value={m} />)}</datalist>
				</Field>
				<Field label="Whose money / from whom *">
					<input name="party" type="text" required placeholder="e.g. Dad, through POS agent Ruth Eze" className={inputClass} />
				</Field>
				<AccountSelect accounts={accounts} label="Account" />
				<Field label="Details" className="sm:col-span-3">
					<input name="description" type="text" placeholder="e.g. Holding for the group / To repay end of November" className={inputClass} />
				</Field>
			</div>
			<Notice result={f.result} />
			<Submit pending={f.pending} label="Save entry" />
		</form>
	);
}
