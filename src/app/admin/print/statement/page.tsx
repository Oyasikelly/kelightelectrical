import { getSettings, getStatement } from "@/lib/accounting/queries";
import { parsePeriod } from "@/lib/accounting/period";
import { formatDate, todayISO } from "@/lib/accounting/format";
import PrintShell from "@/components/admin/print/PrintShell";
import Statement from "@/components/admin/Statement";

export const dynamic = "force-dynamic";

export async function generateMetadata({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
	const period = parsePeriod(await searchParams, "year");
	return { title: `Income and Expenditure ${period.label.replace(/\//g, "-")}` };
}

export default async function StatementPrint({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
	const period = parsePeriod(await searchParams, "year");
	const [s, st] = await Promise.all([getSettings(), getStatement(period.from, period.to)]);

	return (
		<PrintShell backHref={`/admin/reports?${period.query}`}>
			<header className="border-b-2 border-[#1f3864] pb-3 text-center">
				<p className="text-[20px] font-bold text-[#1f3864]">{s.business_name}</p>
				<p className="text-[12px] text-gray-600">CAC No: {s.cac_number} · Tax ID: {s.tax_id}</p>
				<p className="mt-2 text-[15px] font-semibold">Income and Expenditure Statement</p>
				<p className="text-[12px] text-gray-600">For {period.kind === "year" ? `the year ended 31/12/${period.label}` : period.label}</p>
			</header>
			<div className="mt-6"><Statement st={st} /></div>
			<p className="mt-10 text-[11px] text-gray-500">
				Prepared from the business records on {formatDate(todayISO())}. Expenses shown at their business share. Drawings are not expenses.
			</p>
		</PrintShell>
	);
}
