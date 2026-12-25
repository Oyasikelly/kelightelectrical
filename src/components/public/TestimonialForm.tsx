"use client";

import { useState } from "react";
import { FaStar, FaCheckCircle } from "react-icons/fa";
import { supabase } from "@/lib/supabase";
import Services from "@/lib/services";

const input =
	"w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20";

// Same names as the service pages, so each service page can show its own testimonials.
const SERVICES = [...Services.map((s) => s.title), "Power tank installation", "Other"];

export default function TestimonialForm() {
	const [rating, setRating] = useState(5);
	const [hover, setHover] = useState(0);
	const [status, setStatus] = useState<"idle" | "sending" | "done" | "error">("idle");

	async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
		e.preventDefault();
		const fd = new FormData(e.currentTarget);
		if (fd.get("website")) return; // honeypot
		const get = (k: string) => String(fd.get(k) ?? "").trim() || null;
		setStatus("sending");
		const { error } = await supabase.from("testimonials_public").insert({
			name: get("name"),
			role: get("role"),
			service: get("service"),
			message: get("message"),
			rating,
		});
		setStatus(error ? "error" : "done");
	}

	if (status === "done") {
		return (
			<div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-center">
				<FaCheckCircle className="mx-auto mb-3 text-4xl text-emerald-500" />
				<h3 className="text-xl font-bold text-gray-900">Thank you!</h3>
				<p className="mt-2 text-gray-600">Your testimonial has been received. It will appear on the website once it has been reviewed.</p>
			</div>
		);
	}

	return (
		<form onSubmit={handleSubmit} className="space-y-4 text-left">
			<input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
			<div>
				<p className="mb-1 text-sm font-medium text-gray-700">Your rating</p>
				<div className="flex gap-1" onMouseLeave={() => setHover(0)}>
					{[1, 2, 3, 4, 5].map((n) => (
						<button key={n} type="button" aria-label={`${n} star${n > 1 ? "s" : ""}`} aria-pressed={rating === n}
							onClick={() => setRating(n)} onMouseEnter={() => setHover(n)}
							className={`text-2xl transition-colors ${n <= (hover || rating) ? "text-yellow-400" : "text-gray-300"}`}>
							<FaStar />
						</button>
					))}
				</div>
			</div>
			<div className="grid gap-4 sm:grid-cols-2">
				<div>
					<label htmlFor="t-name" className="mb-1 block text-sm font-medium text-gray-700">Your name *</label>
					<input id="t-name" name="name" required minLength={2} maxLength={80} className={input} />
				</div>
				<div>
					<label htmlFor="t-role" className="mb-1 block text-sm font-medium text-gray-700">Who you are</label>
					<input id="t-role" name="role" maxLength={80} placeholder="e.g. Homeowner, Effurun" className={input} />
				</div>
			</div>
			<div>
				<label htmlFor="t-service" className="mb-1 block text-sm font-medium text-gray-700">Service</label>
				<select id="t-service" name="service" defaultValue="" className={input}>
					<option value="">Choose…</option>
					{SERVICES.map((s) => <option key={s}>{s}</option>)}
				</select>
			</div>
			<div>
				<label htmlFor="t-message" className="mb-1 block text-sm font-medium text-gray-700">Your experience *</label>
				<textarea id="t-message" name="message" required minLength={10} maxLength={1000} rows={4} className={input}
					placeholder="How did the job go?" />
			</div>
			{status === "error" && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">Sorry, it could not be sent. Please try again.</p>}
			<button type="submit" disabled={status === "sending"}
				className="rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white shadow transition-colors hover:bg-blue-700 disabled:opacity-60">
				{status === "sending" ? "Sending…" : "Submit testimonial"}
			</button>
		</form>
	);
}
