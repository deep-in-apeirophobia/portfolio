import { getBlob, getRecord, isRecordKey, listRecords, parseAtUri, type RecordEnvelope } from "@/lib/atproto";
import { postSegment } from "./slug";
import type { LeafletContent, Page, Publication, StandardDocument } from "./types";

/**
 * The standard.site publication this blog shows. It's the Leaflet publication
 * on the atrin.dev account; rename it or swap the rkey here to switch blogs.
 */
export const PUBLICATION_URI = "at://did:plc:2hbnldkrs5zc6eny35gj7zha/site.standard.publication/3mbkqdvsaxc25";

export const BLOG_DID = parseAtUri(PUBLICATION_URI).did;

/** Where the blog lives on this site. Posts are at `${BLOG_PATH}/${slug}-${rkey}` (see ./slug). */
export const BLOG_PATH = "/blog";

export const SITE_URL = "https://atrin.dev";

/**
 * Leaflet's hosted subscribe page for the publication. Leaflet sends readers to
 * `<publication url>/subscribe`, which is this site, so `/subscribe` redirects here.
 */
export const SUBSCRIBE_URL = `https://leaflet.pub/subscribe/${BLOG_DID}/${parseAtUri(PUBLICATION_URI).rkey}`;

export type Post = {
	uri: string;
	rkey: string;
	record: StandardDocument;
};

const REVALIDATE_SECONDS = 60;

/**
 * How long all the upstream reads behind one blog response may take together.
 * With an empty cache that is a DID lookup and then the records, so it leaves
 * room for both to be slow.
 */
export const BLOG_TIMEOUT_MS = 10_000;

function toPost(envelope: RecordEnvelope<StandardDocument>): Post {
	const { value } = envelope;
	// Any client can write these records, so the optional fields the pages use are dropped when they aren't what they should be.
	const record = {
		...value,
		description: typeof value.description === "string" ? value.description : undefined,
		updatedAt: typeof value.updatedAt === "string" ? value.updatedAt : undefined,
		tags: Array.isArray(value.tags) ? value.tags.filter((tag) => typeof tag === "string") : undefined,
	};
	return { uri: envelope.uri, rkey: parseAtUri(envelope.uri).rkey, record };
}

export async function getPublication({ signal }: { signal: AbortSignal }): Promise<Publication> {
	const envelope = await getRecord<Publication>(parseAtUri(PUBLICATION_URI), {
		revalidate: REVALIDATE_SECONDS,
		signal,
	});
	if (!envelope) throw new Error(`Publication ${PUBLICATION_URI} is missing`);
	return envelope.value;
}

/** Published documents in this publication, newest first. */
export async function listPosts({ signal }: { signal: AbortSignal }): Promise<Post[]> {
	const records = await listRecords<StandardDocument>(BLOG_DID, "site.standard.document", {
		revalidate: REVALIDATE_SECONDS,
		signal,
	});
	return records
		.filter((r) => isPublished(r.value))
		.map(toPost)
		.sort((a, b) => Date.parse(b.record.publishedAt) - Date.parse(a.record.publishedAt));
}

export async function getPost(rkey: string, { signal }: { signal: AbortSignal }): Promise<Post | null> {
	if (!isRecordKey(rkey)) return null;
	const envelope = await getRecord<StandardDocument>(
		{ did: BLOG_DID, collection: "site.standard.document", rkey },
		{ revalidate: REVALIDATE_SECONDS, signal },
	);
	if (!envelope || !isPublished(envelope.value)) return null;
	return toPost(envelope);
}

/** A document in this publication with the fields every page relies on. */
function isPublished(record: StandardDocument): boolean {
	return (
		record.site === PUBLICATION_URI &&
		typeof record.title === "string" &&
		typeof record.publishedAt === "string" &&
		!Number.isNaN(Date.parse(record.publishedAt))
	);
}

export function isLeafletContent(content: StandardDocument["content"]): content is LeafletContent {
	return content?.$type === "pub.leaflet.content" && Array.isArray((content as LeafletContent).pages);
}

/**
 * A Leaflet document's pages. Large documents move their pages into a JSON
 * blob (`blobPages`); the lexicon says to ignore the inline pages then.
 */
export async function getLeafletPages(content: LeafletContent, { signal }: { signal: AbortSignal }): Promise<Page[]> {
	if (!content.blobPages) return content.pages;
	return getBlob(BLOG_DID, content.blobPages.ref.$link, signal, async (res) => {
		if (!res.ok) throw new Error(`Could not load blobPages: HTTP ${res.status}`);
		return (await res.json()) as Page[];
	});
}

/** Public URL for a blob in the blog's repo, served through our media route. */
export function mediaUrl(cid: string): string {
	return `${BLOG_PATH}/media/${cid}`;
}

export function postUrl(post: Pick<Post, "rkey" | "record">): string {
	return `${BLOG_PATH}/${postSegment(post.rkey, post.record.title)}`;
}

/** A short date, or "" when the record's date doesn't parse (embedded records come from anyone). */
export function formatDate(iso: string): string {
	const date = new Date(iso);
	if (Number.isNaN(date.getTime())) return "";
	return new Intl.DateTimeFormat("en-US", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" }).format(date);
}
