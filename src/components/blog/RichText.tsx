import type { ReactNode } from "react";
import type { Facet, FacetFeature } from "@/lib/blog/types";
import { safeHref } from "./links";

const encoder = new TextEncoder();
const decoder = new TextDecoder();

const FOOTNOTE = "pub.leaflet.richtext.facet#footnote";

type Segment = {
	text: string;
	features: FacetFeature[];
	/** Set on the last segment a footnote covers, which is where its marker goes. */
	footnoteEnd?: FacetFeature;
};

/**
 * Splits text at every facet boundary. Facet offsets count UTF-8 bytes, not
 * JS string indices, so the slicing happens on the encoded bytes.
 */
function segment(plaintext: string, facets: Facet[] = []): Segment[] {
	const bytes = encoder.encode(plaintext);
	const valid = facets.filter(
		(f) =>
			f?.index &&
			Array.isArray(f.features) &&
			f.index.byteStart >= 0 &&
			f.index.byteEnd <= bytes.length &&
			f.index.byteStart < f.index.byteEnd,
	);
	const cuts = new Set([0, bytes.length]);
	for (const f of valid) {
		cuts.add(f.index.byteStart);
		cuts.add(f.index.byteEnd);
	}
	const sorted = [...cuts].sort((a, b) => a - b);

	// Sweep left to right, keeping only the facets open at each segment, so the
	// cost grows with nesting depth rather than with every facet in the text.
	const byStart = [...valid].sort((a, b) => a.index.byteStart - b.index.byteStart);
	let next = 0;
	let open: Facet[] = [];
	const segments: Segment[] = [];
	for (let i = 0; i < sorted.length - 1; i++) {
		const start = sorted[i];
		const end = sorted[i + 1];
		open = open.filter((f) => f.index.byteEnd > start);
		while (next < byStart.length && byStart[next].index.byteStart <= start) open.push(byStart[next++]);
		segments.push({ text: decoder.decode(bytes.slice(start, end)), features: open.flatMap((f) => f.features) });
	}

	// Other facets inside a footnote's range split it into several segments.
	// Segments share the feature objects, so the footnote ends where the next
	// segment stops carrying the same object.
	segments.forEach((seg, i) => {
		const footnote = seg.features.find((f) => f.$type === FOOTNOTE);
		if (footnote && !segments[i + 1]?.features.includes(footnote)) seg.footnoteEnd = footnote;
	});
	return segments;
}

function has(features: FacetFeature[], type: string) {
	return features.some((f) => f.$type === `pub.leaflet.richtext.facet#${type}`);
}

function linkTarget(features: FacetFeature[]): string | undefined {
	for (const f of features) {
		switch (f.$type) {
			case "pub.leaflet.richtext.facet#link":
				return safeHref(f.uri);
			case "pub.leaflet.richtext.facet#didMention":
				return `https://bsky.app/profile/${f.did}`;
			case "pub.leaflet.richtext.facet#atMention":
				return safeHref(f.href ?? f.atURI);
		}
	}
	return undefined;
}

function styled({ text, features, footnoteEnd: footnote }: Segment, key: number): ReactNode {
	let node: ReactNode = text;
	if (has(features, "code")) {
		node = <code className="rounded-sm bg-stone-800 px-1.5 py-0.5 font-mono text-[0.875em] text-stone-100">{node}</code>;
	}
	if (has(features, "bold")) node = <strong className="font-semibold text-stone-50">{node}</strong>;
	if (has(features, "italic")) node = <em>{node}</em>;
	if (has(features, "underline")) node = <u className="underline-offset-4">{node}</u>;
	if (has(features, "strikethrough")) node = <s>{node}</s>;
	if (has(features, "highlight")) node = <mark className="rounded-xs bg-indigo-500/30 px-0.5 text-inherit">{node}</mark>;

	const id = features.find((f) => f.$type === "pub.leaflet.richtext.facet#id");
	if (id && "id" in id && id.id) node = <span id={id.id}>{node}</span>;

	if (footnote && "contentPlaintext" in footnote) {
		node = (
			<>
				{node}
				<sup className="ml-0.5 cursor-help text-indigo-300" title={footnote.contentPlaintext}>
					†
				</sup>
			</>
		);
	}
	return <span key={key}>{node}</span>;
}

/** Leaflet rich text: plaintext plus byte-range facets for marks and links. */
export function RichText({ plaintext, facets }: { plaintext: string; facets?: Facet[] }) {
	const segments = segment(plaintext, facets);

	// Group neighbouring segments that share a link, so a link with bold text
	// in the middle still renders as one anchor.
	const groups: { href?: string; segments: Segment[] }[] = [];
	for (const seg of segments) {
		const href = linkTarget(seg.features);
		const last = groups.at(-1);
		if (last && last.href === href) last.segments.push(seg);
		else groups.push({ href, segments: [seg] });
	}

	return (
		<>
			{groups.map((group, i) => {
				const children = group.segments.map((seg, j) => styled(seg, j));
				if (!group.href) return <span key={i}>{children}</span>;
				const external = /^https?:/.test(group.href);
				return (
					<a
						key={i}
						href={group.href}
						className="text-indigo-300 underline decoration-indigo-300/40 underline-offset-4 transition-colors hover:text-indigo-200 hover:decoration-indigo-200"
						{...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
					>
						{children}
					</a>
				);
			})}
		</>
	);
}
