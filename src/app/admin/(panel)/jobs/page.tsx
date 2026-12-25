import Link from "next/link";
import { listJobs } from "@/lib/accounting/queries";
import { formatAmount, formatDate } from "@/lib/accounting/format";
import { StatusBadge, buttonClass } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export default async function JobsPage() {
	const jobs = await listJobs();

	return (
		<div className="mx-auto max-w-6xl space-y-4">
			<div className="flex flex-wrap items-end justify-between gap-3">
				<div>
					<h1 className="text-2xl font-bold text-gray-900">Jobs</h1>
					<p className="hidden text-sm text-gray-500 sm:block">One page per job, like the Job Book. Click a job to see its money in, money out and profit.</p>
				</div>
				<Link href="/admin/jobs/new" className={buttonClass.primary}>+ New job</Link>
			</div>

			{/* Phones: one card per job */}
			<ul className="space-y-2 sm:hidden">
				{jobs.map(({ job, summary: s }) => {
					const owing = s ? s.invoice_total - s.received : 0;
					return (
						<li key={job.id}>
							<Link href={`/admin/jobs/${job.id}`} className="block rounded-xl border border-gray-200 bg-white p-3 shadow-sm active:bg-gray-50">
								<div className="flex items-center justify-between gap-2">
									<span className="font-semibold text-blue-600">{job.job_no}</span>
									<StatusBadge status={job.status} />
								</div>
								<p className="mt-0.5 truncate text-sm text-gray-900">{job.customer_name}</p>
								<div className="mt-1 flex justify-between text-xs text-gray-500">
									<span>{formatDate(job.quoted_on)}</span>
									<span className="tabular-nums">
										{owing > 0.005
											? <span className="font-semibold text-red-600">Owes ₦{formatAmount(owing)}</span>
											: <>Profit <span className={(s?.profit ?? 0) < 0 ? "font-semibold text-red-600" : "font-semibold text-emerald-700"}>₦{formatAmount(s?.profit)}</span></>}
									</span>
								</div>
							</Link>
						</li>
					);
				})}
				{jobs.length === 0 && <li className="py-8 text-center text-sm text-gray-500">No jobs yet. Create your first one.</li>}
			</ul>

			<div className="hidden overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm sm:block">
				<table className="w-full text-sm">
					<thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
						<tr>
							<th className="px-4 py-3 text-left font-medium">Job no.</th>
							<th className="px-4 py-3 text-left font-medium">Customer</th>
							<th className="px-4 py-3 text-left font-medium">Quoted</th>
							<th className="px-4 py-3 text-left font-medium">Status</th>
							<th className="px-4 py-3 text-right font-medium">Invoice (₦)</th>
							<th className="px-4 py-3 text-right font-medium">Received (₦)</th>
							<th className="px-4 py-3 text-right font-medium">Costs (₦)</th>
							<th className="px-4 py-3 text-right font-medium">Profit (₦)</th>
							<th className="px-4 py-3 text-right font-medium">Owing (₦)</th>
						</tr>
					</thead>
					<tbody className="divide-y divide-gray-100 tabular-nums">
						{jobs.map(({ job, summary: s }) => {
							const owing = s ? s.invoice_total - s.received : 0;
							return (
								<tr key={job.id} className="hover:bg-gray-50">
									<td className="whitespace-nowrap px-4 py-3 font-medium">
										<Link href={`/admin/jobs/${job.id}`} className="text-blue-600 hover:underline">{job.job_no}</Link>
									</td>
									<td className="px-4 py-3">
										<Link href={`/admin/jobs/${job.id}`} className="hover:text-blue-600">{job.customer_name}</Link>
									</td>
									<td className="whitespace-nowrap px-4 py-3 text-gray-500">{formatDate(job.quoted_on)}</td>
									<td className="px-4 py-3"><StatusBadge status={job.status} /></td>
									<td className="px-4 py-3 text-right">{formatAmount(s?.invoice_total)}</td>
									<td className="px-4 py-3 text-right">{formatAmount((s?.received ?? 0) - (s?.refunded ?? 0))}</td>
									<td className="px-4 py-3 text-right">{formatAmount(s?.total_costs)}</td>
									<td className={`px-4 py-3 text-right font-semibold ${(s?.profit ?? 0) < 0 ? "text-red-600" : "text-emerald-700"}`}>
										{formatAmount(s?.profit)}
									</td>
									<td className={`px-4 py-3 text-right ${owing > 0.005 ? "font-semibold text-red-600" : "text-gray-300"}`}>
										{owing > 0.005 ? formatAmount(owing) : "—"}
									</td>
								</tr>
							);
						})}
						{jobs.length === 0 && (
							<tr><td colSpan={9} className="px-4 py-8 text-center text-gray-500">No jobs yet. Create your first one.</td></tr>
						)}
					</tbody>
				</table>
			</div>
		</div>
	);
}
