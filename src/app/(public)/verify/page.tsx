import type { Metadata } from "next";
import { FaCheckCircle, FaTimesCircle, FaExclamationTriangle } from "react-icons/fa";
import { createClient } from "@/lib/supabase-server";
import { formatDate } from "@/lib/accounting/format";

export const metadata: Metadata = {
	title: "Verify a certificate | KelightElectrical",
	description: "Check that an Industrial Training (SIWES) certificate issued by KelightElectrical is genuine.",
};
export const dynamic = "force-dynamic";

type Result = {
	certificate_no: string;
	full_name: string;
	institution: string;
	course: string;
	start_date: string;
	end_date: string;
	issued_on: string;
	revoked: boolean;
};

export default async function VerifyPage({ searchParams }: { searchParams: Promise<{ code?: string }> }) {
	const code = ((await searchParams).code ?? "").trim().slice(0, 40);
	let result: Result | null = null;
	let failed = false;
	if (code) {
		const supabase = await createClient();
		const { data, error } = await supabase.rpc("verify_certificate", { code });
		if (error) failed = true;
		else result = (data as Result[])?.[0] ?? null;
	}

	return (
		<div className="min-h-[70vh] bg-gray-50 px-6 py-16">
			<div className="mx-auto max-w-xl">
				<h1 className="text-3xl font-extrabold text-gray-900">Verify a certificate</h1>
				<p className="mt-2 text-gray-600">
					Enter the verification code or certificate number printed on a KelightElectrical Industrial Training certificate.
				</p>

				<form action="/verify" className="mt-6 flex gap-2">
					<input name="code" defaultValue={code} required maxLength={40} placeholder="e.g. 3F9A1C2B7D or KEE/IT/2027/001"
						className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 uppercase focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20" />
					<button className="rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700">Check</button>
				</form>

				{failed && (
					<p className="mt-6 rounded-xl bg-amber-50 px-4 py-3 text-amber-800">The check could not be completed right now. Please try again later.</p>
				)}

				{code && !failed && !result && (
					<div className="mt-6 flex gap-3 rounded-2xl border border-red-200 bg-red-50 p-5">
						<FaTimesCircle className="mt-0.5 shrink-0 text-2xl text-red-500" />
						<div>
							<p className="font-semibold text-red-800">No certificate found</p>
							<p className="text-sm text-red-700">
								We have no certificate with the code “{code}”. Check it was typed exactly as printed. If it still fails,
								the certificate was not issued by KelightElectrical.
							</p>
						</div>
					</div>
				)}

				{result && (
					<div className={`mt-6 rounded-2xl border p-6 ${result.revoked ? "border-amber-200 bg-amber-50" : "border-emerald-200 bg-white"}`}>
						<div className="mb-4 flex items-center gap-3">
							{result.revoked ? (
								<FaExclamationTriangle className="text-3xl text-amber-500" />
							) : (
								<FaCheckCircle className="text-3xl text-emerald-500" />
							)}
							<p className={`text-lg font-bold ${result.revoked ? "text-amber-800" : "text-emerald-700"}`}>
								{result.revoked ? "This certificate has been revoked" : "Genuine certificate"}
							</p>
						</div>
						<dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
							<dt className="text-gray-500">Certificate no.</dt><dd className="font-semibold">{result.certificate_no}</dd>
							<dt className="text-gray-500">Name</dt><dd className="font-semibold">{result.full_name}</dd>
							<dt className="text-gray-500">Institution</dt><dd>{result.institution}</dd>
							<dt className="text-gray-500">Course</dt><dd>{result.course}</dd>
							<dt className="text-gray-500">Training period</dt><dd>{formatDate(result.start_date)} – {formatDate(result.end_date)}</dd>
							<dt className="text-gray-500">Issued</dt><dd>{formatDate(result.issued_on)}</dd>
						</dl>
						<p className="mt-4 text-xs text-gray-500">Issued by KELIGHTELECTRICAL ENTERPRISE, Warri, Delta State.</p>
					</div>
				)}
			</div>
		</div>
	);
}
