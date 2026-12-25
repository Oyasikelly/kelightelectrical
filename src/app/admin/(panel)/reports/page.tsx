import Link from "next/link";
import { getStatement } from "@/lib/accounting/queries";
import { parsePeriod } from "@/lib/accounting/period";
import { todayISO } from "@/lib/accounting/format";
import { Card, buttonClass, inputClass } from "@/components/admin/ui";
import PeriodNav from "@/components/admin/PeriodNav";
import TaxEstimate from "@/components/admin/TaxEstimate";
import Statement from "@/components/admin/Statement";

export const dynamic = "force-dynamic";

export default async function ReportsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
	const sp = await searchParams;
	const period = parsePeriod(sp, "year");
	const st = await getStatement(period.from, period.to);
	const year = Number(period.from.slice(0, 4));
	const exportYear = period.kind === "year" ? year : Number(todayISO().slice(0, 4));

	return (
		<div className="mx-auto max-w-5xl space-y-6">
			<div className="flex flex-wrap items-end justify-between gap-3">
				<div>
					<h1 className="text-2xl font-bold text-gray-900">Reports</h1>
					<p className="hidden text-sm text-gray-500 sm:block">Income and expenditure for any period, the tax estimate, and the Excel file for your accountant.</p>
				</div>
				<a href={`/admin/export?year=${exportYear}`} className={buttonClass.primary}>Download {exportYear} Excel file</a>
			</div>

			<div className="flex flex-wrap items-center justify-between gap-3">
				<PeriodNav base="/admin/reports" period={period} />
				<form action="/admin/reports" className="flex flex-wrap items-center gap-2 text-sm">
					<span className="text-gray-500">or from</span>
					<input type="date" name="from" required defaultValue={period.kind === "range" ? period.from : ""} className={`${inputClass} w-auto`} />
					<span className="text-gray-500">to</span>
					<input type="date" name="to" required className={`${inputClass} w-auto`} />
					<button className={buttonClass.secondary}>Show</button>
				</form>
			</div>

			<Card title={`Income and expenditure — ${period.label}`}
				actions={<Link href={`/admin/print/statement?${period.query}`} target="_blank" className={buttonClass.secondary}>Print / PDF</Link>}>
				<Statement st={st} />
			</Card>

			{period.kind === "year" && (
				<Card title={`Rough personal income tax estimate — ${year}`}>
					<TaxEstimate year={year} income={st.netIncome} expenses={st.totalExpenses} wht={st.wht} />
				</Card>
			)}
		</div>
	);
}
