"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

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

export default function AdminNav({ counts }: { counts: { students: number; testimonials: number } }) {
	const pathname = usePathname();
	const isActive = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

	return (
		<nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-1 lg:flex-col lg:overflow-y-auto lg:pb-0">
			{LINKS.map((l) => (
				<Link
					key={l.href}
					href={l.href}
					className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
						isActive(l.href) ? "bg-blue-50 text-blue-700" : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
					}`}>
					{l.label}
					{"badge" in l && counts[l.badge] > 0 && (
						<span className="ml-2 rounded-full bg-red-500 px-1.5 py-0.5 text-[10px] font-bold text-white">{counts[l.badge]}</span>
					)}
				</Link>
			))}
		</nav>
	);
}
