import { getStroke } from "perfect-freehand";
import type { DrawingBlock as Drawing } from "@/lib/blog/types";

// Leaflet authors drawings on a light page, and strokes may use any hex
// color (often near-black). Drawings sit on a paper-colored card so they keep
// the contrast they were drawn with; theme colors map to that card's palette.
const THEME_COLORS: Record<string, string> = {
	primary: "#1c1917",
	accent: "#4f46e5",
	tertiary: "#78716c",
};

function color(value: string): string {
	if (value in THEME_COLORS) return THEME_COLORS[value];
	return /^#[0-9a-fA-F]{3,8}$/.test(value) ? value : THEME_COLORS.primary;
}

function triples(points: number[]): [number, number, number][] {
	const out: [number, number, number][] = [];
	for (let i = 0; i + 2 < points.length; i += 3) out.push([points[i], points[i + 1], points[i + 2] / 1000]);
	return out;
}

const average = (a: number, b: number) => (a + b) / 2;

/** perfect-freehand's outline → a smooth closed SVG path. */
function outlineToPath(outline: number[][]): string {
	if (outline.length < 4) return "";
	const [a, b, c] = outline;
	let d = `M${a[0].toFixed(2)},${a[1].toFixed(2)} Q${b[0].toFixed(2)},${b[1].toFixed(2)} ${average(b[0], c[0]).toFixed(2)},${average(b[1], c[1]).toFixed(2)} T`;
	for (let i = 2; i < outline.length - 1; i++) {
		const p = outline[i];
		const q = outline[i + 1];
		d += `${average(p[0], q[0]).toFixed(2)},${average(p[1], q[1]).toFixed(2)} `;
	}
	return `${d}Z`;
}

function fillToPath(points: number[]): string {
	if (points.length < 6) return "";
	let d = `M${points[0]},${points[1]}`;
	for (let i = 2; i + 1 < points.length; i += 2) d += ` L${points[i]},${points[i + 1]}`;
	return `${d} Z`;
}

/** Leaflet freehand ink, rendered as static SVG on the server. */
export function DrawingBlock({ block }: { block: Drawing }) {
	const { x, y, width, height } = block.viewBox ?? {};
	if (!(width > 0 && height > 0)) return null;

	return (
		<figure className="my-8 overflow-hidden rounded-lg bg-stone-100 shadow-[0_1px_0_rgba(255,255,255,0.06),0_12px_32px_-12px_rgba(0,0,0,0.8)]">
			<svg viewBox={`${x} ${y} ${width} ${height}`} className="block h-auto w-full" role="img" aria-label="Drawing">
				{block.fills?.map((fill, i) => (
					<path key={`f${i}`} d={fillToPath(fill.points)} fill={color(fill.color)} fillRule="nonzero" />
				))}
				{block.strokes?.map((stroke, i) => (
					<path
						key={`s${i}`}
						d={outlineToPath(
							getStroke(triples(stroke.points), {
								size: stroke.size,
								simulatePressure: stroke.simulatePressure ?? false,
								last: true,
							}),
						)}
						fill={color(stroke.color)}
					/>
				))}
			</svg>
		</figure>
	);
}
