import { getBlob, isCid } from "@/lib/atproto";
import { BLOG_DID } from "@/lib/blog/data";
import { blogDeadline } from "@/lib/blog/deadline";

/**
 * Serves images from the blog's repo. Proxying (instead of linking the PDS
 * directly) gives readers a cacheable, same-origin URL. Only the blog's own
 * DID is reachable, so this isn't an open proxy.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ cid: string }> }) {
	const { cid } = await params;
	if (!isCid(cid)) return new Response("Not found", { status: 404 });

	let upstream: { status: number; type: string; body: ArrayBuffer | null };
	try {
		// Read whole before answering: an image that stalls halfway is then a 502, not a broken 200.
		upstream = await getBlob(BLOG_DID, cid, await blogDeadline(), async (res) => ({
			status: res.status,
			type: res.headers.get("content-type") ?? "",
			body: res.ok ? await res.arrayBuffer() : null,
		}));
	} catch {
		return new Response("Upstream unavailable", { status: 502 });
	}
	const { status, type, body } = upstream;
	if (!body) {
		return new Response("Not found", { status: status === 400 || status === 404 ? 404 : 502 });
	}

	if (!type.startsWith("image/")) return new Response("Unsupported media type", { status: 415 });

	return new Response(body, {
		headers: {
			"Content-Type": type,
			"Cache-Control": "public, max-age=31536000, immutable",
			"X-Content-Type-Options": "nosniff",
			// Opening an SVG directly mustn't run script on this origin.
			"Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
		},
	});
}
