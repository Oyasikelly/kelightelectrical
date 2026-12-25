import { notFound } from "next/navigation";
import { getPayment, getSettings } from "@/lib/accounting/queries";
import { amountInWords, formatDate, formatNaira } from "@/lib/accounting/format";
import Letterhead from "@/components/admin/print/Letterhead";
import PrintShell from "@/components/admin/print/PrintShell";
import SignatureLine from "@/components/admin/print/SignatureLine";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
	const data = await getPayment((await params).id);
	const no = data?.payment.receipt_no?.replace(/\//g, "-") ?? "";
	return { title: `Receipt ${no} ${data?.payment.payer_name ?? ""}`.trim() };
}

export default async function ReceiptPrint({ params }: { params: Promise<{ id: string }> }) {
	const { id } = await params;
	const [data, s] = await Promise.all([getPayment(id), getSettings()]);
	if (!data || data.payment.kind !== "payment" || !data.payment.receipt_no) notFound();
	const { payment: p, job, summary, paidToDate } = data;

	const invoiceTotal = summary?.invoice_total ?? 0;
	const balance = Math.max(0, invoiceTotal - paidToDate);
	const label = "w-48 py-2 pr-4 align-top text-gray-500";
	const value = "border-b border-dotted border-gray-400 py-2";

	return (
		<PrintShell backHref={job ? `/admin/jobs/${job.id}` : "/admin"}>
			{p.voided && (
				<p className="mb-3 rounded border-2 border-red-600 py-1 text-center text-lg font-bold text-red-600">
					VOID — {p.void_reason}
				</p>
			)}
			<Letterhead s={s} title="RECEIPT" />

			<div className="mt-4 flex justify-end">
				<table><tbody>
					<tr><td className="pr-3 text-gray-500">Receipt no.</td><td className="font-bold">{p.receipt_no}</td></tr>
					<tr><td className="pr-3 text-gray-500">Date</td><td>{formatDate(p.paid_on)}</td></tr>
				</tbody></table>
			</div>

			<table className="mt-4 w-full"><tbody>
				<tr><td className={label}>Received from</td><td className={`${value} font-semibold`}>{p.payer_name || job?.customer_name}</td></tr>
				<tr>
					<td className={label}>Being payment for</td>
					<td className={value}>{[p.description, job?.work_description].filter(Boolean).join(" — ")}</td>
				</tr>
				<tr><td className={label}>Against invoice no.</td><td className={value}>{job?.job_no ?? "—"}</td></tr>
				<tr><td className={label}>Payment method</td><td className={value}>{p.method ?? ""}</td></tr>
			</tbody></table>

			<div className="mt-6 rounded border-2 border-[#1f3864] p-4">
				<div className="flex items-baseline justify-between">
					<span className="text-gray-600">Amount received</span>
					<span className="text-2xl font-bold tabular-nums">{formatNaira(p.gross_amount)}</span>
				</div>
				<p className="mt-2"><span className="text-gray-500">Amount in words: </span><span className="font-semibold italic">{amountInWords(p.gross_amount)}</span></p>
				{Number(p.wht_amount) > 0 && (
					<p className="mt-1 text-[12px] text-gray-600">
						Of which withholding tax deducted by the customer: {formatNaira(p.wht_amount)} (cash received {formatNaira(Number(p.gross_amount) - Number(p.wht_amount))}).
					</p>
				)}
			</div>

			{job && (
				<table className="ml-auto mt-5 w-80 tabular-nums"><tbody>
					<tr><td className="py-1 pr-4 text-gray-500">Invoice total</td><td className="py-1 text-right">{formatNaira(invoiceTotal)}</td></tr>
					<tr><td className="py-1 pr-4 text-gray-500">Total paid to date</td><td className="py-1 text-right">{formatNaira(paidToDate)}</td></tr>
					<tr className="border-t-2 border-[#1f3864] font-bold">
						<td className="py-1 pr-4">Balance outstanding</td>
						<td className="py-1 text-right">{balance > 0.005 ? formatNaira(balance) : "NIL"}</td>
					</tr>
				</tbody></table>
			)}

			<div className="mt-12">
				{/* No signature on a voided receipt */}
				<SignatureLine s={s} label="Received by" sign={!p.voided} footnote={`for and on behalf of ${s.business_name}`} />
			</div>
			<p className="mt-10 border-t border-gray-200 pt-3 text-center text-[11px] text-gray-500">
				This receipt acknowledges the sum stated above only.
			</p>
		</PrintShell>
	);
}
