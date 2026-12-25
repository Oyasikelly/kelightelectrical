import { getLookups, listPassThrough } from "@/lib/accounting/queries";
import { formatDate, formatNaira } from "@/lib/accounting/format";
import { Card } from "@/components/admin/ui";
import CashBookEntry from "@/components/admin/CashBookEntry";
import MatterClearButton from "@/components/admin/MatterClearButton";
import type { PassThrough } from "@/lib/accounting/types";

export const dynamic = "force-dynamic";

export default async function NotMinePage() {
	const [{ accounts, categories }, rows] = await Promise.all([getLookups(), listPassThrough()]);
	const accountName = (id: number | null) => accounts.find((a) => a.id === id)?.name ?? "Not recorded";

	const matters = new Map<string, PassThrough[]>();
	for (const r of rows) matters.set(r.matter, [...(matters.get(r.matter) ?? []), r]);
	const list = [...matters.entries()].map(([name, items]) => {
		const totalIn = items.filter((i) => i.direction === "in").reduce((s, i) => s + Number(i.amount), 0);
		const totalOut = items.filter((i) => i.direction === "out").reduce((s, i) => s + Number(i.amount), 0);
		return { name, items, totalIn, totalOut, held: totalIn - totalOut, cleared: items.every((i) => i.cleared) };
	});
	const open = list.filter((m) => !m.cleared);
	const closed = list.filter((m) => m.cleared);
	const heldNow = open.reduce((s, m) => s + m.held, 0);

	return (
		<div className="mx-auto max-w-5xl space-y-6">
			<div>
				<h1 className="text-2xl font-bold text-gray-900">Money that is not mine</h1>
				<p className="hidden text-sm text-gray-500 sm:block">
					Loans, group money, money paid through you for someone else. It never counts as income or expense. Record both halves
					(IN and OUT) under the same matter, name the POS agent, and mark it CLEARED when it is settled.
				</p>
			</div>

			<Card title="New entry">
				<CashBookEntry accounts={accounts} categories={categories} jobs={[]} matters={[...matters.keys()]} only="not_mine" />
			</Card>

			<div className="flex items-baseline justify-between">
				<h2 className="text-lg font-semibold text-gray-900">Open matters</h2>
				<p className="text-sm text-gray-600">Held for others right now: <span className="font-semibold text-gray-900">{formatNaira(heldNow)}</span></p>
			</div>
			{open.length === 0 && <p className="text-sm text-gray-500">Nothing open.</p>}
			{open.map((m) => <Matter key={m.name} m={m} accountName={accountName} />)}

			{closed.length > 0 && (
				<details className="rounded-xl border border-gray-200 bg-white p-4">
					<summary className="cursor-pointer text-sm font-semibold text-gray-700">Cleared matters ({closed.length})</summary>
					<div className="mt-4 space-y-4">{closed.map((m) => <Matter key={m.name} m={m} accountName={accountName} />)}</div>
				</details>
			)}
		</div>
	);
}

function Matter({ m, accountName }: {
	m: { name: string; items: PassThrough[]; totalIn: number; totalOut: number; held: number; cleared: boolean };
	accountName: (id: number | null) => string;
}) {
	return (
		<Card
			title={<>{m.name} {m.cleared && <span className="ml-2 rounded bg-emerald-50 px-1.5 py-0.5 text-xs font-semibold text-emerald-700">CLEARED</span>}</>}
			actions={<MatterClearButton matter={m.name} cleared={m.cleared} balanced={Math.abs(m.held) < 0.005} />}>
			<table className="w-full text-sm">
				<tbody className="divide-y divide-gray-100">
					{m.items.map((i) => (
						<tr key={i.id}>
							<td className="whitespace-nowrap py-1.5 pr-3 tabular-nums text-gray-500">{formatDate(i.occurred_on)}</td>
							<td className={`py-1.5 pr-3 text-xs font-semibold ${i.direction === "in" ? "text-emerald-700" : "text-gray-700"}`}>{i.direction.toUpperCase()}</td>
							<td className="py-1.5 pr-3">
								{i.party}
								{i.description && <span className="block text-xs text-gray-500">{i.description}</span>}
							</td>
							<td className="py-1.5 pr-3 text-gray-500">{accountName(i.account_id)}</td>
							<td className="whitespace-nowrap py-1.5 text-right font-medium tabular-nums">{formatNaira(i.amount)}</td>
						</tr>
					))}
				</tbody>
			</table>
			<p className="mt-2 text-right text-sm text-gray-600">
				In {formatNaira(m.totalIn)} · Out {formatNaira(m.totalOut)} ·{" "}
				<span className={`font-semibold ${Math.abs(m.held) < 0.005 ? "text-emerald-700" : "text-amber-700"}`}>
					{Math.abs(m.held) < 0.005 ? "NIL — balanced" : m.held > 0 ? `${formatNaira(m.held)} still held` : `${formatNaira(-m.held)} paid out more than received`}
				</span>
			</p>
		</Card>
	);
}
