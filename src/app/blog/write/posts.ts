// Reads and writes on the blog's repo, straight from the browser to the PDS.

import {
	type Agent,
	ComAtprotoRepoDeleteRecord,
	ComAtprotoRepoGetRecord,
	ComAtprotoRepoPutRecord,
	lexToJson,
} from "@atproto/api";
import { TID } from "@atproto/common-web";
import { parseAtUri } from "@/lib/atproto";
import { PUBLICATION_URI, isLeafletContent } from "@/lib/blog/data";
import { blocksToPlaintext, roundTripsExactly, sameJson, type EditorBlock } from "@/lib/blog/markdown";
import type { BlobRef, Block, StandardDocument } from "@/lib/blog/types";

const COLLECTION = "site.standard.document";

export type EditablePost = { rkey: string; cid: string; record: StandardDocument };

export type PostFields = { title: string; description: string; tags: string[]; blocks: EditorBlock[] };

/**
 * Where a new post will go. A draft keeps the same key across publish
 * attempts, and `attempted` holds what the last attempt wrote. A retry after a
 * lost reply can then tell whether that write landed, instead of adding a
 * second post or overwriting a change made since.
 */
export type NewPostKey = { rkey: string; publishedAt: string; attempted?: StandardDocument };

/** The post changed, or went away, since the editor loaded it, so the save didn't happen. */
export class PostConflictError extends Error {
	readonly rkey: string;
	constructor(rkey: string, message: string) {
		super(message);
		this.rkey = rkey;
	}
}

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
	if (!("cid" in target) && target.attempted) {
		// The last attempt failed, but it may have been written before its reply was lost.
		const stored = await loadPost(agent, target.rkey);
		if (stored) {
			if (!sameJson(stored.record, JSON.parse(JSON.stringify(target.attempted)))) {
				throw new PostConflictError(target.rkey, "An earlier attempt published this post, and it has changed since, so this draft wasn't saved.");
			}
			// It landed as sent: save over it like any edit, guarded by its CID.
			return savePost(agent, fields, stored);
		}
	}

	const existing = "cid" in target ? target : undefined;
	const now = new Date().toISOString();
	const rkey = target.rkey;
	const oldContent = existing?.record.content;
	const pageId = isLeafletContent(oldContent) ? oldContent.pages[0]?.id : undefined;
	const record: StandardDocument = {
		...existing?.record,
		$type: "site.standard.document",
		site: PUBLICATION_URI,
		// The publication's url is the site root, which redirects /<rkey> to the
		// post. An existing path stays, so links to the post keep working.
		path: existing?.record.path ?? `/${rkey}`,
		title: fields.title,
		content: {
			$type: "pub.leaflet.content",
			pages: [
				{
					$type: "pub.leaflet.pages.linearDocument",
					...(pageId ? { id: pageId } : {}),
					blocks: fields.blocks.map((block) => ({ block })),
				},
			],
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

	const write = { repo: agent.assertDid, collection: COLLECTION, rkey, record };
	if ("cid" in target) {
		try {
			const { data } = await agent.com.atproto.repo.putRecord({ ...write, swapRecord: target.cid });
			return { rkey, cid: data.cid, record };
		} catch (err) {
			if (err instanceof ComAtprotoRepoPutRecord.InvalidSwapError) {
				throw new PostConflictError(rkey, "This post changed somewhere else since you opened it, so your changes weren't saved.");
			}
			throw err;
		}
	}
	// Recorded before the write, so a retry can check whether this landed.
	target.attempted = record;
	const { data } = await agent.com.atproto.repo.createRecord(write);
	return { rkey, cid: data.cid, record };
}

/** The post as stored now, or undefined if there's none. */
export async function loadPost(agent: Agent, rkey: string): Promise<EditablePost | undefined> {
	try {
		const { data } = await agent.com.atproto.repo.getRecord({ repo: agent.assertDid, collection: COLLECTION, rkey });
		if (!data.cid) throw new Error(`The PDS returned ${rkey} without a CID`);
		return { rkey, cid: data.cid, record: lexToJson(data.value) as StandardDocument };
	} catch (err) {
		if (err instanceof ComAtprotoRepoGetRecord.RecordNotFoundError) return undefined;
		throw err;
	}
}

export async function deletePost(agent: Agent, post: EditablePost): Promise<void> {
	try {
		await agent.com.atproto.repo.deleteRecord({ repo: agent.assertDid, collection: COLLECTION, rkey: post.rkey, swapRecord: post.cid });
	} catch (err) {
		if (err instanceof ComAtprotoRepoDeleteRecord.InvalidSwapError) {
			throw new Error("This post changed somewhere else since the list loaded, so it wasn't deleted. Check the reloaded list and try again.");
		}
		throw err;
	}
}
