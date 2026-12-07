// Post URLs are /blog/<slug>-<rkey>. The rkey finds the post; the slug is only
// for people reading the link. A wrong or missing slug (an old title, a bare
// /blog/<rkey> link) still finds the post and redirects to the current URL.

/** A TID, the record key Leaflet and the editor give every post. */
const TID = /^[234567abcdefghij][234567abcdefghijklmnopqrstuvwxyz]{12}$/;

const MAX_SLUG_LENGTH = 60;

/** Lowercase ASCII words joined by hyphens, or "" when the title has none. */
export function slugify(title: string): string {
	const slug = title
		.normalize("NFKD")
		.replace(/[̀-ͯ]/g, "")
		.toLowerCase()
		.replace(/['’]/g, "")
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-+|-+$/g, "");
	if (slug.length <= MAX_SLUG_LENGTH) return slug;
	const cut = slug.slice(0, MAX_SLUG_LENGTH + 1);
	const lastBreak = cut.lastIndexOf("-");
	return (lastBreak > 0 ? cut.slice(0, lastBreak) : cut.slice(0, MAX_SLUG_LENGTH)).replace(/-+$/, "");
}

/**
 * The URL segment for a post. Only TIDs get a slug, since only they parse back
 * out of one. Embedded records come from anyone, so the title may not be a string.
 */
export function postSegment(rkey: string, title: unknown): string {
	const slug = TID.test(rkey) && typeof title === "string" ? slugify(title) : "";
	return slug ? `${slug}-${rkey}` : rkey;
}

/** The rkey a URL segment points at: the TID after the last hyphen, or the whole segment. */
export function rkeyFromSegment(segment: string): string {
	const tail = segment.slice(segment.lastIndexOf("-") + 1);
	return TID.test(tail) ? tail : segment;
}
