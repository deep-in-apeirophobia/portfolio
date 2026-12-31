import { sidequestPicture } from "@/lib/sidequests/data";

/** Small copies of the listed projects' own preview pictures. When a project goes, so does its picture. */
export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
	const picture = await sidequestPicture((await params).file);
	if (!picture) return new Response("Not found", { status: 404 });
	return new Response(new Uint8Array(picture), {
		// An hour, like the list: the longest a project can still show after it has gone.
		headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=3600" },
	});
}
