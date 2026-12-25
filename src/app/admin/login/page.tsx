"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { FiEye, FiEyeOff } from "react-icons/fi";
import { supabase } from "@/lib/supabase";
import { Field, buttonClass, inputClass } from "@/components/admin/ui";
import InstallAppButton from "@/components/admin/InstallAppButton";

function LoginForm() {
	const router = useRouter();
	const params = useSearchParams();
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [showPassword, setShowPassword] = useState(false);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(
		params.get("error") === "not-admin" ? "This account is not the admin account." : null
	);

	async function handleSubmit(e: React.FormEvent) {
		e.preventDefault();
		setLoading(true);
		setError(null);
		const { error } = await supabase.auth.signInWithPassword({ email, password });
		if (error) {
			setError(
				error.code === "email_not_confirmed"
					? "This email has not been confirmed yet. Confirm the user in Supabase (Authentication → Users)."
					: error.code === "invalid_credentials"
						? "Incorrect email or password."
						: `Could not sign in: ${error.message}`
			);
			setLoading(false);
			return;
		}
		const next = params.get("next");
		router.replace(next && next.startsWith("/admin") ? next : "/admin");
		router.refresh();
	}

	return (
		<form onSubmit={handleSubmit} className="space-y-4">
			<Field label="Email">
				<input type="email" required autoComplete="email" className={inputClass}
					value={email} onChange={(e) => setEmail(e.target.value)} />
			</Field>
			<Field label="Password">
				<div className="relative">
					<input type={showPassword ? "text" : "password"} required autoComplete="current-password"
						className={`${inputClass} pr-10`} value={password} onChange={(e) => setPassword(e.target.value)} />
					<button type="button" onClick={() => setShowPassword((v) => !v)}
						aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}
						className="absolute inset-y-0 right-0 flex items-center px-3 text-gray-400 hover:text-gray-700">
						{showPassword ? <FiEyeOff size={18} /> : <FiEye size={18} />}
					</button>
				</div>
			</Field>
			{error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
			<button type="submit" disabled={loading} className={`${buttonClass.primary} w-full py-2.5`}>
				{loading ? "Signing in…" : "Sign in"}
			</button>
		</form>
	);
}

export default function AdminLoginPage() {
	return (
		<main className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
			<div className="w-full max-w-sm rounded-2xl border border-gray-200 bg-white p-8 shadow-sm">
				<div className="mb-6 text-center">
					<div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-lg font-bold text-white">
						K
					</div>
					<h1 className="text-lg font-bold text-gray-900">KelightElectrical Books</h1>
					<p className="text-sm text-gray-500">Admin sign-in</p>
				</div>
				<Suspense>
					<LoginForm />
				</Suspense>
				<div className="mt-4 empty:hidden">
					<InstallAppButton />
				</div>
			</div>
		</main>
	);
}
