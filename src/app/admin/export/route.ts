import ExcelJS from "exceljs";
import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/supabase-server";
import type { Account, Drawing, Expense, ExpenseCategory, Job, JobSummary, PassThrough, Payment } from "@/lib/accounting/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const NAIRA = '#,##0.00;[Red]-#,##0.00';
const HEADER_FILL: ExcelJS.Fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1F3864" } };

/** Excel dates from "YYYY-MM-DD" without timezone drift. */
const xlDate = (iso: string | null) => (iso ? new Date(`${iso.slice(0, 10)}T00:00:00Z`) : null);

function addSheet(wb: ExcelJS.Workbook, name: string, title: string, columns: { header: string; key: string; width: number; money?: boolean; date?: boolean }[]) {
	const ws = wb.addWorksheet(name, { views: [{ state: "frozen", ySplit: 2 }] });
	ws.columns = columns.map((c) => ({ key: c.key, width: c.width }));
	ws.getCell("A1").value = title;
	ws.getCell("A1").font = { bold: true, size: 13, color: { argb: "FF1F3864" } };
	const header = ws.getRow(2);
	columns.forEach((c, i) => {
		const cell = header.getCell(i + 1);
		cell.value = c.header;
		cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
		cell.fill = HEADER_FILL;
		cell.alignment = { vertical: "middle", wrapText: true };
	});
	header.height = 30;
	columns.forEach((c, i) => {
		if (c.money) ws.getColumn(i + 1).numFmt = NAIRA;
		if (c.date) ws.getColumn(i + 1).numFmt = "dd/mm/yyyy";
	});
	return ws;
}

function totalRow(ws: ExcelJS.Worksheet, label: string, labelCol: string, sumCols: string[], firstRow: number) {
	const last = ws.rowCount;
	const row = ws.addRow([]);
	row.getCell(labelCol).value = label;
	for (const col of sumCols) {
		row.getCell(col).value = last >= firstRow ? { formula: `SUM(${col}${firstRow}:${col}${last})` } : 0;
	}
	row.font = { bold: true };
	row.eachCell((c) => (c.border = { top: { style: "thin" } }));
}

export async function GET(req: NextRequest) {
	let supabase;
	try {
		({ supabase } = await requireAdmin());
	} catch {
		return NextResponse.json({ error: "Not authorised" }, { status: 401 });
	}

	const year = Number(req.nextUrl.searchParams.get("year")) || new Date().getFullYear();
	const from = `${year}-01-01`, to = `${year + 1}-01-01`;

	const [settings, accounts, categories, jobs, summaries, payments, expenses, drawings, transfers, passThrough] = await Promise.all([
		supabase.from("business_settings").select("business_name").eq("id", 1).single(),
		supabase.from("accounts").select("*"),
		supabase.from("expense_categories").select("*"),
		supabase.from("jobs").select("*").order("job_year").order("job_seq"),
		supabase.from("job_summary").select("*"),
		supabase.from("payments").select("*").gte("paid_on", from).lt("paid_on", to).order("paid_on").order("created_at"),
		supabase.from("expenses").select("*").gte("spent_on", from).lt("spent_on", to).order("spent_on").order("created_at"),
		supabase.from("drawings").select("*").gte("taken_on", from).lt("taken_on", to).order("taken_on"),
		supabase.from("transfers").select("*").gte("moved_on", from).lt("moved_on", to).order("moved_on"),
		supabase.from("pass_through").select("*").gte("occurred_on", from).lt("occurred_on", to).order("occurred_on"),
	]);
	const failed = [settings, accounts, categories, jobs, summaries, payments, expenses, drawings, transfers, passThrough].find((r) => r.error);
	if (failed?.error) return NextResponse.json({ error: failed.error.message }, { status: 500 });

	const acc = new Map((accounts.data as Account[]).map((a) => [a.id, a.name]));
	const cat = new Map((categories.data as ExpenseCategory[]).map((c) => [c.id, c.name]));
	const jobList = jobs.data as Job[];
	const jobById = new Map(jobList.map((j) => [j.id, j]));
	const sumById = new Map((summaries.data as JobSummary[]).map((s) => [s.job_id, s]));
	const accName = (id: number | null) => (id ? acc.get(id) ?? "" : "Not recorded");
	const business = (settings.data as { business_name: string }).business_name;

	const wb = new ExcelJS.Workbook();
	wb.creator = business;
	wb.created = new Date();

	// Monthly Summary is created first so it is the first tab; it is filled in at the end.
	const ms = addSheet(wb, "Monthly Summary", `Monthly Summary — ${year}`, [
		{ header: "Month", key: "month", width: 14 },
		{ header: "Gross income (₦)", key: "income", width: 16, money: true },
		{ header: "Expenses (₦)", key: "expenses", width: 16, money: true },
		{ header: "Profit (₦)", key: "profit", width: 16, money: true },
		{ header: "WHT withheld (₦)", key: "wht", width: 16, money: true },
	]);

	// ── Income ──
	const inc = addSheet(wb, "Income", `INCOME — every payment received by the business, ${year}`, [
		{ header: "Date paid", key: "date", width: 12, date: true },
		{ header: "Invoice no.", key: "invoice", width: 14 },
		{ header: "Customer", key: "customer", width: 28 },
		{ header: "Job / description", key: "desc", width: 40 },
		{ header: "Gross amount (₦)", key: "gross", width: 16, money: true },
		{ header: "WHT deducted (₦)", key: "wht", width: 14, money: true },
		{ header: "Net received (₦)", key: "net", width: 16, money: true },
		{ header: "Paid into", key: "account", width: 20 },
		{ header: "Payment method", key: "method", width: 15 },
		{ header: "Receipt no.", key: "receipt", width: 16 },
		{ header: "Notes", key: "notes", width: 40 },
	]);
	for (const p of payments.data as Payment[]) {
		const job = p.job_id ? jobById.get(p.job_id) : undefined;
		const sign = p.kind === "refund" ? -1 : 1;
		const r = inc.addRow({
			date: xlDate(p.paid_on),
			invoice: job?.job_no ?? "",
			customer: p.payer_name ?? job?.customer_name ?? "",
			desc: [p.kind === "refund" ? "REFUND" : null, p.description, job?.work_description].filter(Boolean).join(" — "),
			gross: p.voided ? 0 : sign * Number(p.gross_amount),
			wht: p.voided ? 0 : Number(p.wht_amount),
			account: accName(p.account_id),
			method: p.method ?? "",
			receipt: p.receipt_no ?? "",
			notes: [p.voided ? `VOID: ${p.void_reason}` : null, p.notes].filter(Boolean).join(" · "),
		});
		r.getCell("net").value = { formula: `E${r.number}-F${r.number}` };
		if (p.voided) r.font = { strike: true, color: { argb: "FF999999" } };
	}
	totalRow(inc, "Total", "D", ["E", "F", "G"], 3);

	// ── Expenses ──
	const exp = addSheet(wb, "Expenses", `EXPENSES — every naira the business spends, ${year}`, [
		{ header: "Date", key: "date", width: 12, date: true },
		{ header: "Supplier / payee", key: "payee", width: 26 },
		{ header: "Category", key: "category", width: 30 },
		{ header: "Job reference", key: "job", width: 14 },
		{ header: "What it was for", key: "desc", width: 36 },
		{ header: "Amount (₦)", key: "amount", width: 14, money: true },
		{ header: "Business share %", key: "share", width: 10 },
		{ header: "Allowable (₦)", key: "allowable", width: 14, money: true },
		{ header: "Paid from", key: "account", width: 20 },
		{ header: "Payment method", key: "method", width: 15 },
		{ header: "Receipt held?", key: "receipt", width: 11 },
		{ header: "Notes", key: "notes", width: 40 },
	]);
	for (const e of expenses.data as Expense[]) {
		const r = exp.addRow({
			date: xlDate(e.spent_on),
			payee: e.payee ?? "",
			category: cat.get(e.category_id) ?? "",
			job: e.job_id ? jobById.get(e.job_id)?.job_no ?? "" : "",
			desc: e.description,
			amount: Number(e.amount),
			share: Number(e.business_share),
			account: accName(e.account_id),
			method: e.method ?? "",
			receipt: e.receipt_status === "yes" ? "Yes" : e.receipt_status === "partial" ? "Partial" : "No",
			notes: e.notes ?? "",
		});
		r.getCell("allowable").value = { formula: `F${r.number}*G${r.number}/100` };
	}
	totalRow(exp, "Total", "E", ["F", "H"], 3);

	// ── Drawings ──
	const dr = addSheet(wb, "Drawings", `DRAWINGS — money taken out for personal use, ${year} (not an expense)`, [
		{ header: "Date", key: "date", width: 12, date: true },
		{ header: "Amount (₦)", key: "amount", width: 14, money: true },
		{ header: "Taken from", key: "account", width: 20 },
		{ header: "What it was for", key: "purpose", width: 36 },
		{ header: "Notes", key: "notes", width: 40 },
	]);
	for (const d of drawings.data as Drawing[]) {
		dr.addRow({ date: xlDate(d.taken_on), amount: Number(d.amount), account: accName(d.account_id), purpose: d.purpose ?? "", notes: d.notes ?? "" });
	}
	totalRow(dr, "Total drawings", "A", ["B"], 3);

	// ── Transfers ──
	const tr = addSheet(wb, "Transfers", `TRANSFERS between own accounts, ${year} (not income or expense)`, [
		{ header: "Date", key: "date", width: 12, date: true },
		{ header: "From", key: "from", width: 20 },
		{ header: "To", key: "to", width: 20 },
		{ header: "Amount (₦)", key: "amount", width: 14, money: true },
		{ header: "Description", key: "desc", width: 36 },
	]);
	for (const t of transfers.data as { moved_on: string; from_account_id: number; to_account_id: number; amount: number; description: string | null }[]) {
		tr.addRow({ date: xlDate(t.moved_on), from: accName(t.from_account_id), to: accName(t.to_account_id), amount: Number(t.amount), desc: t.description ?? "" });
	}

	// ── Money not mine ──
	const nm = addSheet(wb, "Money not mine", `MONEY THAT IS NOT MINE, ${year} (not income or expense)`, [
		{ header: "Date", key: "date", width: 12, date: true },
		{ header: "In / Out", key: "dir", width: 8 },
		{ header: "Amount (₦)", key: "amount", width: 14, money: true },
		{ header: "Matter", key: "matter", width: 28 },
		{ header: "Whose money / from whom", key: "party", width: 30 },
		{ header: "Account", key: "account", width: 20 },
		{ header: "Details", key: "desc", width: 36 },
		{ header: "Cleared", key: "cleared", width: 9 },
	]);
	for (const x of passThrough.data as PassThrough[]) {
		nm.addRow({
			date: xlDate(x.occurred_on), dir: x.direction.toUpperCase(), amount: Number(x.amount), matter: x.matter,
			party: x.party, account: accName(x.account_id), desc: x.description ?? "", cleared: x.cleared ? "CLEARED" : "",
		});
	}

	// ── Jobs ──
	const jb = addSheet(wb, "Jobs", `JOBS — job summary (all years; profit uses all money in and out for the job)`, [
		{ header: "Job no.", key: "no", width: 14 },
		{ header: "Customer", key: "customer", width: 28 },
		{ header: "Work", key: "work", width: 40 },
		{ header: "Quoted", key: "quoted", width: 12, date: true },
		{ header: "Status", key: "status", width: 12 },
		{ header: "Invoice total (₦)", key: "invoice", width: 15, money: true },
		{ header: "Received (₦)", key: "received", width: 15, money: true },
		{ header: "Refunded (₦)", key: "refunded", width: 13, money: true },
		{ header: "Materials (₦)", key: "materials", width: 14, money: true },
		{ header: "Labour (₦)", key: "labour", width: 13, money: true },
		{ header: "Transport (₦)", key: "transport", width: 13, money: true },
		{ header: "Feeding / welfare (₦)", key: "welfare", width: 14, money: true },
		{ header: "Other (₦)", key: "other", width: 12, money: true },
		{ header: "Profit (₦)", key: "profit", width: 14, money: true },
	]);
	for (const j of jobList) {
		const s = sumById.get(j.id);
		const r = jb.addRow({
			no: j.job_no, customer: j.customer_name, work: j.work_description ?? "", quoted: xlDate(j.quoted_on), status: j.status,
			invoice: Number(s?.invoice_total ?? 0), received: Number(s?.received ?? 0), refunded: Number(s?.refunded ?? 0),
			materials: Number(s?.materials ?? 0), labour: Number(s?.labour ?? 0), transport: Number(s?.transport ?? 0),
			welfare: Number(s?.welfare ?? 0), other: Number(s?.other_costs ?? 0),
		});
		const n = r.number;
		r.getCell("profit").value = { formula: `G${n}-H${n}-I${n}-J${n}-K${n}-L${n}-M${n}` };
	}

	// ── Monthly Summary (formulas over the Income and Expenses tabs, like the original workbook) ──
	const incLast = Math.max(inc.rowCount - 1, 3);
	const expLast = Math.max(exp.rowCount - 1, 3);
	MONTHS.forEach((m, i) => {
		const start = `DATE(${year},${i + 1},1)`, end = `DATE(${year},${i + 2},1)`;
		const r = ms.addRow({ month: m });
		const n = r.number;
		r.getCell("income").value = { formula: `SUMIFS(Income!$E$3:$E$${incLast},Income!$A$3:$A$${incLast},">="&${start},Income!$A$3:$A$${incLast},"<"&${end})` };
		r.getCell("expenses").value = { formula: `SUMIFS(Expenses!$H$3:$H$${expLast},Expenses!$A$3:$A$${expLast},">="&${start},Expenses!$A$3:$A$${expLast},"<"&${end})` };
		r.getCell("profit").value = { formula: `B${n}-C${n}` };
		r.getCell("wht").value = { formula: `SUMIFS(Income!$F$3:$F$${incLast},Income!$A$3:$A$${incLast},">="&${start},Income!$A$3:$A$${incLast},"<"&${end})` };
	});
	totalRow(ms, `TOTAL ${year}`, "A", ["B", "C", "D", "E"], 3);

	const buffer = await wb.xlsx.writeBuffer();
	const filename = `${business || "Business"} - Income and Expense Record ${year}.xlsx`.replace(/[\\/:*?"<>|]/g, "");
	return new NextResponse(buffer as ArrayBuffer, {
		headers: {
			"Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
			"Content-Disposition": `attachment; filename="${filename}"`,
			"Cache-Control": "no-store",
		},
	});
}
