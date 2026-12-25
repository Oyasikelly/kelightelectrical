// Date and amount checks shared by every form's server action.
// Each throws an Error with a plain-English message that is shown under the form.
import { formatDate, todayISO } from "./format";

const ISO = /^\d{4}-\d{2}-\d{2}$/;

/** A real calendar date in YYYY-MM-DD form, within a sensible range (catches typos like 0206 or 20266). */
export function checkDate(value: string | null, label: string): string | null {
	if (!value) return null;
	if (!ISO.test(value)) throw new Error(`${label} is not a valid date.`);
	const d = new Date(`${value}T00:00:00Z`);
	if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== value) throw new Error(`${label} is not a real date.`);
	const year = Number(value.slice(0, 4));
	if (year < 2000 || year > 2100) throw new Error(`${label} (${formatDate(value)}) looks wrong. Check the year.`);
	return value;
}

/** Records of money that has already moved cannot be dated in the future. */
export function notInFuture(value: string | null, label: string) {
	checkDate(value, label);
	if (value && value > todayISO()) {
		throw new Error(`${label} (${formatDate(value)}) is in the future. Money can only be recorded once it has actually moved.`);
	}
}

/** `later` must be on or after `earlier` (when both are given). */
export function notBefore(later: string | null, earlier: string | null, laterLabel: string, earlierLabel: string) {
	if (later && earlier && later < earlier) {
		throw new Error(`${laterLabel} (${formatDate(later)}) cannot be before ${earlierLabel.toLowerCase()} (${formatDate(earlier)}).`);
	}
}

/** Amounts: positive, and no bigger than any job this business would see (catches extra zeros). */
export function checkAmount(value: number, label: string, { allowZero = false } = {}) {
	if (!Number.isFinite(value)) throw new Error(`${label} must be a number.`);
	if (allowZero ? value < 0 : value <= 0) throw new Error(`${label} must be ${allowZero ? "0 or more" : "more than 0"}.`);
	if (value > 1_000_000_000) throw new Error(`${label} is over ₦1 billion. Check for extra zeros.`);
	if (Math.round(value * 100) !== value * 100 && Math.abs(Math.round(value * 100) - value * 100) > 1e-6) {
		throw new Error(`${label} can have at most 2 decimal places (kobo).`);
	}
}
