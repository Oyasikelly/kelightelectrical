"use client";

import { useState } from "react";
import type { Job } from "@/lib/accounting/types";
import { updateJob } from "@/app/admin/actions";
import { formatDate, formatNaira } from "@/lib/accounting/format";
import JobForm from "./JobForm";
import { buttonClass } from "./ui";

export default function JobDetails({ job }: { job: Job }) {
	const [editing, setEditing] = useState(false);

	if (editing) {
		return (
			<div className="space-y-3">
				<JobForm job={job} action={updateJob.bind(null, job.id)} submitLabel="Save details" />
				<button type="button" onClick={() => setEditing(false)} className={buttonClass.secondary}>Done</button>
			</div>
		);
	}

	const rows: [string, React.ReactNode][] = [
		["Phone", job.customer_phone],
		["Email", job.customer_email],
		["Address", job.customer_address],
		["Site", job.site_address],
		["Their reference", job.customer_reference],
		["Quoted", formatDate(job.quoted_on)],
		["Agreed price", job.agreed_price != null ? formatNaira(job.agreed_price) : null],
		["Started", formatDate(job.started_on)],
		["Finished", formatDate(job.finished_on)],
	];

	return (
		<div className="space-y-4">
			{job.work_description && <p className="whitespace-pre-line text-sm text-gray-800">{job.work_description}</p>}
			<dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-3">
				{rows.map(([label, value]) => (
					<div key={label}>
						<dt className="text-xs uppercase tracking-wide text-gray-400">{label}</dt>
						<dd className={value ? "text-gray-900" : "text-gray-300"}>{value || "—"}</dd>
					</div>
				))}
			</dl>
			{job.notes && <p className="whitespace-pre-line rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">{job.notes}</p>}
			<button type="button" onClick={() => setEditing(true)} className={buttonClass.secondary}>Edit details</button>
		</div>
	);
}
