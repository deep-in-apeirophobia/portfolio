import assert from "node:assert/strict";
import { test } from "node:test";
import { canFrame, headOf, mergeCandidates, readPageMeta, saysNotPublic, sharesFromSitemap, sitesFromRepos, stillListed, toSidequest, type Repo } from "./select.ts";

const repo = (over: Partial<Repo>): Repo => ({
	name: "thing",
	private: false,
	fork: false,
	archived: false,
	description: "A thing",
	homepage: null,
	has_pages: false,
	pushed_at: "2026-01-01T00:00:00Z",
	...over,
});

test("the sitemap yields named shares and nothing else", () => {
	const token = `${"a".repeat(32)}.1790000000.${"b".repeat(64)}`;
	const urls = [
		"https://share.atrin.dev/thing/",
		`https://share.atrin.dev/${token}/`,
		"https://share.atrin.dev/thing/deep/",
		"https://share.atrin.dev.evil.example/thing/",
		"http://share.atrin.dev/thing/",
	];
	const xml = `<urlset>${urls.map((u) => `<url><loc>${u}</loc><lastmod>2026-12-16T20:37:14Z</lastmod></url>`).join("\n")}<!-- <url><loc>https://share.atrin.dev/off/</loc></url> --></urlset>`;
	assert.deepEqual(sharesFromSitemap(xml), [
		{ key: "thing", url: "https://share.atrin.dev/thing/", updatedAt: "2026-12-16T20:37:14Z" },
	]);
	assert.deepEqual(sharesFromSitemap("<html>Bad gateway</html>"), []);
});

test("a repo needs a site of its own to count", () => {
	const urls = (over: Partial<Repo>) => sitesFromRepos([repo(over)]).map((c) => c.url);
	assert.deepEqual(urls({}), []);
	assert.deepEqual(urls({ homepage: "https://thing.atrin.dev" }), ["https://thing.atrin.dev/"]);
	assert.deepEqual(urls({ has_pages: true }), ["https://deep-in-apeirophobia.github.io/thing/"]);
	for (const homepage of [
		"",
		"thing.atrin.dev",
		"https://atrin.dev",
		"https://www.atrin.dev",
		"http://thing.atrin.dev",
		"https://thing.atrin.dev:8443",
		"https://thing.example.ts.net",
		"https://atrin.dev.evil.example",
		"https://10.0.0.1",
		"https://share.atrin.dev/thing/",
		`https://share.atrin.dev/${"a".repeat(32)}.1790000000.${"b".repeat(64)}/`,
	]) {
		assert.deepEqual(urls({ homepage }), [], homepage);
	}
	const homepage = "https://thing.atrin.dev";
	assert.deepEqual(urls({ homepage, private: true }), []);
	assert.deepEqual(urls({ homepage, fork: true }), []);
	assert.deepEqual(urls({ homepage, archived: true }), []);
});

test("a project's own site wins over a share of the same name", () => {
	const site = { key: "thing", url: "https://thing.atrin.dev/", updatedAt: "" };
	const share = (key: string) => ({ key, url: `https://share.atrin.dev/${key}/`, updatedAt: "" });
	assert.deepEqual(mergeCandidates([site], [share("thing"), share("other")]), [site, share("other")]);
});

test("the page names and describes itself", () => {
	const meta = readPageMeta(`<title>Nightsky: live star map</title>
		<!-- <meta name="robots" content="noindex"> -->
		<script>const t = '<meta name="description" content="wrong">'</script>
		<meta name="description" content="Long.">
		<meta property="og:site_name" content="Nightsky">
		<meta content="Stars &amp; planets, it&#39;s > nothing" property="og:description">`);
	assert.deepEqual(meta, { name: "Nightsky", description: "Stars & planets, it's > nothing", image: undefined, noindex: false });
	assert.equal(readPageMeta("<title>The default mode network - Slidev</title>").name, "The default mode network");
	assert.equal(readPageMeta('<title>x</title><meta name="robots" content="noindex, nofollow">').noindex, true);
	assert.equal(readPageMeta('<meta name="robots" content="nofollow"><meta name="robots" content="noindex">').noindex, true);
});

test("the head ends at the real </head>", () => {
	const robots = '<meta name="robots" content="noindex">';
	for (const decoy of ['<script>"</head>"</script>', "<!-- </head> -->", '<meta name="x" content="</head>">', "<meta content='</head>'>"]) {
		assert.equal(headOf(`<head>${decoy}${robots}</head><body>`), `<head>${decoy}${robots}`);
	}
	assert.equal(headOf('<head><meta content="</head>'), null);
	assert.equal(headOf('<head><script>"</head>"'), null);
	assert.equal(headOf("<head><!-- </head>"), null);
});

test("no description or noindex means hidden", () => {
	const candidate = { key: "thing", url: "https://share.atrin.dev/thing/", updatedAt: "" };
	assert.equal(toSidequest(candidate, { name: "Thing", noindex: false }), null);
	assert.equal(toSidequest(candidate, { name: "Thing", description: "A thing", noindex: true }), null);
	assert.equal(toSidequest({ ...candidate, fallbackDescription: "From GitHub" }, { name: "Thing", noindex: false })?.description, "From GitHub");
});

test("a page that refuses frames isn't framed", () => {
	const ok = (headers: Record<string, string>) => canFrame(new Headers(headers), "https://atrin.dev");
	const csp = (value: string) => ok({ "content-security-policy": value });
	assert.equal(ok({}), true);
	assert.equal(ok({ "x-frame-options": "DENY" }), false);
	assert.equal(csp("default-src 'none'"), true);
	assert.equal(csp("default-src 'none'; frame-ancestors 'none'; base-uri 'none'"), false);
	assert.equal(csp("frame-ancestors 'self'"), false);
	assert.equal(csp("frame-ancestors 'self' https://atrin.dev"), true);
	assert.equal(csp("frame-ancestors *, frame-ancestors 'none'"), false);
	assert.equal(ok({ "x-frame-options": "DENY", "content-security-policy": "frame-ancestors https://atrin.dev" }), true);
});

test("only a picture the page hosts itself is used", () => {
	const candidate = { key: "thing", url: "https://share.atrin.dev/thing/", updatedAt: "" };
	const image = (value?: string) => toSidequest(candidate, { name: "Thing", description: "A thing", image: value, noindex: false })?.image;
	assert.equal(image("https://share.atrin.dev/thing/card.png"), "https://share.atrin.dev/thing/card.png");
	assert.equal(image("card.png"), "https://share.atrin.dev/thing/card.png");
	assert.equal(image("https://elsewhere.example/card.png"), undefined);
	assert.equal(image(`https://share.atrin.dev/${"a".repeat(32)}.1790000000.${"b".repeat(64)}/card.png`), undefined);
	assert.equal(image("../other/card.png"), undefined);
	assert.equal(image("javascript:alert(1)"), undefined);
	assert.equal(image(), undefined);
});

test("a project stays when a look says nothing about it, but not for long", () => {
	const seen = (url: string, at: number) => ({ item: { name: url, description: "", url, updatedAt: "", framable: true }, at });
	const share = "https://share.atrin.dev/thing/";
	const before = [seen("a", 900), seen("b", 900), seen("c", 900), seen("old", 100), seen(share, 900)];
	const look = { answered: new Set(["a"]), silent: new Set(["b", "old"]), read: { repos: true, shares: true }, now: 1000, maxAge: 500 };
	const urls = (read = {}) => stillListed(before, { ...look, read: { ...look.read, ...read } }).map(({ item }) => item.url);
	// "a" is listed anew or gone, "b" gave no answer, the others are no longer named by any source.
	assert.deepEqual(urls(), ["b"]);
	// A source that can't be read may still name its own, and says nothing about the other's.
	assert.deepEqual(urls({ repos: false }), ["b", "c"]);
	assert.deepEqual(urls({ shares: false }), ["b", share]);
});

test("a busy or broken server says nothing about a page", () => {
	for (const status of [301, 302, 401, 403, 404, 410]) assert.equal(saysNotPublic(status), true, String(status));
	for (const status of [429, 500, 502, 503, 530]) assert.equal(saysNotPublic(status), false, String(status));
});
