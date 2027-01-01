import katex from "katex";
import type { ComponentType, CSSProperties, ReactNode } from "react";
import { BLOG_TIMEOUT_MS, getLeafletPages, mediaUrl as blogMediaUrl } from "@/lib/blog/data";
import type {
	Block,
	BlobRef,
	CanvasPage,
	ImageBlock,
	KnownBlock,
	LeafletContent as Content,
	LinearDocumentPage,
	ListItem,
	OrderedListBlock,
	Page,
	UnorderedListBlock,
} from "@/lib/blog/types";
import { BskyPostBlock } from "./BskyPostBlock";
import { CodeBlock as ServerCodeBlock } from "./CodeBlock";
import { DrawingBlock } from "./DrawingBlock";
import { LinkCard } from "./LinkCard";
import { safeHref } from "./links";
import { RichText } from "./RichText";
import { StandardSiteCard } from "./StandardSiteCard";

type Renderers = {
	/** Turns a blob CID into an image URL. */
	mediaUrl?: (cid: string) => string;
	CodeBlock?: ComponentType<{ code: string; language?: string }>;
	/** The time limit for reading embeds: the one of the page around them. */
	signal?: AbortSignal;
};

/** `open` holds the ids of the pages being rendered around this point. */
type Ctx = Required<Renderers> & { pages: Page[]; open: string[] };

const ALIGNMENT: Record<string, string> = {
	textAlignLeft: "text-left",
	textAlignCenter: "text-center",
	textAlignRight: "text-right",
	textAlignJustify: "text-justify",
};

function alignmentClass(alignment: string | undefined): string {
	const token = alignment?.split("#").at(-1);
	return (token && ALIGNMENT[token]) ?? "";
}

function isEmptyText(block: Block): boolean {
	return block.$type === "pub.leaflet.blocks.text" && !("plaintext" in block && block.plaintext?.trim());
}

/** Renders a Leaflet document (pub.leaflet.content) from a standard.site record. */
export async function LeafletContent({ content, signal }: { content: Content; signal: AbortSignal }) {
	return <LeafletPages pages={await getLeafletPages(content, { signal })} signal={signal} />;
}

/**
 * Renders a document's pages. The editor's preview calls this in the browser
 * and swaps the renderers: its images may not be uploaded yet, and only the
 * server can render the async CodeBlock.
 */
export function LeafletPages({
	pages,
	mediaUrl = blogMediaUrl,
	CodeBlock = ServerCodeBlock,
	signal = AbortSignal.timeout(BLOG_TIMEOUT_MS),
}: { pages: Page[] } & Renderers) {
	if (pages.length === 0) return null;
	const ctx: Ctx = { pages, mediaUrl, CodeBlock, signal, open: [] };

	// Canvases embedded inline aren't separate pages to the reader.
	const embedded = new Set<string>();
	for (const page of pages) {
		for (const { block } of page.blocks ?? []) {
			if (block.$type === "pub.leaflet.blocks.embeddedCanvas" && "id" in block) embedded.add(block.id);
		}
	}
	const [main, ...rest] = pages;
	const subpages = rest.filter((p) => !p.id || !embedded.has(p.id));

	return (
		<>
			<div id={main.id ? `page-${main.id}` : undefined} className="scroll-mt-24">
				<PageView page={main} ctx={ctx} />
			</div>
			{subpages.map((page, i) => (
				<section key={page.id ?? i} id={page.id ? `page-${page.id}` : undefined} className="mt-16 scroll-mt-24 border-t border-stone-800 pt-10">
					<PageView page={page} ctx={ctx} />
				</section>
			))}
		</>
	);
}

function PageView({ page, ctx: outer }: { page: Page; ctx: Ctx }) {
	const ctx = page.id ? { ...outer, open: [...outer.open, page.id] } : outer;
	if (page.$type === "pub.leaflet.pages.canvas") return <CanvasView page={page} ctx={ctx} />;
	return <LinearView page={page} ctx={ctx} />;
}

function LinearView({ page, ctx }: { page: LinearDocumentPage; ctx: Ctx }) {
	const blocks = [...(page.blocks ?? [])];
	while (blocks.length > 0 && isEmptyText(blocks[blocks.length - 1].block)) blocks.pop();
	return (
		<>
			{blocks.map((entry, i) => (
				<BlockView key={i} block={entry.block} alignment={entry.alignment} ctx={ctx} />
			))}
		</>
	);
}

/**
 * Canvases are freeform boards in Leaflet. Here they read top-to-bottom,
 * left-to-right, which keeps them legible at any width.
 */
function CanvasView({ page, ctx }: { page: CanvasPage; ctx: Ctx }) {
	const blocks = [...(page.blocks ?? [])].sort((a, b) => a.y - b.y || a.x - b.x);
	return (
		<>
			{blocks.map((entry, i) =>
				entry.block.$type === "pub.leaflet.pages.linearDocument" ? (
					<LinearView key={i} page={entry.block as LinearDocumentPage} ctx={ctx} />
				) : (
					<BlockView key={i} block={entry.block as Block} alignment={entry.alignment} ctx={ctx} />
				),
			)}
		</>
	);
}

function BlockView({ block, alignment, ctx }: { block: Block; alignment?: string; ctx: Ctx }) {
	const align = alignmentClass(alignment);
	const b = block as KnownBlock;

	switch (b.$type) {
		case "pub.leaflet.blocks.text": {
			if (!b.plaintext?.trim()) return <div aria-hidden className="h-3" />;
			const size = b.textSize === "small" ? "text-base" : b.textSize === "large" ? "text-xl" : "";
			return (
				<p className={`my-4 whitespace-pre-wrap ${size} ${align}`}>
					<RichText plaintext={b.plaintext} facets={b.facets} />
				</p>
			);
		}

		case "pub.leaflet.blocks.header":
			return <Heading level={b.level} className={align}><RichText plaintext={b.plaintext} facets={b.facets} /></Heading>;

		case "pub.leaflet.blocks.blockquote":
			return (
				<blockquote className={`my-6 whitespace-pre-wrap border-l-2 border-indigo-400/70 pl-5 text-stone-300 ${align}`}>
					<RichText plaintext={b.plaintext} facets={b.facets} />
				</blockquote>
			);

		case "pub.leaflet.blocks.code":
			return <ctx.CodeBlock code={b.plaintext ?? ""} language={b.language} />;

		case "pub.leaflet.blocks.math":
			return (
				<div
					className="my-6 overflow-x-auto py-1 text-stone-100"
					// KaTeX escapes the TeX it renders, and trust/HTML extensions are off.
					dangerouslySetInnerHTML={{ __html: katex.renderToString(b.tex ?? "", { displayMode: true, throwOnError: false }) }}
				/>
			);

		case "pub.leaflet.blocks.horizontalRule":
			return <hr className="my-10 border-stone-800" />;

		case "pub.leaflet.blocks.image":
			return <ImageFigure block={b} ctx={ctx} />;

		case "pub.leaflet.blocks.imageGallery":
			return (
				<div className={`my-8 grid gap-2 ${b.images?.length === 3 || b.images?.length > 4 ? "grid-cols-2 sm:grid-cols-3" : "grid-cols-2"}`}>
					{b.images?.map((img, i) => (
						<BlobImage key={i} blob={img.image} alt={img.alt} aspectRatio={img.aspectRatio} ctx={ctx} className="h-full w-full rounded-md object-cover" />
					))}
				</div>
			);

		case "pub.leaflet.blocks.unorderedList":
			return <List list={b} ordered={false} ctx={ctx} />;

		case "pub.leaflet.blocks.orderedList":
			return <List list={b} ordered ctx={ctx} />;

		case "pub.leaflet.blocks.website":
			return <WebsiteCard src={b.src} title={b.title} previewImage={b.previewImage} ctx={ctx} />;

		case "pub.leaflet.blocks.bskyPost":
			return b.postRef?.uri ? <BskyPostBlock uri={b.postRef.uri} signal={ctx.signal} /> : null;

		case "pub.leaflet.blocks.iframe": {
			if (b.html) return <HtmlFrame html={b.html} height={b.height} aspectRatio={b.aspectRatio} />;
			const src = safeHref(b.url);
			if (!src?.startsWith("https:")) return null;
			return (
				<iframe
					src={src}
					title="Embedded page"
					loading="lazy"
					allowFullScreen
					sandbox="allow-scripts allow-same-origin allow-popups allow-presentation allow-forms"
					className="my-8 w-full rounded-lg border border-stone-800 bg-stone-900"
					style={frameSize(b.height, b.aspectRatio)}
				/>
			);
		}

		case "pub.leaflet.blocks.html":
			return <HtmlFrame html={b.html} height={b.height} aspectRatio={b.aspectRatio} />;

		case "pub.leaflet.blocks.button": {
			const href = safeHref(b.url);
			if (!href) return null;
			return (
				<p className={`my-6 ${align}`}>
					<a
						href={href}
						target="_blank"
						rel="noopener noreferrer"
						className="inline-block rounded-full bg-indigo-600 px-5 py-2 font-medium text-white transition-colors hover:bg-indigo-500"
					>
						{b.text}
					</a>
				</p>
			);
		}

		case "pub.leaflet.blocks.page": {
			const target = ctx.pages.find((p) => p.id === b.id);
			if (!target) return null;
			return (
				<a
					href={`#page-${b.id}`}
					className="my-6 flex items-center justify-between rounded-lg border border-stone-800 px-5 py-4 transition-colors hover:border-indigo-500/50 hover:bg-stone-900"
				>
					<span className="font-medium text-stone-100">{pageTitle(target)}</span>
					<span aria-hidden className="text-indigo-300">↓</span>
				</a>
			);
		}

		case "pub.leaflet.blocks.embeddedCanvas": {
			const canvas = ctx.pages.find((p) => p.id === b.id);
			// A canvas that embeds itself, directly or through others, would render forever.
			if (!canvas || ctx.open.includes(b.id)) return null;
			return (
				<div
					id={`page-${b.id}`}
					role="group"
					aria-label={b.alt}
					className="my-8 scroll-mt-24 rounded-lg border border-dashed border-stone-700 px-5 py-2"
				>
					<PageView page={canvas} ctx={ctx} />
				</div>
			);
		}

		case "pub.leaflet.blocks.drawing":
			return <DrawingBlock block={b} />;

		case "pub.leaflet.blocks.standardSitePost":
		case "pub.leaflet.blocks.standardSitePublication":
			return b.uri ? <StandardSiteCard uri={b.uri} signal={ctx.signal} /> : null;

		default:
			// Polls, sign-up forms, post lists and similar only work inside Leaflet.
			return null;
	}
}

function Heading({ level = 1, className, children }: { level?: number; className?: string; children: ReactNode }) {
	// The post title is the page's h1, so content headings start at h2.
	const styles = [
		"mt-14 mb-4 text-3xl font-bold",
		"mt-12 mb-3 text-2xl font-bold",
		"mt-10 mb-3 text-xl font-semibold",
		"mt-8 mb-2 text-lg font-semibold",
	];
	const index = Math.min(Math.max(level, 1), 4) - 1;
	const Tag = (["h2", "h3", "h4", "h5"] as const)[index];
	return (
		<Tag className={`scroll-mt-24 text-balance text-stone-50 [font-family:var(--font-space-grotesk)] ${styles[index]} ${className ?? ""}`}>
			{children}
		</Tag>
	);
}

function pageTitle(page: Page): string {
	for (const { block } of page.blocks ?? []) {
		if ("plaintext" in block && typeof block.plaintext === "string" && block.plaintext.trim()) {
			return block.plaintext.trim().split("\n")[0];
		}
	}
	return "Open page";
}

function BlobImage({
	blob,
	alt,
	aspectRatio,
	ctx,
	className,
	style,
}: {
	blob: BlobRef | undefined;
	alt?: string;
	aspectRatio?: { width: number; height: number };
	ctx: Ctx;
	className?: string;
	style?: CSSProperties;
}) {
	const cid = blob?.ref?.$link;
	if (!cid) return null;
	const ratio = aspectRatio && aspectRatio.width > 0 && aspectRatio.height > 0 ? aspectRatio : undefined;
	return (
		// eslint-disable-next-line @next/next/no-img-element -- blobs come from the PDS through /blog/media; dimensions come from the record
		<img
			src={ctx.mediaUrl(cid)}
			alt={alt ?? ""}
			loading="lazy"
			decoding="async"
			width={ratio?.width}
			height={ratio?.height}
			className={className}
			style={{ aspectRatio: ratio ? `${ratio.width} / ${ratio.height}` : undefined, ...style }}
		/>
	);
}

function ImageFigure({ block, ctx }: { block: ImageBlock; ctx: Ctx }) {
	return (
		<figure className={`my-8 ${block.fullBleed ? "md:-mx-24" : ""}`}>
			<BlobImage
				blob={block.image}
				alt={block.alt}
				aspectRatio={block.aspectRatio}
				ctx={ctx}
				className="mx-auto h-auto w-full rounded-lg"
				style={block.width && !block.fullBleed ? { maxWidth: `${block.width}px` } : undefined}
			/>
		</figure>
	);
}

function List({ list, ordered, ctx }: { list: UnorderedListBlock | OrderedListBlock; ordered: boolean; ctx: Ctx }) {
	const items = list.children ?? [];
	const className = `my-4 space-y-1.5 pl-6 marker:text-stone-500 ${ordered ? "list-decimal" : "list-disc"}`;
	const children = items.map((item, i) => <ListEntry key={i} item={item} ordered={ordered} ctx={ctx} />);
	if (ordered) {
		return (
			<ol start={"startIndex" in list ? list.startIndex : undefined} className={className}>
				{children}
			</ol>
		);
	}
	return <ul className={className}>{children}</ul>;
}

function ListEntry({ item, ordered, ctx }: { item: ListItem; ordered: boolean; ctx: Ctx }) {
	const content = item.content;
	const checkbox =
		typeof item.checked === "boolean" ? (
			<input type="checkbox" checked={item.checked} readOnly disabled className="mr-2 translate-y-px accent-indigo-500" />
		) : null;

	const Nested = ordered ? "ol" : "ul";
	let body: ReactNode = null;
	if (content?.$type === "pub.leaflet.blocks.text" || content?.$type === "pub.leaflet.blocks.header") {
		const text = <RichText plaintext={content.plaintext ?? ""} facets={content.facets} />;
		body = content.$type === "pub.leaflet.blocks.header" ? <strong className="font-semibold text-stone-50">{text}</strong> : text;
	} else if (content?.$type === "pub.leaflet.blocks.image") {
		body = <ImageFigure block={content} ctx={ctx} />;
	}

	return (
		<li className={`whitespace-pre-wrap pl-1 ${checkbox ? "list-none -ml-6" : ""}`}>
			{checkbox}
			{body}
			{item.children && item.children.length > 0 && (
				// `children` nest as the same kind of list as the parent.
				<Nested className={`mt-1.5 space-y-1.5 pl-6 ${ordered ? "list-decimal" : "list-disc"}`}>
					{item.children.map((child, i) => (
						<ListEntry key={i} item={child} ordered={ordered} ctx={ctx} />
					))}
				</Nested>
			)}
			{item.orderedListChildren && <List list={item.orderedListChildren} ordered ctx={ctx} />}
			{item.unorderedListChildren && <List list={item.unorderedListChildren} ordered={false} ctx={ctx} />}
		</li>
	);
}

function WebsiteCard({ src, title, previewImage, ctx }: { src: string; title?: string; previewImage?: BlobRef; ctx: Ctx }) {
	const href = safeHref(src);
	if (!href) return null;
	return (
		<LinkCard
			href={href}
			title={title}
			image={previewImage && <BlobImage blob={previewImage} ctx={ctx} className="hidden w-40 shrink-0 object-cover sm:block" />}
		/>
	);
}

function frameSize(height: number | undefined, aspectRatio: { width: number; height: number } | undefined): CSSProperties {
	if (aspectRatio && aspectRatio.width > 0 && aspectRatio.height > 0) {
		return { aspectRatio: `${aspectRatio.width} / ${aspectRatio.height}` };
	}
	return { height: `${height ?? 360}px` };
}

function HtmlFrame({ html, height, aspectRatio }: { html: string; height?: number; aspectRatio?: { width: number; height: number } }) {
	// Opaque-origin sandbox: scripts run, but can't touch this site's cookies or DOM.
	return (
		<iframe
			srcDoc={html}
			title="Embedded HTML"
			loading="lazy"
			sandbox="allow-scripts allow-popups"
			className="my-8 w-full rounded-lg border border-stone-800 bg-white"
			style={frameSize(height, aspectRatio)}
		/>
	);
}
