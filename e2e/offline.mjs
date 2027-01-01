// Loaded into the build and the server under the smoke test (see playwright.config.ts).
//
// The pages read the blog, GitHub and the share host. Here they get fixed answers, so the
// test says the same thing whether or not those are up. Every other connection that leaves
// the machine is refused, whatever opens it. That is what keeps the server's Sentry events
// in, as they are sent with node:https rather than fetch.

import net from "node:net";

const BLOG_DID = "did:plc:2hbnldkrs5zc6eny35gj7zha";
const PUBLICATION_URI = `at://${BLOG_DID}/site.standard.publication/3mbkqdvsaxc25`;
const PDS = "https://pds.smoke.example";
const SIDEQUEST = "https://smoke.atrin.dev/";

const PUBLICATION = {
	uri: PUBLICATION_URI,
	cid: "smoke",
	value: { $type: "site.standard.publication", url: "https://atrin.dev", name: "Smoke test blog" },
};
const POST = {
	uri: `at://${BLOG_DID}/site.standard.document/3mbkqdvsaxc26`,
	cid: "smoke",
	value: {
		$type: "site.standard.document",
		site: PUBLICATION_URI,
		title: "Smoke test post",
		textContent: "A post that only exists in the smoke test.",
		publishedAt: "2026-01-01T00:00:00.000Z",
	},
};

const json = (body) => () => Response.json(body);

/** What each address answers, by origin and path. */
const ANSWERS = {
	[`https://plc.directory/${BLOG_DID}`]: json({
		service: [{ id: "#atproto_pds", type: "AtprotoPersonalDataServer", serviceEndpoint: PDS }],
	}),
	[`${PDS}/xrpc/com.atproto.repo.getRecord`]: ({ searchParams }) => {
		const record = [PUBLICATION, POST].find(({ uri }) => uri.endsWith(`/${searchParams.get("rkey")}`));
		return record ? Response.json(record) : Response.json({ error: "RecordNotFound" }, { status: 400 });
	},
	[`${PDS}/xrpc/com.atproto.repo.listRecords`]: json({ records: [POST] }),
	"https://api.github.com/users/deep-in-apeirophobia/repos": json([
		{
			name: "smoke",
			private: false,
			fork: false,
			archived: false,
			description: "A sidequest that only exists in the smoke test.",
			homepage: SIDEQUEST,
			has_pages: false,
			pushed_at: "2026-01-01T00:00:00Z",
		},
	]),
	"https://share.atrin.dev/sitemap.xml": () => new Response("<urlset></urlset>"),
	[SIDEQUEST]: () =>
		new Response("<html><head><title>Smoke test sidequest</title></head></html>", {
			headers: { "content-type": "text/html" },
		}),
};

const realFetch = globalThis.fetch;
globalThis.fetch = async (input, init) => {
	const url = new URL(input instanceof Request ? input.url : input);
	const answer = ANSWERS[url.origin + url.pathname];
	return answer ? answer(url) : realFetch(input, init);
};

// A proxy on this machine would be a way round the check below.
for (const name of Object.keys(process.env)) if (/^(https?|all)_proxy$/i.test(name)) delete process.env[name];

const LOOPBACK = new Set(["localhost", "127.0.0.1", "::1"]);
const refused = new Set();
const realConnect = net.Socket.prototype.connect;
net.Socket.prototype.connect = function connect(...args) {
	// net.connect and tls.connect pass their arguments on already normalized, in an array.
	const [options] = Array.isArray(args[0]) ? args[0] : net._normalizeArgs(args);
	const host = options.host ?? "localhost";
	if (options.path || LOOPBACK.has(host)) return realConnect.apply(this, args);
	if (!refused.has(host)) console.log(`[offline] refusing connections to ${host}`);
	refused.add(host);
	process.nextTick(() => this.destroy(new Error(`The smoke test is offline, so ${host} was refused`)));
	return this;
};
