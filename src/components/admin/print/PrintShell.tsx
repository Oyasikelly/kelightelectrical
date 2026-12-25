import PrintButton from "./PrintButton";

/** A4 page for printing or "Save as PDF". The toolbar is hidden on paper. */
export default function PrintShell({ backHref, children }: { backHref: string; children: React.ReactNode }) {
	return (
		<div className="min-h-screen bg-gray-200 py-6 print:bg-white print:py-0">
			<style>{`
				@page { size: A4; margin: 12mm; }
				@media print { html, body { background: #fff !important; } }
			`}</style>
			<div className="mx-auto mb-4 flex max-w-[210mm] items-center justify-between px-2 print:hidden">
				<a href={backHref} className="text-sm text-gray-600 hover:text-blue-600">← Back</a>
				<PrintButton />
			</div>
			<article className="mx-auto max-w-[210mm] bg-white p-[12mm] text-[13px] text-gray-900 shadow-lg print:max-w-none print:p-0 print:shadow-none">
				{children}
			</article>
		</div>
	);
}
