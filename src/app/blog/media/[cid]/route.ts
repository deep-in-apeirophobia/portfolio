import { getBlobUrl, isCid } from "@/lib/atproto";
import { BLOG_DID } from "@/lib/blog/data";

/**
 * Serves images from the blog's repo. Proxying (instead of linking the PDS
 * directly) gives readers a cacheable, same-origin URL. Only the blog's own
 * DID is reachable, so this isn't an open proxy.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ cid: string }> }) {
	const { cid } = await params;
	if (!isCid(cid)) return new Response("Not found", { status: 404 });

	let upstream: Response;
	try {
		// A CID names exact bytes, so the cached copy never needs revalidating.
		upstream = await fetch(await getBlobUrl(BLOG_DID, cid), { cache: "force-cache" });
	} catch {
		return new Response("Upstream unavailable", { status: 502 });
	}
	if (!upstream.ok) {
		return new Response("Not found", { status: upstream.status === 400 || upstream.status === 404 ? 404 : 502 });
	}

	const type = upstream.headers.get("content-type") ?? "";
	if (!type.startsWith("image/")) return new Response("Unsupported media type", { status: 415 });

	return new Response(upstream.body, {
		headers: {
			"Content-Type": type,
			"Cache-Control": "public, max-age=31536000, immutable",
			"X-Content-Type-Options": "nosniff",
			// Opening an SVG directly mustn't run script on this origin.
			"Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
		},
	});
}
