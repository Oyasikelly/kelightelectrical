"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export type PublicTestimonial = {
	name: string;
	feedback: string;
	role: string;
	service: string | null;
	rating: number;
};

/**
 * Customer testimonials the admin has approved, newest first.
 * `loaded` is false until the first answer arrives, so pages don't flash an empty state.
 */
export function useApprovedTestimonials(opts: { limit?: number; service?: string } = {}) {
	const { limit = 30, service } = opts;
	const [items, setItems] = useState<PublicTestimonial[]>([]);
	const [loaded, setLoaded] = useState(false);

	useEffect(() => {
		let active = true;
		let q = supabase
			.from("testimonials_public")
			.select("name, role, service, rating, message")
			.eq("status", "approved")
			.order("approved_at", { ascending: false })
			.limit(limit);
		if (service) q = q.eq("service", service);
		q.then(({ data }) => {
			if (!active) return;
			setItems(
				(data ?? []).map((t) => ({
					name: t.name,
					feedback: t.message,
					role: [t.role, service ? null : t.service].filter(Boolean).join(" · "),
					service: t.service,
					rating: t.rating,
				}))
			);
			setLoaded(true);
		});
		return () => {
			active = false;
		};
	}, [limit, service]);

	return { items, loaded };
}

export function initials(name: string) {
	return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("");
}
