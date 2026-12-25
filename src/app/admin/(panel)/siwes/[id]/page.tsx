import Link from "next/link";
import { notFound } from "next/navigation";
import { getStudent } from "@/lib/accounting/queries";
import { formatDate } from "@/lib/accounting/format";
import { Card } from "@/components/admin/ui";
import { CertificatePanel, StudentStatusForm } from "@/components/admin/StudentManager";

export const dynamic = "force-dynamic";

export default async function StudentPage({ params }: { params: Promise<{ id: string }> }) {
	const data = await getStudent((await params).id);
	if (!data) notFound();
	const { student: s, certificates } = data;
	const phone = s.phone.replace(/\D/g, "").replace(/^0/, "234");

	const rows: [string, React.ReactNode][] = [
		["Phone", <a key="p" href={`tel:${s.phone}`} className="text-blue-600 hover:underline">{s.phone}</a>],
		["Email", s.email],
		["Gender", s.gender],
		["Address", s.address],
		["Institution", s.institution],
		["Department", s.department],
		["Course", s.course],
		["Level", s.level],
		["Matric no.", s.matric_no],
		["Duration", s.duration],
		["Preferred dates", s.start_date ? `${formatDate(s.start_date)} – ${formatDate(s.end_date)}` : null],
		["Applied", formatDate(s.created_at)],
	];

	return (
		<div className="mx-auto max-w-4xl space-y-6">
			<Link href="/admin/siwes" className="text-sm text-gray-500 hover:text-blue-600">← SIWES students</Link>
			<div className="flex flex-wrap items-end justify-between gap-3">
				<div>
					<h1 className="text-2xl font-bold text-gray-900">{s.full_name}</h1>
					<p className="text-gray-600">{s.institution}</p>
				</div>
				<a href={`https://wa.me/${phone}`} target="_blank" rel="noopener noreferrer"
					className="rounded-lg bg-green-50 px-4 py-2 text-sm font-semibold text-green-700 hover:bg-green-100">
					WhatsApp {s.full_name.split(" ")[0]}
				</a>
			</div>

			<Card title="Application">
				<dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-3">
					{rows.map(([label, value]) => (
						<div key={label}>
							<dt className="text-xs uppercase tracking-wide text-gray-400">{label}</dt>
							<dd className={value ? "text-gray-900" : "text-gray-300"}>{value || "—"}</dd>
						</div>
					))}
				</dl>
				{s.message && <p className="mt-4 whitespace-pre-line rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-700">{s.message}</p>}
			</Card>

			<Card title="Decision"><StudentStatusForm student={s} /></Card>
			<Card title="Certificate"><CertificatePanel student={s} certificates={certificates} /></Card>
		</div>
	);
}
