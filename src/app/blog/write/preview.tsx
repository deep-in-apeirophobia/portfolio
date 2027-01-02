import type { ReactNode } from "react";
import { CodeFigure } from "@/components/blog/CodeBlock";
import { highlightCode } from "@/components/blog/highlight";
import { LeafletPages } from "@/components/blog/LeafletContent";
import { markdownToBlocks } from "@/lib/blog/markdown";
import type { DraftImage } from "./images";

const codeKey = (code: string, language = "") => `${language}\n${code}`;

/**
 * Renders a draft with the blog's own renderer, so the preview matches the
 * published post. It runs in the author's browser, so drafts never go to the
 * server. Throws if the markdown holds something the editor can't publish.
 */
export async function renderPreview(markdown: string, images: ReadonlyMap<string, DraftImage>): Promise<ReactNode> {
	const blocks = markdownToBlocks(markdown, (key) => {
		const image = images.get(key);
		if (!image) return undefined;
		// The key stands in for the blob's CID; `mediaUrl` below maps it back to `src`.
		return {
			image: { $type: "blob", ref: { $link: key }, mimeType: "image/*", size: 0 },
			aspectRatio: image.aspectRatio,
			...(image.width ? { width: image.width } : {}),
		};
	});

	// Browsers can't render the blog's async CodeBlock, so the code is highlighted up front.
	const highlighted = new Map(
		await Promise.all(
			blocks
				.filter((block) => block.$type === "pub.leaflet.blocks.code")
				.map(async ({ plaintext, language }) => [codeKey(plaintext, language), await highlightCode(plaintext, language)] as const),
		),
	);
	const HighlightedBlock = ({ code, language }: { code: string; language?: string }) => (
		<CodeFigure code={code} {...highlighted.get(codeKey(code, language))!} />
	);

	return (
		<LeafletPages
			pages={[{ $type: "pub.leaflet.pages.linearDocument", blocks: blocks.map((block) => ({ block })) }]}
			mediaUrl={(key) => images.get(key)!.src}
			CodeBlock={HighlightedBlock}
		/>
	);
}
