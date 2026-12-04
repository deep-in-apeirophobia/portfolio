import { SUBSCRIBE_URL } from "@/lib/blog/data";

// Leaflet links subscribers to `<publication url>/subscribe`; its page lives on leaflet.pub.
export const dynamic = "force-static";

export function GET() {
	return Response.redirect(SUBSCRIBE_URL, 307);
}
