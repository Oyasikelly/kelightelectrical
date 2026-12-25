"use client";

import { useState } from "react";
import { formatNaira } from "@/lib/accounting/format";
import { Field, inputClass } from "./ui";

// Nigeria Tax Act 2025, First Schedule Part I — personal income tax bands effective 1 January 2026.
// Same bands as the Monthly Summary tab of the Income and Expense Record.
const BANDS: { upTo: number; rate: number; label: string }[] = [
	{ upTo: 800_000, rate: 0, label: "First ₦800,000" },
	{ upTo: 3_000_000, rate: 0.15, label: "Next ₦2,200,000" },
	{ upTo: 12_000_000, rate: 0.18, label: "Next ₦9,000,000" },
	{ upTo: 25_000_000, rate: 0.21, label: "Next ₦13,000,000" },
	{ upTo: 50_000_000, rate: 0.23, label: "Next ₦25,000,000" },
	{ upTo: Infinity, rate: 0.25, label: "Above ₦50,000,000" },
];

const n = (v: string) => Number(v.replace(/[,₦\s]/g, "")) || 0;

export default function TaxEstimate({ year, income, expenses, wht }: { year: number; income: number; expenses: number; wht: number }) {
	const [other, setOther] = useState("0");
	const [rent, setRent] = useState("0");
	const [pension, setPension] = useState("0");

	const profit = income - expenses;
	const rentRelief = Math.min(n(rent) * 0.2, 500_000);
	const chargeable = Math.max(0, profit + n(other) - rentRelief - n(pension));
	let prev = 0;
	const lines = BANDS.map((b) => {
		const taxable = Math.max(0, Math.min(chargeable, b.upTo) - prev);
		prev = b.upTo;
		return { ...b, taxable, tax: taxable * b.rate };
	});
	const tax = lines.reduce((s, l) => s + l.tax, 0);
	const balance = Math.max(0, tax - wht);

	return (
		<div className="space-y-4 text-sm">
			<p className="text-gray-500">
				A rough guide for setting money aside, not a tax computation. It ignores capital allowances on tools and vehicles, and
				reliefs other than those below. Have an accountant check the real figures before you file with your State Internal Revenue Service.
			</p>
			<div className="grid gap-4 sm:grid-cols-3">
				<Field label={`Other ${year} income ₦`} hint="Salary, rent received, etc."><input value={other} onChange={(e) => setOther(e.target.value)} inputMode="decimal" className={inputClass} /></Field>
				<Field label="Annual rent you pay ₦" hint="Rent relief: 20%, max ₦500,000."><input value={rent} onChange={(e) => setRent(e.target.value)} inputMode="decimal" className={inputClass} /></Field>
				<Field label="Pension, NHF, NHIS, life ₦"><input value={pension} onChange={(e) => setPension(e.target.value)} inputMode="decimal" className={inputClass} /></Field>
			</div>
			<dl className="max-w-md space-y-1 tabular-nums">
				<Row label="Business profit" value={profit} />
				<Row label="Plus other income" value={n(other)} />
				<Row label="Less rent relief" value={-rentRelief} />
				<Row label="Less pension etc." value={-n(pension)} />
				<Row label="Chargeable income" value={chargeable} strong />
			</dl>
			<table className="w-full max-w-md tabular-nums">
				<thead className="text-xs uppercase tracking-wide text-gray-500">
					<tr><th className="py-1 text-left font-medium">Band</th><th className="py-1 text-right font-medium">Rate</th><th className="py-1 text-right font-medium">Taxable</th><th className="py-1 text-right font-medium">Tax</th></tr>
				</thead>
				<tbody className="divide-y divide-gray-100">
					{lines.map((l) => (
						<tr key={l.label} className={l.taxable ? "" : "text-gray-300"}>
							<td className="py-1">{l.label}</td>
							<td className="py-1 text-right">{Math.round(l.rate * 100)}%</td>
							<td className="py-1 text-right">{formatNaira(l.taxable)}</td>
							<td className="py-1 text-right">{formatNaira(l.tax)}</td>
						</tr>
					))}
				</tbody>
			</table>
			<dl className="max-w-md space-y-1 tabular-nums">
				<Row label="Estimated tax for the year" value={tax} strong />
				<Row label="Less WHT already deducted" value={-wht} />
				<Row label="Estimated balance to pay" value={balance} strong />
			</dl>
		</div>
	);
}

function Row({ label, value, strong }: { label: string; value: number; strong?: boolean }) {
	return (
		<div className={`flex justify-between ${strong ? "border-t border-gray-200 pt-1 font-semibold text-gray-900" : "text-gray-600"}`}>
			<dt>{label}</dt><dd>{formatNaira(value)}</dd>
		</div>
	);
}
