import { getEntries, getLookups } from "@/lib/accounting/queries";
import { parsePeriod } from "@/lib/accounting/period";
import { formatNaira } from "@/lib/accounting/format";
import { Card, Stat } from "@/components/admin/ui";
import CashBookEntry from "@/components/admin/CashBookEntry";
import EntriesTable from "@/components/admin/EntriesTable";
import PeriodNav from "@/components/admin/PeriodNav";

export const dynamic = "force-dynamic";

export default async function DrawingsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
	const period = parsePeriod(await searchParams, "year");
	const [{ accounts, categories }, all] = await Promise.all([getLookups(), getEntries({ from: period.from, to: period.to })]);
	const drawings = all.filter((e) => e.source === "drawing");
	const total = drawings.reduce((s, e) => s - Number(e.amount), 0);

	return (
		<div className="mx-auto max-w-5xl space-y-6">
			<div>
				<h1 className="text-2xl font-bold text-gray-900">Drawings</h1>
				<p className="hidden text-sm text-gray-500 sm:block">
					Money you take out of the business for yourself: upkeep, personal food, family. It is not an expense and does not reduce
					tax, but recording it keeps the trail clean. A gap looks like something hidden.
				</p>
			</div>
			<Card title="New drawing">
				<CashBookEntry accounts={accounts} categories={categories} jobs={[]} matters={[]} only="drawing" />
			</Card>
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div className="w-60"><Stat label={`Total drawings, ${period.label}`} value={formatNaira(total)} /></div>
				<PeriodNav base="/admin/drawings" period={period} />
			</div>
			<div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
				<EntriesTable entries={drawings} accounts={accounts} fixAccounts />
			</div>
		</div>
	);
}
