"use client";

import { useState, useTransition } from "react";
import { saveSignature, type ActionResult } from "@/app/admin/actions";
import { Notice, buttonClass } from "./ui";

const INK: [number, number, number] = [24, 30, 60]; // dark navy, prints well

/** Longest run of rows/columns holding the most ink; isolated specks of dust are ignored. */
function mainRange(counts: number[], gap: number) {
	let best: { start: number; end: number; ink: number } | null = null;
	let cur: { start: number; end: number; ink: number } | null = null;
	counts.forEach((c, i) => {
		if (c < 3) return;
		if (cur && i - cur.end <= gap) {
			cur.end = i;
			cur.ink += c;
		} else {
			cur = { start: i, end: i, ink: c };
		}
		if (!best || cur.ink >= best.ink || cur.start === best.start) best = { ...cur };
	});
	return best;
}

/**
 * Turns a photo of a signature on paper into a clean PNG:
 * paper becomes transparent, ink becomes dark navy, and the image is cropped and resized.
 */
async function cleanSignature(file: File): Promise<string> {
	const url = URL.createObjectURL(file);
	try {
		const img = await new Promise<HTMLImageElement>((resolve, reject) => {
			const i = new Image();
			i.onload = () => resolve(i);
			i.onerror = () => reject(new Error("That file could not be opened as an image."));
			i.src = url;
		});
		const scale = Math.min(1, 1200 / Math.max(img.naturalWidth, img.naturalHeight));
		const w = Math.round(img.naturalWidth * scale), h = Math.round(img.naturalHeight * scale);
		const canvas = document.createElement("canvas");
		canvas.width = w;
		canvas.height = h;
		const ctx = canvas.getContext("2d")!;
		ctx.drawImage(img, 0, 0, w, h);
		const image = ctx.getImageData(0, 0, w, h);
		const d = image.data;

		const rows = new Array(h).fill(0), cols = new Array(w).fill(0);
		for (let i = 0; i < w * h; i++) {
			const lum = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
			const alpha = Math.max(0, Math.min(255, ((175 - lum) / 95) * 255));
			d[i * 4] = INK[0]; d[i * 4 + 1] = INK[1]; d[i * 4 + 2] = INK[2]; d[i * 4 + 3] = alpha;
			if (alpha > 120) rows[(i / w) | 0]++;
		}
		const gap = Math.round(Math.max(w, h) * 0.05);
		const yr = mainRange(rows, gap);
		if (!yr) throw new Error("No signature found in the photo. Use dark ink on plain white paper, in good light.");
		for (let y = yr.start; y <= yr.end; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 120) cols[x]++;
		const xr = mainRange(cols, gap)!;
		ctx.putImageData(image, 0, 0);

		const pad = 12;
		const left = Math.max(0, xr.start - pad), top = Math.max(0, yr.start - pad);
		const cw = Math.min(w, xr.end + pad) - left, ch = Math.min(h, yr.end + pad) - top;
		const fit = Math.min(1, 600 / cw, 300 / ch);
		const out = document.createElement("canvas");
		out.width = Math.round(cw * fit);
		out.height = Math.round(ch * fit);
		out.getContext("2d")!.drawImage(canvas, left, top, cw, ch, 0, 0, out.width, out.height);
		return out.toDataURL("image/png");
	} finally {
		URL.revokeObjectURL(url);
	}
}

export default function SignatureUpload({ current }: { current: string }) {
	const [preview, setPreview] = useState<string>("");
	const [error, setError] = useState<string | null>(null);
	const [result, setResult] = useState<ActionResult | null>(null);
	const [pending, start] = useTransition();
	const shown = preview || current;

	return (
		<div className="space-y-4">
			<p className="text-sm text-gray-500">
				Sign in dark ink on plain white paper, take a clear photo, and choose it below. The paper is removed automatically.
				Your signature is kept in your private database, not as a public file.
			</p>

			<div className="flex h-36 items-center justify-center rounded-lg border border-dashed border-gray-300 bg-white">
				{shown ? (
					// eslint-disable-next-line @next/next/no-img-element
					<img src={shown} alt="Signature" className="max-h-28 max-w-[80%] object-contain" />
				) : (
					<span className="text-sm text-gray-400">No signature yet</span>
				)}
			</div>
			{preview && <p className="text-xs font-medium text-amber-700">Preview. Not saved yet.</p>}

			<div className="flex flex-wrap items-center gap-2">
				<label className={`${buttonClass.secondary} cursor-pointer`}>
					{shown ? "Choose another photo" : "Choose photo"}
					<input type="file" accept="image/*" className="sr-only"
						onChange={async (e) => {
							const file = e.target.files?.[0];
							e.target.value = "";
							if (!file) return;
							setError(null);
							setResult(null);
							try {
								setPreview(await cleanSignature(file));
							} catch (err) {
								setError(err instanceof Error ? err.message : "Could not read the photo.");
							}
						}} />
				</label>
				{preview && (
					<button type="button" disabled={pending} className={buttonClass.primary}
						onClick={() => start(async () => {
							const r = await saveSignature(preview);
							setResult(r);
							if (r.ok) setPreview("");
						})}>
						{pending ? "Saving…" : "Save signature"}
					</button>
				)}
				{!preview && current && (
					<button type="button" disabled={pending} className={buttonClass.danger}
						onClick={() => window.confirm("Remove your signature? Certificates, invoices and receipts will show a blank line to sign by hand.") &&
							start(async () => setResult(await saveSignature("")))}>
						Remove
					</button>
				)}
			</div>
			{error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
			<Notice result={result} />
		</div>
	);
}
