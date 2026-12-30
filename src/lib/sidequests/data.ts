import { SITE_URL } from "@/lib/blog/data";
import {
	GITHUB_OWNER,
	SHARE_ORIGIN,
	canFrame,
	headOf,
	mergeCandidates,
	readPageMeta,
	sharesFromSitemap,
	sitesFromRepos,
	toSidequest,
	type Candidate,
	type Repo,
	type Sidequest,
} from "./select";

/** How long an answer is reused as it is. GitHub allows 60 anonymous requests an hour. */
const MAX_AGE_MS = 5 * 60_000;
/**
 * How long an older answer is still shown while a new one is fetched. This is
 * the longest a page can stay listed after it stops being public.
 */
const MAX_STALE_MS = 60 * 60_000;
/** After a failure, look again sooner. */
const RETRY_AGE_MS = 2 * 60_000;
const TIMEOUT_MS = 8_000;
const MAX_HEAD_CHARS = 256 * 1024;

export type Sidequests = {
	items: Sidequest[];
	/** False when a source couldn't be read, so an empty list may not mean there's nothing. */
	complete: boolean;
};

/**
 * Next's data cache is bypassed on purpose. It serves the old copy while it
 * revalidates and doesn't store a 404 over a cached 200, so a page that was
 * taken down could stay listed. Redirects count as not public: they usually
 * lead to a login.
 */
async function anonymousGet(url: string, accept: string): Promise<Response> {
	const get = () =>
		fetch(url, {
			cache: "no-store",
			credentials: "omit",
			redirect: "manual",
			headers: { accept, "user-agent": "sidequests" },
			signal: AbortSignal.timeout(TIMEOUT_MS),
		});
	// One more try when the network fails. An HTTP error is an answer, so it stands.
	const res = await get().catch(get);
	if (res.status !== 200) {
		await res.body?.cancel();
		throw new Error(`${url} answered HTTP ${res.status}`);
	}
	return res;
}

/**
 * An HTML document up to </head>, as some of these pages inline a whole app
 * after it. Fails on a head that's too long to read whole, because the rest
 * could say noindex.
 */
async function readHead(res: Response): Promise<string> {
	const reader = res.body?.pipeThrough(new TextDecoderStream()).getReader();
	let html = "";
	while (reader && html.length < MAX_HEAD_CHARS) {
		const { done, value } = await reader.read();
		if (done) return html;
		html += value;
		const head = headOf(html);
		if (head !== null) {
			await reader.cancel();
			return head;
		}
	}
	await reader?.cancel();
	throw new Error(`${res.url} has no </head> in its first ${MAX_HEAD_CHARS} characters`);
}

async function check(candidate: Candidate): Promise<Sidequest | null> {
	const res = await anonymousGet(candidate.url, "text/html");
	const listed =
		res.headers.get("content-type")?.startsWith("text/html") &&
		!/\b(noindex|none)\b/i.test(res.headers.get("x-robots-tag") ?? "");
	if (!listed) {
		await res.body?.cancel();
		return null;
	}
	const item = toSidequest(candidate, readPageMeta(await readHead(res)), canFrame(res.headers, SITE_URL));
	if (item?.image && !(await isImage(item.image))) return { ...item, image: undefined };
	return item;
}

async function isImage(url: string): Promise<boolean> {
	try {
		const res = await anonymousGet(url, "image/*");
		await res.body?.cancel();
		return res.headers.get("content-type")?.startsWith("image/") ?? false;
	} catch {
		return false;
	}
}

async function load(): Promise<Sidequests> {
	const sources = await Promise.allSettled([
		anonymousGet(`https://api.github.com/users/${GITHUB_OWNER}/repos?per_page=100&sort=pushed`, "application/vnd.github+json")
			.then((res) => res.json())
			.then((repos) => sitesFromRepos(repos as Repo[])),
		anonymousGet(`${SHARE_ORIGIN}/sitemap.xml`, "application/xml")
			.then((res) => res.text())
			.then(sharesFromSitemap),
	]);
	const [sites, shares] = sources.map((s) => (s.status === "fulfilled" ? s.value : []));
	const checks = await Promise.allSettled(mergeCandidates(sites, shares).map(check));

	for (const result of [...sources, ...checks]) {
		if (result.status === "rejected") console.warn("[sidequests]", result.reason);
	}
	return {
		items: checks
			.flatMap((c) => (c.status === "fulfilled" && c.value ? [c.value] : []))
			.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
		complete: [...sources, ...checks].every((r) => r.status === "fulfilled"),
	};
}

let latest: { loadedAt: number; list: Sidequests } | undefined;
let loading: Promise<Sidequests> | undefined;

/** Everything of Atrin's that an anonymous visitor can open right now, newest first. Never throws. */
export function listSidequests(): Promise<Sidequests> {
	return (loading ??= load()
		.then((list) => {
			latest = { loadedAt: Date.now(), list };
			return list;
		})
		.finally(() => {
			loading = undefined;
		}));
}

/**
 * The last answer, if it is recent enough to show without waiting. One that is
 * getting old is refreshed behind the visitor's back, for the next one.
 */
export function knownSidequests(): Sidequests | undefined {
	if (!latest) return undefined;
	const age = Date.now() - latest.loadedAt;
	if (age > MAX_STALE_MS) return undefined;
	if (age > (latest.list.complete ? MAX_AGE_MS : RETRY_AGE_MS)) void listSidequests();
	return latest.list;
}
