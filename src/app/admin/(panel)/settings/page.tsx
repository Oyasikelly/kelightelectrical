import { getAllAccounts, getAllCategories, getSettings } from "@/lib/accounting/queries";
import { Card } from "@/components/admin/ui";
import SettingsForm from "@/components/admin/SettingsForm";
import SignatureUpload from "@/components/admin/SignatureUpload";
import { AccountsManager, CategoriesManager } from "@/components/admin/ListsManager";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
	const [settings, accounts, categories] = await Promise.all([getSettings(), getAllAccounts(), getAllCategories()]);
	return (
		<div className="mx-auto max-w-4xl space-y-6">
			<div>
				<h1 className="text-2xl font-bold text-gray-900">Business details</h1>
				<p className="hidden text-sm text-gray-500 sm:block">Fill this in once. It appears on every invoice and receipt automatically.</p>
			</div>
			<Card><SettingsForm settings={settings} /></Card>
			<Card title="Signature — printed on certificates, invoices and receipts">
				{"signature_image" in settings ? (
					<SignatureUpload current={settings.signature_image ?? ""} />
				) : (
					<p className="text-sm text-amber-700">Run <code>supabase/migrations/0004_signature.sql</code> in the Supabase SQL Editor, then reload this page.</p>
				)}
			</Card>
			<div id="accounts" className="scroll-mt-6">
				<Card title="Accounts — Paid into / Paid from"><AccountsManager accounts={accounts} /></Card>
			</div>
			<Card title="Expense categories"><CategoriesManager categories={categories} /></Card>
		</div>
	);
}
