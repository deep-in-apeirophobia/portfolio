import type { Metadata } from "next";
import { SITE_URL } from "@/lib/blog/data";

export const HOME_TITLE = "Atrin's Portfolio";
export const DESCRIPTION = "A showcase of my work as an expert full-stack developer";

/**
 * A page's title and description, for the browser tab and for link previews.
 * Next replaces a parent's `openGraph` whole instead of merging it, so every
 * page has to say all of it. `path` is left out where the address isn't known,
 * which is the root layout.
 */
export function pageMetadata({ title, description, path }: { title: string; description: string; path?: string }): Metadata {
	const url = path === undefined ? undefined : `${SITE_URL}${path}`;
	return {
		title,
		description,
		alternates: url ? { canonical: url } : undefined,
		openGraph: { type: "website", siteName: HOME_TITLE, title, description, url },
		twitter: { card: "summary", title, description },
	};
}
