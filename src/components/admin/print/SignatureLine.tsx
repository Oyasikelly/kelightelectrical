import type { BusinessSettings } from "@/lib/accounting/types";

/**
 * "Prepared by" / "Received by" block for invoices and receipts.
 * Shows the saved signature (Business details → Signature) on the line, with the
 * signatory's name and title under it. Without a saved signature it stays a blank line to sign by hand.
 */
export default function SignatureLine({ s, label, sign = true, footnote }: {
	s: BusinessSettings;
	label: string;
	sign?: boolean;
	footnote?: string;
}) {
	const image = sign ? s.signature_image : "";
	return (
		<div className="w-[75mm] text-[12px]">
			<div className="flex items-end gap-2">
				<span className="shrink-0 pb-0.5">{label}:</span>
				<div className="relative h-[14mm] flex-1 border-b border-gray-500">
					{image && (
						// Stored privately in the database (admin-only), not a public file.
						// eslint-disable-next-line @next/next/no-img-element
						<img src={image} alt="Signature" className="absolute bottom-[-2.5mm] left-2 h-[16mm] max-w-[55mm] object-contain" />
					)}
				</div>
			</div>
			{(s.signatory_name || s.signatory_title) && (
				<p className="mt-1 pl-[22mm] text-gray-700">
					{s.signatory_name && <span className="font-semibold text-gray-900">{s.signatory_name}</span>}
					{s.signatory_name && s.signatory_title && ", "}
					{s.signatory_title}
				</p>
			)}
			{footnote && <p className="mt-1 text-gray-600">{footnote}</p>}
		</div>
	);
}
