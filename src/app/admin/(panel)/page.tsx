import Link from "next/link";
import { getInboxCounts, getYearSummary, listJobs } from "@/lib/accounting/queries";
import { formatAmount, formatDate, formatNaira, todayISO } from "@/lib/accounting/format";
import { Card, Stat, StatusBadge, buttonClass } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export default async function AdminOverview({ searchParams }: { searchParams: Promise<{ year?: string }> }) {
	const thisYear = Number(todayISO().slice(0, 4));
	const year = Number((await searchParams).year) || thisYear;
	const [{ months, total }, jobs, inbox] = await Promise.all([getYearSummary(year), listJobs(), getInboxCounts()]);

	const profit = total.income - total.expenses;
	const owing = jobs
		.filter(({ job, summary }) => job.status !== "cancelled" && summary && summary.invoice_total - summary.received > 0.005)
		.map(({ job, summary }) => ({ job, balance: summary.invoice_total - summary.received }));
	const totalOwing = owing.reduce((s, o) => s + o.balance, 0);

	return (
		<div className="mx-auto max-w-6xl space-y-6">
			<div className="flex flex-wrap items-end justify-between gap-3">
				<div>
					<h1 className="text-2xl font-bold text-gray-900">Overview</h1>
					<p className="hidden text-sm text-gray-500 sm:block">Income and expenses for {year}, worked out from your jobs, payments and expenses.</p>
				</div>
				<div className="flex items-center gap-2">
					<Link href={`/admin?year=${year - 1}`} className={buttonClass.secondary}>← {year - 1}</Link>
					{year < thisYear && <Link href={`/admin?year=${year + 1}`} className={buttonClass.secondary}>{year + 1} →</Link>}
					<Link href="/admin/jobs/new" className={buttonClass.primary}>+ New job</Link>
				</div>
			</div>

			{(inbox.students > 0 || inbox.testimonials > 0) && (
				<div className="flex flex-wrap gap-3">
					{inbox.students > 0 && (
						<Link href="/admin/siwes?status=pending" className="rounded-lg bg-amber-50 px-4 py-2 text-sm font-medium text-amber-800 hover:bg-amber-100">
							{inbox.students} new SIWES application{inbox.students === 1 ? "" : "s"} →
						</Link>
					)}
					{inbox.testimonials > 0 && (
						<Link href="/admin/testimonials" className="rounded-lg bg-amber-50 px-4 py-2 text-sm font-medium text-amber-800 hover:bg-amber-100">
							{inbox.testimonials} testimonial{inbox.testimonials === 1 ? "" : "s"} to review →
						</Link>
					)}
				</div>
			)}

			<div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
				<Stat label={`Gross income ${year}`} value={formatNaira(total.income)} />
				<Stat label="Expenses" value={formatNaira(total.expenses)} />
				<Stat label="Profit" value={formatNaira(profit)} tone={profit >= 0 ? "good" : "bad"}
					sub={total.income ? `${Math.round((profit / total.income) * 100)}% of income kept` : undefined} />
				<Stat label="Owed to you" value={formatNaira(totalOwing)} tone={totalOwing > 0 ? "bad" : "default"}
					sub={`${owing.length} unpaid job${owing.length === 1 ? "" : "s"}`} />
			</div>

			<div className="grid grid-cols-1 gap-6 lg:grid-cols-5 [&>*]:min-w-0">
				<Card title={`Monthly summary — ${year}`} className="lg:col-span-3">
					<div className="-mx-5 -my-5 overflow-x-auto">
						<table className="w-full text-sm">
							<thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
								<tr>
									<th className="px-4 py-2 text-left font-medium sm:px-5">Month</th>
									<th className="px-3 py-2 text-right font-medium">Income (₦)</th>
									<th className="px-3 py-2 text-right font-medium">Expenses (₦)</th>
									<th className="px-3 py-2 text-right font-medium">Profit (₦)</th>
									<th className="hidden px-5 py-2 text-right font-medium sm:table-cell">WHT (₦)</th>
								</tr>
							</thead>
							<tbody className="divide-y divide-gray-100 tabular-nums">
								{months.map((m, i) => {
									const p = m.income - m.expenses;
									const empty = !m.income && !m.expenses;
									return (
										<tr key={i} className={empty ? "text-gray-300" : "text-gray-800"}>
											<td className="px-4 py-2 sm:px-5"><span className="sm:hidden">{MONTHS[i].slice(0, 3)}</span><span className="hidden sm:inline">{MONTHS[i]}</span></td>
											<td className="px-3 py-2 text-right">{formatAmount(m.income)}</td>
											<td className="px-3 py-2 text-right">{formatAmount(m.expenses)}</td>
											<td className={`px-3 py-2 text-right ${!empty && p < 0 ? "text-red-600" : ""}`}>{formatAmount(p)}</td>
											<td className="hidden px-5 py-2 text-right sm:table-cell">{formatAmount(m.wht)}</td>
										</tr>
									);
								})}
							</tbody>
							<tfoot className="border-t-2 border-gray-200 font-semibold tabular-nums text-gray-900">
								<tr>
									<td className="px-5 py-2">Total {year}</td>
									<td className="px-3 py-2 text-right">{formatAmount(total.income)}</td>
									<td className="px-3 py-2 text-right">{formatAmount(total.expenses)}</td>
									<td className="px-3 py-2 text-right">{formatAmount(profit)}</td>
									<td className="hidden px-5 py-2 text-right sm:table-cell">{formatAmount(total.wht)}</td>
								</tr>
							</tfoot>
						</table>
					</div>
				</Card>

				<div className="space-y-6 lg:col-span-2">
					<Card title="Waiting for payment">
						{owing.length === 0 ? (
							<p className="text-sm text-gray-500">Nothing outstanding. Every invoice is paid.</p>
						) : (
							<ul className="divide-y divide-gray-100">
								{owing.map(({ job, balance }) => (
									<li key={job.id} className="flex items-center justify-between py-2 text-sm">
										<Link href={`/admin/jobs/${job.id}`} className="min-w-0 hover:text-blue-600">
											<span className="font-medium">{job.job_no}</span>
											<span className="block truncate text-gray-500">{job.customer_name}</span>
										</Link>
										<span className="font-semibold tabular-nums text-red-600">{formatNaira(balance)}</span>
									</li>
								))}
							</ul>
						)}
					</Card>

					<Card title="Recent jobs" actions={<Link href="/admin/jobs" className="text-sm text-blue-600 hover:underline">All jobs</Link>}>
						<ul className="divide-y divide-gray-100">
							{jobs.slice(0, 6).map(({ job, summary }) => (
								<li key={job.id} className="flex items-center justify-between gap-3 py-2 text-sm">
									<Link href={`/admin/jobs/${job.id}`} className="min-w-0 hover:text-blue-600">
										<span className="font-medium">{job.job_no}</span>{" "}
										<span className="text-gray-400">{formatDate(job.quoted_on)}</span>
										<span className="block truncate text-gray-500">{job.customer_name}</span>
									</Link>
									<div className="text-right">
										<StatusBadge status={job.status} />
										{summary && (
											<span className={`block text-xs tabular-nums ${summary.profit < 0 ? "text-red-600" : "text-gray-500"}`}>
												profit {formatNaira(summary.profit)}
											</span>
										)}
									</div>
								</li>
							))}
							{jobs.length === 0 && <li className="py-2 text-sm text-gray-500">No jobs yet.</li>}
						</ul>
					</Card>
				</div>
			</div>
			<p className="text-xs text-gray-400">
				Drawings in {year}: {formatNaira(total.drawings)} — not an expense, so not included in profit.
			</p>
		</div>
	);
}
