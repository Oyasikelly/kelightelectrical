import Link from "next/link";
import JobForm from "@/components/admin/JobForm";
import { Card } from "@/components/admin/ui";
import { createJob } from "../../../actions";

export default function NewJobPage() {
	return (
		<div className="mx-auto max-w-3xl space-y-4">
			<Link href="/admin/jobs" className="text-sm text-gray-500 hover:text-blue-600">← Jobs</Link>
			<div>
				<h1 className="text-2xl font-bold text-gray-900">New job</h1>
				<p className="hidden text-sm text-gray-500 sm:block">
					The job number (KEE/year/NNN) is given automatically when you save. It is also the invoice number.
				</p>
			</div>
			<Card>
				<JobForm action={createJob} submitLabel="Create job" />
			</Card>
		</div>
	);
}
