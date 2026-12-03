import type { ResolvedImage } from "@/lib/blog/markdown";
import type { BlobRef } from "@/lib/blog/types";

/** pub.leaflet.blocks.image accepts blobs up to 1 MB. */
export const MAX_IMAGE_BYTES = 1_000_000;

/** An image in the draft. The markdown refers to it by a short key like `image:3`. */
export type DraftImage = {
	/** What the editor and preview show: an object URL, or /blog/media/<cid> once published. */
	src: string;
	aspectRatio: { width: number; height: number };
	/** Display width in CSS pixels, for drawings exported at 2×. */
	width?: number;
	/** Bytes not uploaded yet. */
	file?: Blob;
	/** The blob in the repo, once uploaded. */
	ref?: BlobRef;
	/** Offer to reopen it in Excalidraw. Drawings are PNGs with the scene embedded. */
	drawing?: boolean;
};

/** Reads an image's size and makes a local preview URL for it. */
export async function draftImage(file: Blob, { drawing = false, scale = 1 } = {}): Promise<DraftImage> {
	const bitmap = await createImageBitmap(file);
	const aspectRatio = { width: bitmap.width, height: bitmap.height };
	bitmap.close();
	return {
		src: URL.createObjectURL(file),
		aspectRatio,
		...(scale !== 1 ? { width: Math.round(aspectRatio.width / scale) } : {}),
		file,
		drawing,
	};
}

/** The image block fields for an uploaded image. */
export function resolved(image: DraftImage | undefined): ResolvedImage | undefined {
	if (!image?.ref) return undefined;
	return { image: image.ref, aspectRatio: image.aspectRatio, ...(image.width ? { width: image.width } : {}) };
}

/**
 * Pasted screenshots are often over the blob limit. Re-encode those as WebP,
 * scaling down until they fit; smaller images pass through untouched.
 */
export async function fitToLimit(file: Blob): Promise<Blob> {
	if (file.size <= MAX_IMAGE_BYTES) return file;
	const bitmap = await createImageBitmap(file);
	try {
		for (const scale of [1, 0.75, 0.5, 0.35, 0.25]) {
			const canvas = new OffscreenCanvas(Math.round(bitmap.width * scale), Math.round(bitmap.height * scale));
			canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
			const smaller = await canvas.convertToBlob({ type: "image/webp", quality: 0.85 });
			if (smaller.size <= MAX_IMAGE_BYTES) return smaller;
		}
	} finally {
		bitmap.close();
	}
	throw new Error(`That image is ${formatBytes(file.size)} and won't shrink under the 1 MB limit.`);
}

export function formatBytes(bytes: number): string {
	return bytes >= 1_000_000 ? `${(bytes / 1_000_000).toFixed(1)} MB` : `${Math.ceil(bytes / 1000)} KB`;
}
