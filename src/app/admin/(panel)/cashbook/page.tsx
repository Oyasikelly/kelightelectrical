import Link from "next/link";
import { getEntries, getLookups, listJobOptions, listPassThrough } from "@/lib/accounting/queries";
import { parsePeriod } from "@/lib/accounting/period";
import { formatNaira } from "@/lib/accounting/format";
import { Card, Stat } from "@/components/admin/ui";
import CashBookEntry from "@/components/admin/CashBookEntry";
import EntriesTable from "@/components/admin/EntriesTable";
import PeriodNav from "@/components/admin/PeriodNav";

export const dynamic = "force-dynamic";

export default async function CashBookPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
	const period = parsePeriod(await searchParams);
	const [{ accounts, categories }, jobs, entries, passThrough, unassigned] = await Promise.all([
		getLookups(),
		listJobOptions(),
		getEntries({ from: period.from, to: period.to }),
		listPassThrough(),
		getEntries({ accountId: "none" }),
	]);
	const matters = [...new Set(passThrough.map((p) => p.matter))];

	const sum = (source: string, sign: 1 | -1) =>
		entries.filter((e) => e.source === source && Math.sign(Number(e.amount)) === sign).reduce((s, e) => s + Math.abs(Number(e.amount)), 0);
	const moneyIn = sum("payment", 1) - sum("payment", -1);
	const moneyOut = sum("expense", -1);
	const drawings = sum("drawing", -1);

	return (
		<div className="mx-auto max-w-6xl space-y-6">
			<div>
				<h1 className="text-2xl font-bold text-gray-900">Cash book</h1>
				<p className="hidden text-sm text-gray-500 sm:block">
					One line per money movement, written straight away. Choose what kind of line it is, and it goes in the right place in the books.
				</p>
			</div>

			<Card title="New line">
				<CashBookEntry accounts={accounts} categories={categories} jobs={jobs} matters={matters} />
			</Card>

			{unassigned.length > 0 && (
				<p className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">
					{unassigned.length} entr{unassigned.length === 1 ? "y has" : "ies have"} no account recorded (which bank, wallet or cash).{" "}
					<Link href="/admin/ledger?account=none" className="font-semibold underline">Fill them in</Link> so the ledger balances are right.
				</p>
			)}

			<div className="flex flex-wrap items-center justify-between gap-3">
				<h2 className="text-lg font-semibold text-gray-900">Lines for {period.label}</h2>
				<PeriodNav base="/admin/cashbook" period={period} />
			</div>
			<div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
				<Stat label="Money in (customers)" value={formatNaira(moneyIn)} />
				<Stat label="Business expenses" value={formatNaira(moneyOut)} />
				<Stat label="Drawings (personal)" value={formatNaira(drawings)} />
				<Stat label="Lines" value={String(entries.length)} />
			</div>
			<div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
				<EntriesTable entries={entries} accounts={accounts} fixAccounts />
			</div>
		</div>
	);
}
