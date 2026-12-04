// Types for the records the blog reads. They mirror the published lexicons
// (site.standard.* and pub.leaflet.*) but only as far as the renderer needs.
// Records come from the network, so treat every optional field as untrusted.

export type BlobRef = {
	$type: "blob";
	ref: { $link: string };
	mimeType: string;
	size: number;
};

export type StrongRef = { uri: string; cid: string };

// site.standard.publication
export type Publication = {
	$type: "site.standard.publication";
	url: string;
	name: string;
	description?: string;
	icon?: BlobRef;
	preferences?: { showInDiscover?: boolean; [key: string]: unknown };
};

// site.standard.document
export type StandardDocument = {
	$type: "site.standard.document";
	site: string;
	path?: string;
	title: string;
	description?: string;
	coverImage?: BlobRef;
	content?: { $type: string; [key: string]: unknown };
	textContent?: string;
	bskyPostRef?: StrongRef;
	tags?: string[];
	publishedAt: string;
	updatedAt?: string;
};

// pub.leaflet.richtext.facet
export type FacetFeature =
	| { $type: "pub.leaflet.richtext.facet#link"; uri: string }
	| { $type: "pub.leaflet.richtext.facet#didMention"; did: string }
	| { $type: "pub.leaflet.richtext.facet#atMention"; atURI: string; href?: string }
	| { $type: "pub.leaflet.richtext.facet#code" }
	| { $type: "pub.leaflet.richtext.facet#highlight" }
	| { $type: "pub.leaflet.richtext.facet#underline" }
	| { $type: "pub.leaflet.richtext.facet#strikethrough" }
	| { $type: "pub.leaflet.richtext.facet#id"; id?: string }
	| { $type: "pub.leaflet.richtext.facet#bold" }
	| { $type: "pub.leaflet.richtext.facet#italic" }
	| { $type: "pub.leaflet.richtext.facet#footnote"; footnoteId: string; contentPlaintext: string };

export type Facet = {
	index: { byteStart: number; byteEnd: number };
	features: FacetFeature[];
};

type AspectRatio = { width: number; height: number };

// pub.leaflet.blocks.*
export type TextBlock = {
	$type: "pub.leaflet.blocks.text";
	plaintext: string;
	facets?: Facet[];
	textSize?: "default" | "small" | "large";
};
export type HeaderBlock = { $type: "pub.leaflet.blocks.header"; plaintext: string; level?: number; facets?: Facet[] };
export type BlockquoteBlock = { $type: "pub.leaflet.blocks.blockquote"; plaintext: string; facets?: Facet[] };
export type CodeBlock = { $type: "pub.leaflet.blocks.code"; plaintext: string; language?: string };
export type MathBlock = { $type: "pub.leaflet.blocks.math"; tex: string };
export type HorizontalRuleBlock = { $type: "pub.leaflet.blocks.horizontalRule" };
export type ImageBlock = {
	$type: "pub.leaflet.blocks.image";
	image: BlobRef;
	alt?: string;
	aspectRatio: AspectRatio;
	fullBleed?: boolean;
	width?: number;
};
export type ImageGalleryBlock = {
	$type: "pub.leaflet.blocks.imageGallery";
	images: { image: BlobRef; alt?: string; aspectRatio: AspectRatio }[];
};
export type ListItem = {
	content: TextBlock | HeaderBlock | ImageBlock;
	checked?: boolean;
	children?: ListItem[];
	orderedListChildren?: OrderedListBlock;
	unorderedListChildren?: UnorderedListBlock;
};
export type UnorderedListBlock = { $type: "pub.leaflet.blocks.unorderedList"; children: ListItem[] };
export type OrderedListBlock = { $type: "pub.leaflet.blocks.orderedList"; children: ListItem[]; startIndex?: number };
export type WebsiteBlock = { $type: "pub.leaflet.blocks.website"; src: string; title?: string; previewImage?: BlobRef };
export type BskyPostBlock = { $type: "pub.leaflet.blocks.bskyPost"; postRef: StrongRef };
export type IframeBlock = { $type: "pub.leaflet.blocks.iframe"; url?: string; html?: string; height?: number; aspectRatio?: AspectRatio };
export type HtmlBlock = { $type: "pub.leaflet.blocks.html"; html: string; height?: number; aspectRatio?: AspectRatio };
export type ButtonBlock = { $type: "pub.leaflet.blocks.button"; text: string; url: string };
export type PageLinkBlock = { $type: "pub.leaflet.blocks.page"; id: string };
export type EmbeddedCanvasBlock = { $type: "pub.leaflet.blocks.embeddedCanvas"; id: string; alt?: string };
export type StandardSitePostBlock = { $type: "pub.leaflet.blocks.standardSitePost"; uri: string };
export type StandardSitePublicationBlock = { $type: "pub.leaflet.blocks.standardSitePublication"; uri: string };
export type DrawingBlock = {
	$type: "pub.leaflet.blocks.drawing";
	viewBox: { x: number; y: number; width: number; height: number };
	strokes: { points: number[]; color: string; size: number; simulatePressure?: boolean }[];
	fills?: { points: number[]; color: string }[];
};

export type KnownBlock =
	| TextBlock
	| HeaderBlock
	| BlockquoteBlock
	| CodeBlock
	| MathBlock
	| HorizontalRuleBlock
	| ImageBlock
	| ImageGalleryBlock
	| UnorderedListBlock
	| OrderedListBlock
	| WebsiteBlock
	| BskyPostBlock
	| IframeBlock
	| HtmlBlock
	| ButtonBlock
	| PageLinkBlock
	| EmbeddedCanvasBlock
	| StandardSitePostBlock
	| StandardSitePublicationBlock
	| DrawingBlock;

/** Blocks we don't render (polls, sign-up forms, …) still arrive with a $type. */
export type Block = KnownBlock | { $type: string };

// pub.leaflet.pages.*
export type LinearDocumentPage = {
	$type: "pub.leaflet.pages.linearDocument";
	id?: string;
	blocks: { block: Block; alignment?: string }[];
};
export type CanvasPage = {
	$type: "pub.leaflet.pages.canvas";
	id?: string;
	blocks: { block: Block | LinearDocumentPage; x: number; y: number; width: number; height?: number; alignment?: string }[];
	width?: number;
	height?: number;
};
export type Page = LinearDocumentPage | CanvasPage;

// pub.leaflet.content
export type LeafletContent = {
	$type: "pub.leaflet.content";
	pages: Page[];
	blobPages?: BlobRef;
};
