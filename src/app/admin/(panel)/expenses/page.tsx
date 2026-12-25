import Link from "next/link";
import { getEntries, getLookups, listJobOptions } from "@/lib/accounting/queries";
import { parsePeriod } from "@/lib/accounting/period";
import { formatNaira } from "@/lib/accounting/format";
import { Card } from "@/components/admin/ui";
import CashBookEntry from "@/components/admin/CashBookEntry";
import EntriesTable from "@/components/admin/EntriesTable";
import PeriodNav from "@/components/admin/PeriodNav";

export const dynamic = "force-dynamic";

export default async function ExpensesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
	const sp = await searchParams;
	const period = parsePeriod(sp);
	const category = typeof sp.category === "string" ? sp.category : "";
	const scope = sp.scope === "job" || sp.scope === "general" ? sp.scope : "all";
	const [{ accounts, categories }, jobs, all] = await Promise.all([
		getLookups(),
		listJobOptions(),
		getEntries({ from: period.from, to: period.to }),
	]);

	let expenses = all.filter((e) => e.source === "expense");
	if (scope === "job") expenses = expenses.filter((e) => e.job_id);
	if (scope === "general") expenses = expenses.filter((e) => !e.job_id);
	const byCategory = new Map<string, number>();
	for (const e of expenses) byCategory.set(e.category, (byCategory.get(e.category) ?? 0) - Number(e.amount));
	if (category) expenses = expenses.filter((e) => e.category === category);
	const total = expenses.reduce((s, e) => s - Number(e.amount), 0);

	const q = (patch: Record<string, string>) => {
		const params = new URLSearchParams(period.query);
		if (scope !== "all") params.set("scope", scope);
		if (category) params.set("category", category);
		for (const [k, v] of Object.entries(patch)) v ? params.set(k, v) : params.delete(k);
		return `/admin/expenses?${params.toString()}`;
	};
	const extra = new URLSearchParams({ ...(scope !== "all" && { scope }), ...(category && { category }) }).toString();
	const chip = (active: boolean) =>
		`rounded-lg px-3 py-1.5 text-sm font-medium ${active ? "bg-blue-600 text-white" : "bg-white text-gray-600 ring-1 ring-inset ring-gray-300 hover:bg-gray-50"}`;

	return (
		<div className="mx-auto max-w-6xl space-y-6">
			<div>
				<h1 className="text-2xl font-bold text-gray-900">Expenses</h1>
				<p className="hidden text-sm text-gray-500 sm:block">Every naira the business spends: job costs and general running costs. Full amounts are shown; HALF BIZ lines count at 50% in profit.</p>
			</div>

			<Card title="New expense">
				<CashBookEntry accounts={accounts} categories={categories} jobs={jobs} matters={[]} only="expense" />
			</Card>

			<div className="flex flex-wrap items-center justify-between gap-3">
				<div className="flex gap-2">
					<Link href={q({ scope: "" })} className={chip(scope === "all")}>All</Link>
					<Link href={q({ scope: "job" })} className={chip(scope === "job")}>Job costs</Link>
					<Link href={q({ scope: "general" })} className={chip(scope === "general")}>General</Link>
				</div>
				<PeriodNav base="/admin/expenses" period={period} extra={extra} />
			</div>

			<div className="grid grid-cols-1 gap-6 lg:grid-cols-4 [&>*]:min-w-0">
				<Card title="By category" className="lg:col-span-1">
					<ul className="space-y-1 text-sm">
						{[...byCategory.entries()].sort((a, b) => b[1] - a[1]).map(([name, amt]) => (
							<li key={name}>
								<Link href={q({ category: category === name ? "" : name })}
									className={`flex justify-between gap-2 rounded px-1.5 py-1 ${category === name ? "bg-blue-50 font-semibold text-blue-700" : "hover:bg-gray-50"}`}>
									<span className="truncate">{name}</span>
									<span className="tabular-nums">{formatNaira(amt)}</span>
								</Link>
							</li>
						))}
						{byCategory.size === 0 && <li className="text-gray-500">None.</li>}
					</ul>
				</Card>
				<div className="space-y-2 lg:col-span-3">
					<p className="text-right text-sm text-gray-600">
						{category ? `${category}: ` : "Total: "}<span className="font-semibold text-gray-900">{formatNaira(total)}</span>
					</p>
					<div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
						<EntriesTable entries={expenses} accounts={accounts} fixAccounts />
					</div>
				</div>
			</div>
		</div>
	);
}
