"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export type PublicTestimonial = {
	name: string;
	image: string | null;
	feedback: string;
	role: string;
	rating: number;
};

/** Customer testimonials the admin has approved, newest first. Empty until loaded. */
export function useApprovedTestimonials(limit = 30): PublicTestimonial[] {
	const [items, setItems] = useState<PublicTestimonial[]>([]);
	useEffect(() => {
		let active = true;
		supabase
			.from("testimonials_public")
			.select("name, role, service, rating, message")
			.eq("status", "approved")
			.order("approved_at", { ascending: false })
			.limit(limit)
			.then(({ data }) => {
				if (!active || !data) return;
				setItems(
					data.map((t) => ({
						name: t.name,
						image: null,
						feedback: t.message,
						role: [t.role, t.service].filter(Boolean).join(" · "),
						rating: t.rating,
					}))
				);
			});
		return () => {
			active = false;
		};
	}, [limit]);
	return items;
}

export function initials(name: string) {
	return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("");
}
