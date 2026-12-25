import { todayISO } from "./format";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export type Period = {
	kind: "month" | "year" | "range";
	from: string;          // inclusive, YYYY-MM-DD
	to: string;            // exclusive, YYYY-MM-DD
	label: string;
	prev?: string;         // query string for the previous period
	next?: string;         // query string for the next period
	query: string;         // query string for this period
};

const pad = (n: number) => String(n).padStart(2, "0");

function monthPeriod(y: number, m: number): Period {
	const ny = m === 12 ? y + 1 : y, nm = m === 12 ? 1 : m + 1;
	const py = m === 1 ? y - 1 : y, pm = m === 1 ? 12 : m - 1;
	return {
		kind: "month",
		from: `${y}-${pad(m)}-01`,
		to: `${ny}-${pad(nm)}-01`,
		label: `${MONTHS[m - 1]} ${y}`,
		prev: `month=${py}-${pad(pm)}`,
		next: `month=${ny}-${pad(nm)}`,
		query: `month=${y}-${pad(m)}`,
	};
}

function yearPeriod(y: number): Period {
	return {
		kind: "year",
		from: `${y}-01-01`,
		to: `${y + 1}-01-01`,
		label: String(y),
		prev: `year=${y - 1}`,
		next: `year=${y + 1}`,
		query: `year=${y}`,
	};
}

/** Day after a YYYY-MM-DD date (to turn an inclusive "to" into an exclusive one). */
export function nextDay(iso: string): string {
	const d = new Date(`${iso}T00:00:00Z`);
	d.setUTCDate(d.getUTCDate() + 1);
	return d.toISOString().slice(0, 10);
}

/**
 * Reads ?month=YYYY-MM, ?year=YYYY or ?from=YYYY-MM-DD&to=YYYY-MM-DD (to inclusive).
 * Falls back to the current month (or year, if fallback = "year").
 */
export function parsePeriod(sp: Record<string, string | string[] | undefined>, fallback: "month" | "year" = "month"): Period {
	const get = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
	const month = get("month").match(/^(\d{4})-(\d{2})$/);
	if (month) return monthPeriod(Number(month[1]), Number(month[2]));
	const year = get("year").match(/^\d{4}$/);
	if (year) return yearPeriod(Number(year[0]));
	const from = get("from"), to = get("to");
	if (/^\d{4}-\d{2}-\d{2}$/.test(from) && /^\d{4}-\d{2}-\d{2}$/.test(to) && from <= to) {
		const fmt = (d: string) => d.split("-").reverse().join("/");
		return { kind: "range", from, to: nextDay(to), label: `${fmt(from)} – ${fmt(to)}`, query: `from=${from}&to=${to}` };
	}
	const today = todayISO();
	const y = Number(today.slice(0, 4)), m = Number(today.slice(5, 7));
	return fallback === "year" ? yearPeriod(y) : monthPeriod(y, m);
}
