"use client";

import { useState } from "react";
import { FaCheckCircle } from "react-icons/fa";
import { supabase } from "@/lib/supabase";

const input =
	"w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20";
const label = "mb-1 block text-sm font-medium text-gray-700";

export default function SiwesApplicationForm() {
	const [status, setStatus] = useState<"idle" | "sending" | "done" | "error">("idle");
	const [error, setError] = useState("");

	async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
		e.preventDefault();
		const fd = new FormData(e.currentTarget);
		if (fd.get("website")) return; // honeypot: real people never fill this hidden field
		const get = (k: string) => {
			const v = String(fd.get(k) ?? "").trim();
			return v === "" ? null : v;
		};
		const start = get("start_date"), end = get("end_date");
		if (start && end && end < start) {
			setStatus("error");
			setError("The expected end date is before the preferred start date. Please check both dates.");
			return;
		}
		setStatus("sending");
		setError("");
		const { error } = await supabase.from("siwes_students").insert({
			full_name: get("full_name"),
			email: get("email"),
			phone: get("phone"),
			gender: get("gender"),
			institution: get("institution"),
			department: get("department"),
			course: get("course"),
			level: get("level"),
			matric_no: get("matric_no"),
			duration: get("duration"),
			start_date: get("start_date"),
			end_date: get("end_date"),
			address: get("address"),
			message: get("message"),
		});
		if (error) {
			setStatus("error");
			setError("Your application could not be sent. Check the details and try again, or contact us on WhatsApp.");
			return;
		}
		setStatus("done");
	}

	if (status === "done") {
		return (
			<div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-center">
				<FaCheckCircle className="mx-auto mb-3 text-4xl text-emerald-500" />
				<h3 className="text-xl font-bold text-gray-900">Application received</h3>
				<p className="mt-2 text-gray-600">
					Thank you. We will review your application and contact you on the phone number you gave. Please bring your
					SIWES / IT letter from your institution when you come.
				</p>
			</div>
		);
	}

	return (
		<form onSubmit={handleSubmit} className="space-y-6">
			{/* Honeypot — hidden from people, filled by spam bots */}
			<input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />

			<fieldset className="grid gap-4 sm:grid-cols-2">
				<legend className="mb-3 text-lg font-semibold text-gray-900">About you</legend>
				<div className="sm:col-span-2">
					<label className={label} htmlFor="full_name">Full name *</label>
					<input id="full_name" name="full_name" required minLength={3} maxLength={120} className={input} />
				</div>
				<div>
					<label className={label} htmlFor="phone">Phone (WhatsApp) *</label>
					<input id="phone" name="phone" type="tel" required minLength={7} maxLength={20} className={input} />
				</div>
				<div>
					<label className={label} htmlFor="email">Email</label>
					<input id="email" name="email" type="email" className={input} />
				</div>
				<div>
					<label className={label} htmlFor="gender">Gender</label>
					<select id="gender" name="gender" defaultValue="" className={input}>
						<option value="">Prefer not to say</option>
						<option>Female</option>
						<option>Male</option>
					</select>
				</div>
				<div>
					<label className={label} htmlFor="address">Home address</label>
					<input id="address" name="address" className={input} />
				</div>
			</fieldset>

			<fieldset className="grid gap-4 sm:grid-cols-2">
				<legend className="mb-3 text-lg font-semibold text-gray-900">Your studies</legend>
				<div className="sm:col-span-2">
					<label className={label} htmlFor="institution">Institution *</label>
					<input id="institution" name="institution" required minLength={2} maxLength={200} placeholder="e.g. Federal University of Petroleum Resources, Effurun" className={input} />
				</div>
				<div>
					<label className={label} htmlFor="department">Department</label>
					<input id="department" name="department" className={input} />
				</div>
				<div>
					<label className={label} htmlFor="course">Course of study *</label>
					<input id="course" name="course" required minLength={2} maxLength={200} placeholder="e.g. Electrical/Electronic Engineering" className={input} />
				</div>
				<div>
					<label className={label} htmlFor="level">Level</label>
					<input id="level" name="level" placeholder="e.g. 300 Level / ND II" className={input} />
				</div>
				<div>
					<label className={label} htmlFor="matric_no">Matric / registration number</label>
					<input id="matric_no" name="matric_no" className={input} />
				</div>
			</fieldset>

			<fieldset className="grid gap-4 sm:grid-cols-3">
				<legend className="mb-3 text-lg font-semibold text-gray-900">Your placement</legend>
				<div>
					<label className={label} htmlFor="duration">Duration</label>
					<select id="duration" name="duration" defaultValue="" className={input}>
						<option value="">Choose…</option>
						<option>3 months</option>
						<option>4 months</option>
						<option>6 months</option>
						<option>12 months</option>
						<option>Other</option>
					</select>
				</div>
				<div>
					<label className={label} htmlFor="start_date">Preferred start</label>
					<input id="start_date" name="start_date" type="date" className={input} />
				</div>
				<div>
					<label className={label} htmlFor="end_date">Expected end</label>
					<input id="end_date" name="end_date" type="date" className={input} />
				</div>
				<div className="sm:col-span-3">
					<label className={label} htmlFor="message">Anything else we should know?</label>
					<textarea id="message" name="message" rows={4} maxLength={2000} className={input}
						placeholder="Areas you want to learn (solar, wiring, maintenance…), previous experience, etc." />
				</div>
			</fieldset>

			{status === "error" && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
			<button type="submit" disabled={status === "sending"}
				className="w-full rounded-xl bg-blue-600 px-6 py-3.5 font-semibold text-white shadow-lg transition-colors hover:bg-blue-700 disabled:opacity-60 sm:w-auto">
				{status === "sending" ? "Sending…" : "Submit application"}
			</button>
		</form>
	);
}
