import Link from "next/link";
import { listStudents } from "@/lib/accounting/queries";
import { formatDate } from "@/lib/accounting/format";
import { STUDENT_STATUS_LABEL, type StudentStatus } from "@/lib/accounting/types";

export const dynamic = "force-dynamic";

const STATUS_STYLE: Record<StudentStatus, string> = {
	pending: "bg-amber-50 text-amber-700 ring-amber-200",
	accepted: "bg-blue-50 text-blue-700 ring-blue-200",
	rejected: "bg-gray-100 text-gray-500 ring-gray-200",
	completed: "bg-emerald-50 text-emerald-700 ring-emerald-200",
};

export default async function SiwesPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
	const filter = (await searchParams).status as StudentStatus | undefined;
	const students = await listStudents();
	const shown = filter ? students.filter((s) => s.status === filter) : students;
	const count = (s: StudentStatus) => students.filter((x) => x.status === s).length;
	const chip = (active: boolean) =>
		`rounded-lg px-3 py-1.5 text-sm font-medium ${active ? "bg-blue-600 text-white" : "bg-white text-gray-600 ring-1 ring-inset ring-gray-300 hover:bg-gray-50"}`;

	return (
		<div className="mx-auto max-w-6xl space-y-4">
			<div className="flex flex-wrap items-end justify-between gap-3">
				<div>
					<h1 className="text-2xl font-bold text-gray-900">SIWES students</h1>
					<p className="hidden text-sm text-gray-500 sm:block">
						Applications from the <Link href="/industrial-training" target="_blank" className="text-blue-600 hover:underline">Training page</Link>.
						Accept them, then issue a certificate when they finish.
					</p>
				</div>
			</div>

			<div className="flex flex-wrap gap-2">
				<Link href="/admin/siwes" className={chip(!filter)}>All ({students.length})</Link>
				{(Object.keys(STUDENT_STATUS_LABEL) as StudentStatus[]).map((s) => (
					<Link key={s} href={`/admin/siwes?status=${s}`} className={chip(filter === s)}>
						{STUDENT_STATUS_LABEL[s]} ({count(s)})
					</Link>
				))}
			</div>

			<div className="overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm">
				<table className="w-full text-sm">
					<thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
						<tr>
							<th className="px-4 py-3 text-left font-medium">Student</th>
							<th className="px-4 py-3 text-left font-medium">Institution / course</th>
							<th className="px-4 py-3 text-left font-medium">Placement</th>
							<th className="px-4 py-3 text-left font-medium">Status</th>
							<th className="px-4 py-3 text-left font-medium">Certificate</th>
							<th className="px-4 py-3 text-left font-medium">Applied</th>
						</tr>
					</thead>
					<tbody className="divide-y divide-gray-100">
						{shown.map((s) => (
							<tr key={s.id} className="hover:bg-gray-50">
								<td className="px-4 py-3">
									<Link href={`/admin/siwes/${s.id}`} className="font-medium text-blue-600 hover:underline">{s.full_name}</Link>
									<span className="block text-xs text-gray-500">{s.phone}</span>
								</td>
								<td className="px-4 py-3">
									{s.institution}
									<span className="block text-xs text-gray-500">{[s.course, s.level].filter(Boolean).join(" · ")}</span>
								</td>
								<td className="whitespace-nowrap px-4 py-3 text-gray-600">
									{s.start_date ? `${formatDate(s.start_date)} – ${formatDate(s.end_date)}` : s.duration ?? "—"}
								</td>
								<td className="px-4 py-3">
									<span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${STATUS_STYLE[s.status]}`}>
										{STUDENT_STATUS_LABEL[s.status]}
									</span>
								</td>
								<td className="whitespace-nowrap px-4 py-3 text-gray-600">{s.certificate?.certificate_no ?? "—"}</td>
								<td className="whitespace-nowrap px-4 py-3 text-gray-500">{formatDate(s.created_at)}</td>
							</tr>
						))}
						{shown.length === 0 && (
							<tr><td colSpan={6} className="px-4 py-8 text-center text-gray-500">No students here yet.</td></tr>
						)}
					</tbody>
				</table>
			</div>
		</div>
	);
}
