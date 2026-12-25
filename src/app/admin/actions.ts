"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient, requireAdmin } from "@/lib/supabase-server";
import { checkAmount, checkDate, notBefore, notInFuture } from "@/lib/accounting/validate";
import { todayISO, formatDate } from "@/lib/accounting/format";

// ─── Small parsing helpers ───────────────────────────────────────────────────
const text = (fd: FormData, key: string) => {
	const v = String(fd.get(key) ?? "").trim();
	return v === "" ? null : v;
};
const num = (fd: FormData, key: string, fallback = 0) => {
	const raw = String(fd.get(key) ?? "").replace(/[,₦\s]/g, "");
	if (raw === "") return fallback;
	const n = Number(raw);
	if (!Number.isFinite(n)) throw new Error(`"${key}" must be a number.`);
	return n;
};
const intOrNull = (fd: FormData, key: string) => {
	const v = text(fd, key);
	return v ? Number(v) : null;
};

export type ActionResult = { ok: boolean; message?: string; error?: string };

async function run(fn: () => Promise<void | string>): Promise<ActionResult> {
	try {
		const message = await fn();
		return { ok: true, message: message || undefined };
	} catch (e) {
		return { ok: false, error: e instanceof Error ? e.message : "Something went wrong." };
	}
}

function check<T>(res: { data: T; error: { message: string } | null }): T {
	if (res.error) throw new Error(res.error.message);
	return res.data;
}

// ─── Auth ─────────────────────────────────────────────────────────────────────
export async function signOut() {
	const supabase = await createClient();
	await supabase.auth.signOut();
	redirect("/admin/login");
}

// ─── Business details ────────────────────────────────────────────────────────
export async function saveSettings(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
	return run(async () => {
		const { supabase } = await requireAdmin();
		const fields = [
			"business_name", "tagline", "street_address", "city_state", "phone", "email",
			"cac_number", "tax_id", "bank_name", "account_name", "account_number",
			"payment_terms", "invoice_note",
		];
		const row: Record<string, string> = {};
		for (const f of fields) row[f] = String(fd.get(f) ?? "").trim();
		// Signatory fields exist only after migration 0004; send them only when the form has them.
		for (const f of ["signatory_name", "signatory_title"]) if (fd.has(f)) row[f] = String(fd.get(f) ?? "").trim();
		check(await supabase.from("business_settings").update({ ...row, updated_at: new Date().toISOString() }).eq("id", 1));
		revalidatePath("/admin", "layout");
		return "Business details saved.";
	});
}

// ─── Jobs ─────────────────────────────────────────────────────────────────────
function jobFields(fd: FormData) {
	const customer_name = text(fd, "customer_name");
	if (!customer_name) throw new Error("Customer name is required.");
	const quoted_on = checkDate(text(fd, "quoted_on"), "Quoted date");
	const started_on = checkDate(text(fd, "started_on"), "Start date");
	const finished_on = checkDate(text(fd, "finished_on"), "Finish date");
	const status = text(fd, "status") ?? "quoted";
	if (!["quoted", "in_progress", "completed", "cancelled"].includes(status)) throw new Error("Unknown status.");
	notBefore(started_on, quoted_on, "Start date", "Quoted date");
	notBefore(finished_on, started_on, "Finish date", "Start date");
	notBefore(finished_on, quoted_on, "Finish date", "Quoted date");
	if (quoted_on && quoted_on > todayISO()) throw new Error(`Quoted date (${formatDate(quoted_on)}) is in the future.`);
	if (finished_on && finished_on > todayISO()) {
		throw new Error(`Finish date (${formatDate(finished_on)}) is in the future. Fill it in once the job is actually finished.`);
	}
	if (status === "completed" && !finished_on) throw new Error("A completed job needs its finish date.");
	if ((status === "in_progress" || status === "completed") && !started_on) throw new Error("Add the date the job started.");
	if (started_on && started_on > todayISO() && status !== "quoted") {
		throw new Error(`Start date (${formatDate(started_on)}) is in the future, so the job can't be in progress or completed yet.`);
	}
	const agreed_price = text(fd, "agreed_price") ? num(fd, "agreed_price") : null;
	if (agreed_price !== null) checkAmount(agreed_price, "Agreed price", { allowZero: true });
	return {
		customer_name,
		customer_phone: text(fd, "customer_phone"),
		customer_email: text(fd, "customer_email"),
		customer_address: text(fd, "customer_address"),
		site_address: text(fd, "site_address"),
		customer_reference: text(fd, "customer_reference"),
		work_description: text(fd, "work_description"),
		quoted_on,
		agreed_price,
		started_on,
		finished_on,
		status,
		notes: text(fd, "notes"),
	};
}

export async function createJob(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
	let newId = "";
	const result = await run(async () => {
		const { supabase } = await requireAdmin();
		const fields = jobFields(fd);
		const job = check(
			await supabase
				.from("jobs")
				.insert({ ...fields, job_no: null, invoice_date: fields.quoted_on })
				.select("id")
				.single()
		) as { id: string };
		newId = job.id;
		// Start the invoice with one line at the agreed price; it can be split into items later.
		if (fields.agreed_price && fields.agreed_price > 0) {
			check(await supabase.from("invoice_items").insert({
				job_id: job.id,
				position: 1,
				description: fields.work_description || "Electrical works",
				quantity: 1,
				rate: fields.agreed_price,
			}));
		}
	});
	if (!result.ok) return result;
	revalidatePath("/admin");
	redirect(`/admin/jobs/${newId}`);
}

export async function updateJob(jobId: string, _: ActionResult | null, fd: FormData): Promise<ActionResult> {
	return run(async () => {
		const { supabase } = await requireAdmin();
		check(await supabase.from("jobs").update(jobFields(fd)).eq("id", jobId));
		revalidatePath(`/admin/jobs/${jobId}`);
		revalidatePath("/admin/jobs");
		return "Job details saved.";
	});
}

export type InvoicePayload = {
	invoice_date: string | null;
	payment_due: string | null;
	service_charge: number;
	discount: number;
	expected_wht: number;
	items: { description: string; quantity: number; rate: number }[];
};

export async function saveInvoice(jobId: string, payload: InvoicePayload): Promise<ActionResult> {
	return run(async () => {
		const { supabase } = await requireAdmin();
		const items = payload.items
			.map((i) => ({ description: i.description.trim(), quantity: Number(i.quantity), rate: Number(i.rate) }))
			.filter((i) => i.description !== "");
		for (const i of items) {
			if (!(i.quantity > 0)) throw new Error(`Quantity for "${i.description}" must be more than 0.`);
			checkAmount(i.rate, `Rate for "${i.description}"`, { allowZero: true });
		}
		const invoice_date = checkDate(payload.invoice_date || null, "Invoice date");
		const payment_due = checkDate(payload.payment_due || null, "Payment due date");
		notBefore(payment_due, invoice_date, "Payment due date", "Invoice date");
		const sc = Number(payload.service_charge) || 0, disc = Number(payload.discount) || 0, wht = Number(payload.expected_wht) || 0;
		checkAmount(sc, "Service charge", { allowZero: true });
		checkAmount(disc, "Discount", { allowZero: true });
		checkAmount(wht, "Withholding tax", { allowZero: true });
		const subtotal = items.reduce((t, i) => t + i.quantity * i.rate, 0);
		if (disc > subtotal + sc) throw new Error("The discount is bigger than the invoice total.");
		if (wht > subtotal + sc - disc) throw new Error("Withholding tax is bigger than the total due.");
		check(await supabase.from("jobs").update({
			invoice_date,
			payment_due,
			service_charge: sc,
			discount: disc,
			expected_wht: wht,
		}).eq("id", jobId));
		check(await supabase.from("invoice_items").delete().eq("job_id", jobId));
		if (items.length) {
			check(await supabase.from("invoice_items").insert(
				items.map((i, idx) => ({ ...i, job_id: jobId, position: idx + 1 }))
			));
		}
		revalidatePath(`/admin/jobs/${jobId}`);
		return "Invoice saved.";
	});
}

// ─── Money in ────────────────────────────────────────────────────────────────
export async function addPayment(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
	return run(async () => {
		const { supabase } = await requireAdmin();
		const jobId = text(fd, "job_id");
		const kind = text(fd, "kind") === "refund" ? "refund" : "payment";
		const gross = num(fd, "gross_amount");
		const wht = kind === "payment" ? num(fd, "wht_amount") : 0;
		const paid_on = text(fd, "paid_on");
		if (!paid_on) throw new Error("Date is required.");
		notInFuture(paid_on, "Payment date");
		checkAmount(gross, "Amount");
		checkAmount(wht, "WHT", { allowZero: true });
		if (wht >= gross) throw new Error("WHT must be less than the amount.");
		if (kind === "payment" && !jobId) throw new Error("Choose the job this payment is for.");
		const row = check(await supabase.from("payments").insert({
			kind,
			job_id: jobId,
			paid_on,
			payer_name: text(fd, "payer_name"),
			description: text(fd, "description"),
			gross_amount: gross,
			wht_amount: wht,
			account_id: intOrNull(fd, "account_id"),
			method: text(fd, "method"),
			receipt_issued: kind === "payment",
			notes: text(fd, "notes"),
		}).select("receipt_no").single()) as { receipt_no: string | null };
		revalidatePath("/admin", "layout");
		return kind === "payment" ? `Payment recorded — receipt ${row.receipt_no}.` : "Refund recorded.";
	});
}

export async function voidPayment(paymentId: string, reason: string): Promise<ActionResult> {
	return run(async () => {
		const { supabase } = await requireAdmin();
		if (!reason.trim()) throw new Error("Give a reason for voiding.");
		check(await supabase.from("payments")
			.update({ voided: true, void_reason: reason.trim() })
			.eq("id", paymentId));
		revalidatePath("/admin", "layout");
		return "Payment voided.";
	});
}

// ─── Money out ───────────────────────────────────────────────────────────────
export async function addExpense(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
	return run(async () => {
		const { supabase } = await requireAdmin();
		const jobId = text(fd, "job_id");
		const description = text(fd, "description");
		const spent_on = text(fd, "spent_on");
		const category_id = intOrNull(fd, "category_id");
		const amount = num(fd, "amount");
		const share = num(fd, "business_share", 100);
		if (!spent_on) throw new Error("Date is required.");
		notInFuture(spent_on, "Date");
		if (!description) throw new Error("Say what the money was for.");
		if (!category_id) throw new Error("Choose a category.");
		checkAmount(amount, "Amount");
		if (!(share > 0 && share <= 100)) throw new Error("Business share must be between 1 and 100%.");
		check(await supabase.from("expenses").insert({
			spent_on,
			payee: text(fd, "payee"),
			description,
			category_id,
			job_id: jobId,
			amount,
			business_share: share,
			account_id: intOrNull(fd, "account_id"),
			method: text(fd, "method"),
			receipt_status: text(fd, "receipt_status") ?? "no",
			notes: text(fd, "notes"),
		}));
		revalidatePath("/admin", "layout");
		return "Expense recorded.";
	});
}

export async function deleteExpense(expenseId: string): Promise<ActionResult> {
	return run(async () => {
		const { supabase } = await requireAdmin();
		check(await supabase.from("expenses").delete().eq("id", expenseId));
		revalidatePath("/admin", "layout");
		return "Expense deleted.";
	});
}

// ─── Drawings (money taken for yourself — not an expense) ───────────────────
export async function addDrawing(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
	return run(async () => {
		const { supabase } = await requireAdmin();
		const taken_on = text(fd, "taken_on");
		const amount = num(fd, "amount");
		if (!taken_on) throw new Error("Date is required.");
		notInFuture(taken_on, "Date");
		checkAmount(amount, "Amount");
		check(await supabase.from("drawings").insert({
			taken_on,
			amount,
			account_id: intOrNull(fd, "account_id"),
			purpose: text(fd, "purpose"),
			notes: text(fd, "notes"),
		}));
		revalidatePath("/admin", "layout");
		return "Drawing recorded.";
	});
}

// ─── Transfers between your own accounts (e.g. POS withdrawal → cash) ───────
export async function addTransfer(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
	return run(async () => {
		const { supabase } = await requireAdmin();
		const moved_on = text(fd, "moved_on");
		const from = intOrNull(fd, "from_account_id");
		const to = intOrNull(fd, "to_account_id");
		const amount = num(fd, "amount");
		const charge = num(fd, "charge");
		if (!moved_on) throw new Error("Date is required.");
		notInFuture(moved_on, "Date");
		if (!from || !to) throw new Error("Choose both accounts.");
		if (from === to) throw new Error("The two accounts must be different.");
		checkAmount(amount, "Amount");
		checkAmount(charge, "Charge", { allowZero: true });
		if (charge >= amount) throw new Error("The charge should be smaller than the amount moved.");
		const description = text(fd, "description");
		const t = check(await supabase.from("transfers")
			.insert({ moved_on, from_account_id: from, to_account_id: to, amount, description })
			.select("id").single()) as { id: string };
		if (charge > 0) {
			// The POS / transfer charge is a real cost: record it under Bank charges.
			const cat = check(await supabase.from("expense_categories").select("id").eq("name", "Bank charges").single()) as { id: number };
			check(await supabase.from("expenses").insert({
				spent_on: moved_on,
				payee: description,
				description: "Charge on withdrawal / transfer",
				category_id: cat.id,
				amount: charge,
				account_id: from,
				method: "POS",
				receipt_status: "no",
				transfer_id: t.id,
			}));
		}
		revalidatePath("/admin", "layout");
		return "Transfer recorded.";
	});
}

// ─── Money that is not mine (back pages of the job book) ────────────────────
export async function addPassThrough(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
	return run(async () => {
		const { supabase } = await requireAdmin();
		const occurred_on = text(fd, "occurred_on");
		const amount = num(fd, "amount");
		const matter = text(fd, "matter");
		const party = text(fd, "party");
		if (!occurred_on) throw new Error("Date is required.");
		notInFuture(occurred_on, "Date");
		checkAmount(amount, "Amount");
		if (!matter) throw new Error("Say what it is, e.g. \"Loan - Bro Roland\" or \"Uche group money\".");
		if (!party) throw new Error("Say whose money it is.");
		check(await supabase.from("pass_through").insert({
			occurred_on,
			direction: text(fd, "direction") === "out" ? "out" : "in",
			amount,
			party,
			matter,
			account_id: intOrNull(fd, "account_id"),
			description: text(fd, "description"),
		}));
		revalidatePath("/admin", "layout");
		return "Entry recorded.";
	});
}

export async function setMatterCleared(matter: string, cleared: boolean): Promise<ActionResult> {
	return run(async () => {
		const { supabase } = await requireAdmin();
		check(await supabase.from("pass_through").update({ cleared }).eq("matter", matter));
		revalidatePath("/admin", "layout");
		return cleared ? `"${matter}" marked CLEARED.` : `"${matter}" reopened.`;
	});
}

// ─── Delete / fix entries from the cash book and ledger ─────────────────────
const DELETABLE = { drawing: "drawings", transfer: "transfers", pass_through: "pass_through", expense: "expenses" } as const;

export async function deleteEntry(source: string, id: string): Promise<ActionResult> {
	return run(async () => {
		const { supabase } = await requireAdmin();
		const table = DELETABLE[source as keyof typeof DELETABLE];
		if (!table) throw new Error("Payments cannot be deleted. Void the receipt on its job page instead.");
		check(await supabase.from(table).delete().eq("id", id));
		revalidatePath("/admin", "layout");
		return "Deleted.";
	});
}

/** Fill in "Paid into / Paid from" on an entry recorded without one. */
export async function setEntryAccount(source: string, id: string, accountId: number): Promise<ActionResult> {
	return run(async () => {
		const { supabase } = await requireAdmin();
		const table = ({ payment: "payments", expense: "expenses", drawing: "drawings", pass_through: "pass_through" } as Record<string, string>)[source];
		if (!table) throw new Error("This entry's account cannot be changed here.");
		check(await supabase.from(table).update({ account_id: accountId }).eq("id", id));
		revalidatePath("/admin", "layout");
		return "Account saved.";
	});
}

// ─── Lists: accounts and categories ─────────────────────────────────────────
export async function saveAccount(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
	return run(async () => {
		const { supabase } = await requireAdmin();
		const id = intOrNull(fd, "id");
		const name = text(fd, "name");
		if (!name) throw new Error("Account name is required.");
		const row = {
			name,
			kind: text(fd, "kind") ?? "bank",
			is_business: fd.get("is_business") === "on",
			active: id ? fd.get("active") === "on" : true,
			opening_balance: num(fd, "opening_balance"),
			opening_date: text(fd, "opening_date"),
		};
		notInFuture(row.opening_date, "Opening balance date");
		if (Math.abs(row.opening_balance) > 1_000_000_000) throw new Error("Opening balance is over ₦1 billion. Check for extra zeros.");
		if (id) check(await supabase.from("accounts").update(row).eq("id", id));
		else check(await supabase.from("accounts").insert({ ...row, sort: 100 }));
		revalidatePath("/admin", "layout");
		return id ? `${name} saved.` : `${name} added.`;
	});
}

export async function addCategory(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
	return run(async () => {
		const { supabase } = await requireAdmin();
		const name = text(fd, "name");
		if (!name) throw new Error("Category name is required.");
		check(await supabase.from("expense_categories").insert({ name, group_name: text(fd, "group_name") ?? "other", sort: 100 }));
		revalidatePath("/admin", "layout");
		return `Category "${name}" added.`;
	});
}

// ─── SIWES students ──────────────────────────────────────────────────────────
export async function updateStudent(studentId: string, _: ActionResult | null, fd: FormData): Promise<ActionResult> {
	return run(async () => {
		const { supabase } = await requireAdmin();
		const status = text(fd, "status");
		if (status && !["pending", "accepted", "rejected", "completed"].includes(status)) throw new Error("Unknown status.");
		const start_date = checkDate(text(fd, "start_date"), "Start date");
		const end_date = checkDate(text(fd, "end_date"), "End date");
		notBefore(end_date, start_date, "End date", "Start date");
		if (status === "completed") {
			if (!end_date) throw new Error("Add the end date before marking the placement completed.");
			if (end_date > todayISO()) {
				throw new Error(`The placement ends on ${formatDate(end_date)}, so it can't be marked completed yet.`);
			}
		}
		check(await supabase.from("siwes_students").update({
			...(status && { status }),
			start_date,
			end_date,
			admin_notes: text(fd, "admin_notes"),
		}).eq("id", studentId));
		revalidatePath("/admin", "layout");
		return "Saved.";
	});
}

export async function issueCertificate(studentId: string, _: ActionResult | null, fd: FormData): Promise<ActionResult> {
	return run(async () => {
		const { supabase } = await requireAdmin();
		const start_date = text(fd, "start_date");
		const end_date = text(fd, "end_date");
		const issued_on = text(fd, "issued_on");
		if (!start_date || !end_date || !issued_on) throw new Error("Start, end and issue dates are required.");
		checkDate(start_date, "Start date");
		checkDate(end_date, "End date");
		checkDate(issued_on, "Issue date");
		notBefore(end_date, start_date, "End date", "Start date");
		// A certificate says the training "has been completed", so it can only be issued after the last day.
		if (end_date > todayISO()) {
			throw new Error(`The training ends on ${formatDate(end_date)}. A certificate can only be issued after the training has finished.`);
		}
		notBefore(issued_on, end_date, "Issue date", "End date");
		if (issued_on > todayISO()) throw new Error(`Issue date (${formatDate(issued_on)}) is in the future.`);
		const student = check(await supabase.from("siwes_students").select("status").eq("id", studentId).single()) as { status: string };
		if (student.status === "pending" || student.status === "rejected") {
			throw new Error("Accept the student first (Decision → Accepted) before issuing a certificate.");
		}
		const existing = check(await supabase.from("certificates").select("certificate_no")
			.eq("student_id", studentId).eq("revoked", false)) as { certificate_no: string }[];
		if (existing.length) throw new Error(`Certificate ${existing[0].certificate_no} already exists. Revoke it first to issue a new one.`);
		const cert = check(await supabase.from("certificates").insert({
			student_id: studentId, start_date, end_date, issued_on, remarks: text(fd, "remarks"),
		}).select("certificate_no").single()) as { certificate_no: string };
		// Completing the certificate completes the placement, and keeps the dates in step.
		check(await supabase.from("siwes_students").update({ status: "completed", start_date, end_date }).eq("id", studentId));
		revalidatePath("/admin", "layout");
		return `Certificate ${cert.certificate_no} issued.`;
	});
}

export async function revokeCertificate(certId: string): Promise<ActionResult> {
	return run(async () => {
		const { supabase } = await requireAdmin();
		check(await supabase.from("certificates").update({ revoked: true }).eq("id", certId));
		revalidatePath("/admin", "layout");
		return "Certificate revoked. The verification page now shows it as revoked.";
	});
}

// ─── Testimonials ────────────────────────────────────────────────────────────
export async function setTestimonialStatus(id: string, status: "approved" | "rejected" | "pending"): Promise<ActionResult> {
	return run(async () => {
		const { supabase } = await requireAdmin();
		check(await supabase.from("testimonials_public")
			.update({ status, approved_at: status === "approved" ? new Date().toISOString() : null })
			.eq("id", id));
		revalidatePath("/admin", "layout");
		revalidatePath("/", "layout"); // the public pages show approved testimonials
		return status === "approved" ? "Approved — now on the website." : status === "rejected" ? "Hidden." : "Moved back to pending.";
	});
}

export async function deleteTestimonial(id: string): Promise<ActionResult> {
	return run(async () => {
		const { supabase } = await requireAdmin();
		check(await supabase.from("testimonials_public").delete().eq("id", id));
		revalidatePath("/admin", "layout");
		revalidatePath("/", "layout");
		return "Deleted.";
	});
}

// ─── Signature (certificates) ────────────────────────────────────────────────
export async function saveSignature(dataUrl: string): Promise<ActionResult> {
	return run(async () => {
		const { supabase } = await requireAdmin();
		if (dataUrl !== "" && !/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(dataUrl)) throw new Error("That is not a valid signature image.");
		if (dataUrl.length > 400_000) throw new Error("The signature image is too large. Try a closer, cropped photo.");
		const { error } = await supabase.from("business_settings").update({ signature_image: dataUrl }).eq("id", 1);
		if (error) {
			if (/signature_image/.test(error.message)) throw new Error("Run migration 0004_signature.sql in Supabase first.");
			throw new Error(error.message);
		}
		revalidatePath("/admin", "layout");
		return dataUrl ? "Signature saved. It will appear on certificates, invoices and receipts." : "Signature removed.";
	});
}
