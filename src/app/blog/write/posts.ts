// Reads and writes on the blog's repo, straight from the browser to the PDS.

import { type Agent, lexToJson } from "@atproto/api";
import { TID } from "@atproto/common-web";
import { parseAtUri } from "@/lib/atproto";
import { PUBLICATION_URI, isLeafletContent } from "@/lib/blog/data";
import { blocksToPlaintext, roundTripsExactly, type EditorBlock } from "@/lib/blog/markdown";
import type { BlobRef, Block, StandardDocument } from "@/lib/blog/types";

const COLLECTION = "site.standard.document";

export type EditablePost = { rkey: string; cid: string; record: StandardDocument };

export type PostFields = { title: string; description: string; tags: string[]; blocks: EditorBlock[] };

/**
 * Where a new post will go. A draft keeps the same key across publish
 * attempts, so retrying after a lost reply replaces the record the first
 * attempt may have written instead of adding a second post.
 */
export type NewPostKey = { rkey: string; publishedAt: string };

export function newPostKey(): NewPostKey {
	return { rkey: TID.nextStr(), publishedAt: new Date().toISOString() };
}

/** The blocks of a post with the shape this editor writes (one linear page), or undefined. */
export function postBlocks(record: StandardDocument): Block[] | undefined {
	const content = record.content;
	if (!isLeafletContent(content) || content.blobPages || content.pages.length !== 1) return undefined;
	const [page] = content.pages;
	return page.$type === "pub.leaflet.pages.linearDocument" ? page.blocks.map((entry) => entry.block) : undefined;
}

/**
 * Posts this editor may edit: in the blog's publication, not written in
 * Leaflet, and convertible to markdown and back unchanged. Leaflet keeps a
 * pub.leaflet.document under the same rkey, and editing the standard.site copy
 * here would desync it. The round-trip check keeps a save from dropping
 * anything the markdown can't hold, such as alignment or full-bleed images.
 */
export async function listEditablePosts(agent: Agent): Promise<EditablePost[]> {
	const [documents, leafletDocuments] = await Promise.all([listAll(agent, COLLECTION), listAll(agent, "pub.leaflet.document")]);
	const fromLeaflet = new Set(leafletDocuments.map((r) => parseAtUri(r.uri).rkey));
	return documents
		// The client decodes blob refs into BlobRef objects; lexToJson restores the
		// plain `{ ref: { $link } }` shape the rest of the blog code reads.
		.map((r) => ({ rkey: parseAtUri(r.uri).rkey, cid: r.cid, record: lexToJson(r.value) as StandardDocument }))
		.filter((post) => post.record.site === PUBLICATION_URI && !fromLeaflet.has(post.rkey) && editsLosslessly(post.record))
		.sort((a, b) => Date.parse(b.record.publishedAt) - Date.parse(a.record.publishedAt));
}

function editsLosslessly(record: StandardDocument): boolean {
	const content = record.content;
	if (!isLeafletContent(content) || content.blobPages || content.pages.length !== 1) return false;
	const [page] = content.pages;
	if (page.$type !== "pub.leaflet.pages.linearDocument" || page.blocks.some((entry) => entry.alignment)) return false;
	return roundTripsExactly(page.blocks.map((entry) => entry.block));
}

async function listAll(agent: Agent, collection: string) {
	const records = [];
	let cursor: string | undefined;
	do {
		const { data } = await agent.com.atproto.repo.listRecords({ repo: agent.assertDid, collection, limit: 100, cursor });
		records.push(...data.records);
		cursor = data.records.length > 0 ? data.cursor : undefined;
	} while (cursor);
	return records;
}

export async function uploadImage(agent: Agent, file: Blob): Promise<BlobRef> {
	// The PDS checks the encoding against the blob:image/* scope.
	const { data } = await agent.com.atproto.repo.uploadBlob(file, { encoding: file.type });
	return { $type: "blob", ref: { $link: data.blob.ref.toString() }, mimeType: data.blob.mimeType, size: data.blob.size };
}

/**
 * Publishes a new post, or replaces an existing one. A replace fails if the
 * record changed since it was loaded, instead of overwriting that change, and
 * keeps fields the editor doesn't manage (cover image, Bluesky post ref, …).
 */
export async function savePost(agent: Agent, fields: PostFields, target: EditablePost | NewPostKey): Promise<EditablePost> {
	const existing = "cid" in target ? target : undefined;
	const now = new Date().toISOString();
	const rkey = target.rkey;
	const record: StandardDocument = {
		...existing?.record,
		$type: "site.standard.document",
		site: PUBLICATION_URI,
		// The publication's url is the site root, which redirects /<rkey> to the post.
		path: `/${rkey}`,
		title: fields.title,
		content: {
			$type: "pub.leaflet.content",
			pages: [{ $type: "pub.leaflet.pages.linearDocument", blocks: fields.blocks.map((block) => ({ block })) }],
		},
		textContent: blocksToPlaintext(fields.blocks),
		publishedAt: "cid" in target ? target.record.publishedAt : target.publishedAt,
		...(existing ? { updatedAt: now } : {}),
	};
	// Cleared fields have to go, not fall back to the old record's values.
	if (fields.description) record.description = fields.description;
	else delete record.description;
	if (fields.tags.length > 0) record.tags = fields.tags;
	else delete record.tags;

	// putRecord for new posts too: with the draft's fixed key, a retry is idempotent.
	const { data } = await agent.com.atproto.repo.putRecord({
		repo: agent.assertDid,
		collection: COLLECTION,
		rkey,
		record,
		...(existing ? { swapRecord: existing.cid } : {}),
	});
	return { rkey, cid: data.cid, record };
}

export async function deletePost(agent: Agent, post: EditablePost): Promise<void> {
	await agent.com.atproto.repo.deleteRecord({ repo: agent.assertDid, collection: COLLECTION, rkey: post.rkey, swapRecord: post.cid });
}
