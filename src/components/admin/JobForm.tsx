"use client";

import { useActionState } from "react";
import type { ActionResult } from "@/app/admin/actions";
import type { Job } from "@/lib/accounting/types";
import { JOB_STATUS_LABEL } from "@/lib/accounting/types";
import { todayISO } from "@/lib/accounting/format";
import { Field, Notice, buttonClass, inputClass } from "./ui";

type Props = {
	job?: Job;
	action: (prev: ActionResult | null, fd: FormData) => Promise<ActionResult>;
	submitLabel: string;
};

export default function JobForm({ job, action, submitLabel }: Props) {
	const [result, formAction, pending] = useActionState(action, null);

	return (
		<form action={formAction} className="space-y-5">
			<fieldset className="grid gap-4 sm:grid-cols-2">
				<legend className="mb-2 text-sm font-semibold text-gray-900">Customer</legend>
				<Field label="Customer name *" className="sm:col-span-2">
					<input name="customer_name" required defaultValue={job?.customer_name ?? ""} className={inputClass} />
				</Field>
				<Field label="Phone">
					<input name="customer_phone" type="tel" defaultValue={job?.customer_phone ?? ""} className={inputClass} />
				</Field>
				<Field label="Email">
					<input name="customer_email" type="email" defaultValue={job?.customer_email ?? ""} className={inputClass} />
				</Field>
				<Field label="Address">
					<input name="customer_address" defaultValue={job?.customer_address ?? ""} className={inputClass} />
				</Field>
				<Field label="Job / site address" hint="Leave empty if the same as the address.">
					<input name="site_address" defaultValue={job?.site_address ?? ""} className={inputClass} />
				</Field>
				<Field label="Customer's reference" hint="Their order or reference number, if any.">
					<input name="customer_reference" defaultValue={job?.customer_reference ?? ""} className={inputClass} />
				</Field>
			</fieldset>

			<fieldset className="grid gap-4 sm:grid-cols-2">
				<legend className="mb-2 text-sm font-semibold text-gray-900">The job</legend>
				<Field label="Work" className="sm:col-span-2">
					<textarea name="work_description" rows={3} defaultValue={job?.work_description ?? ""} className={inputClass}
						placeholder="e.g. Rewire 3-bedroom flat. Supply and install cable, 8-way consumer unit, sockets, lights." />
				</Field>
				<Field label="Quoted on">
					<input name="quoted_on" type="date" max={todayISO()} defaultValue={job?.quoted_on ?? todayISO()} className={inputClass} />
				</Field>
				<Field label="Agreed price (₦)" hint={job ? undefined : "Becomes the first invoice line. You can split it into items later."}>
					<input name="agreed_price" inputMode="decimal" defaultValue={job?.agreed_price ?? ""} className={inputClass} />
				</Field>
				<Field label="Started">
					<input name="started_on" type="date" defaultValue={job?.started_on ?? ""} className={inputClass} />
				</Field>
				<Field label="Finished">
					<input name="finished_on" type="date" max={todayISO()} defaultValue={job?.finished_on ?? ""} className={inputClass} />
				</Field>
				<Field label="Status">
					<select name="status" defaultValue={job?.status ?? "quoted"} className={inputClass}>
						{Object.entries(JOB_STATUS_LABEL).map(([value, label]) => (
							<option key={value} value={value}>{label}</option>
						))}
					</select>
				</Field>
				<Field label="Notes" className="sm:col-span-2" hint="e.g. WHT: none, private customer. Security light to be quoted separately.">
					<textarea name="notes" rows={2} defaultValue={job?.notes ?? ""} className={inputClass} />
				</Field>
			</fieldset>

			<Notice result={result} />
			<button type="submit" disabled={pending} className={buttonClass.primary}>
				{pending ? "Saving…" : submitLabel}
			</button>
		</form>
	);
}
