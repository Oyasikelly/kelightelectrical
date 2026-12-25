"use client";

import { useActionState, useTransition } from "react";
import { issueCertificate, revokeCertificate, updateStudent } from "@/app/admin/actions";
import type { Certificate, Student } from "@/lib/accounting/types";
import { STUDENT_STATUS_LABEL } from "@/lib/accounting/types";
import { formatDate, todayISO } from "@/lib/accounting/format";
import { Field, Notice, buttonClass, inputClass } from "./ui";

export function StudentStatusForm({ student }: { student: Student }) {
	const [result, action, pending] = useActionState(updateStudent.bind(null, student.id), null);
	return (
		<form action={action} className="space-y-4">
			<div className="grid gap-4 sm:grid-cols-3">
				<Field label="Status">
					<select name="status" defaultValue={student.status} className={inputClass}>
						{Object.entries(STUDENT_STATUS_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
					</select>
				</Field>
				<Field label="Start date"><input type="date" name="start_date" defaultValue={student.start_date ?? ""} className={inputClass} /></Field>
				<Field label="End date"><input type="date" name="end_date" defaultValue={student.end_date ?? ""} className={inputClass} /></Field>
				<Field label="Private notes" className="sm:col-span-3" hint="Only you see these, e.g. letter received, called on 05/01.">
					<textarea name="admin_notes" rows={2} defaultValue={student.admin_notes ?? ""} className={inputClass} />
				</Field>
			</div>
			<Notice result={result} />
			<button disabled={pending} className={buttonClass.primary}>{pending ? "Saving…" : "Save"}</button>
		</form>
	);
}

export function CertificatePanel({ student, certificates }: { student: Student; certificates: Certificate[] }) {
	const active = certificates.find((c) => !c.revoked);
	const revoked = certificates.filter((c) => c.revoked);
	const [result, action, pending] = useActionState(issueCertificate.bind(null, student.id), null);
	const [revoking, startRevoke] = useTransition();

	return (
		<div className="space-y-4">
			{active ? (
				<div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm">
					{active.issued_on < active.end_date && (
						<p className="mb-3 rounded-md bg-amber-100 px-3 py-2 text-amber-900">
							⚠ This certificate was issued on {formatDate(active.issued_on)}, before the training ended on {formatDate(active.end_date)}.
							Revoke it, and issue a new one once the training has finished.
						</p>
					)}
					<p className="font-semibold text-emerald-800">Certificate {active.certificate_no}</p>
					<p className="text-emerald-700">
						{formatDate(active.start_date)} – {formatDate(active.end_date)} · issued {formatDate(active.issued_on)} · code{" "}
						<span className="font-mono font-semibold">{active.verification_code}</span>
					</p>
					<div className="mt-3 flex flex-wrap gap-2">
						<a href={`/admin/print/certificate/${active.id}`} target="_blank" className={buttonClass.primary}>Print certificate</a>
						<a href={`/verify?code=${active.verification_code}`} target="_blank" className={buttonClass.secondary}>Check verification page</a>
						<button type="button" disabled={revoking} className={buttonClass.danger}
							onClick={() => {
								if (window.confirm(`Revoke ${active.certificate_no}? The verification page will show it as revoked. This cannot be undone.`)) {
									startRevoke(async () => { await revokeCertificate(active.id); });
								}
							}}>
							Revoke
						</button>
					</div>
				</div>
			) : student.status === "pending" || student.status === "rejected" ? (
				<p className="text-sm text-gray-600">Accept the student first (Decision → Accepted). The certificate can be issued when the training has finished.</p>
			) : student.end_date && student.end_date > todayISO() ? (
				<p className="rounded-lg bg-blue-50 px-3 py-2 text-sm text-blue-800">
					Training ends on <strong>{formatDate(student.end_date)}</strong>. The certificate can be issued from that day.
					If the student finished early, change the end date under Decision first.
				</p>
			) : (
				<form action={action} className="space-y-4">
					<p className="text-sm text-gray-500">
						Issuing gives the next number (KEE/IT/year/NNN) and a verification code, and marks the placement Completed.
					</p>
					<div className="grid gap-4 sm:grid-cols-3">
						<Field label="Start date *"><input type="date" name="start_date" required defaultValue={student.start_date ?? ""} className={inputClass} /></Field>
						<Field label="End date *"><input type="date" name="end_date" max={todayISO()} required defaultValue={student.end_date ?? ""} className={inputClass} /></Field>
						<Field label="Issue date *"><input type="date" name="issued_on" max={todayISO()} required defaultValue={todayISO()} className={inputClass} /></Field>
						<Field label="Remarks (printed)" className="sm:col-span-3" hint="Optional, e.g. Areas covered: solar installation, domestic wiring, maintenance.">
							<input name="remarks" maxLength={200} className={inputClass} />
						</Field>
					</div>
					<Notice result={result} />
					<button disabled={pending} className={buttonClass.primary}>
						{pending ? "Issuing…" : "Issue certificate"}
					</button>
				</form>
			)}
			{revoked.length > 0 && (
				<p className="text-xs text-gray-500">Revoked: {revoked.map((c) => c.certificate_no).join(", ")}</p>
			)}
		</div>
	);
}
