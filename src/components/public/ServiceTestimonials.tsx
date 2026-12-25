"use client";

import Link from "next/link";
import { useApprovedTestimonials } from "./useApprovedTestimonials";

/** Approved testimonials for one service, or an invitation to leave the first one. */
export default function ServiceTestimonials({ service }: { service: string }) {
	const { items, loaded } = useApprovedTestimonials({ limit: 6, service });
	if (!loaded) return null;

	return (
		<div>
			<h2 className="mb-6 text-2xl font-bold text-gray-800">What Our Clients Say</h2>
			{items.length === 0 ? (
				<p className="rounded-2xl border border-dashed border-gray-200 bg-white p-6 text-gray-600">
					Had {service.toLowerCase()} done by us?{" "}
					<Link href="/testimonials#share" className="font-medium text-blue-600 hover:underline">Share your experience</Link>.
				</p>
			) : (
				<div className="grid gap-6 sm:grid-cols-2">
					{items.map((t, i) => (
						<div key={i} className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
							<p className="mb-1 text-sm text-yellow-400" aria-label={`${t.rating} out of 5`}>
								{"★".repeat(t.rating)}<span className="text-gray-200">{"★".repeat(5 - t.rating)}</span>
							</p>
							<p className="mb-4 italic leading-relaxed text-gray-600">&ldquo;{t.feedback}&rdquo;</p>
							<p className="font-semibold text-blue-600">— {t.name}{t.role && <span className="font-normal text-gray-500">, {t.role}</span>}</p>
						</div>
					))}
				</div>
			)}
		</div>
	);
}
