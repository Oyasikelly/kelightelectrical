import Link from "next/link";
import type { Period } from "@/lib/accounting/period";
import { todayISO } from "@/lib/accounting/format";
import { buttonClass } from "./ui";

/** ← previous | label | next →, plus Month / Year switch. `extra` keeps other query params (e.g. account=3). */
export default function PeriodNav({ base, period, extra = "" }: { base: string; period: Period; extra?: string }) {
	const href = (q: string) => `${base}?${q}${extra ? `&${extra}` : ""}`;
	const today = todayISO();
	const thisMonth = `month=${today.slice(0, 7)}`;
	const thisYear = `year=${today.slice(0, 4)}`;
	const active = "bg-blue-600 text-white";
	const idle = "bg-white text-gray-600 ring-1 ring-inset ring-gray-300 hover:bg-gray-50";

	return (
		<div className="flex flex-wrap items-center gap-2">
			{period.prev && <Link href={href(period.prev)} className={buttonClass.secondary} aria-label="Previous">←</Link>}
			<span className="min-w-[9rem] text-center text-sm font-semibold text-gray-900">{period.label}</span>
			{period.next && <Link href={href(period.next)} className={buttonClass.secondary} aria-label="Next">→</Link>}
			<div className="ml-2 flex overflow-hidden rounded-lg text-xs font-medium">
				<Link href={href(thisMonth)} className={`px-3 py-2 ${period.kind === "month" ? active : idle}`}>Month</Link>
				<Link href={href(thisYear)} className={`px-3 py-2 ${period.kind === "year" ? active : idle}`}>Year</Link>
			</div>
		</div>
	);
}
