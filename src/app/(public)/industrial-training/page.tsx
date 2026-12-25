import type { Metadata } from "next";
import Link from "next/link";
import { FaSolarPanel, FaTools, FaBolt, FaCertificate } from "react-icons/fa";
import SiwesApplicationForm from "@/components/public/SiwesApplicationForm";

export const metadata: Metadata = {
	title: "Industrial Training (SIWES) | KelightElectrical",
	description:
		"Apply for your SIWES / Industrial Training placement with KelightElectrical in Warri. Hands-on solar, wiring and electrical maintenance work, with a verifiable certificate on completion.",
};

const LEARN = [
	{ icon: FaSolarPanel, title: "Solar installation", text: "Panels, inverters, lithium batteries, charge controllers, earthing and protection." },
	{ icon: FaBolt, title: "Wiring & installation", text: "Domestic and commercial wiring, distribution boards, breakers and changeover switches." },
	{ icon: FaTools, title: "Maintenance & repairs", text: "Fault finding, appliance and socket repairs, safe working practice on real sites." },
	{ icon: FaCertificate, title: "Certificate", text: "On completion you get a numbered certificate that anyone can verify online." },
];

export default function IndustrialTrainingPage() {
	return (
		<div className="bg-gray-50">
			<section className="bg-gradient-to-br from-blue-700 to-blue-900 py-16 text-white">
				<div className="mx-auto max-w-5xl px-6">
					<p className="mb-2 text-sm font-semibold uppercase tracking-wider text-blue-200">SIWES / Industrial Training</p>
					<h1 className="text-4xl font-extrabold md:text-5xl">Learn on real electrical jobs</h1>
					<p className="mt-4 max-w-2xl text-lg text-blue-100">
						Students on SIWES or Industrial Training can do their placement with KelightElectrical in Warri, working
						alongside our team on solar, wiring and maintenance jobs.
					</p>
				</div>
			</section>

			<section className="mx-auto max-w-5xl px-6 py-12">
				<div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
					{LEARN.map(({ icon: Icon, title, text }) => (
						<div key={title} className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
							<Icon className="mb-3 text-2xl text-blue-600" />
							<h3 className="font-semibold text-gray-900">{title}</h3>
							<p className="mt-1 text-sm text-gray-600">{text}</p>
						</div>
					))}
				</div>
			</section>

			<section className="mx-auto max-w-3xl px-6 pb-16">
				<div className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm sm:p-10">
					<h2 className="text-2xl font-bold text-gray-900">Apply for a placement</h2>
					<p className="mb-8 mt-2 text-gray-600">
						Fill in the form and we will contact you. Already finished with us?{" "}
						<Link href="/verify" className="font-medium text-blue-600 hover:underline">Verify a certificate</Link>.
					</p>
					<SiwesApplicationForm />
				</div>
			</section>
		</div>
	);
}
