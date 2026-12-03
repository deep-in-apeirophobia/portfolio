"use server";

import { LeafletContent } from "@/components/blog/LeafletContent";
import { BLOG_PATH } from "@/lib/blog/data";
import { markdownToBlocks } from "@/lib/blog/markdown";
import type { ImageBlock } from "@/lib/blog/types";

/** What the preview needs to show an image the markdown refers to by key. */
export type PreviewImage = Pick<ImageBlock, "aspectRatio" | "width"> & { src: string };

// Far above any real post; Next already caps an action's request body at 1 MB.
const MAX_MARKDOWN = 200_000;
const MAX_IMAGES = 200;

// Object URLs for images still in the browser, and the blog's media route for uploaded ones.
const isPreviewSrc = (src: unknown) => typeof src === "string" && (src.startsWith("blob:") || src.startsWith(`${BLOG_PATH}/media/`));

/**
 * Renders a draft with the blog's own renderer, so the preview matches the
 * published post. The markdown is converted here rather than taking blocks
 * from the browser, so this action only ever renders what the editor writes.
 */
export async function renderPreview(markdown: string, images: Record<string, PreviewImage>) {
	// Anyone can call a server action, so cap what one call can make the server render.
	if (typeof markdown !== "string" || markdown.length > MAX_MARKDOWN || typeof images !== "object" || images === null) {
		return <p role="alert" className="text-base text-red-300">This draft is too long to preview.</p>;
	}
	const known = new Map(
		Object.entries(images)
			.slice(0, MAX_IMAGES)
			.filter(([, image]) => isPreviewSrc(image?.src)),
	);

	let blocks;
	try {
		blocks = markdownToBlocks(markdown, (key) => {
			const image = known.get(key);
			if (!image) return undefined;
			// The key stands in for the blob's CID; `mediaUrl` below maps it back to `src`.
			return {
				image: { $type: "blob", ref: { $link: key }, mimeType: "image/*", size: 0 },
				aspectRatio: image.aspectRatio,
				...(image.width ? { width: image.width } : {}),
			};
		});
	} catch (err) {
		return (
			<p role="alert" className="text-base text-red-300">
				{err instanceof Error ? err.message : "This draft can't be rendered."}
			</p>
		);
	}

	return (
		<LeafletContent
			content={{
				$type: "pub.leaflet.content",
				pages: [{ $type: "pub.leaflet.pages.linearDocument", blocks: blocks.map((block) => ({ block })) }],
			}}
			mediaUrl={(key) => known.get(key)!.src}
		/>
	);
}
