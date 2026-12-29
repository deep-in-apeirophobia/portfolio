// Minimal, unauthenticated AT Protocol reads over plain fetch.
// Every call goes through Next's data cache, so pages stay fast and a PDS
// hiccup during background revalidation keeps serving the last good copy.

export type AtUri = { did: string; collection: string; rkey: string };

export type RecordEnvelope<T> = { uri: string; cid: string; value: T };

const PLC_DIRECTORY = "https://plc.directory";

export class XrpcError extends Error {
	constructor(
		readonly status: number,
		readonly error: string | undefined,
		message: string,
	) {
		super(message);
	}
}

export function parseAtUri(uri: string): AtUri {
	const match = /^at:\/\/(did:[a-z]+:[a-zA-Z0-9._:%-]+)\/([a-zA-Z0-9.-]+)\/([a-zA-Z0-9._:~-]+)$/.exec(uri);
	if (!match) throw new Error(`Not a record AT-URI: ${uri}`);
	return { did: match[1], collection: match[2], rkey: match[3] };
}

type DidDocument = {
	service?: { id: string; type: string; serviceEndpoint: string }[];
};

/**
 * Guards server-side fetches to hosts named in third-party DID documents (a
 * post can embed anyone's record). Only public HTTPS hosts by name pass, so a
 * DID document can't point the server at loopback, private-network or metadata
 * addresses. Requiring a valid certificate for the public name means a name
 * that resolves to an internal address fails the TLS handshake before any
 * request is sent. Callers also refuse redirects, which could otherwise
 * downgrade to plain HTTP.
 */
function publicHttpsUrl(raw: string): URL {
	const url = new URL(raw);
	const host = url.hostname.toLowerCase();
	const ipLiteral = host.startsWith("[") || /^[\d.]+$/.test(host);
	const internalName =
		!host.includes(".") || /(^|\.)(localhost|local|internal|lan|home\.arpa)$/.test(host);
	if (url.protocol !== "https:" || ipLiteral || internalName || url.username || url.password) {
		throw new Error(`Refusing non-public endpoint: ${url.origin}`);
	}
	return url;
}

/** Looks up the PDS that hosts a DID's repo. Cached for an hour. */
export async function resolvePds(did: string, signal?: AbortSignal): Promise<string> {
	let url: URL;
	if (did.startsWith("did:plc:")) {
		url = new URL(`${PLC_DIRECTORY}/${did}`);
	} else if (did.startsWith("did:web:")) {
		// atproto only uses hostname-level did:web, so nothing may follow the host:
		// a percent-encoded "/", "?" or "#" would otherwise pick the request path.
		const host = /^did:web:([a-zA-Z0-9.-]+)$/.exec(did)?.[1];
		if (!host) throw new Error(`Unsupported did:web: ${did}`);
		url = publicHttpsUrl(`https://${host}/.well-known/did.json`);
	} else {
		throw new Error(`Unsupported DID method: ${did}`);
	}

	const res = await fetch(url, { redirect: "error", signal, next: { revalidate: 3600 } });
	if (!res.ok) throw new Error(`Could not resolve ${did}: HTTP ${res.status}`);
	const doc = (await res.json()) as DidDocument;
	const pds = doc.service?.find(
		(s) => s.id.endsWith("#atproto_pds") && s.type === "AtprotoPersonalDataServer",
	);
	if (!pds || typeof pds.serviceEndpoint !== "string") throw new Error(`${did} has no PDS in its DID document`);
	return publicHttpsUrl(pds.serviceEndpoint).origin;
}

async function xrpc<T>(
	service: string,
	method: string,
	params: Record<string, string | undefined>,
	revalidate: number,
	signal?: AbortSignal,
): Promise<T> {
	const url = new URL(`/xrpc/${method}`, service);
	for (const [key, value] of Object.entries(params)) {
		if (value !== undefined) url.searchParams.set(key, value);
	}
	const res = await fetch(url, { redirect: "error", signal, next: { revalidate } });
	if (!res.ok) {
		const body = (await res.json().catch(() => ({}))) as { error?: string; message?: string };
		throw new XrpcError(res.status, body.error, body.message ?? `${method} failed with HTTP ${res.status}`);
	}
	return (await res.json()) as T;
}

/** Every record in a collection, following cursors (capped at 1000 records). */
export async function listRecords<T>(
	did: string,
	collection: string,
	{ revalidate = 60, signal }: { revalidate?: number; signal?: AbortSignal } = {},
): Promise<RecordEnvelope<T>[]> {
	const pds = await resolvePds(did, signal);
	const records: RecordEnvelope<T>[] = [];
	let cursor: string | undefined;
	for (let page = 0; page < 10; page++) {
		const out = await xrpc<{ records: RecordEnvelope<T>[]; cursor?: string }>(
			pds,
			"com.atproto.repo.listRecords",
			{ repo: did, collection, limit: "100", cursor },
			revalidate,
			signal,
		);
		records.push(...out.records);
		if (!out.cursor || out.records.length === 0) break;
		cursor = out.cursor;
	}
	return records;
}

/** One record, or null when it doesn't exist. */
export async function getRecord<T>(
	uri: AtUri,
	{ revalidate = 60 }: { revalidate?: number } = {},
): Promise<RecordEnvelope<T> | null> {
	const pds = await resolvePds(uri.did);
	try {
		return await xrpc<RecordEnvelope<T>>(
			pds,
			"com.atproto.repo.getRecord",
			{ repo: uri.did, collection: uri.collection, rkey: uri.rkey },
			revalidate,
		);
	} catch (err) {
		if (err instanceof XrpcError && (err.error === "RecordNotFound" || err.status === 404)) return null;
		throw err;
	}
}

export async function getBlobUrl(did: string, cid: string): Promise<string> {
	const pds = await resolvePds(did);
	const url = new URL("/xrpc/com.atproto.sync.getBlob", pds);
	url.searchParams.set("did", did);
	url.searchParams.set("cid", cid);
	return url.toString();
}

/** Record keys are TIDs for every collection the blog reads. */
export function isRecordKey(value: string): boolean {
	return /^[a-zA-Z0-9._:~-]{1,512}$/.test(value) && value !== "." && value !== "..";
}

export function isCid(value: string): boolean {
	return /^b[a-z2-7]{20,120}$/.test(value);
}
