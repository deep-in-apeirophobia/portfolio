import { createHash } from "node:crypto";
import sharp from "sharp";

/** Widths of a card's picture: once for ordinary screens, once for sharp ones. In step with SidequestRow. */
const WIDTHS = [400, 800];
/** Larger than any link-preview picture should be. */
const MAX_BYTES = 5 * 1024 * 1024;

/** `work`, unless `limit` comes first. The work itself can't be stopped, but nothing waits for it any longer. */
export function within<T>(limit: AbortSignal, work: Promise<T>): Promise<T> {
	const over = new Promise<never>((_, reject) => {
		if (limit.aborted) reject(limit.reason);
		limit.addEventListener("abort", () => reject(limit.reason), { once: true });
	});
	return Promise.race([work, over]);
}

/** The body of an image response, or null when it isn't one or is too large. */
export async function readImage(res: Response): Promise<Buffer | null> {
	if (!res.headers.get("content-type")?.startsWith("image/") || Number(res.headers.get("content-length")) > MAX_BYTES) {
		await res.body?.cancel();
		return null;
	}
	const parts: Uint8Array[] = [];
	let size = 0;
	for await (const part of res.body ?? []) {
		size += part.length;
		if (size > MAX_BYTES) return null;
		parts.push(part);
	}
	return Buffer.concat(parts);
}

/** A copy that is no longer in the list, but that a page still open may yet ask for. */
export type Retired = { url: string; picture: Buffer; until: number };

/** The retired copies after a new look: the ones it replaced join, and those of pages no longer listed go, as do the old. */
export function retire(
	retired: Map<string, Retired>,
	was: { url: string; files: [string, Buffer][] }[],
	{ listed, now, maxAge }: { listed: Set<string>; now: number; maxAge: number },
): Map<string, Retired> {
	const replaced = was.flatMap(({ url, files }) => files.map(([file, picture]) => [file, { url, picture, until: now + maxAge }] as const));
	return new Map([...retired, ...replaced].filter(([, { url, until }]) => listed.has(url) && until > now));
}

/** Small copies of a preview picture, by file name. `name` is what the files have in common, and changes with the picture. */
export async function shrink(image: Buffer): Promise<{ name: string; files: [string, Buffer][] }> {
	const name = createHash("sha256").update(image).digest("hex").slice(0, 16);
	const files = await Promise.all(
		WIDTHS.map(async (width): Promise<[string, Buffer]> => [
			`${name}-${width}.webp`,
			await sharp(image, { limitInputPixels: 25_000_000 }).autoOrient().resize({ width, withoutEnlargement: true }).webp({ quality: 78 }).toBuffer(),
		]),
	);
	return { name, files };
}
