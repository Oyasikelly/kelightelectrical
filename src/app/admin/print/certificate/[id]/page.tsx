import { headers } from "next/headers";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { getCertificate, getSettings } from "@/lib/accounting/queries";
import { formatDate } from "@/lib/accounting/format";
import PrintButton from "@/components/admin/print/PrintButton";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
	const data = await getCertificate((await params).id);
	return { title: data ? `Certificate ${data.cert.certificate_no.replace(/\//g, "-")} ${data.student.full_name}` : "Certificate" };
}

/** "2027-03-31" → "31st March, 2027" for the certificate wording. */
function longDate(iso: string) {
	const [y, m, d] = iso.split("-").map(Number);
	const month = new Date(Date.UTC(y, m - 1, 1)).toLocaleString("en-GB", { month: "long", timeZone: "UTC" });
	const suffix = d % 10 === 1 && d !== 11 ? "st" : d % 10 === 2 && d !== 12 ? "nd" : d % 10 === 3 && d !== 13 ? "rd" : "th";
	return `${d}${suffix} ${month}, ${y}`;
}

export default async function CertificatePrint({ params }: { params: Promise<{ id: string }> }) {
	const { id } = await params;
	const [data, s] = await Promise.all([getCertificate(id), getSettings()]);
	if (!data) notFound();
	const { cert, student } = data;

	// The QR code opens the public verification page on whatever domain the site is served from.
	const h = await headers();
	const host = h.get("x-forwarded-host") ?? h.get("host") ?? "kelightelectrical.vercel.app";
	const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
	const verifyUrl = `${proto}://${host}/verify?code=${cert.verification_code}`;
	const qr = await QRCode.toString(verifyUrl, { type: "svg", margin: 0, color: { dark: "#1f3864", light: "#ffffff" } });

	return (
		<div className="min-h-screen bg-gray-200 py-6 print:bg-white print:py-0">
			<style>{`
				@page { size: A4 landscape; margin: 0; }
				@media print { html, body { background: #fff !important; } }
				* { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
			`}</style>
			<div className="mx-auto mb-4 flex max-w-[297mm] items-center justify-between px-2 print:hidden">
				<a href={`/admin/siwes/${student.id}`} className="text-sm text-gray-600 hover:text-blue-600">← Back</a>
				<PrintButton />
			</div>

			<article className="relative mx-auto h-[210mm] w-[297mm] overflow-hidden bg-white p-[10mm] shadow-lg print:shadow-none">
				<div className="flex h-full flex-col border-[3px] border-[#1f3864] p-[3mm]">
					<div className="relative flex h-full flex-col items-center border border-[#c9a227] px-[18mm] py-[10mm] text-center">
						{cert.revoked && (
							<p className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-12 rounded border-4 border-red-600 px-6 py-2 text-5xl font-black text-red-600/70">
								REVOKED
							</p>
						)}
						{/* eslint-disable-next-line @next/next/no-img-element */}
						<img src="/logo.png" alt="" className="h-16 w-16 object-contain" />
						<p className="mt-2 text-[22px] font-bold tracking-wide text-[#1f3864]">{s.business_name}</p>
						<p className="text-[11px] text-gray-600">
							{[s.street_address, s.city_state].filter(Boolean).join(", ")} · CAC No: {s.cac_number}
						</p>

						<p className="mt-6 font-serif text-[34px] font-bold uppercase tracking-[0.15em] text-[#1f3864]">Certificate of Completion</p>
						<p className="text-[14px] font-semibold uppercase tracking-[0.3em] text-[#c9a227]">Industrial Training (SIWES)</p>

						<p className="mt-6 text-[14px] italic text-gray-600">This is to certify that</p>
						<p className="mt-1 border-b border-gray-300 px-10 pb-1 font-serif text-[32px] font-bold text-gray-900">{student.full_name}</p>
						<p className="mx-auto mt-4 max-w-[220mm] text-[14px] leading-relaxed text-gray-700">
							a student of <strong>{student.course}</strong>
							{student.department && student.department !== student.course ? <>, Department of {student.department}</> : null},{" "}
							<strong>{student.institution}</strong>
							{student.matric_no ? <> (Matric No. {student.matric_no})</> : null}, has successfully completed the Students&apos; Industrial
							Work Experience Scheme with {s.business_name} from <strong>{longDate(cert.start_date)}</strong> to{" "}
							<strong>{longDate(cert.end_date)}</strong>.
						</p>
						{cert.remarks && <p className="mx-auto mt-2 max-w-[200mm] text-[12px] italic text-gray-600">{cert.remarks}</p>}

						<div className="mt-auto flex w-full items-end justify-between">
							<div className="w-[70mm] text-left text-[11px] text-gray-600">
								<p>Certificate No: <span className="font-semibold text-gray-900">{cert.certificate_no}</span></p>
								<p>Issued: {formatDate(cert.issued_on)}</p>
								<p>Verification code: <span className="font-mono font-semibold text-gray-900">{cert.verification_code}</span></p>
							</div>
							<div className="w-[70mm] text-center text-[11px] text-gray-700">
								<div className="relative mb-1 h-[16mm] border-b border-gray-500">
									{s.signature_image && (
										// Signature from Business details (stored privately in the database, not a public file).
										// eslint-disable-next-line @next/next/no-img-element
										<img src={s.signature_image} alt="Signature"
											className="absolute bottom-[-3mm] left-1/2 h-[19mm] max-w-[60mm] -translate-x-1/2 object-contain" />
									)}
								</div>
								{s.signatory_name ? (
									<>
										<p className="font-semibold text-gray-900">{s.signatory_name}</p>
										{s.signatory_title && <p>{s.signatory_title}</p>}
									</>
								) : (
									<p className="font-semibold">{s.signature_image ? "Authorised signature" : "Signature & Stamp"}</p>
								)}
								<p>For: {s.business_name}</p>
							</div>
							<div className="flex w-[70mm] items-end justify-end gap-2 text-right text-[9px] text-gray-500">
								<p className="max-w-[38mm]">Scan to verify, or enter the code at<br /><span className="font-medium text-gray-700">{host}/verify</span></p>
								<div className="h-[24mm] w-[24mm]" dangerouslySetInnerHTML={{ __html: qr }} />
							</div>
						</div>
					</div>
				</div>
			</article>
		</div>
	);
}
