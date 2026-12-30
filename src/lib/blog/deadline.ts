import { headers } from "next/headers";

/**
 * How long all the upstream reads behind one blog response may take together.
 * With an empty cache that is a DID lookup and then the records, so it leaves
 * room for both to be slow.
 */
export const BLOG_TIMEOUT_MS = 10_000;

const deadlines = new WeakMap<object, AbortSignal>();

/**
 * The time limit of the request being answered. The clock starts at the first
 * call, and the page, its metadata and its embeds all get the same signal.
 *
 * It is kept per request, not in React's cache(): when a page fails, Next
 * renders again for the error page with an empty cache, and the metadata would
 * then get a whole new limit. next/headers returns one object per request.
 */
export async function blogDeadline(): Promise<AbortSignal> {
	const request = await headers();
	let signal = deadlines.get(request);
	if (!signal) {
		signal = AbortSignal.timeout(BLOG_TIMEOUT_MS);
		deadlines.set(request, signal);
	}
	return signal;
}
