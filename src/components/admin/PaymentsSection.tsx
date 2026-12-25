"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { addPayment, voidPayment, type ActionResult } from "@/app/admin/actions";
import type { Account, Payment } from "@/lib/accounting/types";
import { PAYMENT_METHODS } from "@/lib/accounting/types";
import { formatDate, formatNaira, todayISO } from "@/lib/accounting/format";
import { Field, Notice, buttonClass, inputClass } from "./ui";

export default function PaymentsSection({ jobId, customerName, payments, accounts }: {
	jobId: string;
	customerName: string;
	payments: Payment[];
	accounts: Account[];
}) {
	const [open, setOpen] = useState(false);
	const [kind, setKind] = useState<"payment" | "refund">("payment");
	const [result, formAction, pending] = useActionState(addPayment, null);
	const formRef = useRef<HTMLFormElement>(null);
	const accountName = (id: number | null) => accounts.find((a) => a.id === id)?.name ?? "Not recorded";

	useEffect(() => {
		if (result?.ok) formRef.current?.reset();
	}, [result]);

	return (
		<div className="space-y-4">
			{payments.length === 0 ? (
				<p className="text-sm text-gray-500">No money received yet.</p>
			) : (
				<div className="-mx-5 overflow-x-auto">
					<table className="w-full text-sm">
						<thead className="text-xs uppercase tracking-wide text-gray-500">
							<tr>
								<th className="px-5 pb-2 text-left font-medium">Date</th>
								<th className="px-2 pb-2 text-left font-medium">Details</th>
								<th className="px-2 pb-2 text-left font-medium">Paid into</th>
								<th className="px-2 pb-2 text-right font-medium">Amount</th>
								<th className="px-5 pb-2 text-right font-medium">Receipt</th>
							</tr>
						</thead>
						<tbody className="divide-y divide-gray-100">
							{payments.map((p) => (
								<PaymentRow key={p.id} p={p} accountName={accountName(p.account_id)} />
							))}
						</tbody>
					</table>
				</div>
			)}

			{!open ? (
				<button type="button" onClick={() => setOpen(true)} className={buttonClass.secondary}>+ Record money in</button>
			) : (
				<form ref={formRef} action={formAction} className="space-y-4 rounded-lg border border-gray-200 bg-gray-50 p-4">
					<input type="hidden" name="job_id" value={jobId} />
					<input type="hidden" name="kind" value={kind} />
					<div className="flex gap-2 text-sm">
						{(["payment", "refund"] as const).map((k) => (
							<button key={k} type="button" onClick={() => setKind(k)}
								className={`rounded-lg px-3 py-1.5 font-medium ${kind === k ? "bg-blue-600 text-white" : "bg-white text-gray-600 ring-1 ring-gray-200"}`}>
								{k === "payment" ? "Payment from customer" : "Refund to customer"}
							</button>
						))}
					</div>
					<div className="grid gap-4 sm:grid-cols-3">
						<Field label="Date *">
							<input type="date" name="paid_on" max={todayISO()} required defaultValue={todayISO()} className={inputClass} />
						</Field>
						<Field label={kind === "payment" ? "Amount (gross) ₦ *" : "Amount refunded ₦ *"}
							hint={kind === "payment" ? "The full amount, before any WHT was deducted." : undefined}>
							<input name="gross_amount" inputMode="decimal" required className={inputClass} />
						</Field>
						{kind === "payment" && (
							<Field label="WHT deducted ₦" hint="Only if a company or government customer withheld tax.">
								<input name="wht_amount" inputMode="decimal" defaultValue="0" className={inputClass} />
							</Field>
						)}
						<Field label={kind === "payment" ? "Paid into" : "Paid from"}>
							<select name="account_id" defaultValue="" className={inputClass}>
								<option value="">Not recorded</option>
								{accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
							</select>
						</Field>
						<Field label="Method">
							<select name="method" defaultValue="Bank transfer" className={inputClass}>
								{PAYMENT_METHODS.map((m) => <option key={m}>{m}</option>)}
							</select>
						</Field>
						<Field label="Received from">
							<input name="payer_name" defaultValue={customerName} className={inputClass} />
						</Field>
						<Field label="Being payment for" className="sm:col-span-2">
							<input name="description" placeholder={kind === "payment" ? "e.g. Deposit / Balance" : "e.g. Unspent project funds returned"}
								className={inputClass} />
						</Field>
						<Field label="Notes">
							<input name="notes" className={inputClass} />
						</Field>
					</div>
					<Notice result={result} />
					<div className="flex gap-2">
						<button type="submit" disabled={pending} className={buttonClass.primary}>
							{pending ? "Saving…" : kind === "payment" ? "Save & create receipt" : "Save refund"}
						</button>
						<button type="button" onClick={() => setOpen(false)} className={buttonClass.secondary}>Close</button>
					</div>
				</form>
			)}
		</div>
	);
}

function PaymentRow({ p, accountName }: { p: Payment; accountName: string }) {
	const [pending, startTransition] = useTransition();
	const [error, setError] = useState<string | null>(null);
	const isRefund = p.kind === "refund";

	function handleVoid() {
		const reason = window.prompt(
			`Void ${p.receipt_no ?? "this refund"}? The number stays on record, marked VOID.\n\nReason:`
		);
		if (!reason) return;
		startTransition(async () => {
			const r: ActionResult = await voidPayment(p.id, reason);
			if (!r.ok) setError(r.error);
		});
	}

	return (
		<tr className={p.voided ? "text-gray-400 line-through" : ""}>
			<td className="whitespace-nowrap px-5 py-2 align-top">{formatDate(p.paid_on)}</td>
			<td className="px-2 py-2 align-top">
				<span className={isRefund ? "font-medium text-amber-700" : ""}>{isRefund ? "Refund" : p.description || "Payment"}</span>
				{isRefund && p.description && <span className="block text-xs text-gray-500">{p.description}</span>}
				{Number(p.wht_amount) > 0 && <span className="block text-xs text-gray-500">WHT {formatNaira(p.wht_amount)} withheld</span>}
				{p.voided && <span className="block text-xs font-semibold text-red-600 no-underline">VOID — {p.void_reason}</span>}
				{p.notes && <span className="block text-xs text-gray-400">{p.notes}</span>}
				{error && <span className="block text-xs text-red-600">{error}</span>}
			</td>
			<td className="px-2 py-2 align-top text-gray-600">
				{accountName}
				{p.method && <span className="block text-xs text-gray-400">{p.method}</span>}
			</td>
			<td className={`whitespace-nowrap px-2 py-2 text-right align-top font-semibold tabular-nums ${isRefund ? "text-amber-700" : ""}`}>
				{isRefund ? "−" : ""}{formatNaira(p.gross_amount)}
			</td>
			<td className="whitespace-nowrap px-5 py-2 text-right align-top">
				{p.receipt_no && !p.voided && (
					<a href={`/admin/print/receipt/${p.id}`} target="_blank" className="font-medium text-blue-600 hover:underline">
						{p.receipt_no}
					</a>
				)}
				{p.receipt_no && p.voided && <span>{p.receipt_no}</span>}
				{!p.voided && (
					<button type="button" onClick={handleVoid} disabled={pending} className={`${buttonClass.danger} ml-1`}>
						Void
					</button>
				)}
			</td>
		</tr>
	);
}
