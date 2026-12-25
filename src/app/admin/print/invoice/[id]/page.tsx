import { notFound } from "next/navigation";
import { getJob, getSettings } from "@/lib/accounting/queries";
import { amountInWords, formatAmount, formatDate } from "@/lib/accounting/format";
import Letterhead from "@/components/admin/print/Letterhead";
import PrintShell from "@/components/admin/print/PrintShell";
import SignatureLine from "@/components/admin/print/SignatureLine";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
	const data = await getJob((await params).id);
	// The browser uses the title as the PDF file name.
	return { title: data ? `Invoice ${data.job.job_no.replace(/\//g, "-")} ${data.job.customer_name}` : "Invoice" };
}

export default async function InvoicePrint({ params }: { params: Promise<{ id: string }> }) {
	const { id } = await params;
	const [data, s] = await Promise.all([getJob(id), getSettings()]);
	if (!data) notFound();
	const { job, items, summary } = data;

	const subtotal = summary.invoice_subtotal;
	const totalDue = summary.invoice_total;
	const paid = summary.received;
	const wht = Number(job.expected_wht);
	const balance = totalDue - paid - wht;

	const label = "py-0.5 pr-3 text-gray-500 whitespace-nowrap align-top";

	return (
		<PrintShell backHref={`/admin/jobs/${job.id}`}>
			<Letterhead s={s} title="INVOICE" />

			<section className="mt-5 grid grid-cols-2 gap-8">
				<div>
					<p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-[#1f3864]">Bill to</p>
					<table><tbody>
						<tr><td className={label}>Customer name</td><td className="font-semibold">{job.customer_name}</td></tr>
						<tr><td className={label}>Address</td><td>{job.customer_address}</td></tr>
						<tr><td className={label}>Phone</td><td>{job.customer_phone}</td></tr>
						<tr><td className={label}>Email</td><td>{job.customer_email}</td></tr>
					</tbody></table>
				</div>
				<div className="justify-self-end">
					<table><tbody>
						<tr><td className={label}>Invoice no.</td><td className="font-bold">{job.job_no}</td></tr>
						<tr><td className={label}>Invoice date</td><td>{formatDate(job.invoice_date ?? job.quoted_on)}</td></tr>
						<tr><td className={label}>Job / site address</td><td>{job.site_address || job.customer_address}</td></tr>
						<tr><td className={label}>Your reference</td><td>{job.customer_reference}</td></tr>
						<tr><td className={label}>Payment due</td><td>{job.payment_due ? formatDate(job.payment_due) : s.payment_terms ? "See terms below" : ""}</td></tr>
					</tbody></table>
				</div>
			</section>

			<table className="mt-6 w-full border-collapse text-[13px]">
				<thead>
					<tr className="border-y-2 border-[#1f3864] text-left text-[11px] uppercase tracking-wider text-[#1f3864]">
						<th className="py-2 pr-2">Description of work / materials</th>
						<th className="w-14 py-2 text-right">Qty</th>
						<th className="w-28 py-2 text-right">Rate (₦)</th>
						<th className="w-32 py-2 text-right">Amount (₦)</th>
					</tr>
				</thead>
				<tbody className="tabular-nums">
					{items.map((i) => (
						<tr key={i.id} className="border-b border-gray-200 align-top">
							<td className="py-1.5 pr-2">{i.description}</td>
							<td className="py-1.5 text-right">{formatAmount(i.quantity)}</td>
							<td className="py-1.5 text-right">{formatAmount(i.rate)}</td>
							<td className="py-1.5 text-right">{formatAmount(Number(i.quantity) * Number(i.rate))}</td>
						</tr>
					))}
				</tbody>
			</table>

			<div className="mt-3 flex justify-end">
				<table className="w-80 tabular-nums"><tbody>
					<TotalRow label="Subtotal" value={subtotal} />
					{Number(job.service_charge) > 0 && <TotalRow label="Service charge" value={job.service_charge} />}
					{Number(job.discount) > 0 && <TotalRow label="Less discount" value={job.discount} />}
					<TotalRow label="TOTAL DUE" value={totalDue} strong />
					{paid > 0 && <TotalRow label="Less deposit already paid" value={paid} />}
					{wht > 0 && <TotalRow label="Less withholding tax (WHT)" value={wht} />}
					<TotalRow label="BALANCE PAYABLE" value={Math.max(0, balance)} strong />
				</tbody></table>
			</div>

			<p className="mt-4"><span className="text-gray-500">Amount in words: </span><span className="font-semibold italic">{amountInWords(totalDue)}</span></p>

			<section className="mt-6 rounded border border-gray-300 p-3">
				<p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-[#1f3864]">Payment details</p>
				<table><tbody>
					<tr><td className={label}>Bank</td><td>{s.bank_name}</td></tr>
					<tr><td className={label}>Account name</td><td>{s.account_name}</td></tr>
					<tr><td className={label}>Account number</td><td className="font-semibold tracking-wider">{s.account_number}</td></tr>
				</tbody></table>
			</section>

			{s.payment_terms && <p className="mt-4 font-medium">{s.payment_terms}</p>}
			{s.invoice_note && <p className="mt-1 text-[12px] text-gray-600">{s.invoice_note}</p>}

			<div className="mt-10 flex items-end justify-between text-[12px]">
				<SignatureLine s={s} label="Prepared by" />
				<p>Date: <span className="font-medium">{formatDate(job.invoice_date ?? job.quoted_on)}</span></p>
			</div>
			<p className="mt-8 text-center font-semibold text-[#1f3864]">Thank you for your business.</p>
		</PrintShell>
	);
}

function TotalRow({ label, value, strong }: { label: string; value: number; strong?: boolean }) {
	return (
		<tr className={strong ? "border-t-2 border-[#1f3864] font-bold" : ""}>
			<td className="py-1 pr-4 text-right">{label}</td>
			<td className="py-1 text-right">₦{formatAmount(value)}</td>
		</tr>
	);
}
