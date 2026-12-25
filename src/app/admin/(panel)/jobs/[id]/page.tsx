import Link from "next/link";
import { notFound } from "next/navigation";
import { getJob, getLookups } from "@/lib/accounting/queries";
import { formatNaira } from "@/lib/accounting/format";
import { Card, StatusBadge, buttonClass } from "@/components/admin/ui";
import JobDetails from "@/components/admin/JobDetails";
import InvoiceEditor from "@/components/admin/InvoiceEditor";
import PaymentsSection from "@/components/admin/PaymentsSection";
import ExpensesSection from "@/components/admin/ExpensesSection";

export const dynamic = "force-dynamic";

export default async function JobPage({ params }: { params: Promise<{ id: string }> }) {
	const { id } = await params;
	const [data, lookups] = await Promise.all([getJob(id), getLookups()]);
	if (!data) notFound();
	const { job, items, payments, expenses, summary: s } = data;

	const owing = s.invoice_total - s.received;
	const netReceived = s.received - s.refunded;

	return (
		<div className="mx-auto max-w-6xl space-y-6">
			<Link href="/admin/jobs" className="text-sm text-gray-500 hover:text-blue-600">← Jobs</Link>

			<div className="flex flex-wrap items-start justify-between gap-3">
				<div>
					<div className="flex items-center gap-3">
						<h1 className="text-2xl font-bold text-gray-900">{job.job_no}</h1>
						<StatusBadge status={job.status} />
					</div>
					<p className="text-gray-600">{job.customer_name}</p>
				</div>
				<a href={`/admin/print/invoice/${job.id}`} target="_blank" className={buttonClass.primary}>Print invoice</a>
			</div>

			<div className="grid grid-cols-1 gap-6 lg:grid-cols-3 [&>*]:min-w-0">
				<div className="space-y-6 lg:col-span-2">
					<Card title="Job details"><JobDetails job={job} /></Card>

					<Card title="Money in" actions={<span className="text-sm font-semibold tabular-nums">{formatNaira(netReceived)}</span>}>
						<PaymentsSection jobId={job.id} customerName={job.customer_name} payments={payments} accounts={lookups.accounts} />
					</Card>

					<Card title="Money out" actions={<span className="text-sm font-semibold tabular-nums">{formatNaira(s.total_costs)}</span>}>
						<ExpensesSection jobId={job.id} expenses={expenses} categories={lookups.categories} accounts={lookups.accounts} />
					</Card>

					<Card title="Invoice">
						<InvoiceEditor job={job} items={items} paidToDate={s.received} />
					</Card>
				</div>

				<div className="lg:col-span-1">
					<div className="space-y-6 lg:sticky lg:top-6">
						<Card title="Job summary">
							<dl className="space-y-1.5 text-sm tabular-nums">
								<Row label="Received" value={s.received} />
								{s.refunded > 0 && <Row label="Less refunded" value={-s.refunded} />}
								<Row label="Less materials" value={-s.materials} />
								<Row label="Less labour" value={-s.labour} />
								<Row label="Less transport" value={-s.transport} />
								<Row label="Less feeding / welfare" value={-s.welfare} />
								{s.other_costs > 0 && <Row label="Less other costs" value={-s.other_costs} />}
								<div className={`flex justify-between border-t-2 border-gray-200 pt-2 text-base font-bold ${s.profit < 0 ? "text-red-600" : "text-emerald-700"}`}>
									<dt>Profit on this job</dt>
									<dd>{formatNaira(s.profit)}</dd>
								</div>
								{netReceived > 0 && (
									<p className="text-right text-xs text-gray-400">
										You kept {Math.round((s.profit / netReceived) * 100)}% of what you received.
									</p>
								)}
							</dl>
						</Card>
						<Card title="Invoice position">
							<dl className="space-y-1.5 text-sm tabular-nums">
								<Row label="Invoice total" value={s.invoice_total} />
								<Row label="Paid to date" value={s.received} />
								{s.wht_deducted > 0 && <Row label="(of which WHT withheld)" value={s.wht_deducted} />}
								<div className={`flex justify-between border-t border-gray-200 pt-2 font-semibold ${owing > 0.005 ? "text-red-600" : "text-gray-900"}`}>
									<dt>{owing < -0.005 ? "Overpaid" : "Balance owing"}</dt>
									<dd>{Math.abs(owing) < 0.005 ? "NIL" : formatNaira(Math.abs(owing))}</dd>
								</div>
							</dl>
						</Card>
					</div>
				</div>
			</div>
		</div>
	);
}

function Row({ label, value }: { label: string; value: number }) {
	return (
		<div className="flex justify-between text-gray-600">
			<dt>{label}</dt>
			<dd className="text-gray-900">{formatNaira(value)}</dd>
		</div>
	);
}
