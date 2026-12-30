import type { LeafletContent, StandardDocument } from "./types";

const MAX_LENGTH = 140;

/**
 * A line or two about a post: its description, else its opening text, else ""
 * (a post can be nothing but an image or a formula). Records come from the
 * network, so no field is trusted to have its declared type.
 */
export function postSummary(record: StandardDocument): string {
	return shorten(record.description) || shorten(openingText(record.content)) || shorten(record.textContent);
}

/** The first paragraph with any words in it. Large posts keep their pages in a blob, and any inline ones are out of date. */
function openingText(content: StandardDocument["content"]): unknown {
	if (content?.$type !== "pub.leaflet.content") return undefined;
	const { pages, blobPages } = content as Partial<LeafletContent>;
	const page = blobPages ? undefined : pages?.[0];
	if (page?.$type !== "pub.leaflet.pages.linearDocument" || !Array.isArray(page.blocks)) return undefined;
	for (const item of page.blocks) {
		const block = item?.block;
		if (block?.$type !== "pub.leaflet.blocks.text" || !("plaintext" in block)) continue;
		if (typeof block.plaintext === "string" && block.plaintext.trim()) return block.plaintext;
	}
	return undefined;
}

const characters = new Intl.Segmenter("en", { granularity: "grapheme" });

/** One line of text, cut at a word when it's too long. Counts whole characters, so an emoji is never cut in half. */
function shorten(value: unknown): string {
	if (typeof value !== "string") return "";
	const text = value.replace(/\s+/g, " ").trim();
	if (text.length <= MAX_LENGTH) return text;
	// A character is at least one unit long, but its length has no limit: read no more of them than needed.
	const kept = characters.segment(text)[Symbol.iterator]().take(MAX_LENGTH).toArray();
	const cut = kept.map(({ segment }) => segment).join("");
	if (cut === text) return text;
	const lastSpace = cut.lastIndexOf(" ");
	return `${cut.slice(0, lastSpace > 0 ? lastSpace : cut.length).replace(/[\s.,;:!?-]+$/, "")}…`;
}
