import "server-only";
import { createClient } from "@/lib/supabase-server";
import type {
	Account, BusinessSettings, Drawing, Expense, ExpenseCategory, InvoiceItem, Job, JobSummary,
	LedgerEntry, PassThrough, Payment, Student, Certificate, Testimonial,
} from "./types";

function must<T>(res: { data: T | null; error: { message: string } | null }): T {
	if (res.error) throw new Error(res.error.message);
	return res.data as T;
}

export async function getSettings(): Promise<BusinessSettings> {
	const supabase = await createClient();
	return must(await supabase.from("business_settings").select("*").eq("id", 1).single());
}

export async function getLookups() {
	const supabase = await createClient();
	const [accounts, categories] = await Promise.all([
		supabase.from("accounts").select("*").eq("active", true).order("sort"),
		supabase.from("expense_categories").select("*").eq("active", true).order("sort"),
	]);
	return {
		accounts: must(accounts) as Account[],
		categories: must(categories) as ExpenseCategory[],
	};
}

export async function listJobs() {
	const supabase = await createClient();
	const [jobs, summaries] = await Promise.all([
		supabase.from("jobs").select("*").order("job_year", { ascending: false }).order("job_seq", { ascending: false }),
		supabase.from("job_summary").select("*"),
	]);
	const byJob = new Map((must(summaries) as JobSummary[]).map((s) => [s.job_id, s]));
	return (must(jobs) as Job[]).map((job) => ({ job, summary: byJob.get(job.id)! }));
}

export async function getJob(id: string) {
	const supabase = await createClient();
	const [job, items, payments, expenses, summary] = await Promise.all([
		supabase.from("jobs").select("*").eq("id", id).maybeSingle(),
		supabase.from("invoice_items").select("*").eq("job_id", id).order("position"),
		supabase.from("payments").select("*").eq("job_id", id).order("paid_on").order("created_at"),
		supabase.from("expenses").select("*").eq("job_id", id).order("spent_on").order("created_at"),
		supabase.from("job_summary").select("*").eq("job_id", id).maybeSingle(),
	]);
	const jobRow = must(job) as Job | null;
	if (!jobRow) return null;
	return {
		job: jobRow,
		items: must(items) as InvoiceItem[],
		payments: must(payments) as Payment[],
		expenses: must(expenses) as Expense[],
		summary: must(summary) as JobSummary,
	};
}

export async function getPayment(id: string) {
	const supabase = await createClient();
	const payment = must(await supabase.from("payments").select("*").eq("id", id).maybeSingle()) as Payment | null;
	if (!payment) return null;
	let job: Job | null = null;
	let summary: JobSummary | null = null;
	let paidToDate = Number(payment.gross_amount);
	if (payment.job_id) {
		const [j, s, p] = await Promise.all([
			supabase.from("jobs").select("*").eq("id", payment.job_id).single(),
			supabase.from("job_summary").select("*").eq("job_id", payment.job_id).single(),
			supabase.from("payments").select("id, kind, paid_on, created_at, gross_amount, voided").eq("job_id", payment.job_id),
		]);
		job = must(j) as Job;
		summary = must(s) as JobSummary;
		// Total paid up to and including this receipt (later payments are not yet known to it).
		const key = (r: { paid_on: string; created_at: string }) => `${r.paid_on}|${r.created_at}`;
		paidToDate = (must(p) as Pick<Payment, "id" | "kind" | "paid_on" | "created_at" | "gross_amount" | "voided">[])
			.filter((r) => r.kind === "payment" && !r.voided && key(r) <= key(payment))
			.reduce((sum, r) => sum + Number(r.gross_amount), 0);
	}
	return { payment, job, summary, paidToDate };
}

/** The Monthly Summary tab: income, expenses, profit and WHT per month for one year. */
export async function getYearSummary(year: number) {
	const supabase = await createClient();
	const from = `${year}-01-01`;
	const to = `${year + 1}-01-01`;
	const [payments, expenses, drawings] = await Promise.all([
		supabase.from("payments").select("kind, paid_on, gross_amount, wht_amount")
			.eq("voided", false).gte("paid_on", from).lt("paid_on", to),
		supabase.from("expenses").select("spent_on, amount, business_share").gte("spent_on", from).lt("spent_on", to),
		supabase.from("drawings").select("taken_on, amount").gte("taken_on", from).lt("taken_on", to),
	]);
	const months = Array.from({ length: 12 }, () => ({ income: 0, expenses: 0, wht: 0, drawings: 0 }));
	for (const p of must(payments) as Pick<Payment, "kind" | "paid_on" | "gross_amount" | "wht_amount">[]) {
		const m = Number(p.paid_on.slice(5, 7)) - 1;
		const sign = p.kind === "refund" ? -1 : 1;
		months[m].income += sign * Number(p.gross_amount);
		if (p.kind === "payment") months[m].wht += Number(p.wht_amount);
	}
	for (const e of must(expenses) as Pick<Expense, "spent_on" | "amount" | "business_share">[]) {
		const m = Number(e.spent_on.slice(5, 7)) - 1;
		months[m].expenses += (Number(e.amount) * Number(e.business_share)) / 100;
	}
	for (const d of must(drawings) as { taken_on: string; amount: number }[]) {
		months[Number(d.taken_on.slice(5, 7)) - 1].drawings += Number(d.amount);
	}
	const total = months.reduce(
		(t, m) => ({
			income: t.income + m.income,
			expenses: t.expenses + m.expenses,
			wht: t.wht + m.wht,
			drawings: t.drawings + m.drawings,
		}),
		{ income: 0, expenses: 0, wht: 0, drawings: 0 }
	);
	return { months, total };
}

// ─── Phase 2: cash book, ledger, reports ─────────────────────────────────────

export async function getAllAccounts(): Promise<Account[]> {
	const supabase = await createClient();
	return must(await supabase.from("accounts").select("*").order("sort").order("id"));
}

export async function getAllCategories(): Promise<ExpenseCategory[]> {
	const supabase = await createClient();
	return must(await supabase.from("expense_categories").select("*").order("sort").order("id"));
}

export type JobOption = Pick<Job, "id" | "job_no" | "customer_name" | "status">;

/** Jobs for drop-downs, newest first. */
export async function listJobOptions(): Promise<JobOption[]> {
	const supabase = await createClient();
	return must(await supabase.from("jobs").select("id, job_no, customer_name, status")
		.order("job_year", { ascending: false }).order("job_seq", { ascending: false }));
}

/** Every money movement between two dates (to is exclusive), optionally for one account. */
export async function getEntries(opts: { from?: string; to?: string; accountId?: number | "none" }): Promise<LedgerEntry[]> {
	const supabase = await createClient();
	let q = supabase.from("ledger_entries").select("*");
	if (opts.from) q = q.gte("entry_date", opts.from);
	if (opts.to) q = q.lt("entry_date", opts.to);
	if (opts.accountId === "none") q = q.is("account_id", null);
	else if (opts.accountId) q = q.eq("account_id", opts.accountId);
	return must(await q.order("entry_date").order("created_at"));
}

/**
 * Balance of one account at the start of a day: the opening balance plus every entry from the
 * opening date up to (not including) that day.
 */
export async function getBalanceBefore(account: Account, day: string): Promise<number> {
	const supabase = await createClient();
	let q = supabase.from("ledger_entries").select("amount").eq("account_id", account.id).lt("entry_date", day);
	if (account.opening_date) q = q.gte("entry_date", account.opening_date);
	const rows = must(await q) as { amount: number }[];
	return Number(account.opening_balance) + rows.reduce((s, r) => s + Number(r.amount), 0);
}

export async function listExpenses(opts: { from: string; to: string; categoryId?: number; jobFilter?: "all" | "job" | "general" }) {
	const supabase = await createClient();
	let q = supabase.from("expenses").select("*").gte("spent_on", opts.from).lt("spent_on", opts.to);
	if (opts.categoryId) q = q.eq("category_id", opts.categoryId);
	if (opts.jobFilter === "job") q = q.not("job_id", "is", null);
	if (opts.jobFilter === "general") q = q.is("job_id", null);
	return must(await q.order("spent_on", { ascending: false }).order("created_at", { ascending: false })) as Expense[];
}

export async function listDrawings(from: string, to: string): Promise<Drawing[]> {
	const supabase = await createClient();
	return must(await supabase.from("drawings").select("*").gte("taken_on", from).lt("taken_on", to)
		.order("taken_on", { ascending: false }).order("created_at", { ascending: false }));
}

export async function listPassThrough(): Promise<PassThrough[]> {
	const supabase = await createClient();
	return must(await supabase.from("pass_through").select("*").order("occurred_on").order("created_at"));
}

/** Income and expenditure statement for a period (to is exclusive). */
export async function getStatement(from: string, to: string) {
	const supabase = await createClient();
	const [payments, expenses, drawings, categories, jobs] = await Promise.all([
		supabase.from("payments").select("kind, job_id, gross_amount, wht_amount")
			.eq("voided", false).gte("paid_on", from).lt("paid_on", to),
		supabase.from("expenses").select("category_id, amount, business_share").gte("spent_on", from).lt("spent_on", to),
		supabase.from("drawings").select("amount").gte("taken_on", from).lt("taken_on", to),
		supabase.from("expense_categories").select("*").order("sort"),
		supabase.from("jobs").select("id, job_no, customer_name"),
	]);
	const jobById = new Map((must(jobs) as Pick<Job, "id" | "job_no" | "customer_name">[]).map((j) => [j.id, j]));

	const incomeByJob = new Map<string, { label: string; amount: number }>();
	let grossIncome = 0, refunds = 0, wht = 0;
	for (const p of must(payments) as Pick<Payment, "kind" | "job_id" | "gross_amount" | "wht_amount">[]) {
		const amt = Number(p.gross_amount);
		if (p.kind === "refund") refunds += amt;
		else { grossIncome += amt; wht += Number(p.wht_amount); }
		const job = p.job_id ? jobById.get(p.job_id) : null;
		const key = job?.id ?? "none";
		const row = incomeByJob.get(key) ?? { label: job ? `${job.job_no} — ${job.customer_name}` : "Not linked to a job", amount: 0 };
		row.amount += p.kind === "refund" ? -amt : amt;
		incomeByJob.set(key, row);
	}

	const cats = must(categories) as ExpenseCategory[];
	const byCat = new Map<number, number>();
	let nonDeductible = 0;
	for (const e of must(expenses) as Pick<Expense, "category_id" | "amount" | "business_share">[]) {
		const full = Number(e.amount);
		const biz = (full * Number(e.business_share)) / 100;
		byCat.set(e.category_id, (byCat.get(e.category_id) ?? 0) + biz);
		nonDeductible += full - biz;
	}
	const expenseLines = cats
		.filter((c) => byCat.has(c.id))
		.map((c) => ({ name: c.name, group: c.group_name, amount: byCat.get(c.id)! }));
	const totalExpenses = expenseLines.reduce((s, l) => s + l.amount, 0);
	const totalDrawings = (must(drawings) as { amount: number }[]).reduce((s, d) => s + Number(d.amount), 0);
	const netIncome = grossIncome - refunds;

	return {
		incomeLines: [...incomeByJob.values()].sort((a, b) => a.label.localeCompare(b.label)),
		grossIncome, refunds, netIncome, wht,
		expenseLines, totalExpenses, nonDeductible,
		profit: netIncome - totalExpenses,
		totalDrawings,
	};
}

// ─── Phase 3: SIWES and testimonials ─────────────────────────────────────────

export async function listStudents(): Promise<(Student & { certificate: Certificate | null })[]> {
	const supabase = await createClient();
	const [students, certs] = await Promise.all([
		supabase.from("siwes_students").select("*").order("created_at", { ascending: false }),
		supabase.from("certificates").select("*").eq("revoked", false),
	]);
	const byStudent = new Map((must(certs) as Certificate[]).map((c) => [c.student_id, c]));
	return (must(students) as Student[]).map((s) => ({ ...s, certificate: byStudent.get(s.id) ?? null }));
}

export async function getStudent(id: string) {
	const supabase = await createClient();
	const [student, certs] = await Promise.all([
		supabase.from("siwes_students").select("*").eq("id", id).maybeSingle(),
		supabase.from("certificates").select("*").eq("student_id", id).order("issued_on"),
	]);
	const s = must(student) as Student | null;
	return s ? { student: s, certificates: must(certs) as Certificate[] } : null;
}

export async function getCertificate(id: string) {
	const supabase = await createClient();
	const cert = must(await supabase.from("certificates").select("*").eq("id", id).maybeSingle()) as Certificate | null;
	if (!cert) return null;
	const student = must(await supabase.from("siwes_students").select("*").eq("id", cert.student_id).single()) as Student;
	return { cert, student };
}

export async function listTestimonials(): Promise<Testimonial[]> {
	const supabase = await createClient();
	return must(await supabase.from("testimonials_public").select("*").order("created_at", { ascending: false }));
}

/** Counts for the admin nav / overview badges. */
export async function getInboxCounts() {
	const supabase = await createClient();
	const [students, testimonials] = await Promise.all([
		supabase.from("siwes_students").select("id", { count: "exact", head: true }).eq("status", "pending"),
		supabase.from("testimonials_public").select("id", { count: "exact", head: true }).eq("status", "pending"),
	]);
	return { students: students.count ?? 0, testimonials: testimonials.count ?? 0 };
}
