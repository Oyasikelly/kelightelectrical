import type { BusinessSettings } from "@/lib/accounting/types";

/** The business heading shared by the invoice and receipt — same lines as the Excel template. */
export default function Letterhead({ s, title }: { s: BusinessSettings; title: string }) {
	const address = [s.street_address, s.city_state].filter(Boolean).join(", ");
	return (
		<header className="flex items-start justify-between gap-6 border-b-2 border-[#1f3864] pb-4">
			<div className="flex items-start gap-3">
				{/* eslint-disable-next-line @next/next/no-img-element */}
				<img src="/logo.png" alt="" className="h-14 w-14 object-contain" />
				<div className="text-[12px] leading-snug text-gray-700">
					<p className="text-[20px] font-bold leading-tight text-[#1f3864]">{s.business_name}</p>
					{s.tagline && <p className="italic">{s.tagline}</p>}
					{address && <p>{address}</p>}
					<p>Tel: {s.phone} · Email: {s.email}</p>
					<p>CAC No: {s.cac_number} · Tax ID: {s.tax_id}</p>
				</div>
			</div>
			<p className="text-[28px] font-bold tracking-wide text-[#1f3864]">{title}</p>
		</header>
	);
}
