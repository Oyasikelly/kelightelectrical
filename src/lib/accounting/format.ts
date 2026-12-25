// Formatting helpers shared by the admin screens and printed documents.

const naira = new Intl.NumberFormat("en-NG", {
	minimumFractionDigits: 0,
	maximumFractionDigits: 2,
});

/** 2950000 → "₦2,950,000" (kobo shown only when present). */
export function formatNaira(value: number | string | null | undefined): string {
	const n = Number(value ?? 0);
	const sign = n < 0 ? "-" : "";
	return `${sign}₦${naira.format(Math.abs(n))}`;
}

/** Plain number with separators, no symbol — for table columns headed (₦). */
export function formatAmount(value: number | string | null | undefined): string {
	return naira.format(Number(value ?? 0));
}

/** "2026-05-06" → "06/05/2026". Works on the date string, so no timezone drift. */
export function formatDate(value: string | null | undefined): string {
	if (!value) return "";
	const [y, m, d] = value.slice(0, 10).split("-");
	return `${d}/${m}/${y}`;
}

/** Today in Nigeria (WAT), as YYYY-MM-DD — default for date inputs. */
export function todayISO(): string {
	return new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Lagos" });
}

// ─── Amount in words ─────────────────────────────────────────────────────────
const ONES = [
	"", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten",
	"Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen",
];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
const SCALES: [number, string][] = [
	[1_000_000_000_000, "Trillion"],
	[1_000_000_000, "Billion"],
	[1_000_000, "Million"],
	[1_000, "Thousand"],
];

function below100(n: number): string {
	if (n < 20) return ONES[n];
	return TENS[Math.floor(n / 10)] + (n % 10 ? "-" + ONES[n % 10] : "");
}

function below1000(n: number): string {
	const h = Math.floor(n / 100);
	const r = n % 100;
	if (!h) return below100(r);
	return `${ONES[h]} Hundred${r ? " and " + below100(r) : ""}`;
}

function integerToWords(n: number): string {
	if (n === 0) return "Zero";
	const parts: string[] = [];
	let rest = n;
	for (const [size, label] of SCALES) {
		if (rest >= size) {
			parts.push(`${below1000(Math.floor(rest / size))} ${label}`);
			rest %= size;
		}
	}
	if (rest) {
		// British style: "One Thousand and Fifty"
		parts.push(parts.length && rest < 100 ? `and ${below100(rest)}` : below1000(rest));
	}
	return parts.join(", ").replace(", and", " and");
}

/** 10917000 → "Ten Million, Nine Hundred and Seventeen Thousand Naira Only" */
export function amountInWords(value: number | string | null | undefined): string {
	const n = Math.round(Math.abs(Number(value ?? 0)) * 100);
	const whole = Math.floor(n / 100);
	const kobo = n % 100;
	let words = `${integerToWords(whole)} Naira`;
	if (kobo) words += `, ${below100(kobo)} Kobo`;
	return `${words} Only`;
}
