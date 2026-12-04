import { PUBLICATION_URI } from "@/lib/blog/data";

// standard.site verification: proves this domain owns the publication record.
export const dynamic = "force-static";

export function GET() {
	return new Response(PUBLICATION_URI, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
