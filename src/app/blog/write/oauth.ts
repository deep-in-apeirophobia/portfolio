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

let client: Promise<BrowserOAuthClient> | undefined;
let restored: Promise<void> | undefined;
let restoreError: unknown;
/** The editor's session as of the last restore, sign-in or sign-out. Outlives editor remounts. */
let current: OAuthSession | undefined;

/** The OAuth client, made once per page load. A failed load can be retried. */
export function oauthClient(): Promise<BrowserOAuthClient> {
	client ??= (async () => {
		const { BrowserOAuthClient, buildAtprotoLoopbackClientMetadata } = await import("@atproto/oauth-client-browser");
		// On localhost, use a loopback client: the authorization server can't fetch our metadata.
		const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
		// The SDK keeps sign-in state per origin and moves "localhost" to 127.0.0.1
		// itself, so the redirect must come back to the same IP the page is on.
		const host = location.hostname === "localhost" ? "127.0.0.1" : location.hostname;
		return new BrowserOAuthClient({
			clientMetadata: loopback
				? buildAtprotoLoopbackClientMetadata({
						scope: OAUTH_SCOPE,
						redirect_uris: [`http://${host}:${location.port}${EDITOR_PATH}`],
					})
				: clientMetadata,
			// Only used to resolve handles; sign-in starts from the blog's DID.
			handleResolver: "https://bsky.social",
		});
	})().catch((err) => {
		client = undefined;
		throw err;
	});
	return client;
}

/**
 * The signed-in session, if any. The first call restores the last session, or
 * finishes a sign-in when this page is the OAuth redirect; that must run only
 * once per page load (React runs effects twice in dev). Later calls return
 * whatever sign-in or sign-out has happened since.
 */
export async function currentSession(): Promise<OAuthSession | undefined> {
	restored ??= oauthClient()
		.then((c) => c.init())
		.then(
			(result) => {
				current = result?.session;
			},
			(err) => {
				restoreError = err;
			},
		);
	await restored;
	if (restoreError !== undefined) throw restoreError;
	return current;
}

/** Records a sign-in or sign-out, which also supersedes a failed restore. */
export function setCurrentSession(session: OAuthSession | undefined) {
	current = session;
	restoreError = undefined;
}
