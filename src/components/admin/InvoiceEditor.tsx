"use client";

import { useState, useTransition } from "react";
import { saveInvoice, type ActionResult } from "@/app/admin/actions";
import type { InvoiceItem, Job } from "@/lib/accounting/types";
import { amountInWords, formatAmount, formatNaira } from "@/lib/accounting/format";
import { Field, Notice, buttonClass, inputClass } from "./ui";

type Row = { key: number; description: string; quantity: string; rate: string };

let nextKey = 1;
const toRow = (i?: Partial<InvoiceItem>): Row => ({
	key: nextKey++,
	description: i?.description ?? "",
	quantity: i?.quantity != null ? String(i.quantity) : "1",
	rate: i?.rate != null ? String(i.rate) : "",
});
const n = (v: string) => Number(String(v).replace(/[,₦\s]/g, "")) || 0;

export default function InvoiceEditor({ job, items, paidToDate }: { job: Job; items: InvoiceItem[]; paidToDate: number }) {
	const [rows, setRows] = useState<Row[]>(items.length ? items.map(toRow) : [toRow()]);
	const [invoiceDate, setInvoiceDate] = useState(job.invoice_date ?? "");
	const [paymentDue, setPaymentDue] = useState(job.payment_due ?? "");
	const [serviceCharge, setServiceCharge] = useState(String(job.service_charge ?? 0));
	const [discount, setDiscount] = useState(String(job.discount ?? 0));
	const [wht, setWht] = useState(String(job.expected_wht ?? 0));
	const [result, setResult] = useState<ActionResult | null>(null);
	const [pending, startTransition] = useTransition();

	const subtotal = rows.reduce((s, r) => s + n(r.quantity) * n(r.rate), 0);
	const totalDue = subtotal + n(serviceCharge) - n(discount);
	const balance = totalDue - paidToDate - n(wht);

	const update = (key: number, patch: Partial<Row>) =>
		setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));

	function save() {
		setResult(null);
		startTransition(async () => {
			setResult(await saveInvoice(job.id, {
				invoice_date: invoiceDate || null,
				payment_due: paymentDue || null,
				service_charge: n(serviceCharge),
				discount: n(discount),
				expected_wht: n(wht),
				items: rows.map((r) => ({ description: r.description, quantity: n(r.quantity), rate: n(r.rate) })),
			}));
		});
	}

	return (
		<div className="space-y-4">
			<div className="grid gap-4 sm:grid-cols-2">
				<Field label="Invoice date">
					<input type="date" value={invoiceDate} onChange={(e) => setInvoiceDate(e.target.value)} className={inputClass} />
				</Field>
				<Field label="Payment due" hint="Leave empty to use the payment terms from Business details.">
					<input type="date" value={paymentDue} min={invoiceDate || undefined} onChange={(e) => setPaymentDue(e.target.value)} className={inputClass} />
				</Field>
			</div>

			<div className="overflow-x-auto">
				<table className="w-full min-w-[560px] text-sm">
					<thead className="text-xs uppercase tracking-wide text-gray-500">
						<tr>
							<th className="pb-2 text-left font-medium">Description of work / materials</th>
							<th className="w-20 pb-2 text-right font-medium">Qty</th>
							<th className="w-32 pb-2 text-right font-medium">Rate (₦)</th>
							<th className="w-32 pb-2 text-right font-medium">Amount (₦)</th>
							<th className="w-8" />
						</tr>
					</thead>
					<tbody>
						{rows.map((r) => (
							<tr key={r.key}>
								<td className="py-1 pr-2">
									<input value={r.description} onChange={(e) => update(r.key, { description: e.target.value })}
										className={inputClass} placeholder="e.g. 650W solar panels" />
								</td>
								<td className="py-1 pr-2">
									<input value={r.quantity} inputMode="decimal" onChange={(e) => update(r.key, { quantity: e.target.value })}
										className={`${inputClass} text-right`} />
								</td>
								<td className="py-1 pr-2">
									<input value={r.rate} inputMode="decimal" onChange={(e) => update(r.key, { rate: e.target.value })}
										className={`${inputClass} text-right`} />
								</td>
								<td className="py-1 pr-2 text-right tabular-nums text-gray-700">{formatAmount(n(r.quantity) * n(r.rate))}</td>
								<td className="py-1 text-right">
									<button type="button" aria-label="Remove line" className={buttonClass.danger}
										onClick={() => setRows((rs) => (rs.length > 1 ? rs.filter((x) => x.key !== r.key) : [toRow()]))}>
										✕
									</button>
								</td>
							</tr>
						))}
					</tbody>
				</table>
			</div>
			<button type="button" onClick={() => setRows((rs) => [...rs, toRow()])} className={buttonClass.secondary}>
				+ Add line
			</button>

			<div className="ml-auto max-w-sm space-y-2 rounded-lg bg-gray-50 p-4 text-sm">
				<Line label="Subtotal" value={formatNaira(subtotal)} />
				<Line label="Service charge">
					<input value={serviceCharge} inputMode="decimal" onChange={(e) => setServiceCharge(e.target.value)}
						className={`${inputClass} w-36 text-right`} />
				</Line>
				<Line label="Less discount">
					<input value={discount} inputMode="decimal" onChange={(e) => setDiscount(e.target.value)}
						className={`${inputClass} w-36 text-right`} />
				</Line>
				<Line label="TOTAL DUE" value={formatNaira(totalDue)} strong />
				<Line label="Less paid so far" value={formatNaira(paidToDate)} />
				<Line label="Less withholding tax (WHT)">
					<input value={wht} inputMode="decimal" onChange={(e) => setWht(e.target.value)}
						className={`${inputClass} w-36 text-right`} />
				</Line>
				<Line label="BALANCE PAYABLE" value={formatNaira(balance)} strong />
				<p className="pt-1 text-xs italic text-gray-500">{amountInWords(totalDue)}</p>
			</div>

			<Notice result={result} />
			<div className="flex flex-wrap gap-2">
				<button type="button" onClick={save} disabled={pending} className={buttonClass.primary}>
					{pending ? "Saving…" : "Save invoice"}
				</button>
				<a href={`/admin/print/invoice/${job.id}`} target="_blank" className={buttonClass.secondary}>
					Print / PDF
				</a>
			</div>
			<p className="text-xs text-gray-400">Save before printing. The printout always shows the saved version.</p>
		</div>
	);
}

function Line({ label, value, strong, children }: { label: string; value?: string; strong?: boolean; children?: React.ReactNode }) {
	return (
		<div className={`flex items-center justify-between gap-3 ${strong ? "border-t border-gray-200 pt-2 font-bold text-gray-900" : "text-gray-600"}`}>
			<span>{label}</span>
			{children ?? <span className="tabular-nums">{value}</span>}
		</div>
	);
}
