import { Suspense } from "react";
import { getRecord, parseAtUri } from "@/lib/atproto";
import { PUBLICATION_URI, postUrl } from "@/lib/blog/data";
import type { Publication, StandardDocument } from "@/lib/blog/types";
import { LinkCard } from "./LinkCard";
import { safeHref } from "./links";

async function resolve(
	uri: string,
	signal: AbortSignal,
): Promise<{ href?: string; title?: string; description?: string } | undefined> {
	const at = parseAtUri(uri);
	if (at.collection === "site.standard.publication") {
		const pub = await getRecord<Publication>(at, { revalidate: 3600, signal });
		if (!pub) return undefined;
		return { href: safeHref(pub.value.url), title: pub.value.name, description: pub.value.description };
	}

	const doc = await getRecord<StandardDocument>(at, { revalidate: 3600, signal });
	if (!doc) return undefined;
	const { site, path, title, description } = doc.value;

	// A post in this blog links to its page here instead of the canonical URL.
	if (site === PUBLICATION_URI) return { href: postUrl({ rkey: at.rkey, record: doc.value }), title, description };

	let base: string | undefined = site;
	if (site?.startsWith("at://")) {
		base = (await getRecord<Publication>(parseAtUri(site), { revalidate: 3600, signal }))?.value.url;
	}
	const href = base ? safeHref(`${base.replace(/\/$/, "")}${path ?? `/${at.rkey}`}`) : undefined;
	return { href, title, description };
}

/**
 * An embedded standard.site post or publication, shown as a link card. It can
 * be hosted anywhere, so the page doesn't wait for it. Shows nothing if it
 * can't be read.
 */
export function StandardSiteCard({ uri, signal }: { uri: string; signal: AbortSignal }) {
	return (
		<Suspense>
			<Card uri={uri} signal={signal} />
		</Suspense>
	);
}

async function Card({ uri, signal }: { uri: string; signal: AbortSignal }) {
	const target = await resolve(uri, signal).catch(() => undefined);
	if (!target?.href) return null;
	return <LinkCard href={target.href} title={target.title} description={target.description} />;
}
