// For the pod's probes: says the server answers, without rendering a page every few seconds.
export const dynamic = "force-dynamic";

export function GET() {
	return new Response("ok\n", { headers: { "Cache-Control": "no-store" } });
}
