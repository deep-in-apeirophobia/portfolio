// Reads and writes on the blog's repo, straight from the browser to the PDS.

import type { Agent } from "@atproto/api";
import { TID } from "@atproto/common-web";
import { parseAtUri } from "@/lib/atproto";
import { PUBLICATION_URI, isLeafletContent } from "@/lib/blog/data";
import { blocksToPlaintext, type EditorBlock } from "@/lib/blog/markdown";
import type { BlobRef, Block, StandardDocument } from "@/lib/blog/types";

const COLLECTION = "site.standard.document";

export type EditablePost = { rkey: string; cid: string; record: StandardDocument };

export type PostFields = { title: string; description: string; tags: string[]; blocks: EditorBlock[] };

/** The blocks of a post with the shape this editor writes (one linear page), or undefined. */
export function postBlocks(record: StandardDocument): Block[] | undefined {
	const content = record.content;
	if (!isLeafletContent(content) || content.blobPages || content.pages.length !== 1) return undefined;
	const [page] = content.pages;
	return page.$type === "pub.leaflet.pages.linearDocument" ? page.blocks.map((entry) => entry.block) : undefined;
}

/**
 * Posts this editor may edit: in the blog's publication, shaped like its own
 * output, and not written in Leaflet. Leaflet keeps a pub.leaflet.document
 * under the same rkey, and editing the standard.site copy here would desync it.
 */
export async function listEditablePosts(agent: Agent): Promise<EditablePost[]> {
	const [documents, leafletDocuments] = await Promise.all([listAll(agent, COLLECTION), listAll(agent, "pub.leaflet.document")]);
	const fromLeaflet = new Set(leafletDocuments.map((r) => parseAtUri(r.uri).rkey));
	return documents
		.map((r) => ({ rkey: parseAtUri(r.uri).rkey, cid: r.cid, record: r.value as StandardDocument }))
		.filter((post) => post.record.site === PUBLICATION_URI && !fromLeaflet.has(post.rkey) && postBlocks(post.record))
		.sort((a, b) => Date.parse(b.record.publishedAt) - Date.parse(a.record.publishedAt));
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
 * record changed since it was loaded, instead of overwriting that change.
 */
export async function savePost(agent: Agent, fields: PostFields, existing?: EditablePost): Promise<EditablePost> {
	const now = new Date().toISOString();
	const rkey = existing?.rkey ?? TID.nextStr();
	const record: StandardDocument = {
		$type: "site.standard.document",
		site: PUBLICATION_URI,
		// The publication's url is the site root, which redirects /<rkey> to the post.
		path: `/${rkey}`,
		title: fields.title,
		...(fields.description ? { description: fields.description } : {}),
		...(fields.tags.length > 0 ? { tags: fields.tags } : {}),
		content: {
			$type: "pub.leaflet.content",
			pages: [{ $type: "pub.leaflet.pages.linearDocument", blocks: fields.blocks.map((block) => ({ block })) }],
		},
		textContent: blocksToPlaintext(fields.blocks),
		publishedAt: existing?.record.publishedAt ?? now,
		...(existing ? { updatedAt: now } : {}),
	};

	const target = { repo: agent.assertDid, collection: COLLECTION, rkey, record };
	const { data } = existing
		? await agent.com.atproto.repo.putRecord({ ...target, swapRecord: existing.cid })
		: await agent.com.atproto.repo.createRecord(target);
	return { rkey, cid: data.cid, record };
}

export async function deletePost(agent: Agent, post: EditablePost): Promise<void> {
	await agent.com.atproto.repo.deleteRecord({ repo: agent.assertDid, collection: COLLECTION, rkey: post.rkey, swapRecord: post.cid });
}
