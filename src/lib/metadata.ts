import type { Metadata } from "next";
import { SITE_URL } from "@/lib/blog/data";

export const HOME_TITLE = "Atrin Hojjat, full-stack developer";
export const HOME_DESCRIPTION =
	"Atrin Hojjat takes products from the first commit to production and keeps them fast. Lead Developer at Logo Diffusion, an AI logo generator with 1.4m+ users.";

export const SHARE_IMAGE = {
	url: `${SITE_URL}/share.jpg`,
	width: 1200,
	height: 630,
	alt: "I build the app, ship it, and keep it standing when a million people show up. Atrin Hojjat, full-stack developer.",
};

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
		openGraph: { type: "website", siteName: "Atrin Hojjat", title, description, url, images: [SHARE_IMAGE] },
		twitter: { card: "summary_large_image", title, description, images: [SHARE_IMAGE] },
	};
}
