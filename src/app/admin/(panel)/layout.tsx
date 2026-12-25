import type { Metadata } from "next";
import Link from "next/link";
import AdminNav, { MobileMenu } from "@/components/admin/AdminNav";
import InstallAppButton from "@/components/admin/InstallAppButton";
import { getInboxCounts } from "@/lib/accounting/queries";
import { signOut } from "../actions";

export const metadata: Metadata = {
	title: "Books · KelightElectrical",
	robots: { index: false, follow: false },
};

export default async function AdminPanelLayout({ children }: { children: React.ReactNode }) {
	const counts = await getInboxCounts();
	return (
		<div className="min-h-screen bg-gray-50 lg:flex">
			{/* Phones/tablets: slim top bar with the ☰ menu. Desktop: fixed sidebar. */}
			<aside className="sticky top-0 z-30 border-b border-gray-200 bg-white lg:flex lg:h-screen lg:w-60 lg:shrink-0 lg:flex-col lg:border-b-0 lg:border-r">
				<div className="flex items-center justify-between gap-3 px-4 py-2.5 lg:px-5 lg:py-4">
					<Link href="/admin" className="flex items-center gap-2.5">
						<div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 font-bold text-white">K</div>
						<div className="leading-tight">
							<p className="text-sm font-bold text-gray-900">KelightElectrical</p>
							<p className="text-xs text-gray-500">Books</p>
						</div>
					</Link>
					<MobileMenu counts={counts} />
				</div>
				<div className="hidden min-h-0 flex-1 flex-col lg:flex">
					<AdminNav counts={counts} />
					<div className="px-4 pt-3 empty:hidden">
						<InstallAppButton />
					</div>
					<form action={signOut} className="mt-3 border-t border-gray-100 p-4">
						<button className="w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-gray-500 hover:bg-red-50 hover:text-red-600">
							Sign out
						</button>
					</form>
				</div>
			</aside>
			<main className="min-w-0 flex-1 px-4 py-5 sm:px-6 sm:py-6 lg:px-8">{children}</main>
		</div>
	);
}
