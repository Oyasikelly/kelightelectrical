// Row shapes for the accounting tables (see supabase/migrations/0001_accounting.sql).

export type JobStatus = "quoted" | "in_progress" | "completed" | "cancelled";

export const JOB_STATUS_LABEL: Record<JobStatus, string> = {
	quoted: "Quoted",
	in_progress: "In progress",
	completed: "Completed",
	cancelled: "Cancelled",
};

export const PAYMENT_METHODS = ["Bank transfer", "Cash", "POS", "Cheque", "Other"] as const;

export type BusinessSettings = {
	business_name: string;
	tagline: string;
	street_address: string;
	city_state: string;
	phone: string;
	email: string;
	cac_number: string;
	tax_id: string;
	bank_name: string;
	account_name: string;
	account_number: string;
	payment_terms: string;
	invoice_note: string;
	signature_image?: string;   // added in migration 0004
	signatory_name?: string;
	signatory_title?: string;
};

export type Account = {
	id: number;
	name: string;
	kind: string;
	is_business: boolean;
	active: boolean;
	opening_balance: number;
	opening_date: string | null;
};

export type CategoryGroup = "materials" | "labour" | "transport" | "welfare" | "overhead" | "other";

export type ExpenseCategory = { id: number; name: string; group_name: CategoryGroup; active: boolean };

export type Job = {
	id: string;
	job_no: string;
	job_year: number;
	job_seq: number;
	customer_name: string;
	customer_phone: string | null;
	customer_email: string | null;
	customer_address: string | null;
	site_address: string | null;
	customer_reference: string | null;
	work_description: string | null;
	quoted_on: string | null;
	agreed_price: number | null;
	started_on: string | null;
	finished_on: string | null;
	status: JobStatus;
	invoice_date: string | null;
	payment_due: string | null;
	service_charge: number;
	discount: number;
	expected_wht: number;
	notes: string | null;
};

export type InvoiceItem = {
	id: string;
	job_id: string;
	position: number;
	description: string;
	quantity: number;
	rate: number;
};

export type Payment = {
	id: string;
	kind: "payment" | "refund";
	receipt_no: string | null;
	job_id: string | null;
	paid_on: string;
	payer_name: string | null;
	description: string | null;
	gross_amount: number;
	wht_amount: number;
	account_id: number | null;
	method: string | null;
	receipt_issued: boolean;
	notes: string | null;
	voided: boolean;
	void_reason: string | null;
	created_at: string;
};

export type Expense = {
	id: string;
	spent_on: string;
	payee: string | null;
	description: string;
	category_id: number;
	job_id: string | null;
	amount: number;
	business_share: number;
	account_id: number | null;
	method: string | null;
	receipt_status: "yes" | "no" | "partial";
	notes: string | null;
};

export type JobSummary = {
	job_id: string;
	invoice_subtotal: number;
	invoice_total: number;
	received: number;
	refunded: number;
	wht_deducted: number;
	materials: number;
	labour: number;
	transport: number;
	welfare: number;
	other_costs: number;
	total_costs: number;
	profit: number;
};

export type Drawing = {
	id: string;
	taken_on: string;
	amount: number;
	account_id: number | null;
	purpose: string | null;
	notes: string | null;
};

export type PassThrough = {
	id: string;
	occurred_on: string;
	direction: "in" | "out";
	amount: number;
	party: string;
	matter: string;
	account_id: number | null;
	description: string | null;
	cleared: boolean;
};

export type LedgerSource = "payment" | "expense" | "drawing" | "transfer" | "pass_through";

export type LedgerEntry = {
	source: LedgerSource;
	id: string;
	entry_date: string;
	account_id: number | null;
	amount: number;
	description: string;
	party: string | null;
	job_id: string | null;
	job_no: string | null;
	reference: string | null;
	category: string;
	method: string | null;
	created_at: string;
};

export const SOURCE_LABEL: Record<LedgerSource, string> = {
	payment: "Money in",
	expense: "Expense",
	drawing: "Drawings",
	transfer: "Transfer",
	pass_through: "Not mine",
};

// ─── Phase 3: SIWES and testimonials ─────────────────────────────────────────
export type StudentStatus = "pending" | "accepted" | "rejected" | "completed";

export const STUDENT_STATUS_LABEL: Record<StudentStatus, string> = {
	pending: "New application",
	accepted: "Accepted",
	rejected: "Not accepted",
	completed: "Completed",
};

export type Student = {
	id: string;
	full_name: string;
	email: string | null;
	phone: string;
	gender: string | null;
	institution: string;
	department: string | null;
	course: string;
	level: string | null;
	matric_no: string | null;
	duration: string | null;
	start_date: string | null;
	end_date: string | null;
	address: string | null;
	message: string | null;
	status: StudentStatus;
	admin_notes: string | null;
	created_at: string;
};

export type Certificate = {
	id: string;
	certificate_no: string;
	verification_code: string;
	student_id: string;
	issued_on: string;
	start_date: string;
	end_date: string;
	remarks: string | null;
	revoked: boolean;
};

export type TestimonialStatus = "pending" | "approved" | "rejected";

export type Testimonial = {
	id: string;
	name: string;
	role: string | null;
	service: string | null;
	rating: number;
	message: string;
	status: TestimonialStatus;
	created_at: string;
	approved_at: string | null;
};
