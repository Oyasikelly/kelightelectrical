"use client";

import { useActionState } from "react";
import { saveSettings } from "@/app/admin/actions";
import type { BusinessSettings } from "@/lib/accounting/types";
import { Field, Notice, buttonClass, inputClass } from "./ui";

const FIELDS: { name: keyof BusinessSettings; label: string; hint?: string; wide?: boolean; long?: boolean }[] = [
	{ name: "business_name", label: "Business name" },
	{ name: "tagline", label: "Tagline / services", hint: "Appears under the business name. Keep it short." },
	{ name: "street_address", label: "Street address" },
	{ name: "city_state", label: "City / State" },
	{ name: "phone", label: "Phone", hint: "The number a customer should call about an invoice." },
	{ name: "email", label: "Email" },
	{ name: "cac_number", label: "CAC registration number", hint: "Use the prefix on your certificate, e.g. BN 9520008." },
	{ name: "tax_id", label: "Tax ID", hint: "Required on every invoice and receipt." },
	{ name: "bank_name", label: "Bank name" },
	{ name: "account_name", label: "Account name" },
	{ name: "account_number", label: "Account number" },
	{ name: "payment_terms", label: "Payment terms", hint: "Shown at the foot of every invoice.", wide: true },
	{ name: "invoice_note", label: "Invoice footer note", wide: true, long: true },
];

// Only shown once migration 0004 has added these columns.
const SIGNATORY: typeof FIELDS = [
	{ name: "signatory_name", label: "Name under signature", hint: "Printed under your signature on certificates, invoices and receipts." },
	{ name: "signatory_title", label: "Title under signature", hint: "e.g. Chief Executive Officer" },
];

export default function SettingsForm({ settings }: { settings: BusinessSettings }) {
	const [result, formAction, pending] = useActionState(saveSettings, null);
	return (
		<form action={formAction} className="space-y-5">
			<div className="grid gap-4 sm:grid-cols-2">
				{[...FIELDS, ...("signatory_name" in settings ? SIGNATORY : [])].map((f) => (
					<Field key={f.name} label={f.label} hint={f.hint} className={f.wide ? "sm:col-span-2" : ""}>
						{f.long ? (
							<textarea name={f.name} rows={2} defaultValue={settings[f.name] ?? ""} className={inputClass} />
						) : (
							<input name={f.name} defaultValue={settings[f.name] ?? ""} className={inputClass} />
						)}
					</Field>
				))}
			</div>
			<Notice result={result} />
			<button type="submit" disabled={pending} className={buttonClass.primary}>
				{pending ? "Saving…" : "Save business details"}
			</button>
		</form>
	);
}
