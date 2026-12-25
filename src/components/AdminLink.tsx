"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FiBookOpen } from "react-icons/fi";
import { supabase } from "@/lib/supabase";

/**
 * Shows a "Books" button on the public site only while the admin is signed in.
 * Visitors never see it. The /admin pages are still protected by the middleware either way.
 */
export default function AdminLink({ className = "" }: { className?: string }) {
	const [isAdmin, setIsAdmin] = useState(false);

	useEffect(() => {
		let active = true;

		async function check(signedIn: boolean) {
			if (!signedIn) {
				if (active) setIsAdmin(false);
				return;
			}
			const { data } = await supabase.rpc("is_admin");
			if (active) setIsAdmin(data === true);
		}

		supabase.auth.getSession().then(({ data }) => check(!!data.session));
		const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
			// Supabase advises against awaiting other calls inside this callback.
			setTimeout(() => check(!!session), 0);
		});

		return () => {
			active = false;
			sub.subscription.unsubscribe();
		};
	}, []);

	if (!isAdmin) return null;

	return (
		<Link
			href="/admin"
			className={`flex items-center justify-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-sm font-semibold text-blue-700 transition-colors hover:bg-blue-100 ${className}`}>
			<FiBookOpen size={16} />
			Books
		</Link>
	);
}
