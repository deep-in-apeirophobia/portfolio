/**
 * Turns a URI from a record into something safe to put in an href. Records are
 * user data, so anything but web, mail and AT URIs (javascript:, data:, …) is
 * dropped. AT URIs open in Bluesky when they point at a post or profile.
 */
export function safeHref(uri: string | undefined): string | undefined {
	if (!uri) return undefined;
	if (uri.startsWith("at://")) return atUriToWeb(uri);
	try {
		const url = new URL(uri);
		return ["http:", "https:", "mailto:"].includes(url.protocol) ? url.toString() : undefined;
	} catch {
		// Leaflet stores some links without a scheme ("example.com/page").
		return /^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(uri) ? `https://${uri}` : undefined;
	}
}

function atUriToWeb(uri: string): string {
	const [authority, collection, rkey] = uri.slice("at://".length).split("/");
	if (!collection) return `https://bsky.app/profile/${authority}`;
	if (collection === "app.bsky.feed.post" && rkey) return `https://bsky.app/profile/${authority}/post/${rkey}`;
	return `https://pdsls.dev/${uri}`;
}

export function hostname(url: string): string {
	try {
		return new URL(url).hostname.replace(/^www\./, "");
	} catch {
		return url;
	}
}
