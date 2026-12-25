import Link from "next/link";
import { listTestimonials } from "@/lib/accounting/queries";
import { formatDate } from "@/lib/accounting/format";
import { Card } from "@/components/admin/ui";
import TestimonialActions from "@/components/admin/TestimonialActions";
import type { Testimonial, TestimonialStatus } from "@/lib/accounting/types";

export const dynamic = "force-dynamic";

const SECTIONS: { status: TestimonialStatus; title: string; empty: string }[] = [
	{ status: "pending", title: "Waiting for review", empty: "No new testimonials." },
	{ status: "approved", title: "On the website", empty: "None approved yet. The website shows its sample testimonials until you approve one." },
	{ status: "rejected", title: "Hidden", empty: "None hidden." },
];

export default async function TestimonialsAdminPage() {
	const all = await listTestimonials();
	return (
		<div className="mx-auto max-w-4xl space-y-6">
			<div>
				<h1 className="text-2xl font-bold text-gray-900">Testimonials</h1>
				<p className="hidden text-sm text-gray-500 sm:block">
					Customers submit these on the <Link href="/testimonials#share" target="_blank" className="text-blue-600 hover:underline">Testimonials page</Link>.
					Nothing appears on the website until you approve it.
				</p>
			</div>
			{SECTIONS.map((sec) => {
				const items = all.filter((t) => t.status === sec.status);
				return (
					<Card key={sec.status} title={`${sec.title} (${items.length})`}>
						{items.length === 0 ? <p className="text-sm text-gray-500">{sec.empty}</p> : (
							<ul className="divide-y divide-gray-100">{items.map((t) => <Item key={t.id} t={t} />)}</ul>
						)}
					</Card>
				);
			})}
		</div>
	);
}

function Item({ t }: { t: Testimonial }) {
	return (
		<li className="space-y-2 py-4 first:pt-0 last:pb-0">
			<div className="flex flex-wrap items-baseline justify-between gap-2">
				<p className="font-semibold text-gray-900">
					{t.name}
					<span className="ml-2 text-sm font-normal text-gray-500">{[t.role, t.service].filter(Boolean).join(" · ")}</span>
				</p>
				<span className="text-sm text-yellow-500" aria-label={`${t.rating} out of 5`}>
					{"★".repeat(t.rating)}<span className="text-gray-300">{"★".repeat(5 - t.rating)}</span>
				</span>
			</div>
			<p className="whitespace-pre-line text-sm text-gray-700">“{t.message}”</p>
			<div className="flex flex-wrap items-center justify-between gap-2">
				<span className="text-xs text-gray-400">Submitted {formatDate(t.created_at)}</span>
				<TestimonialActions id={t.id} status={t.status} />
			</div>
		</li>
	);
}
