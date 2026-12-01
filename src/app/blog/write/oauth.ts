import type { BrowserOAuthClient, OAuthClientMetadataInput, OAuthSession } from "@atproto/oauth-client-browser";
import { SITE_URL } from "@/lib/blog/data";

export const EDITOR_PATH = "/blog/write";

/**
 * Granular atproto permissions: create, update and delete
 * site.standard.document records, and upload images. Reads are public and
 * need no scope.
 */
export const OAUTH_SCOPE = "atproto repo:site.standard.document blob:image/*";

/** Public client metadata, served at its own client_id by ./client-metadata.json/route.ts. */
export const clientMetadata: OAuthClientMetadataInput = {
	client_id: `${SITE_URL}${EDITOR_PATH}/client-metadata.json`,
	client_name: "atrin.dev blog editor",
	client_uri: SITE_URL,
	redirect_uris: [`${SITE_URL}${EDITOR_PATH}`],
	scope: OAUTH_SCOPE,
	grant_types: ["authorization_code", "refresh_token"],
	response_types: ["code"],
	token_endpoint_auth_method: "none",
	application_type: "web",
	dpop_bound_access_tokens: true,
};

let ready: Promise<{ client: BrowserOAuthClient; session?: OAuthSession }> | undefined;

/**
 * Loads the OAuth client and restores the last session, or finishes a sign-in
 * when this page is the OAuth redirect. The client must initialize only once
 * per page load, so the promise is shared (React runs effects twice in dev).
 */
export function initOAuth() {
	ready ??= (async () => {
		const { BrowserOAuthClient, buildAtprotoLoopbackClientMetadata } = await import("@atproto/oauth-client-browser");
		// On localhost, use a loopback client: the authorization server can't fetch our metadata.
		const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
		const client = new BrowserOAuthClient({
			clientMetadata: loopback
				? buildAtprotoLoopbackClientMetadata({
						scope: OAUTH_SCOPE,
						redirect_uris: [`http://127.0.0.1:${location.port}${EDITOR_PATH}`],
					})
				: clientMetadata,
			// Only used to resolve handles; sign-in starts from the blog's DID.
			handleResolver: "https://bsky.social",
		});
		const result = await client.init();
		return { client, session: result?.session };
	})();
	return ready;
}
