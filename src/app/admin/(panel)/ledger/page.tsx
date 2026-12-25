import Link from "next/link";
import { getAllAccounts, getBalanceBefore, getEntries } from "@/lib/accounting/queries";
import { parsePeriod } from "@/lib/accounting/period";
import { formatDate, formatNaira } from "@/lib/accounting/format";
import { Stat } from "@/components/admin/ui";
import EntriesTable from "@/components/admin/EntriesTable";
import PeriodNav from "@/components/admin/PeriodNav";

export const dynamic = "force-dynamic";

export default async function LedgerPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
	const sp = await searchParams;
	const accounts = await getAllAccounts();
	const accountParam = typeof sp.account === "string" ? sp.account : "";
	const unassignedView = accountParam === "none";
	const account = unassignedView ? null : accounts.find((a) => String(a.id) === accountParam) ?? accounts.find((a) => a.is_business) ?? accounts[0];
	const period = parsePeriod(sp);

	const [entries, opening] = await Promise.all([
		unassignedView ? getEntries({ accountId: "none" }) : getEntries({ from: period.from, to: period.to, accountId: account?.id }),
		account ? getBalanceBefore(account, period.from) : Promise.resolve(0),
	]);
	// Entries dated before the account's opening date are already inside the opening balance.
	const shown = account?.opening_date ? entries.filter((e) => e.entry_date >= account.opening_date!) : entries;
	const totalIn = shown.filter((e) => Number(e.amount) > 0).reduce((s, e) => s + Number(e.amount), 0);
	const totalOut = shown.filter((e) => Number(e.amount) < 0).reduce((s, e) => s - Number(e.amount), 0);
	const closing = opening + totalIn - totalOut;
	const tab = (active: boolean) =>
		`whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium ${active ? "bg-blue-600 text-white" : "bg-white text-gray-600 ring-1 ring-inset ring-gray-300 hover:bg-gray-50"}`;

	return (
		<div className="mx-auto max-w-6xl space-y-5">
			<div>
				<h1 className="text-2xl font-bold text-gray-900">Ledger</h1>
				<p className="hidden text-sm text-gray-500 sm:block">Every movement through one account, with a running balance.</p>
			</div>

			<div className="flex flex-wrap gap-2">
				{accounts.filter((a) => a.active).map((a) => (
					<Link key={a.id} href={`/admin/ledger?account=${a.id}&${period.query}`} className={tab(account?.id === a.id)}>{a.name}</Link>
				))}
				<Link href="/admin/ledger?account=none" className={tab(unassignedView)}>Not recorded</Link>
			</div>

			{unassignedView ? (
				<>
					<p className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">
						These entries were saved without saying which account the money went into or came out of. Choose the account on each line. Transfers always have an account, so none are listed here.
					</p>
					<div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
						<EntriesTable entries={entries} accounts={accounts.filter((a) => a.active)} fixAccounts />
					</div>
				</>
			) : account ? (
				<>
					<div className="flex flex-wrap items-center justify-between gap-3">
						<p className="text-sm text-gray-500">
							Opening balance {formatNaira(account.opening_balance)}
							{account.opening_date ? ` on ${formatDate(account.opening_date)}` : " (no opening date set)"}.{" "}
							<Link href="/admin/settings#accounts" className="text-blue-600 hover:underline">Change</Link>
						</p>
						<PeriodNav base="/admin/ledger" period={period} extra={`account=${account.id}`} />
					</div>
					<div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
						<Stat label="Brought forward" value={formatNaira(opening)} />
						<Stat label="In" value={formatNaira(totalIn)} />
						<Stat label="Out" value={formatNaira(totalOut)} />
						<Stat label="Balance per books" value={formatNaira(closing)} tone={closing < 0 ? "bad" : "default"}
							sub="Compare with the real balance" />
					</div>
					<div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
						<EntriesTable entries={shown} accounts={accounts} openingBalance={opening} showAccount={false} />
					</div>
					<p className="text-xs text-gray-500">
						{account.is_business
							? "Once a month, compare “Balance per books” with the real account balance. If they differ, something is missing, and it's easy to find within a month."
							: "This is a personal account, so private spending you didn't record will make the real balance differ from the books. That's expected. The ledger only shows the business money that passed through it."}
					</p>
				</>
			) : (
				<p className="text-sm text-gray-500">No accounts yet. Add one in Business details.</p>
			)}
		</div>
	);
}
