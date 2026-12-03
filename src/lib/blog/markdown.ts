// Markdown ⇄ Leaflet blocks for the blog editor.
//
// The editor writes markdown and publishes it as a single
// pub.leaflet.pages.linearDocument, so posts render with the same renderer as
// posts written in Leaflet. Only what a markdown textarea can express is
// produced: headings, paragraphs, blockquotes, code, lists, rules and images.
//
// This module is pure (no React, no Next, no network) so it runs in the
// browser, in server actions, and under `node --test`.

import type { List, ListItem as MdListItem, Nodes, Paragraph, PhrasingContent, Root, RootContent } from "mdast";
import { fromMarkdown } from "mdast-util-from-markdown";
import { gfmFromMarkdown, gfmToMarkdown } from "mdast-util-gfm";
import { toMarkdown } from "mdast-util-to-markdown";
import { gfm } from "micromark-extension-gfm";
import type {
	Block,
	BlockquoteBlock,
	CodeBlock,
	Facet,
	FacetFeature,
	HeaderBlock,
	HorizontalRuleBlock,
	ImageBlock,
	ListItem,
	OrderedListBlock,
	TextBlock,
	UnorderedListBlock,
} from "./types";

/** The blocks the editor writes. */
export type EditorBlock =
	| TextBlock
	| HeaderBlock
	| BlockquoteBlock
	| CodeBlock
	| HorizontalRuleBlock
	| ImageBlock
	| UnorderedListBlock
	| OrderedListBlock;

/** What an image URL in the markdown stands for. */
export type ResolvedImage = Pick<ImageBlock, "image" | "aspectRatio" | "width">;

export type ImageResolver = (url: string) => ResolvedImage | undefined;

type RichText = { plaintext: string; facets?: Facet[] };

type Context = { definitions: Map<string, string>; resolveImage: ImageResolver };

const FACET = "pub.leaflet.richtext.facet";

const encoder = new TextEncoder();
const decoder = new TextDecoder();

/** Facet offsets count UTF-8 bytes, not UTF-16 code units. */
function byteLength(text: string): number {
	return encoder.encode(text).length;
}

function parse(markdown: string): Root {
	return fromMarkdown(markdown, { extensions: [gfm()], mdastExtensions: [gfmFromMarkdown()] });
}

function* walk(node: Nodes): Generator<Nodes> {
	yield node;
	if ("children" in node) for (const child of node.children) yield* walk(child);
}

function definitions(root: Root): Map<string, string> {
	const map = new Map<string, string>();
	for (const node of walk(root)) {
		if (node.type === "definition" && !map.has(node.identifier)) map.set(node.identifier, node.url);
	}
	return map;
}

function fail(node: Nodes, message: string): never {
	const line = node.position?.start.line;
	throw new Error(line ? `Line ${line}: ${message}` : message);
}

// ── Markdown → blocks ──────────────────────────────────────────────────────

/**
 * Converts markdown to Leaflet blocks. Images must resolve to an uploaded (or,
 * for previews, stand-in) blob; anything else throws with the line number.
 */
export function markdownToBlocks(markdown: string, resolveImage: ImageResolver): EditorBlock[] {
	const root = parse(markdown);
	const ctx: Context = { definitions: definitions(root), resolveImage };
	return root.children.flatMap((node) => flow(node, ctx));
}

/** The URLs of every image in the markdown, in order. */
export function imageUrls(markdown: string): string[] {
	const root = parse(markdown);
	const defs = definitions(root);
	const urls: string[] = [];
	for (const node of walk(root)) {
		if (node.type === "image") urls.push(node.url);
		if (node.type === "imageReference" && defs.has(node.identifier)) urls.push(defs.get(node.identifier)!);
	}
	return urls;
}

function flow(node: RootContent, ctx: Context): EditorBlock[] {
	switch (node.type) {
		case "heading":
			return [{ $type: "pub.leaflet.blocks.header", level: node.depth, ...richText(node.children, ctx) }];
		case "paragraph":
			return paragraph(node.children, ctx);
		case "blockquote":
			return quote(node.children.flatMap((child) => flow(child, ctx)));
		case "code":
			return [{ $type: "pub.leaflet.blocks.code", plaintext: node.value, ...(node.lang ? { language: node.lang } : {}) }];
		case "list":
			return [list(node, ctx)];
		case "thematicBreak":
			return [{ $type: "pub.leaflet.blocks.horizontalRule" }];
		case "html":
			// No raw HTML in Leaflet; show what was typed.
			return [{ $type: "pub.leaflet.blocks.text", plaintext: node.value }];
		case "definition":
			return [];
		default:
			return fail(node, `${node.type} isn't supported`);
	}
}

/** Leaflet images are blocks, so an image splits the paragraph around it. */
function paragraph(children: PhrasingContent[], ctx: Context): EditorBlock[] {
	const blocks: EditorBlock[] = [];
	let run: PhrasingContent[] = [];
	const flush = () => {
		const text = trim(richText(run, ctx));
		if (text.plaintext) blocks.push({ $type: "pub.leaflet.blocks.text", ...text });
		run = [];
	};
	for (const child of children) {
		const image = imageBlock(child, ctx);
		if (image) {
			flush();
			blocks.push(image);
		} else {
			run.push(child);
		}
	}
	flush();
	return blocks;
}

function imageBlock(node: PhrasingContent, ctx: Context): ImageBlock | undefined {
	let url: string | undefined;
	if (node.type === "image") url = node.url;
	else if (node.type === "imageReference") url = ctx.definitions.get(node.identifier);
	else return undefined;

	const resolved = url === undefined ? undefined : ctx.resolveImage(url);
	if (!resolved) return fail(node, `${url ?? "This image"} isn't attached. Paste, drop or draw images instead of linking them.`);
	return { $type: "pub.leaflet.blocks.image", ...resolved, ...(node.alt ? { alt: node.alt } : {}) };
}

/**
 * A Leaflet blockquote is one run of rich text, so the paragraphs (and
 * headings, and nested quotes) of a markdown quote merge into one. Code,
 * lists and images inside a quote pass through as their own blocks.
 */
function quote(blocks: EditorBlock[]): EditorBlock[] {
	const out: EditorBlock[] = [];
	for (const block of blocks) {
		if (
			block.$type !== "pub.leaflet.blocks.text" &&
			block.$type !== "pub.leaflet.blocks.header" &&
			block.$type !== "pub.leaflet.blocks.blockquote"
		) {
			out.push(block);
			continue;
		}
		const last = out.at(-1);
		if (last?.$type === "pub.leaflet.blocks.blockquote") {
			out[out.length - 1] = { $type: "pub.leaflet.blocks.blockquote", ...join(last, block, "\n\n") };
		} else {
			out.push({ $type: "pub.leaflet.blocks.blockquote", ...withFacets(block.plaintext, block.facets) });
		}
	}
	return out;
}

function list(node: List, ctx: Context): UnorderedListBlock | OrderedListBlock {
	const ordered = node.ordered === true;
	const children = node.children.map((item) => listItem(item, ordered, ctx));
	if (!ordered) return { $type: "pub.leaflet.blocks.unorderedList", children };
	const start = node.start ?? 1;
	return { $type: "pub.leaflet.blocks.orderedList", children, ...(start !== 1 ? { startIndex: start } : {}) };
}

function listItem(item: MdListItem, ordered: boolean, ctx: Context): ListItem {
	let content: ListItem["content"] | undefined;
	let nested: Pick<ListItem, "children" | "orderedListChildren" | "unorderedListChildren"> | undefined;

	for (const child of item.children) {
		if (child.type === "list") {
			if (nested) fail(child, "A list item can hold only one nested list");
			const sublist = list(child, ctx);
			// A sublist of the same kind nests as `children`, which has no start
			// number. Other sublists, and numbered ones starting past 1, use their own field.
			const isOrdered = sublist.$type === "pub.leaflet.blocks.orderedList";
			if (isOrdered === ordered && !("startIndex" in sublist)) nested = { children: sublist.children };
			else if (isOrdered) nested = { orderedListChildren: sublist };
			else nested = { unorderedListChildren: sublist };
		} else if (child.type === "paragraph") {
			if (!content) {
				const image = child.children.length === 1 ? imageBlock(child.children[0], ctx) : undefined;
				content = image ?? { $type: "pub.leaflet.blocks.text", ...trim(richText(child.children, ctx)) };
			} else {
				// Leaflet list items hold one block, so later paragraphs join the first.
				if (content.$type === "pub.leaflet.blocks.image") fail(child, "A list item with an image can't have text too");
				content = { $type: "pub.leaflet.blocks.text", ...join(content, trim(richText(child.children, ctx)), "\n\n") };
			}
		} else {
			fail(child, `A ${child.type} can't go inside a list item`);
		}
	}

	return {
		content: content ?? { $type: "pub.leaflet.blocks.text", plaintext: "" },
		...(typeof item.checked === "boolean" ? { checked: item.checked } : {}),
		...nested,
	};
}

function richText(nodes: PhrasingContent[], ctx: Context): RichText {
	let plaintext = "";
	let length = 0; // in bytes
	const facets: Facet[] = [];
	// Marks already applied around the current node. `__a __b__ c__` nests bold
	// in bold; the inner one adds nothing, and markdown can't write it back.
	const open = new Set<string>();

	const append = (text: string) => {
		plaintext += text;
		length += byteLength(text);
	};
	const mark = (feature: FacetFeature, fill: () => void) => {
		const key = markKey(feature);
		if (open.has(key)) return fill();
		const byteStart = length;
		open.add(key);
		fill();
		open.delete(key);
		if (length === byteStart) return;
		// `**a**__b__` reads back as one bold run, so it's stored as one facet.
		const before = facets.find((f) => f.index.byteEnd === byteStart && markKey(f.features[0]) === key);
		if (before) before.index.byteEnd = length;
		else facets.push({ index: { byteStart, byteEnd: length }, features: [feature] });
	};
	const visit = (node: PhrasingContent) => {
		switch (node.type) {
			case "text":
				// A soft line break inside a paragraph reads as a space.
				return append(node.value.replace(/\n/g, " "));
			case "break":
				return append("\n");
			case "html":
				return append(node.value);
			case "inlineCode":
				return mark({ $type: `${FACET}#code` }, () => append(node.value));
			case "strong":
				return mark({ $type: `${FACET}#bold` }, () => node.children.forEach(visit));
			case "emphasis":
				return mark({ $type: `${FACET}#italic` }, () => node.children.forEach(visit));
			case "delete":
				return mark({ $type: `${FACET}#strikethrough` }, () => node.children.forEach(visit));
			case "link":
				return mark({ $type: `${FACET}#link`, uri: node.url }, () => node.children.forEach(visit));
			case "linkReference": {
				const uri = ctx.definitions.get(node.identifier);
				if (!uri) return node.children.forEach(visit);
				return mark({ $type: `${FACET}#link`, uri }, () => node.children.forEach(visit));
			}
			case "image":
			case "imageReference":
				return fail(node, "Images need to be on their own line here");
			default:
				return fail(node, `${node.type} isn't supported`);
		}
	};

	nodes.forEach(visit);
	// One canonical order (by start, outer first, then by type), so `***a***`
	// and `**_a_**` give the same record.
	facets.sort(
		(a, b) =>
			a.index.byteStart - b.index.byteStart ||
			b.index.byteEnd - a.index.byteEnd ||
			a.features[0].$type.localeCompare(b.features[0].$type),
	);
	return withFacets(plaintext, facets);
}

function withFacets(plaintext: string, facets: Facet[] | undefined): RichText {
	return facets && facets.length > 0 ? { plaintext, facets } : { plaintext };
}

/** Bytes [start, end) of rich text, with facets clipped to the range. */
function slice(text: RichText, start: number, end: number): RichText {
	const facets = (text.facets ?? []).flatMap((facet) => {
		const byteStart = Math.max(facet.index.byteStart, start) - start;
		const byteEnd = Math.min(facet.index.byteEnd, end) - start;
		return byteEnd > byteStart ? [{ ...facet, index: { byteStart, byteEnd } }] : [];
	});
	return withFacets(decoder.decode(encoder.encode(text.plaintext).slice(start, end)), facets);
}

function trim(text: RichText): RichText {
	const start = byteLength(text.plaintext) - byteLength(text.plaintext.trimStart());
	const end = byteLength(text.plaintext.trimEnd());
	return end > start ? slice(text, start, end) : { plaintext: "" };
}

function join(a: RichText, b: RichText, separator: string): RichText {
	const offset = byteLength(a.plaintext + separator);
	const shifted = (b.facets ?? []).map((facet) => ({
		...facet,
		index: { byteStart: facet.index.byteStart + offset, byteEnd: facet.index.byteEnd + offset },
	}));
	return withFacets(a.plaintext + separator + b.plaintext, [...(a.facets ?? []), ...shifted]);
}

/** Splits rich text at every occurrence of a separator. */
function split(text: RichText, separator: string): RichText[] {
	const parts: RichText[] = [];
	let start = 0;
	for (const piece of text.plaintext.split(separator)) {
		const length = byteLength(piece);
		parts.push(slice(text, start, start + length));
		start += length + byteLength(separator);
	}
	return parts;
}

// ── Blocks → markdown (for editing a published post) ───────────────────────

type ImageUrl = (block: ImageBlock) => string;

/** Turns blocks written by this editor back into markdown. Throws on blocks it didn't write. */
export function blocksToMarkdown(blocks: Block[], imageUrl: ImageUrl): string {
	const root: Root = { type: "root", children: blocks.flatMap((block) => toMdast(block, imageUrl)) };
	return toMarkdown(root, { extensions: [gfmToMarkdown()], bullet: "-", rule: "-" });
}

/**
 * Whether these blocks survive markdown and back unchanged. Only then can the
 * editor open them without a save dropping something markdown can't hold.
 */
export function roundTripsExactly(blocks: Block[]): boolean {
	const images: ImageBlock[] = [];
	try {
		const markdown = blocksToMarkdown(blocks, (block) => `image:${images.push(block)}`);
		const back = markdownToBlocks(markdown, (url) => {
			const block = url.startsWith("image:") ? images[Number(url.slice("image:".length)) - 1] : undefined;
			return block && { image: block.image, aspectRatio: block.aspectRatio, ...(block.width ? { width: block.width } : {}) };
		});
		// Through JSON so unset optional fields compare equal to missing ones.
		return sameJson(JSON.parse(JSON.stringify(back)), blocks);
	} catch {
		return false;
	}
}

/** Deep equality for JSON values that ignores key order (the PDS returns keys in DAG-CBOR order). */
export function sameJson(a: unknown, b: unknown): boolean {
	if (a === b) return true;
	if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
	if (Array.isArray(a) !== Array.isArray(b)) return false;
	const x = a as Record<string, unknown>;
	const y = b as Record<string, unknown>;
	const keys = Object.keys(x);
	return keys.length === Object.keys(y).length && keys.every((key) => key in y && sameJson(x[key], y[key]));
}

function toMdast(block: Block, imageUrl: ImageUrl): RootContent[] {
	const b = block as EditorBlock;
	switch (b.$type) {
		case "pub.leaflet.blocks.text":
			return b.plaintext ? [{ type: "paragraph", children: phrasing(b) }] : [];
		case "pub.leaflet.blocks.header": {
			const depth = Math.min(Math.max(b.level ?? 1, 1), 6) as 1 | 2 | 3 | 4 | 5 | 6;
			return [{ type: "heading", depth, children: phrasing(b) }];
		}
		case "pub.leaflet.blocks.blockquote":
			return [{ type: "blockquote", children: paragraphs(b) }];
		case "pub.leaflet.blocks.code":
			return [{ type: "code", lang: b.language ?? null, value: b.plaintext }];
		case "pub.leaflet.blocks.horizontalRule":
			return [{ type: "thematicBreak" }];
		case "pub.leaflet.blocks.image":
			return [imageParagraph(b, imageUrl)];
		case "pub.leaflet.blocks.unorderedList":
		case "pub.leaflet.blocks.orderedList":
			return [listToMdast(b, imageUrl)];
		default:
			throw new Error(`The editor can't edit ${block.$type} blocks`);
	}
}

function listToMdast(block: UnorderedListBlock | OrderedListBlock, imageUrl: ImageUrl): List {
	const children = block.children.map((item): MdListItem => {
		const content = item.content.$type === "pub.leaflet.blocks.image" ? [imageParagraph(item.content, imageUrl)] : paragraphs(item.content);
		const sublist = item.children
			? { $type: block.$type, children: item.children }
			: (item.orderedListChildren ?? item.unorderedListChildren);
		return {
			type: "listItem",
			spread: content.length > 1,
			checked: item.checked ?? null,
			children: sublist ? [...content, listToMdast(sublist, imageUrl)] : content,
		};
	});
	return {
		type: "list",
		ordered: block.$type === "pub.leaflet.blocks.orderedList",
		start: block.$type === "pub.leaflet.blocks.orderedList" ? (block.startIndex ?? 1) : null,
		spread: children.some((item) => item.spread),
		children,
	};
}

function imageParagraph(block: ImageBlock, imageUrl: ImageUrl): Paragraph {
	return { type: "paragraph", children: [{ type: "image", url: imageUrl(block), alt: block.alt ?? "" }] };
}

function paragraphs(text: RichText): Paragraph[] {
	return split(text, "\n\n").map((part) => ({ type: "paragraph", children: phrasing(part) }));
}

type Segment = { text: string; features: FacetFeature[] };

/** Cuts text at every facet boundary (the same segmentation RichText renders with). */
function segments({ plaintext, facets = [] }: RichText): Segment[] {
	const bytes = encoder.encode(plaintext);
	const cuts = [...new Set([0, bytes.length, ...facets.flatMap((f) => [f.index.byteStart, f.index.byteEnd])])]
		.filter((cut) => cut >= 0 && cut <= bytes.length)
		.sort((a, b) => a - b);
	return cuts.slice(0, -1).map((start, i) => {
		const end = cuts[i + 1];
		return {
			text: decoder.decode(bytes.slice(start, end)),
			features: facets.filter((f) => f.index.byteStart <= start && f.index.byteEnd >= end).flatMap((f) => f.features),
		};
	});
}

// Marks that wrap text in markdown. On a tie the earlier one goes outside, so
// a link with a bold word in it stays one link. Inline code is a leaf.
const MARKS = ["link", "strikethrough", "bold", "italic"].map((kind) => `${FACET}#${kind}`);

const markKey = (feature: FacetFeature) => ("uri" in feature ? `${feature.$type} ${feature.uri}` : feature.$type);

function marks(seg: Segment): FacetFeature[] {
	return seg.features
		.filter((f) => MARKS.includes(f.$type))
		.sort((a, b) => MARKS.indexOf(a.$type) - MARKS.indexOf(b.$type));
}

function phrasing(text: RichText): PhrasingContent[] {
	return nest(segments(text), []);
}

/**
 * Rebuilds the mark tree from flat facets: at each point, the mark that runs
 * longest becomes the outer node and the rest nest inside it. Facets made from
 * markdown are already well nested, so this gives back the same tree.
 */
function nest(segs: Segment[], applied: string[]): PhrasingContent[] {
	const out: PhrasingContent[] = [];
	let i = 0;
	while (i < segs.length) {
		let best: { feature: FacetFeature; end: number } | undefined;
		for (const feature of marks(segs[i])) {
			const key = markKey(feature);
			if (applied.includes(key)) continue;
			let end = i + 1;
			while (end < segs.length && marks(segs[end]).some((f) => markKey(f) === key)) end++;
			if (!best || end > best.end) best = { feature, end };
		}
		if (!best) {
			out.push(...leaf(segs[i]));
			i++;
			continue;
		}
		const children = nest(segs.slice(i, best.end), [...applied, markKey(best.feature)]);
		out.push(wrap(best.feature, children));
		i = best.end;
	}
	return out;
}

function wrap(feature: FacetFeature, children: PhrasingContent[]): PhrasingContent {
	switch (feature.$type) {
		case "pub.leaflet.richtext.facet#link":
			return { type: "link", url: feature.uri, children };
		case "pub.leaflet.richtext.facet#strikethrough":
			return { type: "delete", children };
		case "pub.leaflet.richtext.facet#bold":
			return { type: "strong", children };
		default:
			return { type: "emphasis", children };
	}
}

function leaf(seg: Segment): PhrasingContent[] {
	if (seg.features.some((f) => f.$type === `${FACET}#code`)) return [{ type: "inlineCode", value: seg.text }];
	return seg.text.split("\n").flatMap((line, i): PhrasingContent[] => {
		const text: PhrasingContent[] = line ? [{ type: "text", value: line }] : [];
		return i === 0 ? text : [{ type: "break" }, ...text];
	});
}

// ── Plaintext ──────────────────────────────────────────────────────────────

/** The post as plain text, for the record's `textContent` (search and previews). */
export function blocksToPlaintext(blocks: EditorBlock[]): string {
	const lines = (items: ListItem[]): string[] =>
		items.flatMap((item) => [
			"plaintext" in item.content ? item.content.plaintext : (item.content.alt ?? ""),
			...lines(item.children ?? item.orderedListChildren?.children ?? item.unorderedListChildren?.children ?? []),
		]);

	return blocks
		.map((block) => {
			switch (block.$type) {
				case "pub.leaflet.blocks.unorderedList":
				case "pub.leaflet.blocks.orderedList":
					return lines(block.children).filter(Boolean).join("\n");
				case "pub.leaflet.blocks.image":
					return block.alt ?? "";
				case "pub.leaflet.blocks.horizontalRule":
					return "";
				default:
					return block.plaintext;
			}
		})
		.filter(Boolean)
		.join("\n\n");
}
