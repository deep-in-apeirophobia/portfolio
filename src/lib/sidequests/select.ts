// Pure rules for what the sidequests page may show. The fetching is in ./data.

/** The public host for silkroad shares. Its sitemap lists named shares only, never signed links. */
export const SHARE_ORIGIN = "https://share.atrin.dev";

export const GITHUB_OWNER = "deep-in-apeirophobia";

/** Something that claims to be public. It's only shown once an anonymous fetch agrees. */
export type Candidate = {
	/** Share slug or repo name. The same key in both sources is the same project. */
	key: string;
	url: string;
	updatedAt: string;
	/** Used when the page doesn't describe itself. */
	fallbackDescription?: string;
};

export type Sidequest = {
	name: string;
	description: string;
	url: string;
	updatedAt: string;
	/** The page's own link-preview picture; once checked, the address of the small copies of it, without the width. */
	image?: string;
	/** False when the page doesn't let this site show it in a frame. */
	framable: boolean;
};

export type Repo = {
	name: string;
	private: boolean;
	fork: boolean;
	archived: boolean;
	description: string | null;
	homepage: string | null;
	has_pages: boolean;
	pushed_at: string;
};

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

function decodeEntities(text: string): string {
	return text.replace(/&(?:#(\d{1,7})|#x([0-9a-f]{1,6})|([a-z]+));/gi, (whole, dec, hex, named) => {
		if (named) return ENTITIES[named.toLowerCase()] ?? whole;
		const code = dec ? parseInt(dec, 10) : parseInt(hex, 16);
		return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
	});
}

/** Named shares from the share host's sitemap. Any other URL shape is dropped, signed links included. */
export function sharesFromSitemap(xml: string): Candidate[] {
	return [...xml.replace(/<!--[\s\S]*?-->/g, "").matchAll(/<url>([\s\S]*?)<\/url>/g)].flatMap(([, entry]) => {
		const loc = decodeEntities(/<loc>([^<]*)<\/loc>/.exec(entry)?.[1].trim() ?? "");
		if (!loc.startsWith(`${SHARE_ORIGIN}/`)) return [];
		const slug = /^([a-z0-9][a-z0-9-]{0,62})\/$/.exec(loc.slice(SHARE_ORIGIN.length + 1))?.[1];
		if (!slug) return [];
		return [{ key: slug, url: loc, updatedAt: /<lastmod>([^<]*)<\/lastmod>/.exec(entry)?.[1] ?? "" }];
	});
}

/**
 * A subdomain of one of Atrin's own domains, over HTTPS. Anything else in a
 * repo's homepage field is ignored, and so are links to the share host: they
 * could be signed, and its sitemap already lists what's public there.
 */
function ownSite(homepage: string | null): string | null {
	if (!homepage || !URL.canParse(homepage)) return null;
	const url = new URL(homepage);
	const own = /^(?!www\.)[a-z0-9-]+\.(atrin\.dev|atrin-hojjat\.com)$/.test(url.hostname);
	return own && url.origin !== SHARE_ORIGIN && url.protocol === "https:" && !url.port && !url.username && !url.password ? url.href : null;
}

/**
 * Public repos that name a live site: a homepage on Atrin's own domains, or
 * GitHub Pages. A repo with neither is source code, not something to open.
 */
export function sitesFromRepos(repos: Repo[]): Candidate[] {
	return repos.flatMap((repo) => {
		if (repo.private !== false || repo.fork || repo.archived) return [];
		const url = ownSite(repo.homepage) ?? (repo.has_pages ? `https://${GITHUB_OWNER}.github.io/${repo.name}/` : null);
		if (!url) return [];
		return [{ key: repo.name.toLowerCase(), url, updatedAt: repo.pushed_at, fallbackDescription: repo.description ?? undefined }];
	});
}

export type PageMeta = { name?: string; description?: string; image?: string; noindex: boolean };

/** Comments, scripts and styles can hold text that looks like tags. An unfinished one runs to the end. */
const NOT_MARKUP = /<!--[\s\S]*?(?:-->|$)|<(script|style)\b[\s\S]*?(?:<\/\1\s*>|$)/gi;

/** A whole opening tag. Its quoted values can hold anything, tags included. */
const OPENING_TAG = /<[a-z](?:"[^"]*(?:"|$)|'[^']*(?:'|$)|[^>"'])*(?:>|$)/gi;
const HEAD_TOKENS = new RegExp(`${NOT_MARKUP.source}|(?<end></head\\s*>)|${OPENING_TAG.source}`, "gi");

/** The document up to </head>, or null when that hasn't arrived yet. */
export function headOf(html: string): string | null {
	const end = html.matchAll(HEAD_TOKENS).find((token) => token.groups?.end);
	return end ? html.slice(0, end.index) : null;
}

/** What a page's own <head> says about it. */
export function readPageMeta(html: string): PageMeta {
	const head = html.replace(NOT_MARKUP, "");
	const meta = new Map<string, string>();
	for (const [tag] of head.matchAll(/<meta\b(?:"[^"]*"|'[^']*'|[^>"'])*>/gi)) {
		const attrs = new Map<string, string>();
		for (const [, key, double, single, bare] of tag.matchAll(/([a-z:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/gi)) {
			attrs.set(key.toLowerCase(), decodeEntities(double ?? single ?? bare).replace(/\s+/g, " ").trim());
		}
		const key = (attrs.get("property") ?? attrs.get("name"))?.toLowerCase();
		const content = attrs.get("content");
		if (!key || !content) continue;
		// Several robots tags add up; for the rest, the first one counts.
		if (key === "robots") meta.set(key, `${meta.get(key) ?? ""} ${content}`);
		else if (!meta.has(key)) meta.set(key, content);
	}
	const title = decodeEntities(/<title[^>]*>([^<]*)<\/title>/i.exec(head)?.[1] ?? "").replace(/\s+/g, " ").trim();
	return {
		// Titles often carry a tagline ("Nightsky: live star map"); the name is what comes before it.
		name: meta.get("og:site_name") ?? (title.split(/\s[-–—|·•]\s|:\s/)[0] || undefined),
		description: meta.get("og:description") ?? meta.get("description"),
		image: meta.get("og:image"),
		noindex: /\b(noindex|none)\b/i.test(meta.get("robots") ?? ""),
	};
}

/**
 * Only a picture from the page's own folder. Opening the list then never calls
 * a third party, and a share can't bring in a link to another, unlisted share.
 */
function ownImage(image: string | undefined, page: string): string | undefined {
	if (!image || !URL.canParse(image, page)) return undefined;
	const url = new URL(image, page);
	return url.href.startsWith(new URL(".", page).href) ? url.href : undefined;
}

/** Whether the page's headers let a site at `origin` show it in a frame. Otherwise the browser draws an error there. */
export function canFrame(headers: Headers, origin: string): boolean {
	const policies = (headers.get("content-security-policy") ?? "")
		.split(",")
		.flatMap((policy) => /(?:^|;)\s*frame-ancestors\b([^;]*)/i.exec(policy)?.[1] ?? []);
	// With frame-ancestors, browsers ignore X-Frame-Options.
	if (policies.length === 0) return !headers.has("x-frame-options");
	return policies.every((sources) => sources.trim().split(/\s+/).some((s) => ["*", "https:", origin].includes(s)));
}

/** Whether an HTTP error says something about the page. A busy or broken server doesn't: the page may be back in a minute. */
export function saysNotPublic(status: number): boolean {
	return status !== 429 && status < 500;
}

/** The entry to show, or null. A page with no description anywhere isn't ready to be listed. */
export function toSidequest(candidate: Candidate, meta: PageMeta, framable = true): Sidequest | null {
	const description = meta.description ?? candidate.fallbackDescription?.trim();
	if (meta.noindex || !meta.name || !description) return null;
	return {
		name: meta.name,
		description,
		url: candidate.url,
		updatedAt: candidate.updatedAt,
		image: ownImage(meta.image, candidate.url),
		framable,
	};
}

/** One candidate per project. A project's own site wins over a share of the same name. */
export function mergeCandidates(sites: Candidate[], shares: Candidate[]): Candidate[] {
	const taken = new Set(sites.map((s) => s.key));
	return [...sites, ...shares.filter((s) => !taken.has(s.key))];
}

/** The two places that name projects: my repositories, and the share host's sitemap. */
export type Source = "repos" | "shares";

/** Only the sitemap names pages of the share host, see ownSite. */
function sourceOf(url: string): Source {
	return url.startsWith(`${SHARE_ORIGIN}/`) ? "shares" : "repos";
}

/** A listed project and when it was last seen to be public, in ms. */
export type Seen = { item: Sidequest; at: number };

/**
 * Which of the projects listed before stay, because this look couldn't say
 * anything about them: their page gave no answer, or the source that names
 * them didn't. One that answered, with a login say, is gone at once, and none
 * stays for longer than `maxAge` after it was last seen.
 */
export function stillListed(before: Seen[], look: { answered: Set<string>; silent: Set<string>; read: Record<Source, boolean>; now: number; maxAge: number }): Seen[] {
	return before.filter(
		({ item, at }) => look.now - at < look.maxAge && !look.answered.has(item.url) && (look.silent.has(item.url) || !look.read[sourceOf(item.url)]),
	);
}
