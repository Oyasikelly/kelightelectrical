import type { getStatement } from "@/lib/accounting/queries";
import { formatNaira } from "@/lib/accounting/format";

export type StatementData = Awaited<ReturnType<typeof getStatement>>;

/** Income and expenditure statement — used on the Reports page and its printout. */
export default function Statement({ st }: { st: StatementData }) {
	const line = "flex justify-between gap-4 py-1";
	return (
		<div className="space-y-6 text-sm tabular-nums">
			<section>
				<h3 className="mb-1 text-xs font-bold uppercase tracking-wider text-gray-500">Income</h3>
				{st.incomeLines.map((l) => (
					<div key={l.label} className={`${line} text-gray-700`}><span>{l.label}</span><span>{formatNaira(l.amount)}</span></div>
				))}
				{st.incomeLines.length === 0 && <p className="py-1 text-gray-400">No income in this period.</p>}
				{st.refunds > 0 && <p className="text-xs text-gray-400">Refunds to customers of {formatNaira(st.refunds)} are taken off the jobs above.</p>}
				<div className={`${line} border-t border-gray-200 font-semibold text-gray-900`}><span>Total income</span><span>{formatNaira(st.netIncome)}</span></div>
			</section>

			<section>
				<h3 className="mb-1 text-xs font-bold uppercase tracking-wider text-gray-500">Expenditure</h3>
				{st.expenseLines.map((l) => (
					<div key={l.name} className={`${line} text-gray-700`}><span>{l.name}</span><span>{formatNaira(l.amount)}</span></div>
				))}
				{st.expenseLines.length === 0 && <p className="py-1 text-gray-400">No expenses in this period.</p>}
				<div className={`${line} border-t border-gray-200 font-semibold text-gray-900`}><span>Total expenditure</span><span>{formatNaira(st.totalExpenses)}</span></div>
				{st.nonDeductible > 0 && (
					<p className="text-xs text-gray-400">{formatNaira(st.nonDeductible)} of shared (HALF BIZ) costs left out as personal.</p>
				)}
			</section>

			<div className={`flex justify-between gap-4 border-y-2 border-gray-300 py-2 text-base font-bold ${st.profit < 0 ? "text-red-600" : "text-emerald-700"}`}>
				<span>{st.profit < 0 ? "Deficit" : "Surplus (profit)"}</span><span>{formatNaira(st.profit)}</span>
			</div>

			<div className="space-y-1 text-gray-600">
				<div className="flex justify-between"><span>Withholding tax deducted by customers</span><span>{formatNaira(st.wht)}</span></div>
				<div className="flex justify-between"><span>Drawings (not an expense, shown for the trail)</span><span>{formatNaira(st.totalDrawings)}</span></div>
			</div>
		</div>
	);
}
