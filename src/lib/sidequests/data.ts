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
import { readImage, shrink, within } from "./pictures";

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
/** How often the server looks by itself, so that a quiet hour doesn't leave the next visitor waiting. */
const KEEP_WARM_MS = 30 * 60_000;
/** A card reads fine without its picture, so a slow one doesn't hold up the list. */
const PICTURE_TIMEOUT_MS = 3_000;
/** How long the whole check may take. What hasn't answered by then is left out this time. */
const DEADLINE_MS = 12_000;
/** The part of it for finding out what there is, so that one silent source leaves time to check what the other one named. */
const SOURCES_MS = 6_000;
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
async function anonymousGet(url: string, accept: string, deadline: AbortSignal): Promise<Response> {
	const get = () =>
		fetch(url, {
			cache: "no-store",
			credentials: "omit",
			redirect: "manual",
			headers: { accept, "user-agent": "sidequests" },
			signal: AbortSignal.any([AbortSignal.timeout(TIMEOUT_MS), deadline]),
		});
	// One more try when the network fails. An HTTP error is an answer, so it stands.
	const res = await get().catch((err) => {
		if (deadline.aborted) throw err;
		return get();
	});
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

type Checked = { item: Sidequest; pictures: [string, Buffer][] };

async function check(candidate: Candidate, deadline: AbortSignal): Promise<Checked | null> {
	const res = await anonymousGet(candidate.url, "text/html", deadline);
	const listed =
		res.headers.get("content-type")?.startsWith("text/html") &&
		!/\b(noindex|none)\b/i.test(res.headers.get("x-robots-tag") ?? "");
	if (!listed) {
		await res.body?.cancel();
		return null;
	}
	const item = toSidequest(candidate, readPageMeta(await readHead(res)), canFrame(res.headers, SITE_URL));
	if (!item) return null;
	// A picture that can't be fetched just now is most likely still there: keep the last copy. Without
	// one the card shows its thread figure, as a page with a picture of its own isn't meant to be framed.
	const picture = item.image && ((await smallPicture(item.image, deadline)) ?? remembered(candidate.url));
	return picture
		? { item: { ...item, image: `/sidequests/picture/${picture.name}` }, pictures: picture.files }
		: { item: { ...item, image: undefined, framable: item.framable && !item.image }, pictures: [] };
}

/** The small copies a page had in the last list. */
function remembered(url: string) {
	const list = memory.latest?.list;
	const name = list?.items.find((item) => item.url === url)?.image?.split("/").at(-1);
	return name ? { name, files: [...list!.pictures].filter(([file]) => file.startsWith(`${name}-`)) } : null;
}

async function smallPicture(url: string, deadline: AbortSignal) {
	const limit = AbortSignal.any([AbortSignal.timeout(PICTURE_TIMEOUT_MS), deadline]);
	const fetched = async () => {
		const image = await readImage(await anonymousGet(url, "image/*", limit));
		return image && (await shrink(image));
	};
	// The limit is for making the copies too, which a busy server can take a while over.
	return within(limit, fetched()).catch(() => null);
}

type Loaded = Sidequests & { pictures: Map<string, Buffer> };

async function load(): Promise<Loaded> {
	const deadline = AbortSignal.timeout(DEADLINE_MS);
	const sourcesDeadline = AbortSignal.any([AbortSignal.timeout(SOURCES_MS), deadline]);
	const sources = await Promise.allSettled([
		anonymousGet(`https://api.github.com/users/${GITHUB_OWNER}/repos?per_page=100&sort=pushed`, "application/vnd.github+json", sourcesDeadline)
			.then((res) => res.json())
			.then((repos) => sitesFromRepos(repos as Repo[])),
		anonymousGet(`${SHARE_ORIGIN}/sitemap.xml`, "application/xml", sourcesDeadline)
			.then((res) => res.text())
			.then(sharesFromSitemap),
	]);
	const [sites, shares] = sources.map((s) => (s.status === "fulfilled" ? s.value : []));
	const checks = await Promise.allSettled(mergeCandidates(sites, shares).map((candidate) => check(candidate, deadline)));

	for (const result of [...sources, ...checks]) {
		if (result.status === "rejected") console.warn("[sidequests]", result.reason);
	}
	const found = checks.flatMap((c) => (c.status === "fulfilled" && c.value ? [c.value] : []));
	return {
		pictures: new Map(found.flatMap(({ pictures }) => pictures)),
		items: found
			.map(({ item }) => item)
			.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
		complete: [...sources, ...checks].every((r) => r.status === "fulfilled"),
	};
}

/**
 * Kept on the process, not in this module: Next bundles the page and the
 * picture route apart, and each bundle has its own copy of the module.
 */
const kept = globalThis as typeof globalThis & {
	sidequests?: {
		latest?: { loadedAt: number; list: Loaded };
		/** The pictures of the list before, which a page that is still open may yet ask for. */
		before?: Map<string, Buffer>;
		loading?: Promise<Loaded>;
		next?: NodeJS.Timeout;
	};
};
const memory = (kept.sidequests ??= {});

/** Everything of Atrin's that an anonymous visitor can open right now, newest first. Never throws. */
export function listSidequests(): Promise<Sidequests> {
	return (memory.loading ??= load()
		.then((list) => {
			memory.before = memory.latest?.list.pictures;
			memory.latest = { loadedAt: Date.now(), list };
			return list;
		})
		.finally(() => {
			memory.loading = undefined;
			clearTimeout(memory.next);
			memory.next = setTimeout(() => void listSidequests(), KEEP_WARM_MS).unref();
		}));
}

/**
 * The last answer, if it is recent enough to show without waiting. One that is
 * getting old is refreshed behind the visitor's back, for the next one.
 */
export function knownSidequests(): Sidequests | undefined {
	const { latest } = memory;
	if (!latest) return undefined;
	const age = Date.now() - latest.loadedAt;
	if (age > MAX_STALE_MS) return undefined;
	if (age > (latest.list.complete ? MAX_AGE_MS : RETRY_AGE_MS)) void listSidequests();
	return latest.list;
}

/**
 * A small copy of a listed project's own preview picture, by file name, and
 * for how many seconds it may be kept: no longer than its list would be.
 */
export async function sidequestPicture(file: string): Promise<{ picture: Buffer; maxAge: number } | undefined> {
	// A page can outlive the server that made it, and ask a new one that hasn't looked yet.
	if (!memory.latest) await listSidequests();
	const { latest, before } = memory;
	const current = latest?.list.pictures.get(file);
	if (current) return { picture: current, maxAge: Math.max(0, Math.floor((latest!.loadedAt + MAX_STALE_MS - Date.now()) / 1000)) };
	const previous = before?.get(file);
	return previous && { picture: previous, maxAge: 0 };
}
