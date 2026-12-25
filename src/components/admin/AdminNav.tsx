"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FiMenu, FiX } from "react-icons/fi";
import { signOut } from "@/app/admin/actions";
import InstallAppButton from "./InstallAppButton";

type Counts = { students: number; testimonials: number };

const LINKS = [
	{ href: "/admin", label: "Overview" },
	{ href: "/admin/jobs", label: "Jobs" },
	{ href: "/admin/cashbook", label: "Cash book" },
	{ href: "/admin/expenses", label: "Expenses" },
	{ href: "/admin/drawings", label: "Drawings" },
	{ href: "/admin/not-mine", label: "Money not mine" },
	{ href: "/admin/ledger", label: "Ledger" },
	{ href: "/admin/reports", label: "Reports" },
	{ href: "/admin/siwes", label: "SIWES students", badge: "students" },
	{ href: "/admin/testimonials", label: "Testimonials", badge: "testimonials" },
	{ href: "/admin/settings", label: "Business details" },
] as const;

function useIsActive() {
	const pathname = usePathname();
	return (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));
}

function NavLinks({ counts, large = false }: { counts: Counts; large?: boolean }) {
	const isActive = useIsActive();
	return (
		<>
			{LINKS.map((l) => (
				<Link
					key={l.href}
					href={l.href}
					className={`flex items-center justify-between rounded-lg px-3 font-medium transition-colors ${large ? "py-3 text-base" : "py-2 text-sm"} ${
						isActive(l.href) ? "bg-blue-50 text-blue-700" : "text-gray-700 hover:bg-gray-50 hover:text-gray-900"
					}`}>
					{l.label}
					{"badge" in l && counts[l.badge] > 0 && (
						<span className="ml-2 rounded-full bg-red-500 px-1.5 py-0.5 text-[10px] font-bold text-white">{counts[l.badge]}</span>
					)}
				</Link>
			))}
		</>
	);
}

/** Desktop: the sidebar list. */
export default function AdminNav({ counts }: { counts: Counts }) {
	return (
		<nav className="flex flex-1 flex-col gap-0.5 overflow-y-auto px-3">
			<NavLinks counts={counts} />
		</nav>
	);
}

/** Phones and tablets: ☰ button that opens the menu as a panel. */
export function MobileMenu({ counts }: { counts: Counts }) {
	const [open, setOpen] = useState(false);
	const pathname = usePathname();
	const current = LINKS.find((l) => (l.href === "/admin" ? pathname === "/admin" : pathname.startsWith(l.href)));
	const pending = counts.students + counts.testimonials;

	useEffect(() => setOpen(false), [pathname]); // close after choosing a page
	useEffect(() => {
		document.body.style.overflow = open ? "hidden" : "";
		return () => { document.body.style.overflow = ""; };
	}, [open]);

	return (
		<div className="lg:hidden">
			<button type="button" onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open}
				className="relative flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700">
				<span className="max-w-[9rem] truncate">{current?.label ?? "Menu"}</span>
				<FiMenu size={18} />
				{pending > 0 && <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full bg-red-500 ring-2 ring-white" />}
			</button>

			{open && (
				<div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Menu">
					<button type="button" aria-label="Close menu" onClick={() => setOpen(false)} className="absolute inset-0 bg-black/40" />
					<div className="absolute inset-y-0 right-0 flex w-72 max-w-[85vw] flex-col bg-white shadow-xl">
						<div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
							<p className="font-semibold text-gray-900">Menu</p>
							<button type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="rounded-lg p-2 text-gray-500 hover:bg-gray-100">
								<FiX size={20} />
							</button>
						</div>
						<nav className="flex-1 space-y-0.5 overflow-y-auto p-3">
							<NavLinks counts={counts} large />
						</nav>
						<div className="space-y-2 border-t border-gray-100 p-3">
							<InstallAppButton />
							<form action={signOut}>
								<button className="w-full rounded-lg px-3 py-3 text-left text-base font-medium text-red-600 hover:bg-red-50">Sign out</button>
							</form>
						</div>
					</div>
				</div>
			)}
		</div>
	);
}
