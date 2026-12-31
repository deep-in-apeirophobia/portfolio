import { sidequestPicture } from "@/lib/sidequests/data";

/** Small copies of the listed projects' own preview pictures. When a project goes, so does its picture. */
export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
	const found = await sidequestPicture((await params).file);
	if (!found) return new Response("Not found", { status: 404 });
	return new Response(new Uint8Array(found.picture), {
		headers: { "Content-Type": "image/webp", "Cache-Control": `public, max-age=${found.maxAge}` },
	});
}
