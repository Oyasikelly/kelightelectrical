import type { Metadata } from "next";
import AdminNav from "@/components/admin/AdminNav";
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
			<aside className="border-b border-gray-200 bg-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-60 lg:flex-col lg:border-b-0 lg:border-r">
				<div className="flex items-center justify-between px-5 py-4 lg:block">
					<div className="flex items-center gap-2.5">
						<div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 font-bold text-white">K</div>
						<div className="leading-tight">
							<p className="text-sm font-bold text-gray-900">KelightElectrical</p>
							<p className="text-xs text-gray-500">Books</p>
						</div>
					</div>
					<form action={signOut} className="lg:hidden">
						<button className="text-sm font-medium text-gray-500 hover:text-red-600">Sign out</button>
					</form>
				</div>
				<AdminNav counts={counts} />
				<div className="px-3 pb-3 empty:hidden lg:mt-auto lg:px-4 lg:pb-0 lg:pt-3">
					<InstallAppButton />
				</div>
				<form action={signOut} className="hidden border-t border-gray-100 p-4 lg:mt-3 lg:block">
					<button className="w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-gray-500 hover:bg-red-50 hover:text-red-600">
						Sign out
					</button>
				</form>
			</aside>
			<main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
		</div>
	);
}
