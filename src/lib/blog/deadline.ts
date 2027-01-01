import { headers } from "next/headers";
import { BLOG_TIMEOUT_MS } from "./data";

const deadlines = new WeakMap<object, AbortSignal>();

/**
 * The time limit of the request being answered. The clock starts at the first
 * call, and the page, its metadata and its embeds all get the same signal.
 * Server only: pass the signal to components that also render in the browser.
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
